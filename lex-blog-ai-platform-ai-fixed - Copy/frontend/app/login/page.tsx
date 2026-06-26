import { redirect } from "next/navigation";

// The canonical login screen lives at /auth (Phase 1). This alias makes the
// /login path used throughout the spec resolve to it, so manual navigation or
// redirects to /login always reach the real login page.
export default function LoginRedirect() {
  redirect("/auth");
}
