/** The app's mark: a double circle, the sign for a state that accepts. */
export function Logo() {
  return (
    <svg className="logo" viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="7.2" />
      <g transform="translate(6 6) scale(.2)">
        <path
          fillRule="evenodd"
          d="M0 50a50 50 0 1 1 100 0a50 50 0 1 1-100 0zM15 50a35 35 0 1 0 70 0a35 35 0 1 0-70 0z"
        />
        <circle cx="50" cy="50" r="22" />
      </g>
    </svg>
  );
}
