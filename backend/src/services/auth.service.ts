import { Types } from "mongoose";
import { User, IUser } from "../models/User.js";
import { Organization } from "../models/Organization.js";
import { Invite } from "../models/Invite.js";
import { PasswordReset } from "../models/PasswordReset.js";
import { AppError } from "../utils/AppError.js";
import { slugify, uniqueSlug } from "../utils/slug.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  JwtPayload,
} from "../utils/jwt.js";
import { generateInviteToken, hashInviteToken } from "../utils/inviteToken.js";
import { sendPasswordResetEmail } from "./email.service.js";
import {
  RegisterInput,
  RefreshInput, 
  LoginInput,
  AcceptInviteInput,
  UpdateProfileInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  ResetPasswordInput,
} from "../validators/auth.validator.js";
interface AuthResult {
  user: Partial<IUser>;
  accessToken: string;
  refreshToken: string;
}

const buildTokens = (user: IUser): { accessToken: string; refreshToken: string } => {
  const payload: JwtPayload = {
    userId: user._id.toString(),
    organizationId: user.organization.toString(),
    role: user.role,
  };
  return {
    accessToken: signAccessToken(payload),
    refreshToken: signRefreshToken(payload),
  };
};

const sanitizeUser = (user: IUser) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  organization: user.organization,
  avatar: user.avatar,
  isEmailVerified: user.isEmailVerified,
  createdAt: user.createdAt,
});

export const registerUser = async (input: RegisterInput): Promise<AuthResult> => {
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new AppError("Email already in use", 409);

  // 1. Create organization (owner will be set after user is created)
  const baseSlug = slugify(input.organizationName) || "org";
  const org = await Organization.create({
    name: input.organizationName,
    slug: uniqueSlug(baseSlug),
    owner: new Types.ObjectId(), // placeholder, replaced with the real user id below
  });

  // 2. Create user as admin of that org
  const user = await User.create({
    name: input.name,
    email: input.email,
    password: input.password,
    role: "admin",
    organization: org._id,
  });

  // 3. Set the real owner
  org.owner = user._id;
  await org.save();

  const tokens = buildTokens(user);
  return { user: sanitizeUser(user), ...tokens };
};

export const loginUser = async (input: LoginInput): Promise<AuthResult> => {
  const user = await User.findOne({ email: input.email }).select("+password");
  if (!user) throw new AppError("Invalid email or password", 401);
  if (!user.isActive) throw new AppError("Account is disabled", 403);

  const ok = await user.comparePassword(input.password);
  if (!ok) throw new AppError("Invalid email or password", 401);

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = buildTokens(user);
  return { user: sanitizeUser(user), ...tokens };
};

/**
 * Trades a valid refresh token for a fresh pair of tokens.
 * The user is loaded again from the database, so a changed role is picked up
 * and a deactivated account can no longer stay signed in.
 */
export const refreshSession = async (input: RefreshInput) => {
  const payload = verifyRefreshToken(input.refreshToken);
  const user = await User.findById(payload.userId);
  if (!user || !user.isActive) throw new AppError("Invalid or expired refresh token", 401);
  // A session that started before the password was reset must not live on
  if (user.passwordChangedAt && payload.iat !== undefined) {
    if (payload.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) {
      throw new AppError("Invalid or expired refresh token", 401);
    }
  }
  return buildTokens(user);};


export const getCurrentUser = async (userId: string) => {
  const user = await User.findById(userId).populate("organization", "name slug plan");
  if (!user) throw new AppError("User not found", 404);
  return sanitizeUser(user);
};

// ---------- Password reset ----------

const RESET_TTL_MS = 60 * 60 * 1000; // the link works for 1 hour
const RESET_COOLDOWN_MS = 60 * 1000; // at most one email per minute per account

/**
 * Starts a password reset. It looks the same from the outside whether or not the email has an account,
 * so nobody can use this to find out who is registered.
 */
export const requestPasswordReset = async (input: ForgotPasswordInput): Promise<void> => {
  const user = await User.findOne({ email: input.email });
  if (!user || !user.isActive) return;

  // Stops someone from filling an inbox with reset emails
  const recent = await PasswordReset.findOne({
    user: user._id,
    createdAt: { $gt: new Date(Date.now() - RESET_COOLDOWN_MS) },
  }).select("_id");
  if (recent) return;

  const { token, tokenHash } = generateInviteToken();
  await PasswordReset.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });

  const resetUrl = `${process.env.CLIENT_URL || "http://localhost:3000"}/reset-password?token=${token}`;
  // Not awaited on purpose: a slow mail server must not make this answer slower for real accounts
  void sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    resetUrl,
    expiresInMinutes: RESET_TTL_MS / 60000,
  });
};

/** Sets a new password using the link from the email. A link works once. */
export const resetPassword = async (input: ResetPasswordInput): Promise<void> => {
  const invalid = () => new AppError("This reset link is invalid or has expired", 400);

  // Claiming the link and checking it happen in one step, so two requests can never both use it
  const reset = await PasswordReset.findOneAndUpdate(
    { tokenHash: hashInviteToken(input.token), usedAt: { $exists: false }, expiresAt: { $gt: new Date() } },
    { usedAt: new Date() }
  );
  if (!reset) throw invalid();

  const user = await User.findById(reset.user).select("+password");
  if (!user || !user.isActive) throw invalid();

  user.password = input.password; // hashed by the pre-save hook
  user.passwordChangedAt = new Date();
  await user.save();

  // Any other reset links still waiting in the inbox are now useless
  await PasswordReset.updateMany({ user: user._id, usedAt: { $exists: false } }, { usedAt: new Date() });
};

// ---------- Invitations ----------

/** Public: what the accept-invite page shows before the person sets a password. */
export const getInviteInfo = async (token: string) => {
  const invite = await Invite.findOne({
    tokenHash: hashInviteToken(token),
    status: "pending",
    expiresAt: { $gt: new Date() },
  }).populate("organization", "name");

  if (!invite) throw new AppError("This invitation is invalid or has expired", 404);

  const organization = invite.organization as unknown as { name: string };
  return { email: invite.email, role: invite.role, organizationName: organization.name };
};

export const acceptInvite = async (input: AcceptInviteInput): Promise<AuthResult> => {
  // Claim the invite atomically so one link can never create two accounts
  const invite = await Invite.findOneAndUpdate(
    {
      tokenHash: hashInviteToken(input.token),
      status: "pending",
      expiresAt: { $gt: new Date() },
    },
    { status: "accepted", acceptedAt: new Date() }
  );
  if (!invite) throw new AppError("This invitation is invalid or has expired", 404);

  try {
    const user = await User.create({
      name: input.name,
      email: invite.email,
      password: input.password,
      role: invite.role,
      organization: invite.organization,
      isEmailVerified: true, // they proved ownership by opening the emailed link
    });

    const tokens = buildTokens(user);
    return { user: sanitizeUser(user), ...tokens };
  } catch (err) {
    // Account creation failed (e.g. the email was registered meanwhile): free the invite again
    await Invite.updateOne({ _id: invite._id }, { status: "pending", $unset: { acceptedAt: 1 } });
    throw err;
  }
};

export const updateProfile = async (userId: string, input: UpdateProfileInput) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError("User not found", 404);
  user.name = input.name;
  await user.save();
  return getCurrentUser(userId);
};

export const changePassword = async (userId: string, input: ChangePasswordInput) => {
  const user = await User.findById(userId).select("+password");
  if (!user) throw new AppError("User not found", 404);

  const ok = await user.comparePassword(input.currentPassword);
  if (!ok) throw new AppError("Current password is incorrect", 400);

  user.password = input.newPassword; // hashed by the pre-save hook
  await user.save();
};