export const prerender = false;

import type { APIRoute } from "astro";
import { AppError } from "../../../lib/errors";
import { fail, formText, readForm, redirect } from "../../../lib/http";
import { readEnv, resolveMode } from "../../../lib/mode";
import { assertTurnstile, clientAddress, rateLimit } from "../../../lib/rate-limit";
import { getRepository } from "../../../lib/repository";

export const POST: APIRoute = async (context) => {
  try {
    const form = await readForm(context.request);
    const ip = clientAddress(() => context.clientAddress);
    await rateLimit(`forgot:${ip}`, 5, 60 * 60 * 1000);
    await assertTurnstile(formText(form, "cf-turnstile-response"), ip, readEnv());
    const mode = resolveMode(readEnv());
    if (mode.mode === "misconfigured") throw new AppError("config", mode.message);
    const email = formText(form, "email");
    await rateLimit(`forgot-email:${email.trim().toLowerCase()}`, 3, 60 * 60 * 1000);
    await (await getRepository()).requestPasswordReset(email);
    return redirect("/artist/forgot?notice=reset-sent");
  } catch (error) {
    return fail(error, "/artist/forgot");
  }
};
