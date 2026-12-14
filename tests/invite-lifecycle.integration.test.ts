import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import pg from "pg";

// Exercises the real invitation lifecycle functions on Postgres, with separate
// connections for concurrency. Skipped unless DATABASE_URL points at a server
// where this suite may create and drop its own scratch database.
const databaseUrl = process.env.DATABASE_URL;
const describeIf = databaseUrl ? describe : describe.skip;

const HASH = (n: number) => String(n).padStart(64, "0");
const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const future = () => new Date(Date.now() + 86_400_000).toISOString();

describeIf("beta invitation lifecycle on postgres", () => {
  const scratch = `flta_inv_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  let admin: pg.Client;
  let pool: pg.Pool;
  let scratchUrl = "";

  beforeAll(async () => {
    admin = new pg.Client({ connectionString: databaseUrl });
    await admin.connect();
    await admin.query(`create database ${scratch}`);
    const url = new URL(databaseUrl as string);
    url.pathname = `/${scratch}`;
    scratchUrl = url.toString();
    pool = new pg.Pool({ connectionString: scratchUrl, max: 12 });
    pool.on("error", () => {});
    const setup = await pool.connect();
    try {
      await setup.query(readFileSync("supabase/tests/stubs.sql", "utf8"));
      for (const name of readdirSync("supabase/migrations").filter((n) => n.endsWith(".sql")).sort()) {
        await setup.query(readFileSync(`supabase/migrations/${name}`, "utf8"));
      }
    } finally {
      setup.release();
    }
  });

  afterAll(async () => {
    await pool?.end();
    await admin?.query(`drop database if exists ${scratch} with (force)`);
    await admin?.end();
  });

  const q = (sql: string, params: unknown[] = []) => pool.query(sql, params);
  async function service<T>(run: (c: pg.PoolClient) => Promise<T>): Promise<T> {
    const c = await pool.connect();
    try {
      await c.query("begin");
      await c.query("set local role service_role");
      const out = await run(c);
      await c.query("commit");
      return out;
    } catch (error) {
      await c.query("rollback");
      throw error;
    } finally {
      c.release();
    }
  }
  const create = (n: number, email: string, cap = 10, city = "phoenix") =>
    service((c) =>
      c.query(`select * from public.create_beta_invite($1,$2,'artist',$3,'',$4,null,$5)`, [HASH(n), email, city, future(), cap]),
    );
  const claim = async (n: number, email: string, lease = 600) =>
    (await service((c) => c.query(`select * from public.claim_beta_invite($1,$2,$3)`, [HASH(n), email, lease]))).rows[0];
  const complete = (user: number, email: string, id: string | null, nonce: string | null) =>
    service((c) => c.query(`select public.complete_artist_signup($1,$2,$3,$4) as artist`, [uid(user), email, id, nonce]));
  const addUser = (n: number) => q(`insert into auth.users (id, email) values ($1, $2) on conflict do nothing`, [uid(n), `u${n}@example.com`]);

  it("never exceeds the cap or duplicates an open email under concurrent creation", async () => {
    const results = await Promise.allSettled(Array.from({ length: 8 }, (_, i) => create(100 + i, `cap${i}@example.com`, 3)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
    for (const r of results.filter((r) => r.status === "rejected")) expect(String((r as PromiseRejectedResult).reason)).toMatch(/invite_cap/);
    const same = await Promise.allSettled(Array.from({ length: 4 }, (_, i) => create(200 + i, "same@example.com", 50)));
    expect(same.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  });

  it("lets exactly one concurrent claimant win, and only for the invited email", async () => {
    await create(300, "claim@example.com", 50);
    expect((await claim(300, "someone@example.com")).id).toBeNull();
    const rows = await Promise.all(Array.from({ length: 6 }, () => claim(300, "CLAIM@example.com")));
    expect(rows.filter((r) => r.id)).toHaveLength(1);
  });

  it("completes role, artist row and redemption atomically and rejects replay", async () => {
    await create(310, "ok@example.com", 50, "fort-walton-beach");
    const held = await claim(310, "ok@example.com");
    await addUser(310);
    const done = await complete(310, "ok@example.com", held.id, held.claim_nonce);
    expect(done.rows[0].artist).toBeTruthy();
    const artist = await q(`select invited_city_slug from public.artists where user_id = $1`, [uid(310)]);
    expect(artist.rows[0].invited_city_slug).toBe("fort-walton-beach");
    expect((await q(`select role from public.user_roles where user_id = $1`, [uid(310)])).rows).toEqual([{ role: "artist" }]);
    const invite = await q(`select redeemed_by from public.beta_invites where id = $1`, [held.id]);
    expect(invite.rows[0].redeemed_by).toBe(uid(310));
    await addUser(311);
    await expect(complete(311, "ok@example.com", held.id, held.claim_nonce)).rejects.toThrow(/invite_unavailable/);
    expect((await q(`select 1 from public.artists where user_id = $1`, [uid(311)])).rowCount).toBe(0);
  });

  it("fails completion and leaves no partial records when revoked during account creation", async () => {
    await create(320, "revoked@example.com", 50);
    const held = await claim(320, "revoked@example.com");
    const revoked = await service((c) => c.query(`select public.revoke_beta_invite($1) as r`, [held.id]));
    expect(revoked.rows[0].r).toBe("revoked");
    await addUser(320);
    await expect(complete(320, "revoked@example.com", held.id, held.claim_nonce)).rejects.toThrow(/invite_unavailable/);
    expect((await q(`select 1 from public.user_roles where user_id = $1`, [uid(320)])).rowCount).toBe(0);
    expect((await q(`select 1 from public.artists where user_id = $1`, [uid(320)])).rowCount).toBe(0);
    expect((await claim(320, "revoked@example.com")).id).toBeNull();
  });

  it("serializes a revoke racing a completion: exactly one outcome, never both", async () => {
    await create(330, "race@example.com", 50);
    const held = await claim(330, "race@example.com");
    await addUser(330);
    const [completion, revocation] = await Promise.allSettled([
      complete(330, "race@example.com", held.id, held.claim_nonce),
      service((c) => c.query(`select public.revoke_beta_invite($1) as r`, [held.id])),
    ]);
    const inv = (await q(`select revoked_at, redeemed_at from public.beta_invites where id = $1`, [held.id])).rows[0];
    const roles = (await q(`select 1 from public.user_roles where user_id = $1`, [uid(330)])).rowCount;
    if (completion.status === "fulfilled") {
      expect(inv.redeemed_at).not.toBeNull();
      expect(inv.revoked_at).toBeNull();
      expect(roles).toBe(1);
      expect((revocation as PromiseFulfilledResult<pg.QueryResult>).value.rows[0].r).toBe("already_redeemed");
    } else {
      expect(inv.revoked_at).not.toBeNull();
      expect(inv.redeemed_at).toBeNull();
      expect(roles).toBe(0);
    }
  });

  it("lets an interrupted signup retry after the lease lapses and invalidates the stale claimant", async () => {
    await create(340, "retry@example.com", 50);
    const first = await claim(340, "retry@example.com");
    expect((await claim(340, "retry@example.com")).id).toBeNull();
    await q(`update public.beta_invites set claimed_at = now() - interval '11 minutes' where id = $1`, [first.id]);
    const second = await claim(340, "retry@example.com");
    expect(second.claim_nonce).not.toBe(first.claim_nonce);
    await addUser(340);
    await expect(complete(340, "retry@example.com", first.id, first.claim_nonce)).rejects.toThrow(/invite_unavailable/);
    expect((await complete(340, "retry@example.com", second.id, second.claim_nonce)).rows[0].artist).toBeTruthy();
  });

  it("releases only with the right nonce and rolls back fully if a later step conflicts", async () => {
    await create(350, "rel@example.com", 50);
    const held = await claim(350, "rel@example.com");
    const wrong = await service((c) => c.query(`select public.release_beta_invite($1,$2) as r`, [held.id, uid(999)]));
    expect(wrong.rows[0].r).toBe(false);
    await addUser(350);
    await q(`insert into public.artists (user_id, email, age_acknowledged_at, image_rights_acknowledged_at)
      values ($1, 'rel@example.com', now(), now())`, [uid(350)]);
    await expect(complete(350, "rel@example.com", held.id, held.claim_nonce)).rejects.toThrow(/artists_user_id_key/);
    const after = (await q(`select redeemed_at, claim_nonce from public.beta_invites where id = $1`, [held.id])).rows[0];
    expect(after.redeemed_at).toBeNull();
    expect(after.claim_nonce).toBe(held.claim_nonce);
    expect((await q(`select 1 from public.artists where user_id = $1`, [uid(350)])).rowCount).toBe(1);
    expect((await q(`select 1 from public.user_roles where user_id = $1`, [uid(350)])).rowCount).toBe(0);
    const right = await service((c) => c.query(`select public.release_beta_invite($1,$2) as r`, [held.id, held.claim_nonce]));
    expect(right.rows[0].r).toBe(true);
    expect((await claim(350, "rel@example.com")).id).toBe(held.id);
  });

  it("refuses expired invitations and distinguishes revoking an unused invite from a redeemed one", async () => {
    await create(360, "old@example.com", 50);
    await q(`update public.beta_invites set expires_at = now() + interval '1 second', created_at = now() - interval '1 day' where code_hash = $1`, [HASH(360)]);
    await q(`select pg_sleep(1.2)`);
    expect((await claim(360, "old@example.com")).id).toBeNull();
    await create(361, "already-used@example.com", 50);
    const done = await claim(361, "already-used@example.com");
    await addUser(361);
    await complete(361, "already-used@example.com", done.id, done.claim_nonce);
    const r = await service((c) => c.query(`select public.revoke_beta_invite($1) as r`, [done.id]));
    expect(r.rows[0].r).toBe("already_redeemed");
  });

  it("keeps a direct Supabase Auth identity from creating FLTA records or calling lifecycle functions", async () => {
    await addUser(400);
    const asIdentity = async (sql: string) => {
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid(400)]);
        await c.query("set local role authenticated");
        return await c.query(sql);
      } finally {
        await c.query("rollback");
        c.release();
      }
    };
    await expect(asIdentity(`insert into public.artists (user_id, email, age_acknowledged_at, image_rights_acknowledged_at) values ('${uid(400)}','u400@example.com',now(),now())`)).rejects.toThrow(/permission denied/);
    await expect(asIdentity(`insert into public.user_roles (user_id, role) values ('${uid(400)}','artist')`)).rejects.toThrow(/permission denied|row-level security/);
    await expect(asIdentity(`select * from public.beta_invites`)).rejects.toThrow(/permission denied/);
    await expect(asIdentity(`select public.revoke_artist_access('${uid(310)}')`)).rejects.toThrow(/permission denied/);
    await expect(asIdentity(`select * from public.claim_beta_invite('${HASH(1)}','a@b.co',600)`)).rejects.toThrow(/permission denied/);
    expect((await asIdentity(`select * from public.artists`)).rowCount).toBe(0);
  });

  it("keeps a participant's listing inside the invited city, with an administrator exception", async () => {
    await create(410, "city@example.com", 50, "phoenix");
    const held = await claim(410, "city@example.com");
    await addUser(410);
    const artistId = (await complete(410, "city@example.com", held.id, held.claim_nonce)).rows[0].artist as string;
    const asActor = async (user: number, sql: string, params: unknown[] = []) => {
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid(user)]);
        await c.query("set local role authenticated");
        return await c.query(sql, params);
      } finally {
        await c.query("rollback");
        c.release();
      }
    };
    const insert = (city: string) =>
      asActor(410, `insert into public.listings (artist_id, slug, display_name, city_slug, bio) values ($1, 'slug-${city}', 'Name', $2, 'b')`, [artistId, city]);
    await expect(insert("fort-walton-beach")).rejects.toThrow(/city not permitted/);
    expect((await insert("phoenix")).rowCount).toBe(1);
    await addUser(411);
    await q(`insert into public.user_roles (user_id, role) values ($1, 'admin')`, [uid(411)]);
    await q(`insert into public.listings (artist_id, slug, display_name, city_slug, bio)
      values ($1,'admin-city-test','Name','phoenix','b')`, [artistId]);
    const override = await asActor(411, `update public.listings set city_slug = 'fort-walton-beach'
      where artist_id = $1 returning city_slug`, [artistId]);
    expect(override.rows[0]?.city_slug).toBe("fort-walton-beach");
  });

  it("revokes participant access and hides the listing without deleting data, idempotently", async () => {
    await create(420, "revoke@example.com", 50, "fort-walton-beach");
    const held = await claim(420, "revoke@example.com");
    await addUser(420);
    const artistId = (await complete(420, "revoke@example.com", held.id, held.claim_nonce)).rows[0].artist;
    await q(`insert into public.listings (artist_id, slug, display_name, city_slug, bio) values ($1,'ok-listing','Ok','fort-walton-beach','b')`, [artistId]);
    await q(`alter table public.listings disable trigger all`);
    await q(`update public.listings set published = true, moderation_status = 'approved' where slug = 'ok-listing'`);
    await q(`alter table public.listings enable trigger all`);
    const first = await service((c) => c.query(`select public.revoke_artist_access($1) as r`, [uid(420)]));
    expect(first.rows[0].r).toBe(true);
    const listing = (await q(`select published, moderation_status from public.listings where slug = 'ok-listing'`)).rows[0];
    expect(listing).toEqual({ published: false, moderation_status: "hidden" });
    expect((await q(`select 1 from public.artists where user_id = $1`, [uid(420)])).rowCount).toBe(1);
    const again = await service((c) => c.query(`select public.revoke_artist_access($1) as r`, [uid(420)]));
    expect(again.rows[0].r).toBe(false);
  });

  // The former unlinked_auth_identities() listed every role-less identity, including revoked participants
  // whose records are retained. It is replaced by auth_identity_review(); see invite-review-findings tests.
});
