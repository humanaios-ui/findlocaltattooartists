import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDemoRepository } from "../src/lib/demo/repository";
import { buildSeedDatabase } from "../src/lib/demo/seed";
import { DEMO_ARTIST_PASSWORD } from "../src/lib/demo/passwords";
import { isResetTokenHash, resetLink, RESET_PATH } from "../src/lib/recovery";
import { messageFor } from "../src/lib/messages";

const NOW = new Date("2026-12-04T18:00:00.000Z");
const REDIRECT = `https://findlocaltattooartists.com${RESET_PATH}`;
const EMAIL = "rosa@demo.invalid";

function tokenFrom(text: string): string {
  const match = /token_hash=([A-Za-z0-9._-]+)/.exec(text);
  if (!match) throw new Error("no token in email");
  return match[1];
}

async function codeOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    // Match by shape: modules reloaded after vi.resetModules() carry their own AppError class.
    const known = error as { name?: string; code?: string };
    if (known.name === "AppError" && known.code) return known.code;
    throw error;
  }
  return "no-error";
}

describe("reset link helpers", () => {
  it("accepts token-shaped values and rejects the rest", () => {
    expect(isResetTokenHash("a".repeat(32))).toBe(true);
    expect(isResetTokenHash("abc-DEF_123.456-xyz-0123456789")).toBe(true);
    expect(isResetTokenHash("")).toBe(false);
    expect(isResetTokenHash(null)).toBe(false);
    expect(isResetTokenHash("short")).toBe(false);
    expect(isResetTokenHash("a".repeat(300))).toBe(false);
    expect(isResetTokenHash("has space and <script> chars ....")).toBe(false);
  });

  it("builds the email link on the redirect URL", () => {
    const link = new URL(resetLink(REDIRECT, "tok".repeat(8)));
    expect(link.origin + link.pathname).toBe(REDIRECT);
    expect(link.searchParams.get("token_hash")).toBe("tok".repeat(8));
    expect(link.searchParams.get("type")).toBe("recovery");
  });

  it("has messages for every new outcome", () => {
    for (const code of ["reset-link", "reset-sent", "password-updated"]) {
      expect(messageFor(code)).not.toBe("Something went wrong. Try again.");
    }
    // Delivery is never claimed as verified.
    expect(messageFor("reset-sent")).toMatch(/not verified/i);
  });
});

describe("demo password recovery", () => {
  async function repo(clock: () => Date = () => NOW) {
    return createDemoRepository(await buildSeedDatabase(), clock);
  }

  it("sends nothing for an unknown address, and does not throw", async () => {
    const r = await repo();
    expect(await r.requestPasswordReset("nobody@demo.invalid", REDIRECT, NOW)).toEqual([]);
  });

  it("rejects an address that is not an email", async () => {
    const r = await repo();
    expect(await codeOf(r.requestPasswordReset("not-an-email", REDIRECT, NOW))).toBe("email");
  });

  it("emails a one-time link, sets the new password, and retires the old one", async () => {
    const r = await repo();
    const messages = await r.requestPasswordReset(` ${EMAIL.toUpperCase()} `, REDIRECT, NOW);
    expect(messages).toHaveLength(1);
    expect(messages[0].to).toBe(EMAIL);
    expect(messages[0].text).toContain(REDIRECT);
    const token = tokenFrom(messages[0].text);

    await r.resetPassword({ tokenHash: token, password: "brand-new-pass-1" }, NOW);
    expect(await r.login(EMAIL, "brand-new-pass-1")).not.toBeNull();
    expect(await r.login(EMAIL, DEMO_ARTIST_PASSWORD)).toBeNull();

    // One use only.
    expect(await codeOf(r.resetPassword({ tokenHash: token, password: "another-pass-22" }, NOW))).toBe("reset-link");
    expect(await r.login(EMAIL, "brand-new-pass-1")).not.toBeNull();
  });

  it("refuses an expired link, and a link that never existed", async () => {
    let clock = NOW;
    const r = await repo(() => clock);
    const token = tokenFrom((await r.requestPasswordReset(EMAIL, REDIRECT, clock))[0].text);
    clock = new Date(NOW.getTime() + 61 * 60 * 1000);
    expect(await codeOf(r.resetPassword({ tokenHash: token, password: "brand-new-pass-1" }, clock))).toBe("reset-link");
    expect(await r.login(EMAIL, DEMO_ARTIST_PASSWORD)).not.toBeNull();
    expect(await codeOf(r.resetPassword({ tokenHash: "z".repeat(40), password: "brand-new-pass-1" }, NOW))).toBe("reset-link");
    expect(await codeOf(r.resetPassword({ tokenHash: "bad token", password: "brand-new-pass-1" }, NOW))).toBe("reset-link");
  });

  it("rejects a short password and leaves the link usable", async () => {
    const r = await repo();
    const token = tokenFrom((await r.requestPasswordReset(EMAIL, REDIRECT, NOW))[0].text);
    expect(await codeOf(r.resetPassword({ tokenHash: token, password: "short" }, NOW))).toBe("password");
    await r.resetPassword({ tokenHash: token, password: "long-enough-pass" }, NOW);
    expect(await r.login(EMAIL, "long-enough-pass")).not.toBeNull();
  });
});

describe("Supabase password recovery", () => {
  const calls: string[] = [];
  let verifyResult: { error: { message: string } | null; data: { session: { access_token: string } | null } };
  let updateResult: { error: { message: string } | null };

  beforeEach(() => {
    calls.length = 0;
    verifyResult = { error: null, data: { session: { access_token: "session-jwt" } } };
    updateResult = { error: null };
    vi.resetModules();
    vi.doMock("../src/lib/supabase", () => ({
      createSupabase: () => ({
        auth: {
          resetPasswordForEmail: async (email: string, options: { redirectTo: string }) => {
            calls.push(`reset:${email}:${options.redirectTo}`);
            return { error: null };
          },
          verifyOtp: async (params: { token_hash: string; type: string }) => {
            calls.push(`verify:${params.type}`);
            return verifyResult;
          },
          updateUser: async (attrs: { password: string }) => {
            calls.push(`update:${attrs.password.length}`);
            return updateResult;
          },
          admin: {
            signOut: async (jwt: string, scope: string) => {
              calls.push(`signout:${jwt}:${scope}`);
              return { error: null };
            },
          },
        },
      }),
    }));
  });

  async function repo() {
    const { createSupabaseRepository } = await import("../src/lib/supabase-repository");
    return createSupabaseRepository({ url: "https://example.invalid", anonKey: "a", serviceRoleKey: "s" }, null);
  }

  it("asks Supabase to send the email and returns no app-sent messages", async () => {
    const r = await repo();
    expect(await r.requestPasswordReset(" Rosa@Demo.invalid ", REDIRECT)).toEqual([]);
    expect(calls).toEqual([`reset:rosa@demo.invalid:${REDIRECT}`]);
  });

  it("verifies the recovery token, sets the password, then ends all sessions", async () => {
    const r = await repo();
    await r.resetPassword({ tokenHash: "t".repeat(40), password: "brand-new-pass-1" });
    expect(calls).toEqual(["verify:recovery", "update:16", "signout:session-jwt:global"]);
  });

  it("does not touch Supabase for a short password or a malformed token", async () => {
    const r = await repo();
    expect(await codeOf(r.resetPassword({ tokenHash: "t".repeat(40), password: "short" }))).toBe("password");
    expect(await codeOf(r.resetPassword({ tokenHash: "no", password: "brand-new-pass-1" }))).toBe("reset-link");
    expect(calls).toEqual([]);
  });

  it("maps a rejected token to reset-link and sets no password", async () => {
    verifyResult = { error: { message: "Token has expired or is invalid" }, data: { session: null } };
    const r = await repo();
    expect(await codeOf(r.resetPassword({ tokenHash: "t".repeat(40), password: "brand-new-pass-1" }))).toBe("reset-link");
    expect(calls).toEqual(["verify:recovery"]);
  });

  it("maps a rejected password to the password message", async () => {
    updateResult = { error: { message: "Password should be at least 8 characters" } };
    const r = await repo();
    expect(await codeOf(r.resetPassword({ tokenHash: "t".repeat(40), password: "brand-new-pass-1" }))).toBe("password");
  });
});
