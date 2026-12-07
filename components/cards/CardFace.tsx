import { useContext, type CSSProperties } from "react";
import type { Role } from "@/lib/roles";
import { roleInfo } from "@/lib/rules";
import { CardVariant } from "./CardVariant";
import { PAIR_CARD_TEXT, playsTwins } from "@/lib/variants/twins";
import { CardTextContext } from "./CardText";
import { PORTRAITS } from "./portraits";

/** Small heater-shield glyph, drawn in currentColor. */
function ShieldGlyph({ className = "cf-shield" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 24" className={className} aria-hidden="true">
      <path d="M10 1 L19 4 L18 13 Q16 20 10 23 Q4 20 2 13 L1 4 Z" fill="currentColor" />
      <path d="M10 4 L16 6 L15.3 12.6 Q14 17.4 10 19.6 Z" fill="#fff" opacity="0.28" />
    </svg>
  );
}

/** "Tax: take 3 coins." -> keyword lead-in + effect. */
function ActionLine({ text }: { text: string }) {
  const i = text.indexOf(":");
  if (i < 0) return <p className="cf-action">{text}</p>;
  return (
    <p className="cf-action">
      <strong className="cf-kw">{text.slice(0, i)}</strong> <span>{text.slice(i + 1).trim()}</span>
    </p>
  );
}

/** "Blocks Foreign Aid." -> shield + "Blocks" keyword + what it blocks. */
function BlockLine({ text }: { text: string }) {
  const m = /^(Blocks?)\s+(.*)$/.exec(text);
  return (
    <p className="cf-block">
      <ShieldGlyph />
      {m ? (
        <span>
          <strong className="cf-kw">{m[1]}</strong> {m[2]}
        </span>
      ) : (
        <span>{text}</span>
      )}
    </p>
  );
}

/** Brass corner ornaments and a top crest, drawn over the frame (viewBox matches the 5:7 card in cqi). */
function FrameOrnaments() {
  const corner = (
    <g className="cf-corner">
      <path className="cf-brass" d="M3.2 15.5 V6.6 Q3.2 3.2 6.6 3.2 H15.5 L14 5.3 H7.4 Q5.3 5.3 5.3 7.4 V14 Z" />
      <path className="cf-brass-lo" d="M5.3 14 V7.4 Q5.3 5.3 7.4 5.3 H14 L13.2 6.3 H7.8 Q6.3 6.3 6.3 7.8 V13.2 Z" />
      <circle className="cf-brass" cx="5.1" cy="5.1" r="2.5" />
      <circle className="cf-gem" cx="5.1" cy="5.1" r="1.45" />
      <circle className="cf-gem-hi" cx="4.6" cy="4.6" r="0.5" />
    </g>
  );
  return (
    <svg className="cardface-frame" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
      {corner}
      <g transform="matrix(-1 0 0 1 100 0)">{corner}</g>
      <g transform="matrix(1 0 0 -1 0 140)">{corner}</g>
      <g transform="matrix(-1 0 0 -1 100 140)">{corner}</g>
      <g className="cf-crest">
        <path className="cf-brass" d="M42 2.4 H58 L55 5.2 L50 7.4 L45 5.2 Z" />
        <path className="cf-gem" d="M50 2.9 L52.6 4.7 L50 6.4 L47.4 4.7 Z" />
      </g>
    </svg>
  );
}

/**
 * The face of a character card: a bevelled brass frame in the character's colour, the portrait set
 * into an art window, a name plate (with epithet on larger cards) and a parchment rules box.
 * Fills the width of its parent (aspect 5:7). Below ~130px wide it switches to a compact layout:
 * the rules text is dropped and the portrait fills the card.
 */
export function CardFace({ role, dim = false, variant: given }: { role: Role; dim?: boolean; variant?: string }) {
  const fromContext = useContext(CardVariant);
  const variant = given ?? fromContext;
  // A variant may word the rules differently (see CardText.tsx).
  const r = { ...roleInfo({ variant }, role), ...(useContext(CardTextContext)?.(role) ?? {}) };
  const Portrait = PORTRAITS[role];
  // Twins: the card also grants its pair power (read out, not printed).
  const rules = [r.action?.replace(/\n/g, " "), r.block, playsTwins({ variant }) ? PAIR_CARD_TEXT[role] : undefined].filter(Boolean).join(" ");
  // Several actions (the reworked Confessor): one short line each, set a size smaller to fit the box.
  const actions = r.action ? r.action.split("\n") : [];
  const onlyBlock = !r.action && !!r.block;
  return (
    <div
      className={`cardface${dim ? " dim" : ""}`}
      data-role={role}
      data-long={r.name.length > 8 ? "" : undefined}
      role="img"
      aria-label={`${r.name}, ${r.epithet}. ${rules}`}
      style={{ ["--role"]: r.color, ["--role-accent"]: r.accent } as CSSProperties}
    >
      <div className="cardface-art">
        <Portrait />
      </div>
      <div className={`cardface-text${onlyBlock ? " only-block" : ""}${actions.length > 1 ? " dense" : ""}`}>
        {actions.map((a) => (
          <ActionLine key={a} text={a} />
        ))}
        {r.action && r.block && <span className="cf-rule" aria-hidden="true" />}
        {r.block &&
          (onlyBlock ? (
            <div className="cf-ward">
              <ShieldGlyph className="cf-shield cf-shield-lg" />
              <p>
                <strong className="cf-kw">{/^Blocks?/.exec(r.block)?.[0] ?? "Blocks"}</strong>
                <span>{r.block.replace(/^Blocks?\s+/, "").replace(/\.$/, "")}</span>
              </p>
            </div>
          ) : (
            <BlockLine text={r.block} />
          ))}
      </div>
      <div className="cardface-name">
        <span className="cf-name">{r.name}</span>
        <span className="cf-epithet">{r.epithet}</span>
      </div>
      <FrameOrnaments />
      <span className="cardface-sheen" aria-hidden="true" />
    </div>
  );
}
