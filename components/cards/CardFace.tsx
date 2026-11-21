import type { CSSProperties } from "react";
import { ROLES, type Role } from "@/lib/roles";
import { PORTRAITS } from "./portraits";

/** "Tax: take 3 coins." -> bold keyword + rest. */
function RuleText({ text }: { text: string }) {
  const i = text.indexOf(":");
  if (i < 0) return <>{text}</>;
  return (
    <>
      <strong>{text.slice(0, i)}</strong>
      {text.slice(i)}
    </>
  );
}

/**
 * The face of a character card: portrait, name banner and rules text.
 * Fills the width of its parent (aspect 5:7). Below ~130px wide it switches to a
 * compact layout: the rules text is dropped and the portrait fills the card.
 */
export function CardFace({ role, dim = false }: { role: Role; dim?: boolean }) {
  const r = ROLES[role];
  const Portrait = PORTRAITS[role];
  const rules = [r.action, r.block].filter(Boolean).join(" ");
  return (
    <div
      className={`cardface${dim ? " dim" : ""}`}
      data-role={role}
      role="img"
      aria-label={`${r.name}. ${rules}`}
      style={{ ["--role"]: r.color, ["--role-accent"]: r.accent } as CSSProperties}
    >
      <div className="cardface-art">
        <Portrait />
      </div>
      <div className="cardface-name">{r.name}</div>
      <div className="cardface-text">
        {r.action && (
          <p>
            <RuleText text={r.action} />
          </p>
        )}
        {r.block && <p className="block">{r.block}</p>}
      </div>
    </div>
  );
}
