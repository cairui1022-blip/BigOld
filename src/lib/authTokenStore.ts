/**
 * In-memory token store for custom phone & admin Bearer sessions.
 * Tokens are intentionally kept in JS memory only (never localStorage/sessionStorage).
 */

let userBearerToken: string | null = null;
let adminBearerToken: string | null = null;

export function setUserBearerToken(token: string | null): void {
  userBearerToken = token;
}

export function getUserBearerToken(): string | null {
  return userBearerToken;
}

export function setAdminBearerToken(token: string | null): void {
  adminBearerToken = token;
}

export function getAdminBearerToken(): string | null {
  return adminBearerToken;
}

export function clearAllInMemoryTokens(): void {
  userBearerToken = null;
  adminBearerToken = null;
}
