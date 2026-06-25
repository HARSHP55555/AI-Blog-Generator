// ============================================================================
// TEMP DEVELOPMENT AUTH
// Replace with backend authentication when the Login API is available.
//
// This entire file is a throwaway, development-only shim that lets the
// frontend be built and navigated before the real auth/database backend
// exists. It hardcodes a single Super Admin account and stores a fake
// session in localStorage.
//
// HOW TO REMOVE LATER:
//   1. Delete this file.
//   2. Remove the three call sites marked "TEMP DEVELOPMENT AUTH":
//        - frontend/components/auth/login-form.tsx  (login)
//        - frontend/app/page.tsx                    (route guard + logout)
//   3. Restore the real fetch("/api/auth/login") call in login-form.tsx.
//
// Do NOT build the final auth system here. No JWT, no API, no DB.
// ============================================================================

// --- Hardcoded dev credentials (local development only) ---------------------
const DEV_EMAIL = "superadmin@aarmarks.com";
const DEV_PASSWORD = "Admin@123";

// localStorage keys. "user" is the EXISTING session mechanism the dashboard
// already reads (profile name/email). "auth_user" is the session marker used
// for route protection.
const USER_KEY = "user";
const AUTH_KEY = "auth_user";

// User profile object stored under the existing "user" key so the dashboard
// (which reads localStorage["user"]) keeps working unchanged.
const DEV_USER = {
  id: "super-admin",
  name: "Super Admin",
  first_name: "Super",
  last_name: "Admin",
  email: DEV_EMAIL,
  role: "SUPER_ADMIN",
} as const;

// Session marker used by the route guard.
const DEV_SESSION = {
  authenticated: true,
  role: "SUPER_ADMIN",
  email: DEV_EMAIL,
} as const;

/**
 * Attempt a temporary login. Returns true on success, false otherwise.
 * Credentials must match the hardcoded Super Admin account exactly.
 */
export function tempLogin(email: string, password: string): boolean {
  if (email.trim().toLowerCase() !== DEV_EMAIL || password !== DEV_PASSWORD) {
    return false;
  }
  if (typeof window !== "undefined") {
    localStorage.setItem(USER_KEY, JSON.stringify(DEV_USER));
    localStorage.setItem(AUTH_KEY, JSON.stringify(DEV_SESSION));
  }
  return true;
}

/** Clear the temporary session (logout). */
export function tempLogout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(AUTH_KEY);
  }
}

/** True if a temporary session exists. Used for client-side route protection. */
export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AUTH_KEY) !== null;
}

// The only three roles the UI knows about.
export type Role = "SUPER_ADMIN" | "ADMIN" | "USER";

/**
 * Read the current user's role from the authenticated user object.
 *
 * BACKEND PREPARATION: this reads `role` off the stored user object — the same
 * shape the backend will return after login. When the real API is wired up,
 * only this function needs to change (or be replaced by the user object from
 * the auth response); every UI role check already consumes its return value.
 *
 * Defaults to "USER" (least privilege) when no/invalid role is present.
 */
export function getCurrentRole(): Role {
  if (typeof window === "undefined") return "USER";
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return "USER";
    const role = JSON.parse(raw)?.role;
    if (role === "SUPER_ADMIN" || role === "ADMIN" || role === "USER") {
      return role;
    }
  } catch {
    /* fall through to default */
  }
  return "USER";
}
