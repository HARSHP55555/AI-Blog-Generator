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
