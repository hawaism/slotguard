import { afterEach, describe, expect, it, vi } from "vitest";
import { ACCESS_COOKIE, ACCESS_TTL_MS, checkAccess, issueToken, passcodeMatches, readGate, safeNextPath, verifyToken } from "./passcode";
import { POST as orchestrate } from "@/app/api/orchestrate/route";
import { POST as unlock } from "@/app/api/unlock/route";
import { GET as health } from "@/app/api/health/route";

afterEach(() => vi.unstubAllEnvs());

describe("readGate", () => {
  it("is locked with a passcode and fails closed without one, in every environment", () => {
    expect(readGate({ NODE_ENV: "development", APP_PASSCODE: " s3cret " })).toEqual({ mode: "locked", passcode: "s3cret" });
    for (const NODE_ENV of ["development", "test", "production"]) {
      expect(readGate({ NODE_ENV })).toEqual({ mode: "misconfigured" });
      expect(readGate({ NODE_ENV, APP_PASSCODE: "  " })).toEqual({ mode: "misconfigured" });
    }
  });

  it("locks the routes with 503 when APP_PASSCODE is missing", async () => {
    vi.stubEnv("APP_PASSCODE", "");
    expect((await health(new Request("http://localhost/api/health"))).status).toBe(503);
    expect((await unlock(post("http://localhost/api/unlock", { passcode: "anything" }))).status).toBe(503);
  });
});

describe("tokens", () => {
  it("verifies its own token and rejects tampered, expired, or other-passcode tokens", async () => {
    const now = 1_000_000;
    const t = await issueToken("pw", now);
    expect(await verifyToken(t, "pw", now)).toBe(true);
    expect(await verifyToken(t, "other", now)).toBe(false);
    expect(await verifyToken(t, "pw", now + ACCESS_TTL_MS + 1)).toBe(false);
    const [exp, sig] = t.split(".");
    expect(await verifyToken(`${Number(exp) + 1}.${sig}`, "pw", now)).toBe(false);
    expect(await verifyToken("garbage", "pw", now)).toBe(false);
    expect(await verifyToken(undefined, "pw", now)).toBe(false);
  });

  it("compares passcodes exactly", async () => {
    expect(await passcodeMatches("pw", "pw")).toBe(true);
    expect(await passcodeMatches("pW", "pw")).toBe(false);
  });
});

describe("checkAccess", () => {
  it("reads the cookie among others", async () => {
    const gate = { mode: "locked", passcode: "pw" } as const;
    const t = await issueToken("pw");
    expect((await checkAccess(`a=1; ${ACCESS_COOKIE}=${encodeURIComponent(t)}; b=2`, gate)).ok).toBe(true);
    expect(await checkAccess(null, gate)).toMatchObject({ ok: false, status: 401 });
    expect(await checkAccess(null, { mode: "misconfigured" })).toMatchObject({ ok: false, status: 503 });
  });
});

describe("safeNextPath", () => {
  it("only allows same-site paths", () => {
    expect(safeNextPath("/#desk")).toBe("/#desk");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
  });
});

function post(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
}

describe("routes with APP_PASSCODE set", () => {
  it("blocks orchestrate and health without the cookie, before any LLM work", async () => {
    vi.stubEnv("APP_PASSCODE", "pw");
    const res = await orchestrate(post("http://localhost/api/orchestrate", { presetId: "A" }));
    expect(res.status).toBe(401);
    expect(await res.json()).toMatchObject({ locked: true });
    expect((await health(new Request("http://localhost/api/health"))).status).toBe(401);
  });

  it("rejects a wrong passcode and issues an HttpOnly cookie for the right one", async () => {
    vi.stubEnv("APP_PASSCODE", "pw");
    const headers = { "x-forwarded-for": "10.0.0.1" };
    expect((await unlock(post("http://localhost/api/unlock", { passcode: "nope" }, headers))).status).toBe(401);
    const ok = await unlock(post("http://localhost/api/unlock", { passcode: "pw" }, headers));
    expect(ok.status).toBe(200);
    const cookie = ok.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${ACCESS_COOKIE}=`);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    const value = cookie.split(";")[0];
    expect((await health(new Request("http://localhost/api/health", { headers: { cookie: value } }))).status).toBe(200);
  });

  it("rate-limits repeated wrong guesses per IP", async () => {
    vi.stubEnv("APP_PASSCODE", "pw");
    const headers = { "x-forwarded-for": "10.0.0.2" };
    for (let i = 0; i < 8; i++) expect((await unlock(post("http://localhost/api/unlock", { passcode: "x" }, headers))).status).toBe(401);
    expect((await unlock(post("http://localhost/api/unlock", { passcode: "pw" }, headers))).status).toBe(429);
  });
});
