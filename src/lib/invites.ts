import { isCitySlug, type CitySlug } from "./cities";
import { AppError } from "./errors";
import { isEmail } from "./listing";
import type { ServerEnv } from "./mode";

/** Only artist accounts exist in the MVP. A shop representative signs up as an affiliated artist. */
export const INVITE_PARTICIPANT_TYPES = ["artist", "shop_representative_artist"] as const;
export type InviteParticipantType = (typeof INVITE_PARTICIPANT_TYPES)[number];

export const MAX_INVITE_DAYS = 30;
export const DEFAULT_INVITE_DAYS = 7;
export const MAX_ACTIVE_INVITES = 10;

export interface InviteRecord {
  id: string;
  email: string;
  participantType: InviteParticipantType;
  citySlug: CitySlug;
  affiliationNote: string;
  consentRecordedAt: string;
  expiresAt: string;
  revokedAt: string | null;
  redeemedAt: string | null;
  redeemedBy: string | null;
  createdAt: string;
}

export type InviteStatus = "active" | "redeemed" | "revoked" | "expired";

export interface NewInviteInput {
  email: string;
  participantType: InviteParticipantType;
  citySlug: string;
  affiliationNote: string;
  consentRecorded: boolean;
  days?: number;
}

export interface CreatedInvite {
  /** Shown once. Only its hash is stored. */
  code: string;
  invite: InviteRecord;
}

export function inviteStatus(invite: InviteRecord, now: Date): InviteStatus {
  if (invite.revokedAt) return "revoked";
  if (invite.redeemedAt) return "redeemed";
  if (Date.parse(invite.expiresAt) <= now.getTime()) return "expired";
  return "active";
}

/** Invite-only signup is the default on a real database. Demo mode stays open unless asked. */
export function inviteRequired(env: ServerEnv, mode: "demo" | "supabase"): boolean {
  const flag = env.BETA_INVITE_REQUIRED?.trim();
  if (flag === "1") return true;
  if (flag === "0") return false;
  return mode === "supabase";
}

export function generateInviteCode(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isInviteCodeShape(code: string): boolean {
  return /^[0-9a-f]{32}$/.test(code);
}

export async function hashInviteCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalizeInviteCode(code)));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export interface ValidInvite {
  email: string;
  participantType: InviteParticipantType;
  citySlug: CitySlug;
  affiliationNote: string;
  expiresAt: string;
}

/** Validates an invitation before it is stored. The Champion must record that the participant consented. */
export function validateNewInvite(input: NewInviteInput, now: Date): ValidInvite {
  const email = input.email.trim().toLowerCase();
  if (!isEmail(email)) throw new AppError("email");
  if (!(INVITE_PARTICIPANT_TYPES as readonly string[]).includes(input.participantType)) throw new AppError("invite-type");
  if (!isCitySlug(input.citySlug)) throw new AppError("city");
  if (!input.consentRecorded) throw new AppError("invite-consent");
  const note = input.affiliationNote.trim();
  if (input.participantType === "shop_representative_artist" && note.length < 3) throw new AppError("invite-affiliation");
  if (note.length > 200) throw new AppError("invite-affiliation");
  const days = Number.isFinite(input.days) ? Math.floor(input.days as number) : DEFAULT_INVITE_DAYS;
  if (days < 1 || days > MAX_INVITE_DAYS) throw new AppError("invite-days");
  return {
    email,
    participantType: input.participantType as InviteParticipantType,
    citySlug: input.citySlug,
    affiliationNote: note,
    expiresAt: new Date(now.getTime() + days * 86_400_000).toISOString(),
  };
}
