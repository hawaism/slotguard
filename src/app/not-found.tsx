import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/SiteChrome";
import { btn } from "@/components/ui";

export const metadata: Metadata = {
  title: "Page not found · SlotGuard",
};

export default function NotFound() {
  return (
    <>
      <main className="flex flex-1 items-center justify-center px-4 py-24">
        <div className="flex max-w-[560px] flex-col items-center gap-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent-border bg-accent-bg px-3 py-1 text-xs font-semibold text-accent-text">
            <span aria-hidden="true" className="breathe inline-block h-2 w-2 rounded-full bg-accent" />
            404 · Page not found
          </span>
          <h1 className="text-[clamp(32px,5vw,48px)] leading-tight font-semibold tracking-[-0.025em] text-balance">
            Looks like you&apos;re lost.
          </h1>
          <p className="text-muted">
            This page isn&apos;t on the schedule. Let&apos;s get you back to the front desk, where the AI team is ready to fill the next empty chair.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className={btn.primary}>
              Back to SlotGuard
            </Link>
            <Link href="/#desk" className={btn.secondary}>
              Run a demo
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
