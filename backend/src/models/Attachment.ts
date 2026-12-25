import mongoose, { Schema, Document, Types } from "mongoose";

export interface IAttachment extends Document {
  _id: Types.ObjectId;
  task: Types.ObjectId;
  project: Types.ObjectId;
  organization: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  /** The name the user saw on their computer, e.g. "design-v2.png" */
  originalName: string;
  /** The random name the file has on our disk (never trusted from the user) */
  storedName: string;
  mimeType: string;
  /** Size in bytes */
  size: number;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    task: { type: Schema.Types.ObjectId, ref: "Task", required: true },
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    storedName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

// A task's files, newest first
attachmentSchema.index({ task: 1, createdAt: -1 });

export const Attachment = mongoose.model<IAttachment>("Attachment", attachmentSchema);