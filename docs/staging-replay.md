# Staging replay harness

Issue #9 asks for a full run of artist sign-up, listing, upload, moderation, guest search, booking, decision, notification, and removal on an **isolated staging** environment, with the revision SHA, the environment, expected and observed results, and an independent reviewer recorded.

This repository now has a scaffold for that run. It does **not** create the staging project, and it does **not** run against production.

## Guardrails

The runner is `scripts/staging-replay.mjs`. Decision helpers and the step list live in `src/lib/staging-replay.ts`.

- It does nothing unless `FLTA_STAGING_REPLAY=1` and `STAGING_BASE_URL` are both set.
- `STAGING_BASE_URL` must be `https`.
- It **refuses** these hosts, even if the opt-in flag is set: `findlocaltattooartists.com`, `www.findlocaltattooartists.com`, and `findlocaltattooartists.vercel.app`.
- It also refuses if the homepage looks like the Coming Soon page, so the live apex route cannot be used by accident.
- It never prints passwords, API keys, or full email addresses (local parts are redacted).
- CI does not set the opt-in, so `npm test` only runs the guard tests and skips any live call.

## What is implemented today

With the opt-in and a staging URL, the script fetches the public pages (`/`, `/search`, `/phoenix`, `/fort-walton-beach`, `/terms`, `/privacy`, `/artist/login`, `/artist/signup`) and checks that each returns 200. That is the first two steps in the list (`R-host`, `R-public`).

The authenticated steps (`R-signup` through `R-remove`) are specified below and in `REPLAY_STEPS`, but the script does not send sign-up, login, or booking forms yet. Those need a staging inbox (for the confirmation email), Turnstile test keys if Turnstile is on, and fixture accounts. They should be added in a follow-up once a staging Worker and a second Supabase project exist (owner action).

## What the owner needs to provide before a full run

None of this is created or paid for by this pull request.

1. A second Supabase project, empty of real artists, with all five migrations applied (see `docs/schema-parity.md`).
2. A Worker or preview that runs this app with that project's keys, `FLTA_DEMO=0`, and `PUBLIC_SITE_URL` set to the staging origin. Isolated secrets: never copy production service-role or mail keys.
3. Staging Auth settings (site URL and redirect URLs for that origin) and a staging mailbox for confirmation and booking mail.
4. Optional: Turnstile test keys, or leave Turnstile unset on staging.

Then, from a trusted machine:

```bash
FLTA_STAGING_REPLAY=1 STAGING_BASE_URL=https://<staging-origin> node scripts/staging-replay.mjs
```

Record the commit SHA, the staging origin (not the keys), the time, and the output on issue #9. An independent reviewer repeats the authenticated steps by hand until those steps are automated.

## The twelve steps

| ID | Step | Automated now? |
|---|---|---|
| R-host | Reach the staging origin; refuse Coming Soon and production hosts | Yes |
| R-public | Public pages return 200 | Yes |
| R-signup | Synthetic artist signs up, with 18+ and image-rights acknowledgements | No |
| R-confirm | Confirm the address if the project requires it | No |
| R-login | Log in, log out, log in again | No |
| R-listing | Save a listing in one of the two cities; upload four images | No |
| R-moderate | Operator approves listing and images; pending work is not in search | No |
| R-search | A signed-out guest finds the listing by city and style | No |
| R-book | Guest submits a booking request, with 18+ | No |
| R-decide | Artist confirms one request and declines another | No |
| R-guest | The private guest link shows the decision; mail is verified or marked unverified | No |
| R-remove | Operator hides or removes the listing; the public profile is gone | No |

Signup, booking, and reports already require a same-origin browser signal (`Sec-Fetch-Site` or a matching `Origin`). Any future automation has to send that signal and must not disable the check.

## Related

The release-desk fixture in PR #17 is a different artefact (a checklist compiler). This harness is the live walk of the product loop. They can sit side by side.
