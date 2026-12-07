/**
 * The wordmark, drawn rather than set.
 *
 * The mark is a small board composition — one tall lane, one short lane and
 * two cards — so the logo says what the product is without needing a tagline
 * underneath it. Everything inherits currentColor so a single `color` on the
 * parent re-themes it.
 */
export default function Logo({ size = 30, showWord = true, className = '' }) {
  return (
    <span className={`brandmark ${className}`} aria-label="FlowBoard">
      <svg
        className="brandmark__mark"
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="10" height="11" rx="3.2" fill="currentColor" />
        <rect x="3" y="18" width="10" height="10" rx="3.2" fill="currentColor" opacity="0.38" />
        <rect x="16" y="4" width="13" height="7" rx="2.6" fill="currentColor" opacity="0.62" />
        <rect x="16" y="14" width="13" height="14" rx="3.2" fill="currentColor" opacity="0.32" />
      </svg>
      {showWord && <span className="brandmark__word">FlowBoard</span>}
    </span>
  );
}
