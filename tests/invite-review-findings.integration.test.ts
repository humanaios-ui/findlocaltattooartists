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

describeIf("review findings on postgres (reproduction then correction)", () => {
  const scratch = `flta_rev_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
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
      // Supabase grants EXECUTE on new public functions to the API roles by default. Model that, so a function the
      // migration forgets to revoke is executable here exactly as it would be on a real project.
      await setup.query(`alter default privileges in schema public grant execute on functions to anon, authenticated, service_role`);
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
    service((c) => c.query(`select public.complete_artist_signup($1,$2,$3,$4,600) as artist`, [uid(user), email, id, nonce]));
  const addUser = (n: number) => q(`insert into auth.users (id, email) values ($1, $2) on conflict do nothing`, [uid(n), `u${n}@example.com`]);


  const rowOf = async (n: number) => (await q(`select * from public.beta_invites where code_hash = $1`, [HASH(n)])).rows[0];
  const admitted = async (n: number) => (await q(`select 1 from public.user_roles where user_id = $1`, [uid(n)])).rowCount === 1;
  const backdate = (n: number, set: string) =>
    q(`update public.beta_invites set ${set} where code_hash = $1`, [HASH(n)]);

  describe("P0 complete_artist_signup validity", () => {
    it("rejects completion after the invitation expired following a valid claim", async () => {
      await create(600, "exp-after-claim@example.com", 50);
      const held = await claim(600, "exp-after-claim@example.com");
      await backdate(600, `created_at = now() - interval '2 days', expires_at = now() - interval '1 minute'`);
      await addUser(600);
      await expect(complete(600, "exp-after-claim@example.com", held.id, held.claim_nonce)).rejects.toThrow(/invite_unavailable/);
      expect(await admitted(600)).toBe(false);
      expect((await q(`select 1 from public.artists where user_id = $1`, [uid(600)])).rowCount).toBe(0);
    });

    it("rejects completion with an expired lease and no later claimant", async () => {
      await create(601, "lease@example.com", 50);
      const held = await claim(601, "lease@example.com");
      await backdate(601, `claimed_at = now() - interval '11 minutes'`);
      await addUser(601);
      await expect(complete(601, "lease@example.com", held.id, held.claim_nonce)).rejects.toThrow(/invite_unavailable/);
      expect(await admitted(601)).toBe(false);
    });

    it("rejects null claim credentials and a never-claimed invitation", async () => {
      await create(602, "never@example.com", 50);
      const inv = await rowOf(602);
      await addUser(602);
      await expect(complete(602, "never@example.com", inv.id, null)).rejects.toThrow(/invite_unavailable/);
      await expect(complete(602, "never@example.com", inv.id, uid(9999))).rejects.toThrow(/invite_unavailable/);
      expect(await admitted(602)).toBe(false);
    });

    it("rejects a wrong nonce on a live claim and a revoked claim, then admits the valid claimant", async () => {
      await create(603, "nonce@example.com", 50);
      const held = await claim(603, "nonce@example.com");
      await addUser(603);
      await expect(complete(603, "nonce@example.com", held.id, uid(9998))).rejects.toThrow(/invite_unavailable/);
      await expect(complete(603, "other@example.com", held.id, held.claim_nonce)).rejects.toThrow(/invite_unavailable/);
      expect((await complete(603, "nonce@example.com", held.id, held.claim_nonce)).rows[0].artist).toBeTruthy();
      // Same user retrying the same completed claim (response lost) is idempotent, not a second admission.
      const again = await complete(603, "nonce@example.com", held.id, held.claim_nonce);
      expect(again.rows[0].artist).toBeTruthy();
      expect((await q(`select 1 from public.artists where user_id = $1`, [uid(603)])).rowCount).toBe(1);
      await create(604, "rev@example.com", 50);
      const r = await claim(604, "rev@example.com");
      await service((c) => c.query(`select public.revoke_beta_invite($1)`, [r.id]));
      await addUser(604);
      await expect(complete(604, "rev@example.com", r.id, r.claim_nonce)).rejects.toThrow(/invite_unavailable/);
    });
  });

  describe("P0 revoked participant privileges", () => {
    const asIdentity = async (n: number, sql: string, params: unknown[] = []) => {
      const c = await pool.connect();
      try {
        await c.query("begin");
        await c.query(`select set_config('request.jwt.claim.sub', $1, true)`, [uid(n)]);
        await c.query("set local role authenticated");
        return await c.query(sql, params);
      } finally {
        await c.query("rollback");
        c.release();
      }
    };
    async function participant(user: number) {
      const email = `owner-${user}@example.com`;
      const slug = `rev-owner-${user}`;
      const token = `rev-token-${user}`;
      const imageId = uid(user + 1000);
      const storagePath = `${uid(user)}/${imageId}.webp`;
      await create(user, email, 50);
      const held = await claim(user, email);
      await addUser(user);
      const artistId = (await complete(user, email, held.id, held.claim_nonce)).rows[0].artist;
      const listingId = (await q(
        `insert into public.listings (artist_id, slug, display_name, city_slug, bio)
         values ($1,$2,'Owner','phoenix','b') returning id`, [artistId, slug]
      )).rows[0].id;
      await q(
        `insert into public.portfolio_images (id, listing_id, storage_path, alt_text, byte_size, rights_acknowledged_at)
         values ($1,$2,$3,'alt',100,now())`, [imageId, listingId, storagePath]
      );
      await q(`insert into storage.objects (bucket_id, name) values ('portfolio', $1)`, [storagePath]);
      await q(`insert into public.listing_styles (listing_id, style_slug) values ($1,'traditional')`, [listingId]);
      await q(
        `insert into public.booking_requests (listing_id, artist_id, guest_name, guest_email, guest_phone, preferred_city, notes, preferred_dates, age_acknowledged_at, manage_token)
         values ($1,$2,'G','g@example.com','5550100','phoenix','n','d',now(),$3)`,
        [listingId, artistId, token],
      );
      return { listingId, artistId, imageId, token, storagePath };
    }

    it("lets an authorized artist operate before revocation", async () => {
      const { listingId, imageId, token } = await participant(702);
      expect((await asIdentity(702, `select id from public.listings where id = $1`, [listingId])).rowCount).toBe(1);
      expect((await asIdentity(702, `update public.listings set bio = 'changed bio' where id = $1 returning id`, [listingId])).rowCount).toBe(1);
      expect((await asIdentity(702, `select * from public.listing_styles where listing_id = $1`, [listingId])).rowCount).toBe(1);
      expect((await asIdentity(702, `select id from public.portfolio_images where id = $1`, [imageId])).rowCount).toBe(1);
      expect((await asIdentity(702, `select id from public.booking_requests where manage_token = $1`, [token])).rowCount).toBe(1);
      expect((await asIdentity(702, `update public.booking_requests set status = 'confirmed' where manage_token = $1 returning id`, [token])).rowCount).toBe(1);
      expect((await asIdentity(702, `select id from public.artists where user_id = $1`, [uid(702)])).rowCount).toBe(1);
    });

    it("denies the same identity every protected artist operation after revocation, but keeps public reads", async () => {
      const { listingId, artistId, imageId, token, storagePath } = await participant(700);
      // A second, approved and published listing proves public reads survive for the revoked identity.
      await create(701, "pub@example.com", 50);
      const held = await claim(701, "pub@example.com");
      await addUser(701);
      const otherArtist = (await complete(701, "pub@example.com", held.id, held.claim_nonce)).rows[0].artist;
      await q(`insert into public.listings (artist_id, slug, display_name, city_slug, bio) values ($1,'rev-public','Public','phoenix','b')`, [otherArtist]);
      await q(`alter table public.listings disable trigger all`);
      await q(`update public.listings set published = true, moderation_status = 'approved' where slug = 'rev-public'`);
      await q(`alter table public.listings enable trigger all`);

      expect((await service((c) => c.query(`select public.revoke_artist_access($1) as r`, [uid(700)]))).rows[0].r).toBe(true);

      expect((await asIdentity(700, `select id from public.listings where id = $1`, [listingId])).rowCount).toBe(0);
      expect((await asIdentity(700, `update public.listings set bio = 'revoked edit attempt' where id = $1 returning id`, [listingId])).rowCount).toBe(0);
      await expect(
        asIdentity(700, `insert into public.listings (artist_id, slug, display_name, city_slug, bio) values ($1,'rev-second','Again','phoenix','b')`, [artistId]),
      ).rejects.toThrow(/row-level security|permission denied/);
      expect((await asIdentity(700, `select * from public.listing_styles where listing_id = $1`, [listingId])).rowCount).toBe(0);
      await expect(asIdentity(700, `insert into public.listing_styles (listing_id, style_slug) values ($1,'realism')`, [listingId])).rejects.toThrow(/row-level security|permission denied/);
      expect((await asIdentity(700, `select id from public.portfolio_images where id = $1`, [imageId])).rowCount).toBe(0);
      expect((await asIdentity(700, `select id from public.booking_requests where manage_token = $1`, [token])).rowCount).toBe(0);
      expect((await asIdentity(700, `update public.booking_requests set status = 'cancelled' where manage_token = $1 returning id`, [token])).rowCount).toBe(0);
      expect((await asIdentity(700, `select id from public.artists where user_id = $1`, [uid(700)])).rowCount).toBe(0);
      await expect(
        asIdentity(700, `insert into storage.objects (bucket_id, name) values ('portfolio', $1)`, [`${uid(700)}/${uid(7002)}.webp`]),
      ).rejects.toThrow(/row-level security|permission denied/);
      await expect(asIdentity(700, `delete from storage.objects where bucket_id = 'portfolio' and name = $1 returning id`, [storagePath])).resolves.toMatchObject({ rowCount: 0 });

      expect((await asIdentity(700, `select slug from public.listings where slug = 'rev-public'`)).rowCount).toBe(1);
      expect((await q(`select 1 from storage.objects where bucket_id = 'portfolio' and name = $1`, [storagePath])).rowCount).toBe(1);
      expect((await q(`select 1 from public.artists where user_id = $1`, [uid(700)])).rowCount).toBe(1);
      expect((await q(`select 1 from public.booking_requests where manage_token = $1`, [token])).rowCount).toBe(1);
    });
  });

  describe("P0 identity review (read-only; no cleanup function exists)", () => {
    const review = async () =>
      (await service((c) => c.query(`select * from public.auth_identity_review('1 hour')`))).rows as { user_id: string; classification: string }[];
    const age = (n: number, interval: string) => q(`update auth.users set created_at = now() - $2::interval where id = $1`, [uid(n), interval]);

    it("has no function that deletes Auth identities, and no API role can delete from auth.users (effective privileges)", async () => {
      expect((await q(`select to_regprocedure('public.delete_unadmitted_identity(uuid,interval,interval)') as f`)).rows[0].f).toBeNull();
      const roles = ["anon", "authenticated", "service_role"];
      for (const role of roles) {
        expect((await q(`select has_table_privilege($1,'auth.users','DELETE') as d, has_table_privilege($1,'auth.users','TRUNCATE') as t`, [role])).rows[0]).toEqual({ d: false, t: false });
      }
      // Every public function whose body touches auth.users: list who can execute it, counting inherited membership and default grants.
      const touching = (await q(
        `select p.proname, p.prosecdef,
                has_function_privilege('anon', p.oid, 'EXECUTE') as anon_x,
                has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_x,
                has_function_privilege('service_role', p.oid, 'EXECUTE') as svc_x,
                p.prosrc ~* 'delete\\s+from\\s+auth\\.' as deletes_auth
           from pg_proc p join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public' and p.prosrc ~* 'auth\\.users'
          order by 1`,
      )).rows as { proname: string; prosecdef: boolean; anon_x: boolean; auth_x: boolean; svc_x: boolean; deletes_auth: boolean }[];
      expect(touching.map((r) => r.proname)).toEqual(["auth_email_registered", "auth_identity_review"]);
      for (const r of touching) {
        expect([r.proname, r.anon_x, r.auth_x, r.deletes_auth]).toEqual([r.proname, false, false, false]);
      }
      // No security-definer function anywhere in public deletes from the auth schema.
      expect((await q(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.prosrc ~* 'delete\\s+from\\s+auth\\.'`)).rowCount).toBe(0);
      // auth.users also exposes no write privilege through default ACLs on the auth schema.
      expect((await q(`select 1 from pg_default_acl d join pg_namespace n on n.oid=d.defaclnamespace where n.nspname='auth'`)).rowCount).toBe(0);
      for (const role of ["anon", "authenticated"]) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          await c.query(`set local role ${role}`);
          await expect(c.query(`select public.auth_email_registered('x@example.com')`)).rejects.toThrow(/permission denied/);
        } finally {
          await c.query("rollback");
          c.release();
        }
      }
      await addUser(799);
      await q(`update auth.users set email = 'Known@Example.com' where id = $1`, [uid(799)]);
      const exists = async (email: string) => (await service((c) => c.query(`select public.auth_email_registered($1) as r`, [email]))).rows[0].r;
      expect(await exists("known@example.com")).toBe(true);
      expect(await exists("nobody@example.com")).toBe(false);
    });

    it("classifies unadmitted, in-progress, revoked-retained and omits active participants", async () => {
      await addUser(800); await age(800, "3 hours");
      await addUser(801);
      await create(802, "ret@example.com", 50);
      const held = await claim(802, "ret@example.com");
      await addUser(802); await age(802, "3 hours");
      await complete(802, "ret@example.com", held.id, held.claim_nonce);
      await create(803, "act@example.com", 50);
      const h2 = await claim(803, "act@example.com");
      await addUser(803);
      await complete(803, "act@example.com", h2.id, h2.claim_nonce);
      await service((c) => c.query(`select public.revoke_artist_access($1)`, [uid(802)]));
      const rows = Object.fromEntries((await review()).map((r) => [r.user_id, r.classification]));
      expect(rows[uid(800)]).toBe("unadmitted");
      expect(rows[uid(801)]).toBe("signup_in_progress");
      expect(rows[uid(802)]).toBe("revoked_retained");
      expect(rows[uid(803)]).toBeUndefined();
    });

  });

  describe("authorized participant data removal (inventory on Postgres)", () => {
    const anonymize = async (id: string) => (await service((c) => c.query(`select public.anonymize_beta_invite($1) as r`, [id]))).rows[0].r as string;

    it("deleting the Auth user cascades artist, listing, images and booking requests, but NOT the invitation email/note or storage objects", async () => {
      await service((c) => c.query(`select * from public.create_beta_invite($1,'rm@example.com','shop_representative_artist','phoenix','Works at Example Ink',$2,null,50)`, [HASH(950), future()]));
      const held = await claim(950, "rm@example.com");
      await addUser(950);
      const artistId = (await complete(950, "rm@example.com", held.id, held.claim_nonce)).rows[0].artist;
      const listingId = (await q(`insert into public.listings (artist_id, slug, display_name, city_slug, bio) values ($1,'rm-slug','Rm','phoenix','b') returning id`, [artistId])).rows[0].id;
      await q(`insert into storage.objects (bucket_id, name) values ('portfolio', $1)`, [`${uid(950)}/${uid(9501)}.webp`]);
      await q(`insert into public.portfolio_images (id, listing_id, storage_path, alt_text, byte_size, rights_acknowledged_at) values ($1,$2,$3,'a',10,now())`, [uid(9501), listingId, `${uid(950)}/${uid(9501)}.webp`]);
      await q(`insert into public.booking_requests (listing_id, artist_id, guest_name, guest_email, guest_phone, preferred_city, notes, preferred_dates, age_acknowledged_at, manage_token)
               values ($1,$2,'Guest','guest@example.com','5550100','phoenix','n','d',now(),'rm-token')`, [listingId, artistId]);
      await q(`insert into public.reports (listing_id, listing_slug, artist_name, reporter_email, reason) values ($1,'rm-slug','Rm','rep@example.com','r')`, [listingId]);
      const invite = held.id as string;

      // Refused while the participant exists.
      expect(await anonymize(invite)).toBe("participant_still_exists");

      await q(`delete from auth.users where id = $1`, [uid(950)]);
      const left = async (sql: string) => (await q(sql, [uid(950)])).rowCount;
      expect(await left(`select 1 from public.user_roles where user_id = $1`)).toBe(0);
      expect(await left(`select 1 from public.artists where user_id = $1`)).toBe(0);
      expect((await q(`select 1 from public.listings where slug='rm-slug'`)).rowCount).toBe(0);
      expect((await q(`select 1 from public.portfolio_images where storage_path like $1`, [`${uid(950)}/%`])).rowCount).toBe(0);
      expect((await q(`select 1 from public.booking_requests where manage_token='rm-token'`)).rowCount).toBe(0); // guest's request is removed too
      expect((await q(`select 1 from public.reports where listing_slug='rm-slug'`)).rowCount).toBe(0);
      // What the cascade does NOT remove:
      expect((await q(`select 1 from storage.objects where name like $1`, [`${uid(950)}/%`])).rowCount).toBe(1);
      const row = (await q(`select email, affiliation_note, redeemed_by, redeemed_at from public.beta_invites where id = $1`, [invite])).rows[0];
      expect(row).toMatchObject({ email: "rm@example.com", affiliation_note: "Works at Example Ink", redeemed_by: null });

      expect(await anonymize(invite)).toBe("anonymized");
      const after = (await q(`select email, affiliation_note, redeemed_at, consent_recorded_at, city_slug, anonymized_at from public.beta_invites where id = $1`, [invite])).rows[0];
      expect(after.email).toBe(`removed-${invite}@invalid`);
      expect(after.affiliation_note).toBe("");
      expect(after.redeemed_at).not.toBeNull();
      expect(after.consent_recorded_at).not.toBeNull();
      expect(after.anonymized_at).not.toBeNull();
      expect(await anonymize(invite)).toBe("already_anonymized");
      expect(await anonymize(uid(1))).toBe("not_found");
    });

    it("refuses to anonymize an open invitation, anonymizes a revoked one, and is not callable by API roles", async () => {
      const id = (await create(951, "open@example.com", 50)).rows[0].id as string;
      expect(await anonymize(id)).toBe("invitation_still_open");
      await service((c) => c.query(`select public.revoke_beta_invite($1)`, [id]));
      expect(await anonymize(id)).toBe("anonymized");
      for (const role of ["anon", "authenticated"]) {
        const c = await pool.connect();
        try {
          await c.query("begin");
          await c.query(`set local role ${role}`);
          await expect(c.query(`select public.anonymize_beta_invite($1)`, [id])).rejects.toThrow(/permission denied/);
        } finally {
          await c.query("rollback");
          c.release();
        }
      }
    });
  });
});
