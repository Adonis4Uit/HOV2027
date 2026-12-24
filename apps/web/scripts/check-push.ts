/** npx tsx scripts/check-push.ts — the notifications of the phone: our encryption gives byte for byte the example of RFC 8291 (section 5), a device opens it, and the signature is valid. */
import { dayCard } from "../src/lib/day-card";
import { cardOf } from "../../../supabase/functions/hov-push/card";
import { b64u, makeKeys, PUSH_HOST, seal, unb64u, vapid } from "../../../supabase/functions/hov-push/webpush";

const RFC = {
  text: "When I grow up, I want to be a watermelon",
  dev: { pub: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", priv: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
  srv: { pub: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8", priv: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw" },
  salt: "DGv6ra1nlYgDCS1FRnbzlw",
  out: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};
const jwk = (pub: string, d: string): JsonWebKey => { const p = unb64u(pub); return { kty: "EC", crv: "P-256", x: b64u(p.slice(1, 33)), y: b64u(p.slice(33)), d, ext: true }; };
const EC = { name: "ECDH", namedCurve: "P-256" };
let bad = 0;
const say = (ok: boolean, t: string) => { if (!ok) bad++; console.log(ok ? "ok " : "NO ", t); };

async function open(box: Uint8Array, dev: { pub: string; priv: string; auth: string }) {
  const e = new TextEncoder(), salt = box.slice(0, 16), ours = box.slice(21, 21 + box[20]!), body = box.slice(21 + box[20]!);
  const kd = async (s: Uint8Array, k: Uint8Array, i: Uint8Array, n: number) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: s as BufferSource, info: i as BufferSource }, await crypto.subtle.importKey("raw", k as BufferSource, "HKDF", false, ["deriveBits"]), n * 8));
  const priv = await crypto.subtle.importKey("jwk", jwk(dev.pub, dev.priv), EC, false, ["deriveBits"]);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", ours as BufferSource, EC, false, []) }, priv, 256));
  const ikm = await kd(unb64u(dev.auth), shared, new Uint8Array([...e.encode("WebPush: info\0"), ...unb64u(dev.pub), ...ours]), 32);
  const key = await crypto.subtle.importKey("raw", (await kd(salt, ikm, e.encode("Content-Encoding: aes128gcm\0"), 16)) as BufferSource, "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: (await kd(salt, ikm, e.encode("Content-Encoding: nonce\0"), 12)) as BufferSource }, key, body as BufferSource));
  return new TextDecoder().decode(plain.slice(0, plain.lastIndexOf(2)));
}

async function main() {
  const k = jwk(RFC.srv.pub, RFC.srv.priv), pubOnly = { ...k, d: undefined };
  const pair = { privateKey: await crypto.subtle.importKey("jwk", k, EC, true, ["deriveBits"]), publicKey: await crypto.subtle.importKey("jwk", pubOnly, EC, true, []) };
  say(b64u(await seal(RFC.text, RFC.dev.pub, RFC.dev.auth, { salt: unb64u(RFC.salt), pair })) === RFC.out, "same bytes as the example of RFC 8291");
  const t = JSON.stringify({ t: "La tua carta del giorno: L'Atelier", b: "Źródło światła — ąęłó ✦" });
  say((await open(await seal(t, RFC.dev.pub, RFC.dev.auth), RFC.dev)) === t, "a device opens a new message, letters with accents too");
  const keys = await makeKeys(), h = await vapid("https://fcm.googleapis.com/fcm/send/abc", keys, "mailto:x@y.pl");
  const [, jwt, pk] = h.match(/^vapid t=([^,]+), k=(.+)$/)!, [a, b, s] = jwt!.split(".") as [string, string, string];
  const ver = await crypto.subtle.importKey("raw", unb64u(pk!) as BufferSource, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  say(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, ver, unb64u(s) as BufferSource, new TextEncoder().encode(`${a}.${b}`)), "signature of the house valid");
  const c = JSON.parse(new TextDecoder().decode(unb64u(b)));
  say(c.aud === "https://fcm.googleapis.com" && c.exp - Date.now() / 1000 < 86400 && unb64u(pk!).length === 65, "signature: right service, less than 24 hours");
  for (const [u, ok] of [["https://fcm.googleapis.com/fcm/send/x", true], ["https://updates.push.services.mozilla.com/wpush/v2/x", true], ["https://web.push.apple.com/x", true], ["https://wns2-am3p.notify.windows.com/w/?token=x", true], ["https://fcm.googleapis.com.evil.pl/x", false], ["https://evil.pl/fcm.googleapis.com/", false], ["http://fcm.googleapis.com/x", false], ["https://evilgoogle.com/x", false]] as const) say(PUSH_HOST.test(u) === ok, `${ok ? "accepted" : "refused"}: ${u}`);
  let same = true;
  for (let i = 0; i < 400; i++) { const d = new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10); for (const p of ["guest", "1990-03-15", "1977-10-19"]) { const n = dayCard(d, p); if (n !== cardOf(d, p) || n < 1 || n > 22) same = false; } }
  say(same, "the notification shows the same card as the app (400 days, three people)");
  console.log(bad ? `${bad} mistakes` : "all right"); process.exit(bad ? 1 : 0);
}
void main();
