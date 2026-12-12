/**
 * The tilted cross and arc from public/logo.png, redrawn with a solid cross.
 * The original's hairlines and lettering disappear at header sizes.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 80" className={className} aria-hidden="true" focusable="false">
      <path
        d="M14 38C12 20 22 11 38 8C62 3 84 12 98 27C82 18 62 14 46 19C36 22 24 27 14 38Z"
        fill="currentColor"
      />
      <g transform="rotate(-20 40 50)" fill="currentColor">
        <rect x="31" y="26" width="18" height="48" rx="5" />
        <rect x="16" y="41" width="48" height="18" rx="5" />
      </g>
    </svg>
  );
}
