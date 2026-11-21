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

/**
 * One card on the table, face up or face down, in any state. This is what layouts should
 * render; CardFace / CardBack are the raw artwork for special cases (fans, flips).
 */
export function PlayingCard({ role, size = "md", lost = false, onPick, selected = false, disabled = false, className }: PlayingCardProps) {
  const pickable = !!onPick && !disabled;
  const cls = `pcard pcard-${size}${lost ? " lost" : ""}${pickable ? " pickable" : ""}${selected ? " selected" : ""}${className ? ` ${className}` : ""}`;
  const title = role ? `${ROLES[role].name}${lost ? " (lost)" : ""}` : "Face down";
  const inner = (
    <>
      {role ? <CardFace role={role} dim={lost} /> : <CardBack />}
      {lost && <span className="lost-tag">Lost</span>}
    </>
  );
  if (onPick)
    return (
      <button type="button" className={cls} disabled={disabled} onClick={onPick} title={title}>
        {inner}
      </button>
    );
  return (
    <div className={cls} title={title}>
      {inner}
    </div>
  );
}
