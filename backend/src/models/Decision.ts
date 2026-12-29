import mongoose, { Schema, Document, Types } from "mongoose";

/** A key decision for a project. Kept apart from task comments so it is easy to find later. */
export interface IDecision extends Document {
  _id: Types.ObjectId;
  project: Types.ObjectId;
  organization: Types.ObjectId;
  author: Types.ObjectId;
  title: string;
  /** The short "why" behind the decision */
  rationale: string;
  /** The day the decision was made (can be earlier than when it was logged) */
  decidedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const decisionSchema = new Schema<IDecision>(
  {
    project: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    organization: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: [true, "A decision needs a title"], trim: true, maxlength: 140 },
    rationale: { type: String, required: [true, "Add a short reason"], trim: true, maxlength: 1000 },
    decidedAt: { type: Date, required: true, default: () => new Date() },
  },
  { timestamps: true }
);

// A project's decisions, newest first
decisionSchema.index({ project: 1, decidedAt: -1 });

export const Decision = mongoose.model<IDecision>("Decision", decisionSchema);