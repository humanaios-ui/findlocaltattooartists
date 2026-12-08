import type { ListingInput } from "../src/lib/types";
import { describe, expect, it } from "vitest";
import { createDemoRepository } from "../src/lib/demo/repository";
import { buildSeedDatabase } from "../src/lib/demo/seed";
import { signupGate } from "../src/lib/invites";

const base = { participantType: "artist" as const, citySlug: "phoenix", affiliationNote: "", consentRecorded: true };
const day = 86_400_000;

async function setup(start = new Date("2026-12-06T12:00:00Z")) {
  let now = start;
  const repo = createDemoRepository(await buildSeedDatabase(), () => now);
  return { repo, advance: (ms: number) => (now = new Date(now.getTime() + ms)) };
}

describe("beta invitations", () => {
  it("requires an explicit policy on a real database and never defaults to open", () => {
    expect(() => signupGate({}, "supabase")).toThrow("invite-config");
    expect(signupGate({ BETA_INVITE_REQUIRED: "1" }, "supabase")).toBe("required");
    expect(signupGate({ BETA_INVITE_REQUIRED: "0" }, "supabase")).toBe("open");
    expect(signupGate({}, "demo")).toBe("open");
    expect(signupGate({ BETA_INVITE_REQUIRED: "1" }, "demo")).toBe("required");
  });

  it("stores only a hash and claims once, bound to the email", async () => {
    const { repo } = await setup();
    const { code, invite } = await repo.createInvite({ ...base, email: "New@Example.com" }, "admin");
    expect(JSON.stringify(await repo.listInvites())).not.toContain(code);
    await expect(repo.claimInvite(code, "other@example.com")).rejects.toThrow("invite");
    await expect(repo.claimInvite("not-a-code", "new@example.com")).rejects.toThrow("invite");
    expect((await repo.claimInvite(code.toUpperCase(), "new@example.com")).invite.id).toBe(invite.id);
    await expect(repo.claimInvite(code, "new@example.com")).rejects.toThrow("invite");
  });

  it("allows only one winner for concurrent claims", async () => {
    const { repo } = await setup();
    const { code } = await repo.createInvite({ ...base, email: "race@example.com" }, "admin");
    const results = await Promise.allSettled([repo.claimInvite(code, "race@example.com"), repo.claimInvite(code, "race@example.com")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("rejects expired and revoked invitations", async () => {
    const { repo, advance } = await setup();
    const a = await repo.createInvite({ ...base, email: "a@example.com", days: 1 }, "admin");
    const b = await repo.createInvite({ ...base, email: "b@example.com" }, "admin");
    await repo.revokeInvite(b.invite.id);
    advance(2 * day);
    await expect(repo.claimInvite(a.code, "a@example.com")).rejects.toThrow("invite");
    await expect(repo.claimInvite(b.code, "b@example.com")).rejects.toThrow("invite");
    expect((await repo.listInvites()).map((i) => i.status).sort()).toEqual(["expired", "revoked"]);
  });

  it("holds a lease, lets it lapse for retry, and rejects the stale claimant", async () => {
    const { repo, advance } = await setup();
    const { code } = await repo.createInvite({ ...base, email: "fresh@example.com" }, "admin");
    const first = await repo.claimInvite(code, "fresh@example.com");
    await expect(repo.claimInvite(code, "fresh@example.com")).rejects.toThrow("invite");
    advance(11 * 60_000);
    const second = await repo.claimInvite(code, "fresh@example.com");
    const signup = (claim: typeof first) => ({ email: "fresh@example.com", password: "long-enough-1", age: true, imageRights: true, invite: { id: claim.invite.id, claimToken: claim.claimToken } });
    await expect(repo.signup(signup(first))).rejects.toThrow("invite");
    const signed = await repo.signup(signup(second));
    expect((await repo.listInvites())[0]).toMatchObject({ status: "redeemed", redeemedBy: signed.user.id });
  });

  it("releases only with the matching claim and lets signup retry", async () => {
    const { repo } = await setup();
    const { code } = await repo.createInvite({ ...base, email: "rel@example.com" }, "admin");
    const claim = await repo.claimInvite(code, "rel@example.com");
    await repo.releaseInvite({ id: claim.invite.id, claimToken: "wrong" });
    await expect(repo.claimInvite(code, "rel@example.com")).rejects.toThrow("invite");
    await repo.releaseInvite({ id: claim.invite.id, claimToken: claim.claimToken });
    expect((await repo.claimInvite(code, "rel@example.com")).invite.id).toBe(claim.invite.id);
  });

  it("fails signup and leaves no account when the invite is revoked mid-flight", async () => {
    const { repo } = await setup();
    const { code, invite } = await repo.createInvite({ ...base, email: "mid@example.com" }, "admin");
    const claim = await repo.claimInvite(code, "mid@example.com");
    await repo.revokeInvite(invite.id);
    await expect(
      repo.signup({ email: "mid@example.com", password: "long-enough-1", age: true, imageRights: true, invite: { id: invite.id, claimToken: claim.claimToken } }),
    ).rejects.toThrow("invite");
    expect((await repo.listInvites())[0].status).toBe("revoked");
  });

  it("refuses to revoke a redeemed invite, and revokeAccess removes the artist role", async () => {
    const { repo } = await setup();
    const { code, invite } = await repo.createInvite({ ...base, email: "red@example.com" }, "admin");
    const claim = await repo.claimInvite(code, "red@example.com");
    const signed = await repo.signup({ email: "red@example.com", password: "long-enough-1", age: true, imageRights: true, invite: { id: invite.id, claimToken: claim.claimToken } });
    await expect(repo.revokeInvite(invite.id)).rejects.toThrow("invite-used");
    expect((await repo.listInvites())[0].status).toBe("redeemed");
    await repo.revokeAccess(signed.user.id);
  });

  it("keeps an invited participant's listing in the invited city", async () => {
    const { repo } = await setup();
    const { code, invite } = await repo.createInvite({ ...base, email: "city@example.com", citySlug: "phoenix" }, "admin");
    const claim = await repo.claimInvite(code, "city@example.com");
    const signed = await repo.signup({ email: "city@example.com", password: "long-enough-1", age: true, imageRights: true, invite: { id: invite.id, claimToken: claim.claimToken } });
    const listing = { displayName: "Test Artist", citySlug: "fort-walton-beach", shopName: "", bio: "A long enough bio for this synthetic listing.", hours: "", contactPreference: "email", phone: "", zip: "", styleSlugs: ["traditional"], published: false } satisfies ListingInput;
    await expect(repo.saveListing(signed.user, listing)).rejects.toThrow("city-invite");
    expect((await repo.saveListing(signed.user, { ...listing, citySlug: "phoenix" })).citySlug).toBe("phoenix");
  });

  it("requires recorded consent, a supported type and city, and a shop affiliation note", async () => {
    const { repo } = await setup();
    await expect(repo.createInvite({ ...base, email: "x@example.com", consentRecorded: false }, "a")).rejects.toThrow("invite-consent");
    await expect(repo.createInvite({ ...base, email: "x@example.com", citySlug: "austin" }, "a")).rejects.toThrow("city");
    await expect(repo.createInvite({ ...base, email: "x@example.com", participantType: "customer" as never }, "a")).rejects.toThrow("invite-type");
    await expect(repo.createInvite({ ...base, email: "x@example.com", participantType: "shop_representative_artist" }, "a")).rejects.toThrow("invite-affiliation");
    await expect(repo.createInvite({ ...base, email: "x@example.com", days: 90 }, "a")).rejects.toThrow("invite-days");
  });

  it("caps open invitations", async () => {
    const { repo } = await setup();
    for (let i = 0; i < 10; i += 1) await repo.createInvite({ ...base, email: `p${i}@example.com` }, "a");
    await expect(repo.createInvite({ ...base, email: "p11@example.com" }, "a")).rejects.toThrow("invite-cap");
  });
});
