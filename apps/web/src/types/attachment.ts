export interface AttachmentUploader {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Attachment {
  _id: string;
  task: string;
  uploadedBy: AttachmentUploader;
  /** The file name the uploader had, e.g. "design-v2.png" */
  originalName: string;
  mimeType: string;
  /** Size in bytes */
  size: number;
  createdAt: string;
}