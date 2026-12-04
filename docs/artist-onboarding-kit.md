# Artist onboarding kit (draft) — Phoenix and Fort Walton Beach

Launch-day supply (M10 in issue #1): at least **25 published Phoenix listings** and **10 published Fort Walton Beach listings**. Each one needs a bio of at least 40 characters and at least **four** approved portfolio images.

This document is a draft kit for the people who will do that outreach and review. It is not outreach itself. It names no real artists, contains no contact list, and does not authorize anyone to send messages. Sending this copy, or any invitation, is an owner decision.

The public site is currently a Coming Soon page. Artists can be prepared now; they cannot complete a live listing on the apex until the owner points the route back at the marketplace app (see `docs/runtime.md` once that document has merged, or the cutover record on issue #9).

## What we are inviting people to

Find Local Tattoo Artists is a HumanAIOS-owned marketplace, not a shop website and not a social network. It is limited to two cities: Phoenix, Arizona and Fort Walton Beach, Florida. A guest asks to book; the artist confirms or declines. The site does not take payment, deposits, or card details.

An artist gets one listing, which they write and maintain themselves. There is no shop login and no customer account. A listing is reviewed before it is public.

## What an artist needs before they start

- They work in Phoenix or Fort Walton Beach (a ZIP from that metro is optional; other cities are not listed).
- They are 18 or older, and they will tick that box on sign-up. We do not list minors.
- They can confirm they have the right to publish each portfolio photo, including consent from the client when the work is on a person.
- A short bio (40 characters or more) and at least four photos they are willing to show. Photos are compressed to WebP on the way in. A “healed” or “fresh” tag is optional.
- An email address they check. That is how they log in and how they hear about booking requests.

We do not need a business license number at this stage (whether to ask for an Arizona or Florida license check is still an open decision on issue #1). We do not need payment details.

## The path they follow (once the marketplace is on the domain)

1. Open `/artist/signup`.
2. Enter an email and a password (at least 8 characters). Tick 18+ and the image-rights statement. A confirmation email may have to be opened first.
3. Log in at `/artist/login` if they are not already in.
4. Fill in the listing: name, city (Phoenix or Fort Walton Beach only), optional shop name, bio, hours or “by appointment,” how they prefer to be contacted, optional phone and ZIP.
5. Upload photos (up to 12). Each one needs a short description. Publish when they are ready.
6. Wait for review. A new listing, and a new photo, starts as pending. It does not appear in search until an operator approves it. Edits to a public listing go back to pending, except when an operator makes them.

If they forget the password, they can use the reset flow once that pull request is on the site. Until then, an operator can help from the Supabase dashboard.

## Operator checklist (first approval)

Use this for every founding artist, including people you already know.

- [ ] City is Phoenix or Fort Walton Beach, and any ZIP belongs to that city.
- [ ] Bio is present and reads as a real person, not a placeholder.
- [ ] At least four portfolio images, each with a description, each approved on its own after you have looked at it.
- [ ] 18+ and image-rights acknowledgements are recorded on the account.
- [ ] No obvious stolen work. If you are unsure, do not approve; ask. A public “report” link stays on the profile after launch.
- [ ] Contact details are enough for a guest to be reached after a request (email, or a phone if they chose phone).
- [ ] The listing is approved only when you would be willing to show it to a guest in that city.

Pending, hidden, and removed listings must not appear in search or on a public profile. Fictional demo artists must never be loaded into the live database (`supabase/seed.sql` inserts none).

## Suggested invitation (draft — do not send yet)

Subject: An invitation to list your work in [Phoenix / Fort Walton Beach]

Hello [name],

We are building a small, two-city marketplace for tattoo artists in Phoenix and Fort Walton Beach, called Find Local Tattoo Artists. Guests will look through real portfolios and send a booking request. You confirm or decline. The site does not take payment.

If you would like a listing, we will send you a link to create it yourself when the site is ready for artists. You will need a short bio and at least four photos you have the right to publish.

This is an invitation, not a commitment and not a paid placement.

[Your name]
HumanAIOS

Keep a private working list (name, city, date invited, date listed, date approved) off this repository. Do not commit emails or phone numbers.

## Counting toward M10

A listing counts only when it is **published and approved**, with a bio and **four approved images**, in the right city. A pending or hidden row does not count. Team or test accounts do not count toward the 25 + 10.

A simple tally, kept outside git, is enough: one row per artist, city, approved-at date, image count, and a yes/no for “counts for M10.” Issue #1 is the place to record the totals when they are met, not a spreadsheet in this repo.

## What we are not promising

Paid featured placement, deposits, a Pro subscription, a shop dashboard, a personal domain, translation, or cities beyond the two above. Those are later decisions. Founding artists are not asked to pay to be listed for launch day.
