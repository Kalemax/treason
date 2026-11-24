"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { RoleAvatar } from "@/components/cards";
import { MUST_COUP_AT, ROLES, type Role } from "@/lib/roles";
import { VARIANT } from "@/lib/variant";
import { PairMark } from "./ActionPicker";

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

const GENERAL: Entry[] = [
  { badge: "+1", action: "Income", effect: "Take 1 coin" },
  { badge: "+2", action: "Foreign Aid", effect: "Take 2 coins", blockedBy: "Magnate" },
  { badge: "7", action: "Coup", cost: "Pay 7", effect: "Target loses an influence" },
];

const CHARACTERS: Entry[] = [
  { role: "magnate", action: "Tax", effect: "Take 3 coins", blocks: "Foreign Aid" },
  { role: "shade", action: "Assassinate", cost: "Pay 3", effect: "Target loses an influence", blockedBy: "Warden" },
  { role: "envoy", action: "Exchange", effect: "Swap cards with the deck", blocks: "stealing" },
  { role: "corsair", action: "Steal", effect: "Take 2 coins from a player", blocks: "stealing", blockedBy: "Corsair, Envoy" },
  { role: "warden", action: "No action", blocks: "assassination" },
];

/** Twins: what two of each character allows, one line each. */
const PAIRS: { role: Role; name: string; text: string }[] = [
  { role: "magnate", name: "Windfall", text: "take 5 coins" },
  { role: "shade", name: "Ambush", text: "pay 3, target loses a card, no block" },
  { role: "corsair", name: "Plunder", text: "take up to 4, blocked like Steal" },
  { role: "envoy", name: "Grand Exchange", text: "draw 4, keep 2" },
  { role: "warden", name: "Bulwark", text: "block a Coup aimed at you" },
];

function PairRow({ role, name, text }: { role: Role; name: string; text: string }) {
  const info = ROLES[role];
  return (
    <li className="ref-pair" style={{ "--role": info.color, "--role-accent": info.accent } as CSSProperties}>
      <PairMark role={role} size={20} />
      <span className="ref-pair-text">
        <b>{name}</b> <span className="ref-pair-sub">{text}</span>
      </span>
    </li>
  );
}

function Row({ e }: { e: Entry }) {
  const info = e.role ? ROLES[e.role] : undefined;
  const style = info
    ? ({ "--role": info.color, "--role-accent": info.accent } as CSSProperties)
    : undefined;
  return (
    <li className={`ref-row${info ? " is-role" : ""}${e.role === "warden" ? " no-action" : ""}`} style={style}>
      <span className="ref-medal" aria-hidden={!!e.role}>
        {e.role ? <RoleAvatar role={e.role} size={36} /> : <b>{e.badge}</b>}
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
      <h3 className="ref-group">By character</h3>
      <ul className="ref-list">
        {CHARACTERS.map((e) => (
          <Row key={e.action + (e.role ?? "")} e={e} />
        ))}
      </ul>
      <h3 className="ref-group">Pairs</h3>
      <p className="ref-pairs-note">With two cards, claim two of one character. Show both to prove it.</p>
      <ul className="ref-pairs">
        {PAIRS.map((p) => (
          <PairRow key={p.role} {...p} />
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
