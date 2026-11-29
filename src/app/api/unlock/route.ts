import { z } from "zod";
import { ACCESS_COOKIE, ACCESS_TTL_MS, MISCONFIGURED_ERROR, issueToken, passcodeMatches, readGate } from "@/lib/auth/passcode";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({ passcode: z.string().min(1).max(200) });

/** Per-IP brute-force limit. In-memory, so per server instance: enough for a demo, not a real auth system. */
const MAX_FAILURES = 8;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; resetAt: number }>();

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
}

function tooManyFailures(ip: string, now: number): boolean {
  const f = failures.get(ip);
  if (!f || f.resetAt <= now) return false;
  return f.count >= MAX_FAILURES;
}

function recordFailure(ip: string, now: number) {
  const f = failures.get(ip);
  if (!f || f.resetAt <= now) failures.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  else f.count++;
  if (failures.size > 10_000) for (const [k, v] of failures) if (v.resetAt <= now) failures.delete(k);
}

export async function POST(req: Request) {
  const gate = readGate();
  if (gate.mode === "misconfigured") return Response.json({ error: MISCONFIGURED_ERROR }, { status: 503 });

  const ip = clientIp(req);
  const now = Date.now();
  if (tooManyFailures(ip, now)) {
    return Response.json({ error: "Too many wrong passcodes. Try again in 15 minutes." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Request body must be JSON." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success || !(await passcodeMatches(parsed.data.passcode.trim(), gate.passcode))) {
    recordFailure(ip, now);
    return Response.json({ error: "That passcode is not right." }, { status: 401 });
  }

  failures.delete(ip);
  const token = await issueToken(gate.passcode, now);
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  const res = Response.json({ ok: true });
  res.headers.append(
    "set-cookie",
    `${ACCESS_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(ACCESS_TTL_MS / 1000)}${secure}`,
  );
  return res;
}
