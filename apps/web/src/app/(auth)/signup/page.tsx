import { redirect } from "next/navigation";

// Sign-up lives at /register; /signup is kept as a friendly alias.
export default function SignupAlias() {
  redirect("/register");
}