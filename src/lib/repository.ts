import { createDemoRepository } from "./demo/repository";
import { buildSeedDatabase } from "./demo/seed";
import { AppError } from "./errors";
import { readEnv, resolveMode } from "./mode";
import { createSupabaseRepository } from "./supabase-repository";
import type { DataRepository } from "./types";

let demoRepository: Promise<DataRepository> | null = null;

export async function getRepository(
  accessToken?: string | null,
  protectedMarketplace?: Pick<DataRepository, "search" | "cityListings" | "publicProfile" | "createBooking">,
): Promise<DataRepository> {
  const mode = resolveMode(readEnv());
  if (mode.mode === "misconfigured") throw new AppError("config", mode.message);
  if (mode.mode === "demo") {
    demoRepository ??= buildSeedDatabase().then((db) => createDemoRepository(db));
    return demoRepository;
  }
  return createSupabaseRepository(mode, accessToken ?? null, {
    protectedMarketplace,
    protectedImages: process.env.FLTA_BETA_BUILD === "1" || process.env.FLTA_HOSTED_BETA === "1",
  });
}
