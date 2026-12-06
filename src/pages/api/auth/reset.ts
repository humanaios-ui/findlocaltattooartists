export const prerender = false;

import type { APIRoute } from "astro";
import { AppError } from "../../../lib/errors";
import { fail, formText, readForm, redirect } from "../../../lib/http";
import { readEnv, resolveMode } from "../../../lib/mode";
import { clientAddress, rateLimit } from "../../../lib/rate-limit";
import { getRepository } from "../../../lib/repository";

export const POST: APIRoute = async (context) => {
  try {
    const form = await readForm(context.request);
    await rateLimit(`reset:${clientAddress(() => context.clientAddress)}`, 10, 60 * 60 * 1000);
    const mode = resolveMode(readEnv());
    if (mode.mode === "misconfigured") throw new AppError("config", mode.message);
    const password = formText(form, "password");
    if (password !== formText(form, "password_confirm")) throw new AppError("password-mismatch");
    const ok = await (await getRepository()).completePasswordReset(formText(form, "token_hash"), password);
    if (!ok) return redirect("/artist/forgot?error=reset-invalid");
    return redirect("/artist/login?notice=reset-done");
  } catch (error) {
    return fail(error, "/artist/forgot");
  }
};
