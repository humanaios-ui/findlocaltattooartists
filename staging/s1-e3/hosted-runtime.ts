import pg from 'pg';
import { isWebp, MAX_IMAGE_BYTES } from '../../src/lib/images';
import type { DataMode } from '../../src/lib/mode';
import { createSupabase } from '../../src/lib/supabase';
import { createProtectedMarketplace } from '../s1-e2/marketplace';
import { hostedAccessEnv } from './request-boundary';

type SupabaseMode = Extract<DataMode, { mode: 'supabase' }>;
type Role = 'flta_beta_catalogue' | 'flta_beta_booking';

export function betaDatabaseConfig(raw: string | undefined, role: Role, supabaseUrl: string) {
  if (!raw) throw new Error('Missing beta database connection');
  const endpoint = new URL(raw);
  const project = /^https:\/\/([a-z0-9]+)\.supabase\.co\/?$/.exec(supabaseUrl)?.[1];
  if (!project || !/^postgres(?:ql)?:$/.test(endpoint.protocol) ||
      !/^aws-[a-z0-9-]+\.pooler\.supabase\.com$/.test(endpoint.hostname) ||
      endpoint.username !== `${role}_login.${project}` || !endpoint.password ||
      endpoint.port !== '5432' || endpoint.pathname !== '/postgres' || endpoint.search || endpoint.hash) {
    throw new Error('Invalid beta database connection');
  }
  return {
    host: endpoint.hostname,
    port: 5432,
    user: endpoint.username,
    password: decodeURIComponent(endpoint.password),
    database: 'postgres',
    ssl: { rejectUnauthorized: true, servername: endpoint.hostname },
    connectionTimeoutMillis: 3000,
    query_timeout: 5000,
  };
}

export function hostedMarketplace(request: Request, env: NodeJS.ProcessEnv, mode: SupabaseMode, userToken: () => string | undefined) {
  const access = hostedAccessEnv(env);
  const catalogue = betaDatabaseConfig(env.FLTA_BETA_CATALOGUE_DB_URL, 'flta_beta_catalogue', mode.url);
  const booking = betaDatabaseConfig(env.FLTA_BETA_BOOKING_DB_URL, 'flta_beta_booking', mode.url);
  const service = createSupabase(mode.url, mode.serviceRoleKey);

  const sql: Parameters<typeof createProtectedMarketplace>[2] = async (role, statement, params) => {
    const client = new pg.Client(role === 'flta_beta_catalogue' ? catalogue : booking);
    try {
      await client.connect();
      await client.query('begin');
      await client.query("set local statement_timeout = '3s'");
      await client.query(role === 'flta_beta_catalogue' ? 'set local role flta_beta_catalogue' : 'set local role flta_beta_booking');
      const { rows: [identity] } = await client.query(
        'select session_user as login, current_user as role, rolsuper, rolbypassrls from pg_roles where rolname = session_user',
      );
      if (!identity || identity.login !== `${role}_login` || identity.role !== role || identity.rolsuper || identity.rolbypassrls) {
        throw new Error('Invalid beta database role');
      }
      const result = await client.query(statement, params);
      await client.query('commit');
      return result.rows;
    } finally {
      // Closing an uncommitted connection also rolls back the transaction.
      await client.end();
    }
  };

  return createProtectedMarketplace(request, access, sql, async (id, approved) => {
    let path: unknown;
    if (approved) {
      const [row] = await sql('flta_beta_catalogue', 'select storage_path from public.portfolio_images where id = $1', [id]);
      path = row?.storage_path;
    } else {
      const token = userToken();
      if (!token) return null;
      const user = createSupabase(mode.url, mode.anonKey, token);
      const { data, error } = await user.from('portfolio_images').select('storage_path')
        .eq('id', id).neq('moderation_status', 'removed').maybeSingle();
      if (error) return null;
      path = data?.storage_path;
    }
    if (typeof path !== 'string' || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(path) ||
        path.split('/')[1] !== `${id}.webp`) return null;
    const { data, error } = await service.storage.from('portfolio').download(path);
    if (error || !data || data.size === 0 || data.size > MAX_IMAGE_BYTES) return null;
    const bytes = new Uint8Array(await data.arrayBuffer());
    return isWebp(bytes) ? bytes : null;
  }, fetch, {
    async artistEmail(artistId) {
      const { data, error } = await service.from('artists').select('email').eq('id', artistId).single();
      if (error || !data?.email) throw new Error('Missing beta booking recipient');
      return data.email;
    },
  });
}
