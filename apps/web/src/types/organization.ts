/** The signed-in user's organization, as returned by GET /api/organization. */
export interface OrganizationDetails {
  _id: string;
  name: string;
  slug: string;
  plan: "free" | "pro" | "enterprise";
  owner: { _id: string; name: string; email: string };
  createdAt: string;
  memberCount: number;
  projectCount: number;
}