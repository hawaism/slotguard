/**
 * Demo passcode gate. Protects the LLM budget: without the passcode cookie, no page loads and no
 * API route runs. Uses Web Crypto only, so it works in `proxy.ts` and in route handlers alike.
 *
 * Cookie value: `<expiresAtMs>.<hex HMAC-SHA256(key = APP_PASSCODE, msg = "v1.<expiresAtMs>")>`.
 * It cannot be forged without the passcode, it expires on its own, and changing APP_PASSCODE
 * signs every existing visitor out.
 */

export const ACCESS_COOKIE = "slotguard_access";
export const ACCESS_TTL_MS = 12 * 60 * 60 * 1000;

export type Gate =
  | { mode: "locked"; passcode: string }
  | { mode: "misconfigured" }; // no APP_PASSCODE, in any environment: fail closed

export const MISCONFIGURED_ERROR = "APP_PASSCODE is not set, so the app is locked. Add it to .env.local (or your host's environment variables) and restart.";

export function readGate(env: Record<string, string | undefined> = process.env): Gate {
  const passcode = (env.APP_PASSCODE ?? "").trim();
  return passcode ? { mode: "locked", passcode } : { mode: "misconfigured" };
}

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}

/** Constant-time for equal-length inputs; callers compare fixed-length hex digests. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(s: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
}

/** Compares digests so neither the length nor the content of the passcode leaks through timing. */
export async function passcodeMatches(attempt: string, passcode: string): Promise<boolean> {
  return safeEqual(await sha256Hex(attempt), await sha256Hex(passcode));
}

export async function issueToken(passcode: string, now = Date.now()): Promise<string> {
  const exp = now + ACCESS_TTL_MS;
  return `${exp}.${await hmacHex(passcode, `v1.${exp}`)}`;
}

export async function verifyToken(token: string | undefined, passcode: string, now = Date.now()): Promise<boolean> {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const expRaw = token.slice(0, dot);
  const exp = Number(expRaw);
  if (!/^\d+$/.test(expRaw) || !Number.isSafeInteger(exp) || exp <= now) return false;
  return safeEqual(token.slice(dot + 1), await hmacHex(passcode, `v1.${exp}`));
}

export function readCookie(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq > -1 && part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return undefined;
}

export type AccessResult = { ok: true } | { ok: false; status: 401 | 503; error: string };

export async function checkAccess(cookieHeader: string | null, gate: Gate = readGate()): Promise<AccessResult> {
  if (gate.mode === "misconfigured") return { ok: false, status: 503, error: MISCONFIGURED_ERROR };
  const ok = await verifyToken(readCookie(cookieHeader, ACCESS_COOKIE), gate.passcode);
  return ok ? { ok: true } : { ok: false, status: 401, error: "Enter the demo passcode to continue." };
}

/** Route-handler guard: returns a JSON error response when access is denied, otherwise null. */
export async function denyUnlessUnlocked(req: Request): Promise<Response | null> {
  const r = await checkAccess(req.headers.get("cookie"));
  return r.ok ? null : Response.json({ error: r.error, locked: true }, { status: r.status });
}

/** Only same-site relative paths, so `?next=` can never redirect off the site. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}
