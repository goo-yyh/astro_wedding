import type { APIRoute } from "astro";
import { publisher } from "../data/adsense";

export function getStaticPaths() {
  return publisher ? [{ params: { seller: "ads" } }] : [];
}

export const GET: APIRoute = () =>
  new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
