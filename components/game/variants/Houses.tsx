"use client";
// Rose & Thorn: the houses and the Alms box.
import type { CSSProperties } from "react";
import { HOUSES, type House } from "@/lib/variants/roseThorn";

/**
 * A house's glyph. The Rose is round (a bloom), the Thorn is all points (a briar spike), so the
 * two read apart by shape alone, not only by colour.
 */
export function HouseGlyph({ house, size = 16, className = "" }: { house: House; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={`house-glyph ${house} ${className}`} aria-hidden="true">
      <HouseGlyphPaths house={house} />
      {house === "rose" ? (
        <path d="M12 9.2a2.8 2.8 0 1 1-2.6 3.9M12 10.9a1.2 1.2 0 1 1-1.1 1.6" fill="none" stroke="#5a1730" strokeWidth="1.1" strokeLinecap="round" />
      ) : (
        <path d="M12 7.6 13.2 12 12 16.4 10.8 12z" fill="#27370f" opacity="0.55" />
      )}
    </svg>
  );
}

/** "With the Rose" as a small tinted chip: glyph and name. */
export function HouseChip({ house, compact = false }: { house: House; compact?: boolean }) {
  const h = HOUSES[house];
  return (
    <span
      className={`house-chip house-${house}${compact ? " compact" : ""}`}
      style={{ "--house": h.color } as CSSProperties}
      title={`With the ${h.name}`}
      role="img"
      aria-label={`With the ${h.name}`}
    >
      <HouseGlyph house={house} size={compact ? 12 : 14} />
      {!compact && <span className="house-name">{h.name}</span>}
    </span>
  );
}

/** Both houses at once, split down the middle: used for the house actions and announcements. */
export function HousesGlyph({ size = 30, className = "gen-icon" }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={className} aria-hidden="true">
      <g transform="translate(0 4) scale(0.75)">
        <HouseGlyphPaths house="rose" />
      </g>
      <g transform="translate(14 10) scale(0.75)">
        <HouseGlyphPaths house="thorn" />
      </g>
    </svg>
  );
}

function HouseGlyphPaths({ house }: { house: House }) {
  const c = HOUSES[house].color;
  if (house === "rose")
    return (
      <>
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx="12" cy="6.6" r="4.6" fill={c} stroke="#5a1730" strokeWidth="1.1" transform={`rotate(${a} 12 12)`} />
        ))}
        <circle cx="12" cy="12" r="5.2" fill={c} stroke="#5a1730" strokeWidth="1.1" />
      </>
    );
  return (
    <path
      d="M12 1.2 14 8.3 21.4 6.6 16 12l5.4 5.4-7.4-1.7L12 22.8l-2-7.1-7.4 1.7L8 12 2.6 6.6 10 8.3z"
      fill={c}
      stroke="#27370f"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
  );
}

/** The Alms box: a small wooden coffer in the middle of the table, with its count. */
export function AlmsBox({ count }: { count: number }) {
  return (
    <div className={`alms${count ? " has-coins" : " empty"}`} aria-label={`Alms box: ${count} coin${count === 1 ? "" : "s"}`}>
      {/* keyed on the count so it bumps whenever it is fed or emptied */}
      <svg key={count} viewBox="0 0 48 40" className="alms-art" aria-hidden="true">
        <path d="M5 16h38v18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#5a3418" stroke="#2a1608" strokeWidth="1.4" />
        <path d="M5 22h38M5 29h38" stroke="#3b210d" strokeWidth="1" opacity="0.7" />
        <rect x="20" y="19" width="8" height="7" rx="1.2" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="0.9" />
        {count > 0 &&
          Array.from({ length: Math.min(count, 5) }, (_, i) => (
            <ellipse key={i} cx={16 + ((i * 7) % 18)} cy={14 - Math.floor(i / 3) * 2.6} rx="5" ry="2" fill="var(--gold)" stroke="var(--gold-3)" strokeWidth="0.8" />
          ))}
        <path d="M3 16 9 8h30l6 8z" fill="#7a4a22" stroke="#2a1608" strokeWidth="1.4" strokeLinejoin="round" opacity={count ? 0.35 : 1} />
        <path d="M19 12h10" stroke="#1a0c04" strokeWidth="2.2" strokeLinecap="round" opacity={count ? 0.4 : 1} />
      </svg>
      <div className="court-label">
        <span className="court-title">Alms box</span>
        <span className="court-count">
          {count} coin{count === 1 ? "" : "s"}
        </span>
      </div>
    </div>
  );
}
