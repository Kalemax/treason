"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { RoleAvatar } from "@/components/cards";
import { MUST_COUP_AT, ROLES, type Role } from "@/lib/roles";
import { VARIANT } from "@/lib/variant";
import { HouseGlyph } from "./Houses";

interface Entry {
  role?: Role;
  /** Short badge shown in the medallion for general actions. */
  badge?: string;
  /** A glyph instead of a badge. */
  icon?: ReactNode;
  action: string;
  cost?: string;
  effect?: string;
  /** What this character blocks. */
  blocks?: string;
  /** Who can block this action. */
  blockedBy?: string;
}

const GENERAL: Entry[] = [
  { badge: "+1", action: "Income", effect: "Take 1 coin" },
  { badge: "+2", action: "Foreign Aid", effect: "Take 2 coins", blockedBy: "Magnate" },
  { badge: "7", action: "Coup", cost: "Pay 7", effect: "Target loses an influence" },
];

const HOUSE_ACTIONS: Entry[] = [
  { icon: <HouseGlyph house="rose" size={22} />, action: "Defect", cost: "Pay 1 to Alms", effect: "Change your own house" },
  { icon: <HouseGlyph house="thorn" size={22} />, action: "Sway", cost: "Pay 2 to Alms", effect: "Change any other player's house" },
  { badge: "Alms", action: "Pilfer", effect: "Take the Alms box. Claims you hold no Magnate: can be challenged" },
];

const CHARACTERS: Entry[] = [
  { role: "magnate", action: "Tax", effect: "Take 3 coins", blocks: "Foreign Aid" },
  { role: "shade", action: "Assassinate", cost: "Pay 3", effect: "Target loses an influence", blockedBy: "Warden" },
  { role: "corsair", action: "Steal", effect: "Take 2 coins from a player", blocks: "stealing", blockedBy: "Corsair, Confessor" },
  {
    role: "confessor",
    action: "Question",
    effect: "See one of a player's cards, drawn at random; leave it, or make them swap it. Then take 1 coin",
    blocks: "stealing",
  },
  {
    role: "confessor",
    action: "Denounce",
    cost: "Pay 5",
    effect: "Name a character. If the target holds it, they lose it. If not, the coins are lost and everyone learns they hold none",
  },
  { role: "confessor", action: "Consult", effect: "Draw 1 from the Court, return 1" },
  { role: "warden", action: "No action", blocks: "assassination" },
];

function Row({ e }: { e: Entry }) {
  const info = e.role ? ROLES[e.role] : undefined;
  const style = info
    ? ({ "--role": info.color, "--role-accent": info.accent } as CSSProperties)
    : undefined;
  return (
    <li className={`ref-row${info ? " is-role" : ""}${e.role === "warden" ? " no-action" : ""}`} style={style}>
      <span className="ref-medal" aria-hidden={!!e.role}>
        {e.role ? <RoleAvatar role={e.role} size={36} /> : (e.icon ?? <b className={e.badge && e.badge.length > 2 ? "small" : undefined}>{e.badge}</b>)}
      </span>
      <div className="ref-body">
        <div className="ref-head">
          <span className="ref-action">{e.action}</span>
          {info && <span className="ref-char">{info.name}</span>}
          {e.cost && <span className="ref-cost">{e.cost}</span>}
        </div>
        <div className="ref-detail">
          {e.effect && <span className="ref-effect">{e.effect}</span>}
          {(e.blocks || e.blockedBy) && (
          <span className="ref-tags">
            {e.blocks && (
              <span className="ref-tag blocks">
                <svg viewBox="0 0 12 14" width="10" height="12" aria-hidden="true">
                  <path d="M6 .8 11 2.6v4.2c0 3-2.1 5.1-5 6.2C3.1 11.9 1 9.8 1 6.8V2.6Z" fill="currentColor" />
                </svg>
                Blocks {e.blocks}
              </span>
            )}
            {e.blockedBy && <span className="ref-tag blocked">Blocked by {e.blockedBy}</span>}
          </span>
          )}
        </div>
      </div>
    </li>
  );
}

/** The rules at a glance: every action, its effect, and what counters it. */
export function ReferenceChart() {
  return (
    <section className="reference-card" aria-label="Rules reference">
      <header className="ref-title">
        <h2>The Court Ledger</h2>
        <p>
          Take one action per turn. <span>{MUST_COUP_AT}+ coins: you must Coup.</span>
        </p>
      </header>
      {VARIANT.rules.length > 0 && (
        <>
          <h3 className="ref-group">{VARIANT.name}</h3>
          <ul className="ref-house">
            {VARIANT.rules.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </>
      )}
      <h3 className="ref-group">Anyone may</h3>
      <ul className="ref-list">
        {GENERAL.map((e) => (
          <Row key={e.action} e={e} />
        ))}
      </ul>
      <h3 className="ref-group">The houses</h3>
      <p className="ref-houses-rule">
        <HouseGlyph house="rose" size={14} /> <HouseGlyph house="thorn" size={14} /> Coup, Assassinate, Steal, Question, Denounce and
        blocking Foreign Aid may only be aimed at the other house, unless everyone left is in one house.
      </p>
      <ul className="ref-list">
        {HOUSE_ACTIONS.map((e) => (
          <Row key={e.action} e={e} />
        ))}
      </ul>
      <h3 className="ref-group">By character</h3>
      <ul className="ref-list">
        {CHARACTERS.map((e) => (
          <Row key={e.action + (e.role ?? "")} e={e} />
        ))}
      </ul>
    </section>
  );
}

const HIDE_KEY = "treason:hideReference";

/** The chart as it sits in the table sidebar: shown by default, can be tucked away. */
export function ReferencePanel() {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      if (localStorage.getItem(HIDE_KEY) === "1") setOpen(false);
    } catch {
      /* ignore */
    }
  }, []);
  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem(HIDE_KEY, o ? "1" : "0");
      } catch {
        /* ignore */
      }
      return !o;
    });
  };
  return (
    <div className="reference-panel">
      <button className="btn tiny ghost reference-toggle" onClick={toggle} aria-expanded={open}>
        {open ? "Hide" : "Show"} reference
      </button>
      {open && <ReferenceChart />}
    </div>
  );
}

/** The chart as a dismissible sheet, opened from the top bar on screens too narrow for the sidebar. */
export function ReferenceSheet({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal reference-sheet" onClick={(e) => e.stopPropagation()}>
        <ReferenceChart />
      </div>
    </div>
  );
}
