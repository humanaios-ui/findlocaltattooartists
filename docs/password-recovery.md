# Password recovery

Artists who forget a password use **Forgot your password?** on `/artist/login`.

## How it works

1. `/artist/forgot-password` takes an email. `POST /api/auth/forgot` asks Supabase Auth to send a recovery email (`resetPasswordForEmail`) with `redirectTo` set to `<site>/artist/reset-password`.
   - The page always answers the same way for a well-formed address, so it does not reveal whether an account exists. It says delivery is not verified.
   - Limits: 5 requests per IP per hour, and 3 per address per hour. Turnstile is checked when the Turnstile keys are set.
2. The email link opens `/artist/reset-password?token_hash=...&type=recovery`. **Opening the link does not use the token up.** Mail scanners that pre-fetch links therefore cannot burn it. The page is served with `Cache-Control: no-store`.
3. The person types a new password. `POST /api/auth/reset` checks the length (8 to 200), calls `verifyOtp({ token_hash, type: "recovery" })`, then `updateUser({ password })`, then signs the account out everywhere (`admin.signOut(jwt, "global")`, service role, server only). The person then logs in with the new password. No session cookie is set by a reset.
4. A used, expired, or malformed link sends the person back to ask for a new one.

In demo mode (local development) the same flow runs against fictional accounts. The reset email appears in `/demo/inbox`.

## What the owner must confirm in the Supabase dashboard

This code does **not** change the live Supabase project. These are settings only the owner can check or change. Until they are right, the live reset link will not work.

All of these are under **Authentication** in the dashboard for the project that backs the site (use staging first, see issue #9).

| Setting | Where | Value |
|---|---|---|
| Site URL | URL Configuration | `https://findlocaltattooartists.com` |
| Redirect URLs (allowlist) | URL Configuration | `https://findlocaltattooartists.com/artist/reset-password` and `https://findlocaltattooartists.com/artist/login`. For a staging host add its own `/artist/reset-password`. For local work add `http://localhost:4321/artist/reset-password`. Exact paths, no wildcards on production. |
| Reset password email template | Emails > Templates > Reset Password | Link straight to the site with the token hash (below). Without this the default template sends people to Supabase first and the token arrives in a URL fragment, which a server cannot read. |
| Sender and SMTP | SMTP settings | A verified sender on the real domain. Supabase's built-in mailer is for testing and is heavily rate limited. This is the same "Supabase Auth SMTP" check listed in issue #9. |
| Email rate limits | Rate Limits | Leave Supabase's limits on. The app adds its own per-IP and per-address limits on top. |
| Recovery link lifetime | Email provider settings (OTP expiry) | The default of one hour is fine. Shorter is also fine. |
| Leaked-password protection and minimum length | Password settings | Optional. The app enforces 8 to 200 characters; Supabase may enforce more and the page shows its password message if so. |

### Reset Password template

Replace the link in the template with:

```html
<h2>Reset your password</h2>
<p>Someone asked to reset the password for this address.</p>
<p><a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a></p>
<p>If that was not you, ignore this email. The link works once.</p>
```

`{{ .RedirectTo }}` is the `redirectTo` the app passes, which is why that exact URL must be in the redirect allowlist. If the `RedirectTo` variable is empty on the project, use `{{ .SiteURL }}/artist/reset-password` instead.

### Related sign-up email

Sign-up confirmation (`emailRedirectTo`) already points at `/artist/login`. It is not changed by this work, but it needs the same allowlist entry and a working SMTP sender.

## How to verify after the owner changes the settings

On **staging**, not production:

1. Ask for a reset for a test artist address. Expect the "reset link is on its way" notice, and an email in the test inbox. Delivery is a manual check; the app cannot prove it.
2. Open the link: the form shows. Reload it: the form still shows (the token is not used up by viewing).
3. Submit a short password: the same link comes back with a password message.
4. Submit a good password: you land on the login page with "Password updated".
5. Open the same link again and submit: you are told the link is not valid.
6. Confirm the old password no longer logs in and the new one does, and that a session from before the reset is signed out.

Record the result on issue #9 with the commit SHA and the environment used.

## Not covered

- Changing a password while logged in (an account settings page). Not in the MVP.
- The `admin` operator account. Recovery is the same flow, but the operator is created in the dashboard (see the README).
