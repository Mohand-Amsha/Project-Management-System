import { Organization, Project, User } from "../models/index.js";
import { AppError } from "../utils/AppError.js";
import { JwtPayload } from "../utils/jwt.js";
import type { UpdateOrganizationInput } from "../validators/organization.validator.js";

/** The caller's own organization, with a few headline numbers. */
export const getOrganization = async (auth: JwtPayload) => {
  const organization = await Organization.findById(auth.organizationId).populate(
    "owner",
    "name email"
  );
  if (!organization) throw new AppError("Organization not found", 404);

  const [memberCount, projectCount] = await Promise.all([
    User.countDocuments({ organization: organization._id, isActive: true }),
    Project.countDocuments({ organization: organization._id, status: { $ne: "archived" } }),
  ]);

  return {
    _id: organization._id,
    name: organization.name,
    slug: organization.slug,
    plan: organization.plan,
    owner: organization.owner,
    createdAt: organization.createdAt,
    memberCount,
    projectCount,
  };
};

export const updateOrganization = async (input: UpdateOrganizationInput, auth: JwtPayload) => {
  const organization = await Organization.findById(auth.organizationId);
  if (!organization) throw new AppError("Organization not found", 404);

  organization.name = input.name;
  await organization.save();

  return getOrganization(auth);
};