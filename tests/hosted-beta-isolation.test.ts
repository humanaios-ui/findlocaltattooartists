import { readFileSync, readdirSync } from 'node:fs';
import pg from 'pg';
import { expect, it, vi } from 'vitest';
import { GET } from '../src/pages/api/staging/images/[id]';
import { betaDatabaseConfig, hostedMarketplace } from '../staging/s1-e3/hosted-runtime';

const fixture = vi.hoisted(() => ({
  adminUrl: process.env.FLTA_R2_TEST_DATABASE_URL,
  download: vi.fn(),
  userLookup: vi.fn(),
}));
vi.mock('pg', async (importOriginal) => {
  const { default: real } = await importOriginal<typeof import('pg')>();
  return { default: { Client: class extends real.Client {
    constructor(options: pg.ClientConfig) {
      if (!options.host?.endsWith('.pooler.supabase.com')) {
        super(options);
      } else {
        const local = new URL(fixture.adminUrl!);
        local.username = options.user!.split('.')[0];
        local.password = '';
        super({ connectionString: local.toString() });
      }
    }
  } } };
});
vi.mock('../src/lib/supabase', () => ({
  createSupabase: (_url: string, key: string, token?: string) => ({
    storage: { from: (bucket: string) => {
      expect(key).toBe('fixture-service-key');
      expect(bucket).toBe('portfolio');
      return { download: fixture.download };
    } },
    from: (table: string) => ({
      select: () => ({ eq: (_column: string, value: string) => ({
        single: async () => {
          expect(table).toBe('artists');
          expect(key).toBe('fixture-service-key');
          return { data: { email: 'artist@example.invalid' } };
        },
        neq: () => ({ maybeSingle: () => fixture.userLookup(value, token) }),
      }) }),
    }),
  }),
}));

const mode = { mode: 'supabase', url: 'https://fixture.supabase.co', anonKey: 'fixture-anon-key', serviceRoleKey: 'fixture-service-key' } as const;
const env = {
  FLTA_BETA_CATALOGUE_DB_URL: 'postgres://flta_beta_catalogue_login.fixture:fixture@aws-0-example.pooler.supabase.com:5432/postgres',
  FLTA_BETA_BOOKING_DB_URL: 'postgres://flta_beta_booking_login.fixture:fixture@aws-0-example.pooler.supabase.com:5432/postgres',
  FLTA_BETA_ACCESS_ISSUER: 'https://test.cloudflareaccess.com',
  FLTA_BETA_ACCESS_AUD: 'fixture',
  FLTA_BETA_ACCESS_EMAILS: '["one@example.invalid","two@example.invalid"]',
};
const origin = 'https://beta.findlocaltattooartists.com';
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

it('requires TLS and makes each database credential specific to one role and beta project', () => {
  const raw = env.FLTA_BETA_CATALOGUE_DB_URL;
  const config = (url?: string) => betaDatabaseConfig(url, 'flta_beta_catalogue', mode.url);
  expect(config(raw).ssl).toMatchObject({ rejectUnauthorized: true });
  for (const wrong of [undefined, env.FLTA_BETA_BOOKING_DB_URL, raw.replace('login.fixture', 'login.other'),
    raw.replace(':5432', ':6543'), raw + '?sslmode=disable', raw.replace('pooler.supabase.com', 'fixture.invalid')]) {
    expect(() => config(wrong)).toThrow();
  }
});

it.skipIf(!fixture.adminUrl)('isolates hosted catalogue, managed-image responses, ownership and booking on real PostgreSQL', async () => {
  const db = new pg.Client({ connectionString: fixture.adminUrl });
  await db.connect();
  async function asRole(role: string, statement: string, user = '') {
    await db.query('begin');
    try {
      await db.query(`set local role ${role}`);
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [user]);
      return (await db.query(statement)).rows;
    } finally {
      await db.query('rollback');
    }
  }

  try {
    await db.query(readFileSync('supabase/tests/stubs.sql', 'utf8'));
    const migrations = readdirSync('supabase/migrations').filter(name => name.endsWith('.sql')).sort();
    for (const file of [...migrations.map(name => `supabase/migrations/${name}`),
      'staging/s1-e1/isolation.sql', 'staging/s1-e2/overlay.sql', 'staging/s1-e3/hosted-overlay.sql']) {
      await db.query(readFileSync(file, 'utf8'));
    }
    await db.query(`
      insert into auth.users(id,email) values ('${id(1)}','artist@example.invalid'), ('${id(2)}','second@example.invalid'), ('${id(3)}','admin@example.invalid');
      insert into public.user_roles values ('${id(1)}','artist'), ('${id(2)}','artist'), ('${id(3)}','admin');
      insert into public.artists(id,user_id,email,age_acknowledged_at,image_rights_acknowledged_at)
        values ('${id(11)}','${id(1)}','artist@example.invalid',now(),now()), ('${id(12)}','${id(2)}','second@example.invalid',now(),now());
      select set_config('request.jwt.claim.sub','${id(3)}',false);
      insert into public.listings(id,artist_id,slug,display_name,city_slug,published,moderation_status,phone)
        values ('${id(21)}','${id(11)}','fixture-1','Fixture One','phoenix',true,'approved','private-marker'),
               ('${id(22)}','${id(12)}','fixture-2','Fixture Two','phoenix',true,'hidden',null);
      insert into public.portfolio_images(id,listing_id,storage_path,alt_text,byte_size,rights_acknowledged_at)
        values ('${id(101)}','${id(21)}','${id(1)}/${id(101)}.webp','Approved fixture',100,now()),
               ('${id(102)}','${id(21)}','${id(1)}/${id(102)}.webp','Pending fixture',100,now());
      update public.portfolio_images set moderation_status='approved' where id='${id(101)}';
      insert into storage.objects(bucket_id,name) values ('portfolio','${id(1)}/${id(101)}.webp');
      create policy fixture_unrelated_grant on storage.objects for select to anon, authenticated using (true);
    `);

    for (const table of ['listings', 'listing_styles', 'portfolio_images', 'booking_requests']) {
      await expect(asRole('anon', `select * from public.${table}`)).rejects.toThrow(/permission denied/);
    }
    expect(await asRole('authenticated', 'select id from public.portfolio_images', id(2))).toEqual([]);
    expect(await asRole('authenticated', 'select name from storage.objects', id(1))).toEqual([]);
    expect(await asRole('anon', 'select name from storage.objects')).toEqual([]);
    await expect(asRole('flta_beta_catalogue', 'select phone from public.listings')).rejects.toThrow(/permission denied/);
    await expect(asRole('flta_beta_booking', 'select * from public.booking_requests')).rejects.toThrow(/permission denied/);

    const key = await crypto.subtle.generateKey(
      { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
      true, ['sign', 'verify'],
    );
    const jwk = { ...(await crypto.subtle.exportKey('jwk', key.publicKey)), kid: 'fixture' };
    const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${encode({ alg: 'RS256', kid: 'fixture' })}.${encode({
      iss: env.FLTA_BETA_ACCESS_ISSUER, aud: ['fixture'], email: 'one@example.invalid', sub: 'fixture', exp: Math.floor(Date.now() / 1000) + 600,
    })}`;
    const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key.privateKey, new TextEncoder().encode(unsigned));
    const token = `${unsigned}.${Buffer.from(signature).toString('base64url')}`;
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ keys: [jwk] })));

    const webp = Buffer.from('UklGRiQAAABXRUJQVlA4IBgAAAAwAQCdASoBAAEAAgA0JaQAA3AA/vuUAAA=', 'base64');
    fixture.download.mockResolvedValue({ data: new Blob([webp]) });
    fixture.userLookup.mockImplementation(async (imageId: string, userId: string) => {
      const rows = await asRole('authenticated', `select storage_path from public.portfolio_images where id='${imageId}'`, userId);
      return { data: rows[0] };
    });

    const request = (path: string, assertion = token, method = 'GET', requestOrigin = origin) =>
      new Request(origin + path, { method, headers: { 'cf-access-jwt-assertion': assertion, origin: requestOrigin } });
    const marketplace = (path: string, assertion?: string, user?: string) => hostedMarketplace(request(path, assertion), env, mode, () => user);
    const profile = await marketplace('/artists/fixture-1').publicProfile('fixture-1');
    const imageUrl = '/api/staging/images/' + id(101);
    expect(profile?.images.map(image => image.url)).toEqual([imageUrl]);
    expect(JSON.stringify(profile)).not.toContain('private-marker');
    expect(await marketplace('/artists/fixture-2').publicProfile('fixture-2')).toBeNull();
    expect((await marketplace('/phoenix').cityListings('phoenix')).map(item => item.slug)).toEqual(['fixture-1']);
    const image = (imageId: string, assertion?: string, user?: string) => GET({
      locals: { protectedMarketplace: marketplace('/api/staging/images/' + imageId, assertion, user) }, params: { id: imageId },
    } as never);
    expect((await image(id(101), '')).status).toBe(403);
    expect((await image(id(102))).status).toBe(404);
    expect((await image(id(102), token, id(2))).status).toBe(404);
    expect(fixture.download).not.toHaveBeenCalled();
    const approved = await image(id(101));
    expect(approved.status).toBe(200);
    expect(approved.headers.get('location')).toBeNull();
    expect(approved.headers.get('cache-control')).toBe('private, no-store');
    expect(Buffer.from(await approved.arrayBuffer())).toEqual(webp);
    expect((await image(id(102), token, id(1))).status).toBe(200);
    expect((await image(id(102), token, id(3))).status).toBe(200);

    const booking = { listingSlug: 'fixture-1', guestName: 'Synthetic Guest', guestEmail: 'guest@example.invalid',
      guestPhone: '5550100000', preferredCity: 'phoenix' as const, notes: 'Synthetic request', preferredDates: 'Tomorrow', age: true };
    const book = (requestOrigin?: string) =>
      hostedMarketplace(request('/api/bookings', token, 'POST', requestOrigin), env, mode, () => undefined);
    await expect(book('https://other.invalid').createBooking(booking)).rejects.toThrow('origin');
    await expect(book().createBooking({ ...booking, listingSlug: 'fixture-2' })).rejects.toThrow('booking');
    expect((await book().createBooking(booking)).artistEmail).toBe('artist@example.invalid');
    expect(await asRole('authenticated', 'select guest_email from public.booking_requests', id(2))).toEqual([]);
    expect(await asRole('authenticated', 'select guest_email from public.booking_requests', id(1))).toEqual([{ guest_email: booking.guestEmail }]);
    await db.query("update public.portfolio_images set moderation_status='hidden' where id=$1", [id(101)]);
    expect((await image(id(101))).status).toBe(404);
  } finally {
    vi.unstubAllGlobals();
    await db.end();
  }
}, 30000);
