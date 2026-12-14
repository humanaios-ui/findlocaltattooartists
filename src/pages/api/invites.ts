export const prerender = false;

import type { APIRoute } from "astro";
import { AppError } from "../../lib/errors";
import { fail, formChecked, formText, readForm, redirect } from "../../lib/http";
import { getRepository } from "../../lib/repository";
import type { NewInviteInput } from "../../lib/invites";

/** Admin-only. The one-time code is shown in the response page and never stored or logged in clear text. */
export const POST: APIRoute = async ({ request, locals, cookies }) => {
  try {
    const form = await readForm(request);
    if (locals.user?.role !== "admin") throw new AppError("forbidden");
    const repo = await getRepository(cookies.get("sb-access-token")?.value);
    const action = formText(form, "action");
    // Server-side confirmation: a forged or scripted POST cannot skip the checkbox shown in the admin page.
    if ((action === "revoke" || action === "revoke_access") && !formChecked(form, "confirm")) {
      return redirect("/admin?error=confirm-required");
    }
    if (formText(form, "action") === "revoke") {
      await repo.revokeInvite(formText(form, "id"));
      return redirect("/admin?notice=updated");
    }
    if (formText(form, "action") === "revoke_access") {
      await repo.revokeAccess(formText(form, "user_id"));
      return redirect("/admin?notice=updated");
    }
    const created = await repo.createInvite(
      {
        email: formText(form, "email"),
        participantType: formText(form, "participant_type") as NewInviteInput["participantType"],
        citySlug: formText(form, "city"),
        affiliationNote: formText(form, "affiliation_note"),
        consentRecorded: formChecked(form, "consent"),
        days: Number(formText(form, "days") || 7),
      },
      locals.user.id,
    );
    const email = created.invite.email.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Invitation created</title><body style="font-family:sans-serif;background:#070708;color:#fff;padding:2rem;overflow-wrap:anywhere"><main><h1>Invitation created</h1><p role="status">Send this code privately to <strong>${email}</strong>. It is shown once and cannot be recovered. Expires ${created.invite.expiresAt}.</p><p style="font-family:monospace;font-size:1.25rem">${created.code}</p><p><a style="color:#fff;display:inline-block;padding:.5rem 0" href="/admin">Back to admin</a></p></main></body></html>`;
    return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
  } catch (error) {
    return fail(error, "/admin");
  }
};
