import { NextResponse } from "next/server";
import { denyUnlessUnlocked } from "@/lib/auth/passcode";
import { LlmConfigError, describeProvider, readLlmConfig } from "@/lib/llm/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Config check only: no LLM call, never returns key values or base URLs. */
export async function GET(req: Request) {
  const denied = await denyUnlessUnlocked(req);
  if (denied) return denied;

  try {
    const cfg = readLlmConfig();
    return NextResponse.json({
      status: "ok",
      llm: { configured: true, provider: cfg.provider, providerLabel: describeProvider(cfg), models: cfg.models },
    });
  } catch (err) {
    const message = err instanceof LlmConfigError ? err.message : "LLM config could not be read.";
    return NextResponse.json({
      status: "ok",
      llm: { configured: false, provider: (process.env.LLM_PROVIDER ?? "litellm").trim() || "litellm", error: message },
    });
  }
}
