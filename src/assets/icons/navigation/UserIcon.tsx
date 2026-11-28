// D-075: the user preferences item, last in both navbars.
export default function UserIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      className="nav-icon"
      aria-hidden="true"
      focusable="false"
    >
      <circle
        className="nc-trace"
        cx="12"
        cy="12"
        r="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        className="nc-trace"
        d="M6.4 18.6c1.2-2.6 3.3-3.9 5.6-3.9s4.4 1.3 5.6 3.9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle className="nc-core" cx="12" cy="9.6" r="2.8" />
    </svg>
  );
}
