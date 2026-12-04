export const prerender = false;

import type { APIRoute } from "astro";
import { AppError } from "../../../lib/errors";
import { fail, formText, readForm, redirect } from "../../../lib/http";
import { readEnv, resolveMode } from "../../../lib/mode";
import { clientAddress, rateLimit } from "../../../lib/rate-limit";
import { isResetTokenHash } from "../../../lib/recovery";
import { getRepository } from "../../../lib/repository";

export const POST: APIRoute = async (context) => {
  let back = "/artist/forgot-password";
  try {
    const { request } = context;
    const form = await readForm(request);
    const token = formText(form, "token_hash");
    // Send the person back to the same link on a fixable error (for example a short password).
    if (isResetTokenHash(token)) back = `/artist/reset-password?token_hash=${encodeURIComponent(token)}&type=recovery`;
    const ip = clientAddress(() => context.clientAddress);
    await rateLimit(`reset:${ip}`, 10, 60 * 60 * 1000);
    const mode = resolveMode(readEnv());
    if (mode.mode === "misconfigured") throw new AppError("config", mode.message);
    await (await getRepository()).resetPassword({ tokenHash: token, password: formText(form, "password") });
    return redirect("/artist/login?notice=password-updated");
  } catch (error) {
    // A used or expired link cannot be retried, so send the person to ask for a new one.
    if (error instanceof AppError && error.code === "reset-link") return fail(error, "/artist/forgot-password");
    return fail(error, back);
  }
};
