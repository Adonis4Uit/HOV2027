// Web Push without any outside library: message encryption (RFC 8291, aes128gcm of RFC 8188) and the sender's signature
// (VAPID, RFC 8292), with the WebCrypto of the runtime. Checked with the example of RFC 8291: scripts/check-push.mjs.

const enc = new TextEncoder();
export const b64u = (b: ArrayBuffer | Uint8Array) => {
  let s = "";
  for (const x of b instanceof Uint8Array ? b : new Uint8Array(b)) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
export const unb64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const join = (...p: Uint8Array[]) => {
  const out = new Uint8Array(p.reduce((n, x) => n + x.length, 0));
  let at = 0;
  for (const x of p) { out.set(x, at); at += x.length; }
  return out;
};

const EC = { name: "ECDH", namedCurve: "P-256" };
async function hkdf(salt: Uint8Array, key: Uint8Array, info: Uint8Array, bytes: number) {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: salt as BufferSource, info: info as BufferSource }, k, bytes * 8));
}

/** The message closed for one device: only that browser can open it. `fixed` is for the check with the example of the RFC. */
export async function seal(text: string, p256dh: string, auth: string, fixed?: { salt: Uint8Array; pair: CryptoKeyPair }) {
  const theirs = unb64u(p256dh), secret = unb64u(auth);
  if (theirs.length !== 65 || theirs[0] !== 4 || secret.length !== 16) throw new Error("bad_device_key");
  const pair = fixed?.pair ?? ((await crypto.subtle.generateKey(EC, true, ["deriveBits"])) as CryptoKeyPair);
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const ours = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const peer = await crypto.subtle.importKey("raw", theirs as BufferSource, EC, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: peer }, pair.privateKey, 256));
  const ikm = await hkdf(secret, shared, join(enc.encode("WebPush: info\0"), theirs, ours), 32);
  const cek = await hkdf(salt, ikm, enc.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, enc.encode("Content-Encoding: nonce\0"), 12);
  const key = await crypto.subtle.importKey("raw", cek as BufferSource, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce as BufferSource }, key, join(enc.encode(text), new Uint8Array([2])) as BufferSource));
  const head = new Uint8Array(21);
  head.set(salt); new DataView(head.buffer).setUint32(16, 4096); head[20] = ours.length;
  return join(head, ours, body);
}

export type Keys = { public_key: string; private_jwk: JsonWebKey };
/** A new key pair of the house (made once, by the function itself). */
export async function makeKeys(): Promise<Keys> {
  const p = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  return { public_key: b64u(await crypto.subtle.exportKey("raw", p.publicKey)), private_jwk: await crypto.subtle.exportKey("jwk", p.privateKey) };
}

/** The signature that tells the push service who is sending: one for each service, good for twelve hours. */
export async function vapid(endpoint: string, keys: Keys, contact: string, now = Date.now()) {
  const part = (o: unknown) => b64u(enc.encode(JSON.stringify(o)));
  const data = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact })}`;
  const key = await crypto.subtle.importKey("jwk", keys.private_jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(data));
  return `vapid t=${data}.${b64u(sig)}, k=${keys.public_key}`;
}

/** Only the push services of the browsers: an address typed by hand can never make the house call something else. */
export const PUSH_HOST = /^https:\/\/(?:[a-z0-9-]+\.)*(?:fcm\.googleapis\.com|google\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)\//;

export async function deliver(d: { endpoint: string; p256dh: string; auth: string }, payload: unknown, keys: Keys, o: { contact: string; ttl: number; urgency?: "low" | "normal" | "high"; signal?: AbortSignal }) {
  if (!PUSH_HOST.test(d.endpoint)) return 410;
  const body = await seal(JSON.stringify(payload), d.p256dh, d.auth);
  const r = await fetch(d.endpoint, {
    method: "POST",
    headers: { Authorization: await vapid(d.endpoint, keys, o.contact), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: String(o.ttl), Urgency: o.urgency ?? "normal" },
    body: body as BodyInit,
    signal: o.signal ?? AbortSignal.timeout(9000),
  });
  await r.body?.cancel();
  return r.status;
}
