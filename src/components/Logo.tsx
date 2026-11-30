/** SlotGuard mark: a shield with a check, on an accent tile. Decorative; the wordmark carries the name. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 32 32" fill="none" className="shrink-0">
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path
        d="M16 6.5 8.5 9.4v6.1c0 4.6 3.1 8.5 7.5 9.9 4.4-1.4 7.5-5.3 7.5-9.9V9.4L16 6.5Z"
        stroke="var(--on-accent)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="m12.6 15.9 2.4 2.4 4.6-4.8" stroke="var(--on-accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ size }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5 text-[17px] font-semibold">
      <LogoMark size={size} />
      SlotGuard
    </span>
  );
}
