# Beta test operations — Principal Project Champion guide

Status: BETA_CANDIDATE work in progress. This guide describes only what exists in the repository today. Nothing here authorizes inviting a real participant, deploying, spending money or changing DNS. Never write passwords, keys, invitation codes or participant details into GitHub.

Readiness stages: `BETA_CANDIDATE_READY_FOR_REVIEW` → `PRIVATE_BETA_ACCEPTED` (environment checks, independent review, Champion approval) → `HUMAN_PILOT_VERIFIED` (real consenting people finish the journey). This is not the public launch.

## What exists and what does not

| Capability | State |
|---|---|
| Artist sign-up, login, logout, listing, portfolio, moderation, search, profile, guest booking request, artist decision, reports | Implemented in the app; tested with synthetic data only |
| Invite-only artist sign-up (single-use code bound to one email, expiry, revoke, consent recorded, Phoenix/Fort Walton Beach only) | Implemented in this branch; unit and Postgres RLS tests pass; not yet run in a protected environment |
| Shop and customer accounts | Do **not** exist (excluded by #1). A shop representative signs up as an affiliated artist. A prospective customer uses the guest booking form. |
| Password recovery | **Not implemented** (no recovery route). Manual path: Supabase → Authentication → Users → send recovery or reset; tracked as a gap in `docs/requirements-coverage.md` |
| Email delivery proof | Not verified. Booking notices say delivery is unverified (#11). The artist's *Requests* page is the authoritative record. |
| Protected beta environment (separate Supabase project, Access policy, mail domain) | **Not confirmed to exist.** See Human action H1–H4. |

## Roles

- **Principal Project Champion**: decides who is invited and when; holds admin access.
- **Moderator/operator**: an account with the `admin` role (see `docs/deploy.md`). Only create when authorized.
- **Internal reviewer**: independent reviewer who checks evidence; never the builder.
- **Invited artist / shop representative**: artist account created from an invitation.
- **Prospective customer**: no account; submits the guest booking form.

## Before inviting anyone (all must be true)

1. Open the release pull request on GitHub. Confirm the **CI**, **CodeQL** and Cloudflare build checks are green for the exact commit SHA you intend to release. Evidence: the PR checks page.
2. Confirm an independent review of that SHA is recorded (not by the author). Evidence: review link.
3. Confirm the beta site is a **separate** Cloudflare Worker behind Cloudflare Access, using a **separate** Supabase project (`docs/production-readiness.md` R02). Never reuse production keys.
4. In Supabase → SQL Editor, confirm all migrations in `supabase/migrations/` have been applied, including `20261206160000_beta_invites.sql`.
5. Confirm a rollback path (`docs/deploy.md`, `docs/rollback-coming-soon-e0.md`) and a backup restore test (R13).
6. Review open blockers in `docs/requirements-coverage.md` (anything `BLOCKED` or `HUMAN_ACTION_REQUIRED` that affects the first participant).
7. Confirm legal text is approved for a private test (R15). Draft Terms/Privacy are not final.

## Adding the first shop or artist

1. **Consent.** Ask the artist or shop representative whether they agree to be in a private test, what city they work in (only Phoenix or Fort Walton Beach), and how they are affiliated with any shop. Keep the consent record privately, not in GitHub.
2. **Create the invitation.** Sign in at `/admin/login` on the beta site → *Beta invitations*. Enter their email, type (Artist or Shop representative), city, expiry (default 7 days), affiliation note (required for shop representatives), and tick the consent box. Submit. The one-time code is displayed once; copy it immediately. It cannot be recovered; revoke and recreate if lost. At most 10 invitations may be open at once.
3. **Outer vs application access.** The Cloudflare Access policy (outer gate) must allow the participant's email separately: Cloudflare Zero Trust → Access → Applications → the beta app → Policies. The invitation code is the application gate. Both are required.
4. **Send** the private beta URL and the code through a private channel (not a public issue).
5. **First login.** The artist opens `/artist/signup`, enters the code, the same email, password, and the 18+ and image-rights acknowledgements. If email confirmation is on, they confirm via email first, then log in.
6. **Profile and portfolio.** The artist completes `/artist/listing`, uploads their own work (they confirm rights and client consent), previews and submits. Listings start *pending*.
7. **Rights and moderation.** In `/admin`, review each image and the listing. Hide/remove anything the artist cannot show proof of rights for. Approve only after review.
8. **Test booking.** Ask an approved prospective customer to find the artist via search, open the profile and submit a booking request. Do not use real personal data from third parties.
9. **Confirm receipt.** Do not rely on email. Ask the artist to open `/artist/bookings`, confirm they see the request and confirm, decline or propose a time. Record what the artist and customer each saw.
10. **Feedback.** Collect observations; prepare a redacted GitHub issue (no names, emails, codes). Submit it yourself.
11. **Revoke and remove.** In `/admin` → *Beta invitations* → **Revoke** (blocks unused codes). To remove an artist and their data: Supabase → Authentication → Users → delete user (cascades to their artist, listing and images rows); then delete their files in Storage → `portfolio` → the folder named with their auth user id (the same id shown in Authentication → Users). Record the date. Confirm the profile no longer appears in search.

## Human action cards

Each card: what, why, where, steps, success, evidence, failure, blocks.

**H1 — Create the isolated beta Supabase project.** Why: #9 R02 forbids using production data. Where: supabase.com dashboard (billing may apply — your decision). Steps: new project; run every migration in order in SQL Editor; the migrations create the private `portfolio` bucket. Success: tables exist and `beta_invites` has RLS enabled. Evidence: screenshot of Table editor without secrets. Failure: stop; note the SQL error. Blocks: all real-participant testing.

**H2 — Protected beta Worker.** Why: separates marketplace from the public Coming Soon Worker. Where: Cloudflare → Workers & Pages. Steps: follow `docs/cloudflare-consolidation-e0.md`; build command `DEPLOY_TARGET=cloudflare npm run build`; set variables from `docs/deploy.md` for the **beta** Supabase only; add a Cloudflare Access application restricted to named emails. Success: an uninvited browser is stopped by the Access page. Evidence: Access policy screenshot, deployment ID. Failure: leave unpublished. Blocks: H5.

**H3 — Email sending.** Why: Supabase Auth mail and app notices must be tested separately (R10). Where: Resend or Postmark; Supabase → Authentication → SMTP. Steps: verify the sending domain DNS (preserve existing records), send a test to an inbox you control. Success: message received with correct link. Evidence: header-redacted screenshot. Failure: rely on the Requests page and keep notices as "unverified". Blocks: confirmation-email flow only.

**H4 — Admin account.** Steps per `docs/deploy.md` (create Auth user, insert `admin` role). Success: `/admin` loads after login. Evidence: none beyond your confirmation. Blocks: invitations.

**H5 — Independent review and release decision.** Why: builder and Witness cannot accept their own work. Steps: have the independent reviewer run the R01–R16 cases from `docs/production-readiness.md` on the exact SHA and record the result. Success: written review per case. Blocks: `PRIVATE_BETA_ACCEPTED`.

**H6 — Consenting participants.** Only you can recruit them (step 1 above). Blocks: `HUMAN_PILOT_VERIFIED`.

Tasks an agent can do without you: code corrections, tests, redacted ticket drafts, documentation. A missing agent permission is not a reason to do these yourself.

## If something goes wrong

Revoke invitations, remove the participant's access in Cloudflare Access, and use the rollback in `docs/deploy.md`. Preserve evidence; do not delete logs needed by the independent reviewer.
