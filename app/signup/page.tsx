import { redirect } from "next/navigation";

/** Signing up and logging in are the same page. */
export default function SignupPage() {
  redirect("/login");
}
