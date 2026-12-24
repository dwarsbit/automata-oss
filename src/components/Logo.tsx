/** The app's mark: a state that accepts, with the arrow of the start. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7.2" />
      <g>
        <circle cx="19" cy="16" r="8" />
        <circle cx="19" cy="16" r="3.6" />
        <path d="M3.5 16H9M6.5 13l3 3-3 3" />
      </g>
    </svg>
  );
}
