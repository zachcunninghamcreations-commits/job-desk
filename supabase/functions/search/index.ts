import { handle } from "./handler.mjs";
const e = (k: string) => Deno.env.get(k) ?? "";
let key = e("SUPABASE_SERVICE_ROLE_KEY");
if (!key) { try { key = JSON.parse(e("SUPABASE_SECRET_KEYS")).default ?? ""; } catch { /* not set */ } }
Deno.serve((req: Request) => handle(req, {
  SUPABASE_URL: e("SUPABASE_URL"), SERVICE_KEY: key,
  ALLOWED_ORIGIN: e("ALLOWED_ORIGIN") || "https://zachcunninghamcreations-commits.github.io",
  USAJOBS_KEY: e("USAJOBS_KEY"), USAJOBS_EMAIL: e("USAJOBS_EMAIL"), ADZUNA_ID: e("ADZUNA_ID"), ADZUNA_KEY: e("ADZUNA_KEY"),
}));
