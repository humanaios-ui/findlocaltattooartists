export const prerender = false;

import type { APIRoute } from "astro";
import { AppError, isAppError } from "../../../lib/errors";
import { fail, formText, readForm, redirect } from "../../../lib/http";
import { readEnv, resolveMode } from "../../../lib/mode";
import { clientAddress, rateLimit } from "../../../lib/rate-limit";
import { getRepository } from "../../../lib/repository";

export const POST: APIRoute = async (context) => {
  let token = "";
  try {
    const form = await readForm(context.request);
    await rateLimit(`reset:${clientAddress(() => context.clientAddress)}`, 10, 60 * 60 * 1000);
    const mode = resolveMode(readEnv());
    if (mode.mode === "misconfigured") throw new AppError("config", mode.message);
    const password = formText(form, "password");
    token = formText(form, "token_hash");
    // A mismatch is rejected before the provider is called, so the one-time link is not consumed.
    if (password !== formText(form, "password_confirm")) {
      return redirect(`/artist/reset?token_hash=${encodeURIComponent(token)}&error=password-mismatch`);
    }
    const outcome = await (await getRepository()).completePasswordReset(token, password);
    switch (outcome) {
      case "completed":
        return redirect("/artist/login?notice=reset-done");
      case "password_changed_sessions_unconfirmed":
        return redirect("/artist/login?error=reset-sessions-unconfirmed");
      case "unknown":
        return redirect("/artist/login?error=reset-unknown");
      case "not_changed":
        return redirect("/artist/forgot?error=reset-failed");
      default:
        return redirect("/artist/forgot?error=reset-invalid");
    }
  } catch (error) {
    const back = isAppError(error) && error.code === "password" && token
      ? `/artist/reset?token_hash=${encodeURIComponent(token)}`
      : "/artist/forgot";
    return fail(error, back);
  }
};
