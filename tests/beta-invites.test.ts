import { describe, expect, it } from "vitest";
import { createDemoRepository } from "../src/lib/demo/repository";
import { buildSeedDatabase } from "../src/lib/demo/seed";
import { inviteRequired } from "../src/lib/invites";

const base = { participantType: "artist" as const, citySlug: "phoenix", affiliationNote: "", consentRecorded: true };
const day = 86_400_000;

async function setup(start = new Date("2026-12-06T12:00:00Z")) {
  let now = start;
  const repo = createDemoRepository(await buildSeedDatabase(), () => now);
  return { repo, advance: (ms: number) => (now = new Date(now.getTime() + ms)) };
}

describe("beta invitations", () => {
  it("is required on a real database by default and can be set explicitly", () => {
    expect(inviteRequired({}, "supabase")).toBe(true);
    expect(inviteRequired({ BETA_INVITE_REQUIRED: "0" }, "supabase")).toBe(false);
    expect(inviteRequired({}, "demo")).toBe(false);
    expect(inviteRequired({ BETA_INVITE_REQUIRED: "1" }, "demo")).toBe(true);
  });

  it("stores only a hash and claims once, bound to the email", async () => {
    const { repo } = await setup();
    const { code, invite } = await repo.createInvite({ ...base, email: "New@Example.com" }, "admin");
    expect(JSON.stringify(await repo.listInvites())).not.toContain(code);
    await expect(repo.claimInvite(code, "other@example.com")).rejects.toThrow("invite");
    await expect(repo.claimInvite("not-a-code", "new@example.com")).rejects.toThrow("invite");
    expect((await repo.claimInvite(code.toUpperCase(), "new@example.com")).id).toBe(invite.id);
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

  it("releases a claim when signup fails and links the user when it succeeds", async () => {
    const { repo } = await setup();
    const { code } = await repo.createInvite({ ...base, email: "fresh@example.com" }, "admin");
    const claim = await repo.claimInvite(code, "fresh@example.com");
    await repo.releaseInvite(claim.id);
    const again = await repo.claimInvite(code, "fresh@example.com");
    const signed = await repo.signup({ email: "fresh@example.com", password: "long-enough-1", age: true, imageRights: true, inviteId: again.id });
    expect((await repo.listInvites())[0]).toMatchObject({ status: "redeemed", redeemedBy: signed.user.id });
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
