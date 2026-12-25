import mongoose, { Schema, Document, Types } from "mongoose";

export interface IComment extends Document {
  _id: Types.ObjectId;
  task: Types.ObjectId;
  project: Types.ObjectId;
  organization: Types.ObjectId;
  author: Types.ObjectId;
  content: string;
  /** Set when the author edits the comment after posting it */
  editedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    task: {
      type: Schema.Types.ObjectId,
      ref: "Task",
      required: true,
    },
    project: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    organization: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      required: [true, "Comment cannot be empty"],
      trim: true,
      maxlength: 2000,
    },
    editedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

// A task's comments, oldest first
commentSchema.index({ task: 1, createdAt: 1 });

export const Comment = mongoose.model<IComment>("Comment", commentSchema);