export interface CommentAuthor {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
}

export interface Comment {
  _id: string;
  task: string;
  author: CommentAuthor;
  content: string;
  /** Set when the author edited the comment after posting */
  editedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}