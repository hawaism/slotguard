"use client";

import { useState, type FormEvent } from "react";
import { btn } from "./ui";

export function UnlockForm({ next }: { next: string }) {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!passcode.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (res.ok) {
        // Full navigation so the proxy sees the new cookie on the next request.
        window.location.assign(next);
        return;
      }
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      setError(j.error ?? "Could not unlock. Try again.");
    } catch {
      setError("Could not reach the server. Try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2 text-sm font-medium">
        Passcode
        <input
          type="password"
          name="passcode"
          autoComplete="current-password"
          autoFocus
          required
          maxLength={200}
          value={passcode}
          onChange={(e) => setPasscode(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "unlock-error" : undefined}
          className="min-h-11 rounded-[22px] border border-line-strong bg-surface px-4 text-base font-normal text-foreground"
        />
      </label>
      {error ? (
        <p id="unlock-error" role="alert" className="text-sm text-bad">
          {error}
        </p>
      ) : null}
      <button type="submit" className={btn.primary} disabled={busy || !passcode.trim()}>
        {busy ? "Checking…" : "Unlock"}
      </button>
    </form>
  );
}
