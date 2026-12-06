import { describe, expect, it, vi } from "vitest";
import { createSupabaseRepository } from "../src/lib/supabase-repository";

// Drives the real adapter against a scripted Supabase client. No network, no real Auth. This checks the
// adapter's decisions; the database guards themselves are tested on Postgres in invite-review-findings.
type Reply = { data?: unknown; error?: { message: string } | null };
interface Script {
  signUp: () => Promise<{ data: { user: unknown; session: unknown }; error: null | { message: string } }>;
  complete: () => Promise<Reply>;
  role: () => Promise<Reply>;
  artist?: () => Promise<Reply>;
  del?: () => Promise<Reply>;
}

const NOW = Date.now();
const fresh = (over: Record<string, unknown> = {}) => ({
  id: "11111111-1111-4111-8111-111111111111",
  email: "a@example.com",
  created_at: new Date(NOW).toISOString(),
  identities: [{ id: "i" }],
  ...over,
});
const okSignUp = (user: unknown = fresh()) => async () => ({ data: { user, session: null }, error: null });

function harness(script: Script) {
  const calls: { rpc: string[]; deleteUser: number; guardedDelete: unknown[] } = { rpc: [], deleteUser: 0, guardedDelete: [] };
  const query = (reply: () => Promise<Reply>) => {
    const chain: Record<string, unknown> = {};
    for (const name of ["select", "eq"]) chain[name] = () => chain;
    chain.maybeSingle = () => reply();
    return chain;
  };
  const client = {
    auth: {
      signUp: script.signUp,
      admin: { deleteUser: async () => ((calls.deleteUser += 1), { error: null }) },
    },
    rpc: async (name: string, args: unknown) => {
      calls.rpc.push(name);
      if (name === "complete_artist_signup") return script.complete();
      if (name === "delete_unadmitted_identity") {
        calls.guardedDelete.push(args);
        return (script.del ?? (async () => ({ data: "deleted", error: null })))();
      }
      return { data: null, error: null };
    },
    from: (table: string) => query(table === "user_roles" ? script.role : (script.artist ?? (async () => ({ data: { id: "artist-1" }, error: null })))),
  };
  const repo = createSupabaseRepository({ url: "https://x.test", anonKey: "a", serviceRoleKey: "s" }, null, { createClient: (() => client) as never });
  return { repo, calls };
}

const input = { email: "a@example.com", password: "long-enough-1", age: true, imageRights: true, invite: { id: "inv", claimToken: "tok" } };
const silence = () => vi.spyOn(console, "error").mockImplementation(() => undefined);

describe("signup compensation (adapter decisions)", () => {
  it("admits a newly created identity and never deletes it", async () => {
    const { repo, calls } = harness({ signUp: okSignUp(), complete: async () => ({ data: "artist-1", error: null }), role: async () => ({ data: null, error: null }) });
    const result = await repo.signup(input);
    expect(result.user.artistId).toBe("artist-1");
    expect(calls.guardedDelete).toHaveLength(0);
    expect(calls.deleteUser).toBe(0);
  });

  it.each([
    ["obfuscated duplicate response (no identities)", fresh({ identities: [] })],
    ["older unconfirmed pre-existing user", fresh({ created_at: new Date(NOW - 86_400_000).toISOString() })],
    ["user without a creation time", fresh({ created_at: undefined })],
  ])("neither admits nor deletes a pre-existing identity: %s", async (_name, user) => {
    const { repo, calls } = harness({ signUp: okSignUp(user), complete: async () => ({ data: "x", error: null }), role: async () => ({ data: null, error: null }) });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "identity-exists" });
    expect(calls.rpc).toEqual([]);
    expect(calls.deleteUser).toBe(0);
  });

  it("uses only the guarded delete, with a bounded recent window, when the database rejects the invitation", async () => {
    silence();
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => ({ error: { message: "invite_unavailable" } }),
      role: async () => ({ data: null, error: null }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "invite" });
    expect(calls.guardedDelete).toEqual([{ p_user_id: fresh().id, p_min_age: "0 seconds", p_max_age: "900 seconds" }]);
    expect(calls.deleteUser).toBe(0);
  });

  it("treats a lost response after a committed admission as success and deletes nothing", async () => {
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => {
        throw new Error("fetch failed");
      },
      role: async () => ({ data: { user_id: fresh().id }, error: null }),
    });
    const result = await repo.signup(input);
    expect(result.user).toMatchObject({ id: fresh().id, artistId: "artist-1" });
    expect(calls.guardedDelete).toHaveLength(0);
    expect(calls.deleteUser).toBe(0);
  });

  it("keeps the identity for review when the outcome cannot be established", async () => {
    silence();
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => {
        throw new Error("timeout");
      },
      role: async () => ({ error: { message: "connection reset" } }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "signup-uncertain" });
    expect(calls.guardedDelete).toHaveLength(0);
    expect(calls.deleteUser).toBe(0);
  });

  it("does not remove an identity the database says was admitted in the meantime", async () => {
    const log = silence();
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => ({ error: { message: "internal error" } }),
      role: async () => ({ data: null, error: null }),
      del: async () => ({ data: "admitted", error: null }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "server" });
    expect(calls.guardedDelete).toHaveLength(1);
    expect(calls.deleteUser).toBe(0);
    expect(log).toHaveBeenCalled();
  });

  it("leaves nothing to delete when account creation itself fails ambiguously", async () => {
    const { repo, calls } = harness({
      signUp: async () => {
        throw new Error("network down");
      },
      complete: async () => ({ data: "x", error: null }),
      role: async () => ({ data: null, error: null }),
    });
    await expect(repo.signup(input)).rejects.toThrow("network down");
    expect(calls.rpc).toEqual([]);
    expect(calls.deleteUser).toBe(0);
  });
});
