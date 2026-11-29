import type { Metadata } from "next";
import { MISCONFIGURED_ERROR, readGate, safeNextPath } from "@/lib/auth/passcode";
import { UnlockForm } from "@/components/UnlockForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "SlotGuard: enter passcode", robots: { index: false } };

export default async function UnlockPage({ searchParams }: PageProps<"/unlock">) {
  const raw = (await searchParams).next;
  const next = safeNextPath(Array.isArray(raw) ? raw[0] : raw);
  const gate = readGate();

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="flex w-full max-w-[420px] flex-col gap-6 rounded-[var(--r-lg)] border border-line bg-surface p-8">
        <div className="flex items-center gap-2.5 text-[17px] font-semibold">
          <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full bg-accent" />
          SlotGuard
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">This demo is passcode protected</h1>
          <p className="text-sm text-muted">Each run calls a paid AI model, so access is limited to people with the passcode.</p>
        </div>
        {gate.mode === "misconfigured" ? (
          <p role="alert" className="text-sm text-bad">
            {MISCONFIGURED_ERROR}
          </p>
        ) : (
          <UnlockForm next={next} />
        )}
      </div>
    </main>
  );
}
