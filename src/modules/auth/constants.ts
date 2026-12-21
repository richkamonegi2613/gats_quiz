export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
export const PASSWORD_HASH_ROUNDS = 12;
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_FAILURE_WINDOW_MS = 15 * 60 * 1000;
export const LOGIN_BLOCK_DURATION_MS = 15 * 60 * 1000;

export const useSecureCookies = process.env.NODE_ENV === "production";
export const sessionCookieName = useSecureCookies
  ? "__Secure-next-auth.session-token"
  : "next-auth.session-token";

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must contain at least 32 characters.");
  }

  return secret;
}
