/** The app's mark: a double circle on a page, the sign for a state that accepts. */
export function Logo() {
  return (
    <svg className="logo" viewBox="100 100 824 824" aria-hidden>
      <rect className="logo-tile" x="100" y="100" width="824" height="824" rx="185.4" />
      <rect
        className="logo-page"
        x="256.56"
        y="256.56"
        width="510.88"
        height="510.88"
        rx="85.828"
      />
      <g>
        <circle cx="512" cy="512" r="132" />
        <circle className="logo-dot" cx="512" cy="512" r="62" />
      </g>
    </svg>
  );
}
