// ============================================================================
// Auth Helpers
// ============================================================================

const USER_KEY = "user";
const AUTH_KEY = "auth_user";

export type Role = "SUPER_ADMIN" | "ADMIN" | "USER";

export function tempLogout(): void {
  if (typeof window !== "undefined") {
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(AUTH_KEY);
  }
}

export function isAuthenticated(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(AUTH_KEY) !== null;
}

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
// ROLE-BASED ROUTE / TAB PROTECTION
// ============================================================================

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

const ROLE_FORBIDDEN_TABS: Record<Role, AppTab[]> = {
  SUPER_ADMIN: [],
  ADMIN: [],
  USER: ["team", "settings", "analytics"], // Restricted USER access
};

export function canAccessTab(role: Role, tab: AppTab): boolean {
  return !ROLE_FORBIDDEN_TABS[role].includes(tab);
}

export function getLandingTab(_role: Role): AppTab {
  return "dashboard";
}