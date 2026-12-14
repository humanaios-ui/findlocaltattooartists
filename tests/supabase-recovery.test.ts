import { describe, expect, it } from "vitest";
import { createSupabaseRepository } from "../src/lib/supabase-repository";

// Synthetic provider fixtures. They prove how FLTA reacts to each provider answer, NOT how real Supabase
// Auth or the mail provider behave. That stays UNVERIFIED until an authorized staging replay.
interface Provider {
  verify?: () => Promise<unknown>;
  roles?: Array<{ role: string }>;
  update?: () => Promise<{ error: unknown }>;
  signOut?: () => Promise<{ error: unknown }>;
}
const okVerify = async () => ({ data: { user: { id: "u1", email: "a@example.com" }, session: { access_token: "jwt" } }, error: null });

function harness(p: Provider = {}) {
  const log = { update: 0, signOut: [] as unknown[][], password: "" };
  const query: Record<string, unknown> = {};
  query.select = () => query;
  query.eq = () => query;
  query.maybeSingle = async () => ({ data: { id: "artist-1" }, error: null });
  query.then = (resolve: (v: unknown) => unknown) => resolve({ data: p.roles ?? [{ role: "artist" }], error: null });
  const client = {
    auth: {
      verifyOtp: p.verify ?? okVerify,
      admin: {
        updateUserById: async (_id: string, attrs: { password: string }) => {
          log.update += 1;
          log.password = attrs.password;
          return (p.update ?? (async () => ({ error: null })))();
        },
        signOut: async (...args: unknown[]) => {
          log.signOut.push(args);
          return (p.signOut ?? (async () => ({ error: null })))();
        },
      },
    },
    from: () => query,
    rpc: async () => ({ data: null, error: null }),
  };
  const repo = createSupabaseRepository({ url: "https://x.test", anonKey: "a", serviceRoleKey: "s" }, null, { createClient: (() => client) as never });
  return { repo, log };
}
const PW = "a-long-new-password";

describe("password recovery outcomes (synthetic provider)", () => {
  it("completed: password changed and global sign-out confirmed", async () => {
    const { repo, log } = harness();
    expect(await repo.completePasswordReset("h", PW)).toBe("completed");
    expect(log.password).toBe(PW);
    expect(log.signOut).toEqual([["jwt", "global"]]);
  });

  it.each([
    ["expired token", { error: { status: 403, message: "Token has expired or is invalid" }, data: { user: null, session: null } }],
    ["replayed token", { error: { status: 401, message: "Token has expired or is invalid" }, data: { user: null, session: null } }],
    ["no session returned", { error: null, data: { user: null, session: null } }],
  ])("invalid_link and nothing changed: %s", async (_n, reply) => {
    const { repo, log } = harness({ verify: async () => reply });
    expect(await repo.completePasswordReset("h", PW)).toBe("invalid_link");
    expect(log.update).toBe(0);
  });

  it("a replayed token is refused the second time", async () => {
    let used = false;
    const { repo, log } = harness({
      verify: async () => (used ? { error: { status: 403, message: "used" }, data: { user: null, session: null } } : ((used = true), okVerify())),
    });
    expect(await repo.completePasswordReset("h", PW)).toBe("completed");
    expect(await repo.completePasswordReset("h", PW)).toBe("invalid_link");
    expect(log.update).toBe(1);
  });

  it("revoked participant (no role): invalid_link, password untouched, the minted session is ended", async () => {
    const { repo, log } = harness({ roles: [] });
    expect(await repo.completePasswordReset("h", PW)).toBe("invalid_link");
    expect(log.update).toBe(0);
    expect(log.signOut).toEqual([["jwt", "global"]]);
  });

  it("a revoked account is indistinguishable from an expired link (enumeration resistance)", async () => {
    const expired = await harness({ verify: async () => ({ error: { status: 403 }, data: { user: null, session: null } }) }).repo.completePasswordReset("h", PW);
    const revoked = await harness({ roles: [] }).repo.completePasswordReset("h", PW);
    expect(revoked).toBe(expired);
  });

  it("not_changed when the password update fails", async () => {
    const { repo, log } = harness({ update: async () => ({ error: { message: "weak", status: 422 } }) });
    expect(await repo.completePasswordReset("h", PW)).toBe("not_changed");
    expect(log.signOut).toEqual([]);
  });

  it("not_changed when verification fails with a non-4xx provider error", async () => {
    const { repo, log } = harness({ verify: async () => ({ error: { status: 500 }, data: { user: null, session: null } }) });
    expect(await repo.completePasswordReset("h", PW)).toBe("not_changed");
    expect(log.update).toBe(0);
  });

  it.each([undefined, 503])("unknown when the provider returns an ambiguous update error (%s)", async (status) => {
    const { repo, log } = harness({ update: async () => ({ error: { status } }) });
    expect(await repo.completePasswordReset("h", PW)).toBe("unknown");
    expect(log.signOut).toEqual([]);
  });

  it("unknown when the update answer is lost: never reported as success or as failure", async () => {
    const { repo, log } = harness({
      update: async () => {
        throw new Error("socket hang up");
      },
    });
    expect(await repo.completePasswordReset("h", PW)).toBe("unknown");
    expect(log.signOut).toEqual([]);
  });

  it.each([
    ["error object", async () => ({ error: { message: "down" } })],
    ["thrown error", async () => { throw new Error("timeout"); }],
  ])("password changed but sessions unconfirmed, never 'completed': sign-out %s", async (_n, signOut) => {
    const { repo, log } = harness({ signOut: signOut as never });
    expect(await repo.completePasswordReset("h", PW)).toBe("password_changed_sessions_unconfirmed");
    expect(log.update).toBe(1);
  });

  it("rejects a weak password before the provider is contacted", async () => {
    const { repo, log } = harness();
    await expect(repo.completePasswordReset("h", "short")).rejects.toBeTruthy();
    expect(log.update).toBe(0);
  });

  it("messages keep password change, sign-out acknowledgement and access-token expiry apart", async () => {
    const { messageFor } = await import("../src/lib/messages");
    const m = new Proxy({}, { get: (_t, k: string) => messageFor(k) ?? "" }) as Record<string, string>;
    expect(m["reset-done"]).toMatch(/password was changed/i);
    expect(m["reset-done"]).toMatch(/provider confirmed/i);
    expect(m["reset-done"]).toMatch(/up to about an hour/i); // old access pass is not recalled
    expect(m["reset-done"]).not.toMatch(/all (devices|sessions)|immediately|locked out/i);
    expect(m["reset-sessions-unconfirmed"]).toMatch(/could not confirm/i);
    expect(m["reset-sessions-unconfirmed"]).not.toMatch(/provider confirmed/i);
    expect(m["reset-failed"]).toMatch(/not changed/i);
    expect(m["reset-unknown"]).toMatch(/could not confirm whether/i);
  });
});
