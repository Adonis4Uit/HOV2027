// hov-sign: gives the Android signing key to the GitHub build of the House of Venus apps, and to nothing else.
//
// The repository is public, so the key cannot live in it. The build asks GitHub for a short-lived OIDC token
// (audience "hov-sign"), sends it here, and this function checks that the token was signed by GitHub for this
// repository (by its numeric ids, which never change), for the main branch or a native-v* tag, for the workflow
// .github/workflows/native.yml, and for a push or a manual run. Pull requests from forks never get such a token.
//
// The key is in Supabase Vault (secrets hov_android_ks = PKCS12 keystore in base64, hov_android_pass = its
// password, the same for the store and the key), read through public.native_sign_key() with the service role
// (supabase/sql/2026-12-19_native_sign.sql). Deployed with verify_jwt off: the GitHub token is the only way in.
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5.9.6";

const ISSUER = "https://token.actions.githubusercontent.com";
const JWKS = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks`));
const REPO_ID = "1496852750"; // Adonis4Uit/HOV2027
const OWNER_ID = "226127874"; // Adonis4Uit
const WORKFLOW = "/.github/workflows/native.yml@";
const EVENTS = new Set(["push", "workflow_dispatch"]);
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json(405, { error: "method" });
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "token" });
  try {
    const { payload: p } = await jwtVerify(token, JWKS, { issuer: ISSUER, audience: "hov-sign" });
    const ref = String(p.ref ?? "");
    const okRef = ref === "refs/heads/main" || /^refs\/tags\/native-v\d+\.\d+\.\d+$/.test(ref);
    const okWf = String(p.workflow_ref ?? "").includes(WORKFLOW);
    if (String(p.repository_id) !== REPO_ID || String(p.repository_owner_id) !== OWNER_ID || !okRef || !okWf || !EVENTS.has(String(p.event_name))) {
      console.log("refused", p.repository, ref, p.event_name, p.workflow_ref);
      return json(403, { error: "not this build" });
    }
    const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/native_sign_key`, {
      method: "POST",
      headers: { apikey: SR, authorization: `Bearer ${SR}`, "content-type": "application/json" },
      body: "{}",
    });
    const k = r.ok ? await r.json() : {};
    const ks = String(k?.ks ?? "");
    const pass = String(k?.pass ?? "");
    if (!ks || !pass) return json(500, { error: "key missing" });
    console.log("key given", p.repository, ref, p.run_id);
    return json(200, { ks, pass, alias: "hovapp" });
  } catch (e) {
    console.log("bad token", String((e as Error)?.message ?? e).slice(0, 120));
    return json(401, { error: "token" });
  }
});
