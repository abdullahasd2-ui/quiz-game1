/** The game logo, shared by the home hero and the entry screen. */
export function Logo() {
  return (
    <svg width="46" height="46" viewBox="0 0 60 60" aria-hidden>
      <circle cx="26" cy="34" r="20" fill="#111" stroke="#333" strokeWidth="2" />
      <circle cx="19" cy="26" r="4" fill="rgba(255,255,255,0.1)" />
      <rect x="23" y="13" width="6" height="6" rx="2" fill="#222" stroke="#444" strokeWidth="1.5" />
      <path d="M38 18 Q43 12 48 8" stroke="#888" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="48" cy="8" r="4" fill="#ff6b35" />
      <circle cx="51" cy="5" r="3" fill="#f7c948" />
      <circle cx="49" cy="3" r="2" fill="#fff" />
    </svg>
  );
}
