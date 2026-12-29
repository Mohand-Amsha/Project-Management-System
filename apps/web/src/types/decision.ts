export interface Decision {
  _id: string;
  project: string;
  title: string;
  /** The short "why" */
  rationale: string;
  /** The day the decision was made (ISO) */
  decidedAt: string;
  author: { _id: string; name: string; email: string; avatar?: string };
  createdAt: string;
}

export interface CreateDecisionPayload {
  title: string;
  rationale: string;
  decidedAt?: string;
}