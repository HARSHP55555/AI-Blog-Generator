// ============================================================================
// TEMP DEVELOPMENT AUTH
// Replace with backend authentication when the Login API is available.
//
// This entire file is a throwaway, development-only shim that lets the
// frontend be built and navigated before the real auth/database backend
// exists. It hardcodes one dev account per role (SUPER_ADMIN / ADMIN / USER)
// and stores a fake session in localStorage.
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

// localStorage keys. "user" is the EXISTING session mechanism the dashboard
// already reads (profile name/email). "auth_user" is the session marker used
// for route protection.
const USER_KEY = "user";
const AUTH_KEY = "auth_user";

// The only three roles the UI knows about.
export type Role = "SUPER_ADMIN" | "ADMIN" | "USER";

// --- Hardcoded dev accounts (local development only) ------------------------
// One account per role so all three can be logged in and tested end-to-end
// against the temp auth. Each entry is the SAME shape the backend will return
// after login (id/name/email/role), so when the real API is wired up only
// tempLogin needs to change — every consumer already reads this shape.
interface DevAccount {
  id: string;
  name: string;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  role: Role;
}

const DEV_ACCOUNTS: readonly DevAccount[] = [
  {
    id: "super-admin",
    name: "Super Admin",
    first_name: "Super",
    last_name: "Admin",
    email: "superadmin@aarmarks.com",
    password: "Admin@123",
    role: "SUPER_ADMIN",
  },
  {
    id: "admin",
    name: "Admin User",
    first_name: "Admin",
    last_name: "User",
    email: "admin@aarmarks.com",
    password: "Admin@123",
    role: "ADMIN",
  },
  {
    id: "user",
    name: "Standard User",
    first_name: "Standard",
    last_name: "User",
    email: "user@aarmarks.com",
    password: "Admin@123",
    role: "USER",
  },
];

/**
 * Attempt a temporary login. Returns true on success, false otherwise.
 * Credentials must match one of the hardcoded dev accounts exactly.
 */
export function tempLogin(email: string, password: string): boolean {
  const normalized = email.trim().toLowerCase();
  const account = DEV_ACCOUNTS.find(
    (a) => a.email === normalized && a.password === password
  );
  if (!account) return false;

  if (typeof window !== "undefined") {
    // Store the profile under "user" (read by the dashboard) and a session
    // marker under "auth_user" (read by the route guard). Omit the password.
    const { password: _pw, ...profile } = account;
    localStorage.setItem(USER_KEY, JSON.stringify(profile));
    localStorage.setItem(
      AUTH_KEY,
      JSON.stringify({ authenticated: true, role: account.role, email: account.email })
    );
  }
  return true;
}

/** Clear the temporary session (logout). */
export function tempLogout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem("auth_token");
  }
}

/** True if a temporary session exists. Used for client-side route protection. */
export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AUTH_KEY) !== null;
}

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

// ============================================================================
// ROLE-BASED ROUTE / TAB PROTECTION (Phase 4)
//
// The app is a single page: every "route" is an `activeTab` view inside
// app/page.tsx. The permission model lives here (not in the page) so it is
// reusable and so backend integration only has to swap the auth provider —
// every guard already consumes canAccessTab() / getLandingTab().
// ============================================================================

// Every navigable view in the app. Mirrors the `activeTab` union in page.tsx.
export type AppTab =
  | "dashboard"
  | "writer"
  | "templates"
  | "keywords"
  | "blogs"
  | "media"
  | "integrations"
  | "analytics"
  | "settings"
  | "team";

// Tabs each role is NOT allowed to access. Empty = full access.
// Add future admin/super-admin-only tabs here — no page code changes needed.
//   - USER: no team management.
//   - ADMIN: full current access; future SUPER_ADMIN-only tabs go here later.
//   - SUPER_ADMIN: unrestricted.
const ROLE_FORBIDDEN_TABS: Record<Role, AppTab[]> = {
  SUPER_ADMIN: [],
  ADMIN: [],
  USER: ["team"],
};

/** True if `role` may access `tab`. Drives sidebar visibility AND route guards. */
export function canAccessTab(role: Role, tab: AppTab): boolean {
  return !ROLE_FORBIDDEN_TABS[role].includes(tab);
}

/**
 * The landing tab a role should be sent to after login or after being
 * redirected away from a forbidden tab.
 *
 * BACKEND PREPARATION: all roles land on "dashboard" today. To introduce
 * role-specific landing pages later, change only this function.
 */
export function getLandingTab(_role: Role): AppTab {
  return "dashboard";
}


// ######################################