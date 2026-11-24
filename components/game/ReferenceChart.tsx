"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { RoleAvatar } from "@/components/cards";
import { ACTIONS, CLASSIC_COURT, MUST_COUP_AT, RANSOM_PRICE, ROLES, SEAT_INFO, seatOrder, type Role } from "@/lib/roles";
import { VARIANT } from "@/lib/variant";
import { ACTION_EFFECT, actionOf, blockedByText, blocksText } from "./shared";

interface Entry {
  role?: Role;
  /** Short badge shown in the medallion for general actions. */
  badge?: string;
  action: string;
  cost?: string;
  effect?: string;
  /** What this character blocks. */
  blocks?: string;
  /** Who can block this action. */
  blockedBy?: string;
}

function generalEntries(court: Role[]): Entry[] {
  return [
    { badge: "+1", action: "Income", effect: ACTION_EFFECT.income },
    { badge: "+2", action: "Foreign Aid", effect: ACTION_EFFECT.foreignAid, blockedBy: blockedByText("foreignAid", court) },
    { badge: "7", action: "Coup", cost: "Pay 7", effect: ACTION_EFFECT.coup, blockedBy: blockedByText("coup", court) },
  ];
}

/** One row per character in play, in seat order. */
function characterEntries(court: Role[]): Entry[] {
  return seatOrder(court).map((role) => {
    const a = actionOf(role);
    const blocks = blocksText(role, court);
    if (a) {
      const cost = ACTIONS[a].cost;
      return {
        role,
        action: ACTIONS[a].label,
        cost: cost ? `Pay ${cost}` : undefined,
        effect: ACTION_EFFECT[a],
        blocks,
        blockedBy: blockedByText(a, court),
      };
    }
    if (role === "castellan")
      return { role, action: "Ransom", cost: `Pay ${RANSOM_PRICE}`, effect: "Turn away a Coup aimed at you", blocks };
    return { role, action: "No action", blocks };
  });
}

function Row({ e }: { e: Entry }) {
  const info = e.role ? ROLES[e.role] : undefined;
  const style = info
    ? ({ "--role": info.color, "--role-accent": info.accent } as CSSProperties)
    : undefined;
  return (
    <li className={`ref-row${info ? " is-role" : ""}${e.action === "No action" ? " no-action" : ""}`} style={style}>
      <span className="ref-medal" aria-hidden={!!e.role}>
        {e.role ? <RoleAvatar role={e.role} size={36} /> : <b>{e.badge}</b>}
      </span>
      <div className="ref-body">
        <div className="ref-head">
          <span className="ref-action">{e.action}</span>
          {info && <span className="ref-char">{info.name}</span>}
          {info && <span className="ref-seat">{SEAT_INFO[info.seat].name}</span>}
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

/** The rules at a glance: every action in this court, its effect, and what counters it. */
export function ReferenceChart({ court = CLASSIC_COURT }: { court?: Role[] }) {
  return (
    <section className="reference-card" aria-label="Rules reference">
      <header className="ref-title">
        <h2>The Court Ledger</h2>
        <p>
          Take one action per turn. <span>{MUST_COUP_AT}+ coins: you must Coup.</span>
        </p>
      </header>
      {/* Each character's rules are in its row below; here, only what applies to all of them. */}
      <h3 className="ref-group">{VARIANT.name}</h3>
      <p className="ref-house ref-seats">
        Five characters in play, one per seat. Blocks go by seat: the <b>Coin</b> blocks Foreign Aid, the <b>Shield</b> blocks
        killing, the <b>Hand</b> and the <b>Whisper</b> block theft.
      </p>
      <h3 className="ref-group">Anyone may</h3>
      <ul className="ref-list">
        {generalEntries(court).map((e) => (
          <Row key={e.action} e={e} />
        ))}
      </ul>
      <h3 className="ref-group">In this Court</h3>
      <ul className="ref-list">
        {characterEntries(court).map((e) => (
          <Row key={e.action + (e.role ?? "")} e={e} />
        ))}
      </ul>
    </section>
  );
}

const HIDE_KEY = "treason:hideReference";

/** The chart as it sits in the table sidebar: shown by default, can be tucked away. */
export function ReferencePanel({ court }: { court?: Role[] }) {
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
      {open && <ReferenceChart court={court} />}
    </div>
  );
}

/** The chart as a dismissible sheet, opened from the top bar on screens too narrow for the sidebar. */
export function ReferenceSheet({ onClose, court }: { onClose: () => void; court?: Role[] }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal reference-sheet" onClick={(e) => e.stopPropagation()}>
        <ReferenceChart court={court} />
      </div>
    </div>
  );
}
