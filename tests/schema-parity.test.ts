import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sql = readFileSync("supabase/checks/schema-parity.sql", "utf8");

const EXPECTED_TABLES = [
  "cities",
  "city_zips",
  "styles",
  "user_roles",
  "artists",
  "listings",
  "listing_styles",
  "portfolio_images",
  "booking_requests",
  "reports",
];

const EXPECTED_POLICIES = [
  "cities_read",
  "zips_read",
  "styles_read",
  "roles_select",
  "artists_select",
  "artists_insert",
  "listings_public_read",
  "listings_owner_read",
  "listings_owner_insert",
  "listings_owner_update",
  "styles_join_public",
  "styles_join_write",
  "images_public_read",
  "images_owner_read",
  "images_admin_update",
  "bookings_artist",
  "bookings_artist_update",
  "reports_admin_select",
  "reports_admin_update",
];

/** Statements that would change the database. The checklist must not contain these. */
const WRITE = /\b(insert|update|delete|merge|truncate|grant|revoke|create|drop|alter|copy|comment|security\s+label|vacuum|analyze|reindex|cluster|call|do)\b/gi;

describe("schema-parity.sql is a read-only checklist", () => {
  it("sits next to the five migrations, and the guide names each file", () => {
    const files = readdirSync("supabase/migrations")
      .filter((name) => name.endsWith(".sql"))
      .sort();
    expect(files).toEqual([
      "20261126120000_init.sql",
      "20261126235500_harden_function_grants.sql",
      "20261127001500_rls_perf.sql",
      "20261127013000_public_read_split.sql",
      "20261127013001_portfolio_integrity.sql",
    ]);
    const guide = readFileSync("docs/schema-parity.md", "utf8");
    for (const name of files) expect(guide).toContain(name);
    expect(EXPECTED_TABLES).toHaveLength(10);
    expect(EXPECTED_POLICIES).toHaveLength(19);
  });

  it("contains only WITH/SELECT statements (no writes)", () => {
    const body = sql
      .split("\n")
      .filter((line) => !line.trim().startsWith("--"))
      .join("\n")
      // Quoted labels mention the words INSERT and DELETE; those are data, not statements.
      .replace(/'[^']*'/g, "''");
    const offenders = [...body.matchAll(WRITE)].map((match) => match[0]);
    expect(offenders).toEqual([]);
  });

  it("names every expected table, policy, city, and the portfolio bucket", () => {
    for (const name of [...EXPECTED_TABLES, ...EXPECTED_POLICIES, "phoenix", "fort-walton-beach", "portfolio"]) {
      expect(sql).toContain(name);
    }
    expect(sql).toContain("1572864");
    expect(sql).toContain("image/webp");
    expect(sql).toContain("101 phoenix");
  });
});

const databaseUrl = process.env.DATABASE_URL;
const describeIf = databaseUrl ? describe : describe.skip;

describeIf("schema-parity.sql against a migrated database", () => {
  it("reports passed = true for every check", async () => {
    const pg = await import("pg");
    const client = new pg.default.Client({ connectionString: databaseUrl });
    await client.connect();
    try {
      await client.query(readFileSync("supabase/tests/stubs.sql", "utf8"));
      for (const name of readdirSync("supabase/migrations").filter((n) => n.endsWith(".sql")).sort()) {
        await client.query(readFileSync(`supabase/migrations/${name}`, "utf8"));
      }
      const result = await client.query(sql);
      const failed = result.rows.filter((row: { check_id: string; passed: boolean; expected: string; observed: string }) => !row.passed);
      expect(result.rows.map((row: { check_id: string }) => row.check_id).sort()).toEqual([
        "cities_exact",
        "forbidden_image_write_policies_absent",
        "functions_present",
        "indexes_present",
        "is_admin_execute_authenticated_only",
        "listing_and_image_default_pending",
        "no_extra_public_policies",
        "policies_present",
        "portfolio_bucket",
        "portfolio_images_no_insert_or_delete_for_api_roles",
        "storage_portfolio_policies_absent",
        "styles_exact",
        "tables_present",
        "tables_rls_enabled",
        "trigger_functions_not_on_api",
        "triggers_present",
        "zips_counts",
      ]);
      expect(failed, JSON.stringify(failed, null, 2)).toEqual([]);
    } finally {
      await client.end();
    }
  });
});
