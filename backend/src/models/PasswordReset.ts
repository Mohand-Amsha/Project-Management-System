import mongoose, { Schema, Document, Types } from "mongoose";

export interface IPasswordReset extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  /** SHA-256 of the secret token. The raw token only exists in the emailed link. */
  tokenHash: string;
  expiresAt: Date;
  /** Set when the link has been used, so it works only once */
  usedAt?: Date;
  createdAt: Date;
}

const passwordResetSchema = new Schema<IPasswordReset>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    // MongoDB deletes the document by itself once this date has passed
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    usedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const PasswordReset = mongoose.model<IPasswordReset>("PasswordReset", passwordResetSchema);