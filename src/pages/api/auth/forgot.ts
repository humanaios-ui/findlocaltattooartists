export const prerender = false;

import type { APIRoute } from "astro";
import { AppError } from "../../../lib/errors";
import { fail, formText, linkOrigin, readForm, redirect } from "../../../lib/http";
import { readEnv, resolveMode } from "../../../lib/mode";
import { assertTurnstile, clientAddress, rateLimit } from "../../../lib/rate-limit";
import { RESET_PATH } from "../../../lib/recovery";
import { getRepository } from "../../../lib/repository";
import { tryDeliver } from "../../../lib/notify";

const BACK = "/artist/forgot-password";

export const POST: APIRoute = async (context) => {
  try {
    const { request } = context;
    const form = await readForm(request);
    const ip = clientAddress(() => context.clientAddress);
    const email = formText(form, "email").trim().toLowerCase();
    await rateLimit(`forgot:${ip}`, 5, 60 * 60 * 1000);
    // Per address too, so one inbox cannot be flooded from many IPs. The key does not depend on whether an account exists.
    if (email) await rateLimit(`forgot-email:${email}`, 3, 60 * 60 * 1000);
    await assertTurnstile(formText(form, "cf-turnstile-response"), ip, readEnv());
    const mode = resolveMode(readEnv());
    if (mode.mode === "misconfigured") throw new AppError("config", mode.message);
    const repo = await getRepository();
    const redirectTo = `${linkOrigin(request, readEnv())}${RESET_PATH}`;
    const messages = await repo.requestPasswordReset(email, redirectTo);
    // Demo mode only: send through the demo inbox. Supabase sends its own email and returns no messages.
    // A delivery failure is logged, not shown, so the reply is the same whether or not an account exists.
    if (messages.length > 0) await tryDeliver(messages, repo, context.locals.demo);
    // Same reply for every valid address. Whether an email arrives is not verified here.
    return redirect(`${BACK}?notice=reset-sent`);
  } catch (error) {
    return fail(error, BACK);
  }
};
