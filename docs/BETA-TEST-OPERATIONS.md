# Beta test operations — Principal Project Champion guide

Status: BETA_CANDIDATE work in progress. This guide describes only what exists in the repository today. Nothing here authorizes inviting a real participant, deploying, spending money or changing DNS. Never write passwords, keys, invitation codes or participant details into GitHub.

Readiness stages: `BETA_CANDIDATE_READY_FOR_REVIEW` → `PRIVATE_BETA_ACCEPTED` (environment checks, independent review, Champion approval) → `HUMAN_PILOT_VERIFIED` (real consenting people finish the journey). This is not the public launch.

## What exists and what does not

| Capability | State |
|---|---|
| Artist sign-up, login, logout, listing, portfolio, moderation, search, profile, guest booking request, artist decision, reports | Implemented in the app; tested with synthetic data only |
| Invite-only artist sign-up (single-use code bound to one email, expiry, claim lease, revoke, consent recorded, Phoenix/Fort Walton Beach only) | **Implemented. Tested only on synthetic stand-ins** (see "What has actually been tested" below). Not run in a protected environment, not run on real Supabase Auth, not independently reviewed, not accepted. |
| Shop and customer accounts | Do **not** exist (excluded by #1). A shop representative signs up as an affiliated artist. A prospective customer uses the guest booking form. |
| Password recovery | **Implemented, not verified.** Routes `/artist/forgot` and `/artist/reset` exist. Every outcome (completed, expired, replayed, revoked, mismatched, update failure, sign-out failure, lost answer) is tested against synthetic provider fixtures. Real Supabase Auth and real mail delivery have **never** been exercised; that needs an authorized staging replay (card H7). |
| Email delivery proof | Not verified. Booking notices say delivery is unverified (#11). The artist's *Requests* page is the authoritative record. |
| Protected beta environment (separate Supabase project, Access policy, mail domain) | **Not confirmed to exist.** See Human action H1–H4. |

## What has actually been tested (and what has not)

All results below are local runs on the branch head recorded in the PR, using synthetic data. None is independent review or Champion acceptance.

| Claim | Evidence (test file, environment) |
|---|---|
| Invitation lifecycle, concurrency cap, completion validity (expired invite, expired claim lease, null/wrong nonce, revoked, replay) | `tests/invite-lifecycle.integration.test.ts`, `tests/invite-review-findings.integration.test.ts` on a throw-away local PostgreSQL 16 with stand-in `auth`/`storage` schemas. Not real Supabase. |
| A revoked participant loses database access (same identity before/after revoke) | `tests/invite-review-findings.integration.test.ts` (P0 revoked privileges), same environment |
| Signup never deletes an identity it cannot prove it created; lost-response and uncertain outcomes | `tests/supabase-signup-compensation.test.ts` using a scripted fake Supabase client. Real Supabase duplicate-signup behaviour is unverified. |
| Recovery outcomes | `tests/supabase-recovery.test.ts` (fake provider), `tests/invited-signup-browser.py` (demo repository with synthetic recovery tokens, real Chromium). Real Auth/mail unverified. |
| Keyboard, 390px, axe-core and destructive-confirmation checks | `tests/a11y-audit.py` (local Chromium, demo build, axe-core 4.x loaded from outside the repo). No real screen reader was used. |
| Hosted CI for the exact head | See the PR's checks. If they show `action_required`, no hosted result exists for that head; a maintainer must approve the workflow run. |

Never treat "tests pass locally" as "verified". Items still unverified: real Supabase Auth behaviour, real mail, the protected beta environment, direct deletion from `auth.users`, backup restoration, and any human journey.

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
4a. In the beta Worker's variables confirm `BETA_INVITE_REQUIRED` is `1` and that this is the beta project, not production (`docs/deploy.md`).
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
11. **Revoke and remove.** See "Revoking access and removing data" below; the three actions differ.

## Revoking access and removing data

Four different things. Do not mix them up.

| Situation | Action | Effect | Who |
|---|---|---|---|
| **A. Invitation not yet used** (or a sign-up still in progress) | `/admin` → *Beta invitations* → tick the confirmation box → **Revoke** | Code stops working. A sign-up already in progress cannot finish. Nothing else changes. | Human decision: Champion. The click can be done by any delegated admin. |
| **B. Participant already signed up** | `/admin` → row marked *redeemed* → tick the confirmation box → **Revoke participant access** | Removes the FLTA artist role and hides the listing. Supabase sign-in and provider sessions require separate account actions. Database policies also require the artist role, so the same login can no longer read or change its listing, images or bookings (tested on local Postgres). **Their data is kept.** Public pages stop showing the listing. | Human decision: Champion. Click: any delegated admin. |
| **C. Sessions already issued** | Three separate layers, each ended differently (see the table below this one). | The app and database refuse the account on the next request after B. | Admin operator (app/database layer); Cloudflare account holder (outer gate) |
| **D. Removal of data** (on request or at the end of the test) | Follow "Authorized data removal" below. It has nine steps; the Auth-user delete alone is **not** enough. | See the inventory below. | Human decision: Champion approves each removal. Technical steps: Supabase account holder, or a permitted agent **only with explicit written authorization** (none granted today). |

### Ending access: three layers, not one

Removing someone from the Cloudflare Access policy and ending their sessions are **different actions**. Doing the first does not do the second.

| Layer | What it controls | How to end it | When it takes effect | Verified? |
|---|---|---|---|---|
| **Cloudflare Access: future permission** | Whether the person can *get a new* Access session | Zero Trust → Access → Applications → beta app → Policies → remove their email | The next time they must authenticate to Access | UNVERIFIED. Check at staging replay H7 |
| **Cloudflare Access: sessions already issued** | An Access session that already exists keeps working until the application session duration ends (24 hours unless changed) | Zero Trust → Team & Resources → Users → the user → revoke sessions (menu names may differ; check the current Cloudflare screen) | Immediately after revocation, if the control behaves as documented | UNVERIFIED. Replay H7 must show the old session is refused |
| **FLTA role and database policies** | Reading or changing the artist's listing, images, bookings | `/admin` → **Revoke participant access** (B) | Next request. Tested on local Postgres only | Local only |
| **Supabase sign-in tokens** | Provider sign-in and sessions | Use the separate Supabase account controls if provider access also needs to end | Existing access tokens can last until expiry, typically about an hour. FLTA role checks deny artist actions after B. | UNVERIFIED against real Supabase |

To lock someone out of the beta site **now**: do B, remove them from the Access policy **and** revoke their Access sessions. Doing only one leaves a gap.

### Authorized data removal (on request or end of test)

Do not run this on real data without the Champion's written approval for that person. Nothing here has been run on real data.

What the system holds about a participant, and what removing the Supabase sign-in does to it (database effects are tested on local Postgres: `tests/invite-review-findings.integration.test.ts`, "authorized participant data removal"):

| Data | Where | Removed when the Supabase user is deleted? | What to do |
|---|---|---|---|
| Sign-in email and password hash | Supabase Auth user | Yes (that is the delete) | Dashboard → Authentication → Users → delete |
| Role, artist record (email, age/rights acknowledgements) | `user_roles`, `artists` | Yes (cascade) | Nothing extra |
| Listing (display name, shop name, bio, phone, ZIP) and styles | `listings`, `listing_styles` | Yes (cascade) | Nothing extra |
| Portfolio image **rows** | `portfolio_images` | Yes (cascade) | Nothing extra |
| Portfolio image **files** | Storage bucket `portfolio`, folder named with the user id | **No.** Files are not linked to the user | Delete the folder **before** deleting the user (you need the id) |
| Booking requests (a **test customer's** name, email, phone, notes) | `booking_requests` | Yes, removed with the artist's listing. That also removes the customer's record | Decide first whether the evidence is still needed; copy only redacted observations to a ticket |
| Problem reports (reporter email) | `reports` | Yes (cascade via listing) | Same decision as bookings |
| **Invitation record: email and affiliation note** | `beta_invites` | **No.** Only `redeemed_by` is cleared; the email and note stay | Run the anonymize step below |
| Invitation code | `beta_invites.code_hash` | Not removed. It is a one-way hash of a code that can no longer be used | Retain; carries no identity |
| Consent and expiry dates, city | `beta_invites` | Not removed | Retain as the audit trail (no personal identifier remains after anonymizing) |
| Cloudflare Access email, Access logs, Supabase logs, mail-provider logs, backups | Third-party services | **No** | Remove the Access email (see above). Logs and backups age out on each provider's schedule. Record that |
| Consent record, test notes, screenshots | Your private files, not the repository | No | Delete per the retention decision |

Retention: **no approved retention period exists** (matrix row R2.07, open human decision; legal text R15 is not approved). Do not state a period to a participant until you set one. A participant's request to remove their data is a human decision, and you should record the date.

Steps (order matters):
1. **Approve.** Champion writes the approval for this participant. Human-only.
2. **Decide what evidence to keep.** Copy redacted observations (no names, emails, codes) into a ticket. Human judgment.
3. **Revoke access (B)** and revoke Access sessions (layers above), so nothing new is written during removal.
4. **Note the user id** (Supabase → Authentication → Users) and the invitation id: Supabase → SQL Editor → `select id, redeemed_at, redeemed_by from public.beta_invites where email = '<their email>';`. Note both ids privately.
5. **Delete the portfolio files:** Supabase → Storage → `portfolio` → the folder named with the user id → delete. Expected: folder gone.
6. **Delete the Supabase user** (Authentication → Users → delete). Expected: the user disappears. The artist, listing, image rows and test booking requests go with it.
7. **Anonymize the invitation:** SQL Editor → `select public.anonymize_beta_invite('<invitation id>');` Expected result: `anonymized`. Other results: `participant_still_exists` (step 6 did not complete), `invitation_still_open` (revoke first), `already_anonymized`, `not_found` (check the id).
8. **Verify:** `select email, affiliation_note, anonymized_at from public.beta_invites where id = '<invitation id>';` shows `removed-…@invalid`, empty note, a date. Check the Storage folder is gone and the `/admin` identity list no longer shows the user.
9. **Record** the date, what was removed, and what remains with a third party (logs, backups). Evidence: your notes only; never paste the email into GitHub.

An unused or revoked invitation that never produced a participant can be anonymized with step 7 alone, after revoking it. A permitted agent could run steps 4–8 only with written authorization and a scoped credential from you; nothing in the app calls this function.

Nothing is deleted automatically. Never place participant emails or codes in GitHub issues.

### Reviewing sign-in identities that have no artist role (read-only)

`/admin` → *Sign-in identities with no artist role*. This list only shows; **this app cannot delete anyone**. Each row is one of:

- **signup in progress**: created in the last hour; leave it alone.
- **unadmitted**: older than an hour, no role, no artist record, no invitation redeemed. Usually someone who called Supabase's public sign-up directly, or a sign-up that was interrupted. A Supabase sign-in identity by itself gives **no access** to FLTA data.
- **revoked retained**: a participant whose access you revoked. Their data is retained. Never delete these unless you approve a removal request (D).

If you want an *unadmitted* identity gone: decide whether you recognise the email (human judgment), then delete it in Supabase → Authentication → Users (supported dashboard action). Do not do this for *revoked retained* rows. An invitee whose sign-up was interrupted may be blocked from retrying ("an account already exists") until the operator reviews the retained identity and resolves it in Supabase; this is a known trade-off of never deleting automatically.

Why no delete button: the app cannot prove which identities one sign-up attempt created, and deleting straight from the Auth tables has not been verified as a supported Supabase operation (`docs/requirements-coverage.md`). No database function for it exists either; the earlier one was removed because nothing needs it (tests prove no API role can delete Auth users).

## Password recovery

Status: **implemented, unverified against real Supabase Auth and real mail.**

What the artist sees:
1. `/artist/login` → **Forgot your password?** → enter email. The page gives the same answer whether or not the account exists.
2. The emailed link opens `/artist/reset`. Nothing is consumed until they submit the form (mail scanners that open the link cannot use it up).
3. Mismatched passwords: the page returns with the link still usable.
4. Outcomes after submitting, and what you should expect them to be told:

Four different facts are kept apart. The page never says more than the evidence supports:

| Fact | How the app knows | What the user is told |
|---|---|---|
| **Password modified** | The provider's update call returned no error | "Your password was changed" |
| **Global sign-out requested / confirmed** | The app asks the provider to end all sessions. "Confirmed" means the provider answered without error. That is the provider's acknowledgement, not an independent check (UNVERIFIED until H7) | "the provider confirmed it ended your other sign-ins" |
| **Refresh tokens invalidated** | Part of what global sign-out is expected to do. Not observable by the app. Verified only by staging replay H7 (old refresh token must be refused) | Not claimed separately |
| **Previously issued access token expires** | A signed access token cannot be recalled. It keeps working until it expires (about 1 hour by default, a Supabase setting) | Completed message says an already-signed-in device "can keep working for up to about an hour" |

| Outcome | Message class | Meaning |
|---|---|---|
| Completed | notice (`role=status`): password changed, provider confirmed other sign-ins ended, already-signed-in devices may work up to about an hour | Password changed **and** sign-out acknowledged. Not "everyone is locked out right now". |
| Link invalid/expired/used, or account not allowed to recover (e.g. revoked) | error, identical wording for all | Nothing changed. A revoked participant cannot tell the difference. |
| Not changed | error "Your password was not changed" | Request a new link |
| Changed, sign-out not confirmed | **error**-style "could not confirm that other devices were signed out" | Password is new; other devices may still be signed in. Retry recovery, or revoke access (B) if you suspect misuse |
| Unknown | **error**-style "could not confirm whether your password changed" | Ask them to try the new password, else request a new link |

Human-only setup: Supabase → Authentication → Email Templates → recovery link `{{ .SiteURL }}/artist/reset?token_hash={{ .TokenHash }}&type=recovery`, and a working mail provider (card H3). A permitted agent may run the staging replay (card H7) once you authorize it. Until then use the fallback: Supabase → Authentication → Users → send a recovery email or set a new password.

## Who does what

- **Human-only:** consent and invitation decisions, creating the staging Supabase project, Cloudflare Access policies, mail provider and DNS, legal approval, release acceptance, appointing the independent reviewer, authorizing any real invitation.
- **A permitted agent can do (no Champion technical work):** code and test changes on the PR branch, running tests, preparing migrations and runbook text, drafting redacted issues for you to submit, browser audits. Agents cannot hold your accounts, merge, deploy, or approve.
- A missing agent permission is not automatically your job: ask whether another permitted executor, or a scoped delegation, can do it first.

## Human action cards

Each card: what, why, where, steps, success, evidence, failure, blocks.

**H1 — Create the isolated beta Supabase project.** Why: #9 R02 forbids using production data. Where: supabase.com dashboard (billing may apply — your decision). Steps: new project; run every migration in order in SQL Editor; the migrations create the private `portfolio` bucket. Success: tables exist and `beta_invites` has RLS enabled. Evidence: screenshot of Table editor without secrets. Failure: stop; note the SQL error. Blocks: all real-participant testing.

**H2 — Protected beta Worker.** Why: separates marketplace from the public Coming Soon Worker. Where: Cloudflare → Workers & Pages. Steps: follow `docs/cloudflare-consolidation-e0.md`; build command `DEPLOY_TARGET=cloudflare-beta npm run build`; inspect the generated Wrangler configuration as described in `docs/deploy.md`; set variables for the **beta** Supabase only; add a Cloudflare Access application restricted to named emails. Success: an uninvited browser is stopped by the Access page. Evidence: Access policy screenshot, deployment ID. Failure: leave unpublished. Blocks: H5.

**H3 — Email sending.** Why: Supabase Auth mail and app notices must be tested separately (R10). Where: Resend or Postmark; Supabase → Authentication → SMTP. Steps: verify the sending domain DNS (preserve existing records), send a test to an inbox you control. Success: message received with correct link. Evidence: header-redacted screenshot. Failure: rely on the Requests page and keep notices as "unverified". Blocks: confirmation-email flow only.

**H4 — Admin account.** Steps per `docs/deploy.md` (create Auth user, insert `admin` role). Success: `/admin` loads after login. Evidence: none beyond your confirmation. Blocks: invitations.

**H5 — Independent review and release decision.** Why: builder and Witness cannot accept their own work. Steps: have the independent reviewer run the R01–R16 cases from `docs/production-readiness.md` on the exact SHA and record the result. Success: written review per case. Blocks: `PRIVATE_BETA_ACCEPTED`.

**H7 — Authorize a staging replay of account lifecycle and recovery.** Why: signup duplicate handling, recovery tokens, global sign-out and mail are only synthetic so far. What you decide: whether the beta Supabase project may be used for replay, and which test inbox. Technical steps (running the replay, recording results) can be done by a permitted agent with a scoped test credential that you create in H1; you do not have to run them. Cases to include: a duplicate signup response, recovery link success/expiry/replay, global sign-out then an old refresh token is refused and an old access token still works until it expires, Cloudflare Access: after removing an email from the policy an existing Access session still works, and after revoking sessions it is refused. Success: written replay record per case. Evidence: exact commit, outcomes. Failure: recovery stays marked unverified. Blocks: `PRIVATE_BETA_ACCEPTED` for the account lifecycle only.

**H6 — Consenting participants.** Only you can recruit them (step 1 above). Blocks: `HUMAN_PILOT_VERIFIED`.

Tasks an agent can do without you: code corrections, tests, redacted ticket drafts, documentation. A missing agent permission is not a reason to do these yourself.

## If something goes wrong

Revoke invitations and participant access (see "Revoking access and removing data"), remove the participant from the Cloudflare Access policy **and** revoke their Access sessions, and use the rollback in `docs/deploy.md`. Preserve evidence; do not delete logs needed by the independent reviewer.
