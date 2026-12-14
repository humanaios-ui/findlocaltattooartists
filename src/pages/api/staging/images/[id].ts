export const prerender = false;
import type { APIRoute } from "astro";
import { closed } from "../../../../../staging/s1-e3/request-boundary";
export const GET: APIRoute = async ({locals,params}) => {
  if (!locals.protectedMarketplace || !params.id) return closed(404);
  return locals.protectedMarketplace.image(params.id);
};
