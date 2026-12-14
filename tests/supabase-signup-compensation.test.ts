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
  registered?: () => Promise<Reply>;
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
  const calls: { rpc: string[]; deleteUser: number; guardedDelete: unknown[]; signUp: number } = { rpc: [], deleteUser: 0, guardedDelete: [], signUp: 0 };
  const query = (reply: () => Promise<Reply>) => {
    const chain: Record<string, unknown> = {};
    for (const name of ["select", "eq"]) chain[name] = () => chain;
    chain.maybeSingle = () => reply();
    return chain;
  };
  const client = {
    auth: {
      signUp: async () => ((calls.signUp += 1), script.signUp()),
      admin: { deleteUser: async () => ((calls.deleteUser += 1), { error: null }) },
    },
    rpc: async (name: string, args: unknown) => {
      calls.rpc.push(name);
      if (name === "auth_email_registered") return (script.registered ?? (async () => ({ data: false, error: null })))();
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
    expect(calls.rpc).toEqual(["auth_email_registered"]);
    expect(calls.deleteUser).toBe(0);
  });

  it("keeps the identity for review, and deletes nothing, when the database rejects the invitation", async () => {
    silence();
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => ({ error: { message: "invite_unavailable" } }),
      role: async () => ({ data: null, error: null }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "signup-review" });
    expect(calls.rpc).not.toContain("delete_unadmitted_identity");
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

  it("leaves nothing to delete when account creation itself fails ambiguously", async () => {
    const { repo, calls } = harness({
      signUp: async () => {
        throw new Error("network down");
      },
      complete: async () => ({ data: "x", error: null }),
      role: async () => ({ data: null, error: null }),
    });
    await expect(repo.signup(input)).rejects.toThrow("network down");
    expect(calls.rpc).toEqual(["auth_email_registered"]);
    expect(calls.deleteUser).toBe(0);
  });
});

// Historical counterexample (found after 545803e): created_at and a non-empty identities array do not
// prove THIS attempt created the identity. A recently created, never-admitted identity that someone else
// made (for example a direct Supabase signup seconds earlier) satisfied both checks, so a failed
// completion deleted an identity the attempt did not own.
describe("identity provenance", () => {
  it("never deletes automatically, even for a recent unadmitted identity whose origin is unknown", async () => {
    silence();
    const { repo, calls } = harness({
      signUp: okSignUp(fresh({ created_at: new Date(NOW - 5_000).toISOString() })),
      complete: async () => ({ error: { message: "invite_unavailable" } }),
      role: async () => ({ data: null, error: null }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "signup-review" });
    expect(calls.guardedDelete).toHaveLength(0);
    expect(calls.deleteUser).toBe(0);
    expect(calls.rpc).not.toContain("delete_unadmitted_identity");
  });

  it("refuses before calling Auth when the address already has an identity", async () => {
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => ({ data: "x", error: null }),
      role: async () => ({ data: null, error: null }),
      registered: async () => ({ data: true, error: null }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "identity-exists" });
    expect(calls.signUp).toBe(0);
    expect(calls.rpc).toEqual(["auth_email_registered"]);
  });

  it("fails closed when the existence check cannot be answered", async () => {
    silence();
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => ({ data: "x", error: null }),
      role: async () => ({ data: null, error: null }),
      registered: async () => ({ error: { message: "boom" } }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "server" });
    expect(calls.signUp).toBe(0);
  });
});

// Review thread "A repeat signup can delete an existing artist account" (against e7b78f1): a second invite for an
// address whose artist already exists; Auth hands back the same unconfirmed user id and completion fails on the
// duplicate role/artist rows. Even if the pre-check is stale or lies, nothing may be deleted.
describe("repeat invitation for an already-admitted address", () => {
  it("never deletes the existing identity when the pre-check is stale and completion fails on duplicate rows", async () => {
    silence();
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => ({ error: { message: 'duplicate key value violates unique constraint "user_roles_pkey"' } }),
      role: async () => ({ data: { user_id: "u" }, error: null }),
      registered: async () => ({ data: false, error: null }),
    });
    await repo.signup(input).catch(() => undefined);
    expect(calls.deleteUser).toBe(0);
    expect(calls.guardedDelete).toHaveLength(0);
  });

  it("refuses before calling Auth when the pre-check sees the existing identity", async () => {
    const { repo, calls } = harness({
      signUp: okSignUp(),
      complete: async () => ({ data: "x", error: null }),
      role: async () => ({ data: null, error: null }),
      registered: async () => ({ data: true, error: null }),
    });
    await expect(repo.signup(input)).rejects.toMatchObject({ code: "identity-exists" });
    expect(calls.signUp).toBe(0);
    expect(calls.deleteUser).toBe(0);
  });
});

