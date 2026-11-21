import { ROLES, type Role } from "@/lib/roles";
import { CardBack } from "./CardBack";
import { CardFace } from "./CardFace";

export type CardSize = "sm" | "md" | "lg" | "xl" | "fluid";

export interface PlayingCardProps {
  /** The character shown, or null for a face-down card. */
  role: Role | null;
  /** sm ~64px (opponents), md ~112px (pickers), lg ~196px (your hand), xl ~250px (showcase), fluid = 100% of parent. */
  size?: CardSize;
  /** A revealed, lost influence: greyed out with a LOST stamp. */
  lost?: boolean;
  /** Makes the card a button and highlights it as something to click. */
  onPick?: () => void;
  selected?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Wax seal with a check mark, pinned to the corner of a selected card. */
function SelectedSeal() {
  return (
    <span className="pcard-seal" aria-hidden="true">
      <svg viewBox="0 0 24 24">
        <path d="M6 12.5 L10.2 16.6 L18.2 7.6" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/**
 * One card on the table, face up or face down, in any state. This is what layouts should
 * render; CardFace / CardBack are the raw artwork for special cases (fans, flips).
 */
export function PlayingCard({ role, size = "md", lost = false, onPick, selected = false, disabled = false, className }: PlayingCardProps) {
  const pickable = !!onPick && !disabled;
  const cls = `pcard pcard-${size}${lost ? " lost" : ""}${pickable ? " pickable" : ""}${selected ? " selected" : ""}${className ? ` ${className}` : ""}`;
  const title = role ? `${ROLES[role].name}${lost ? " (lost)" : ""}${selected ? " (selected)" : ""}` : "Face down";
  const inner = (
    <>
      {role ? <CardFace role={role} dim={lost} /> : <CardBack />}
      {lost && (
        <span className="lost-tag">
          <span>Lost</span>
        </span>
      )}
      {selected && <SelectedSeal />}
    </>
  );
  if (onPick)
    return (
      <button type="button" className={cls} disabled={disabled} onClick={onPick} title={title} aria-pressed={selected}>
        {inner}
      </button>
    );
  return (
    <div className={cls} title={title}>
      {inner}
    </div>
  );
}
