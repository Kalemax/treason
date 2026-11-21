/** The back of every card. Fills the width of its parent (aspect 5:7). */
export function CardBack() {
  return (
    <svg viewBox="0 0 200 280" className="cardback" role="img" aria-label="Face-down card">
      <defs>
        <pattern id="back-pat" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="20" height="20" fill="#1a1620" />
          <rect width="10" height="10" fill="#221c2a" />
        </pattern>
      </defs>
      <rect width="200" height="280" rx="10" fill="url(#back-pat)" />
      <rect x="12" y="12" width="176" height="256" rx="8" fill="none" stroke="#c9a24a" strokeOpacity="0.6" strokeWidth="2" />
      <circle cx="100" cy="140" r="42" fill="#14111a" stroke="#c9a24a" strokeWidth="2.5" />
      <path d="M78 120 L122 120 L122 128 L104 128 L104 166 L96 166 L96 128 L78 128 Z" fill="#c9a24a" />
    </svg>
  );
}
