/** Path of the page that finishes a password reset. Must be in Supabase's redirect allowlist. */
export const RESET_PATH = "/artist/reset-password";

/** A reset link is good for one hour in the demo. Supabase enforces its own OTP expiry. */
export const DEMO_RESET_TTL_MS = 60 * 60 * 1000;

/**
 * Shape check for the `token_hash` in a reset link. This only rejects obviously
 * wrong input early (empty, huge, odd characters); Supabase decides whether a token is valid.
 */
export function isResetTokenHash(value: string | null | undefined): value is string {
  return typeof value === "string" && /^[A-Za-z0-9._-]{16,256}$/.test(value);
}

/** The URL placed in the reset email. The token is only consumed by a POST, never by opening the link. */
export function resetLink(redirectTo: string, tokenHash: string): string {
  const url = new URL(redirectTo);
  url.searchParams.set("token_hash", tokenHash);
  url.searchParams.set("type", "recovery");
  return url.toString();
}
