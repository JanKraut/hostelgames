// Runs for every page, in dev and in the build: root-relative addresses (/de/, /assets/…) get the path
// prefix of the page's site (packages/core/lib/urls.js). astro/page.astro sets the prefix in
// Astro.locals.prefix while it renders, so it is read after the page is done.
import { prefixUrls } from "../packages/core/lib/urls.js";

export async function onRequest(context, next) {
  const response = await next();
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return response;
  const html = await response.text();
  return new Response(prefixUrls(html, context.locals.prefix), { status: response.status, headers: response.headers });
}
