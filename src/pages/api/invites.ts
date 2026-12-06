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
    if (formText(form, "action") === "revoke") {
      await repo.revokeInvite(formText(form, "id"));
      return redirect("/admin?notice=updated");
    }
    if (formText(form, "action") === "revoke_access") {
      await repo.revokeAccess(formText(form, "user_id"));
      return redirect("/admin?notice=updated");
    }
    if (formText(form, "action") === "delete_identity") {
      const outcome = await repo.deleteUnadmittedIdentity(formText(form, "user_id"));
      return redirect(outcome === "deleted" ? "/admin?notice=updated" : "/admin?error=forbidden");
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
    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Invitation created</title><body style="font-family:sans-serif;background:#070708;color:#fff;padding:2rem"><h1>Invitation created</h1><p>Send this code privately to <strong>${created.invite.email.replace(/[<>&"]/g, "")}</strong>. It is shown once and cannot be recovered. Expires ${created.invite.expiresAt}.</p><p style="font-family:monospace;font-size:1.25rem">${created.code}</p><p><a style="color:#fff" href="/admin">Back to admin</a></p></body></html>`;
    return new Response(html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "private, no-store" } });
  } catch (error) {
    return fail(error, "/admin");
  }
};
