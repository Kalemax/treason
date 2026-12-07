"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { RoleAvatar } from "@/components/cards";
import { MUST_COUP_AT, ROLES, type Role } from "@/lib/roles";
import { variantOf, type VariantId } from "@/lib/variant";
import { shadeReferenceEffect } from "@/lib/variants/shade";
import { bountyFor } from "@/lib/variants/bounty";
import { coupEntry } from "@/lib/variants/coups";
import { playsTwins } from "@/lib/variants/twins";
import { PairReference } from "./variants/Twins";
import { courtRoles } from "@/lib/rules";
import { isRivalCourt, SEAT_INFO, SEAT_OF } from "@/lib/variants/rivalCourt";
import { rivalCharacterEntries, rivalGeneralEntries, RivalSeatsNote } from "./variants/RivalCourt";
import { rosesAndThorns } from "@/lib/variants/roseThorn";
import { HousesRule, ROSE_HOUSE_ENTRIES, roseCharacterEntries } from "./variants/RoseThorn";

interface Entry {
  role?: Role;
  /** Short badge shown in the medallion for general actions. */
  badge?: string;
  /** A glyph instead of a badge (Rose & Thorn's house actions). */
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

const CHARACTERS: Entry[] = [
  { role: "magnate", action: "Tax", effect: "Take 3 coins", blocks: "Foreign Aid" },
  { role: "shade", action: "Assassinate", cost: "Pay 3", effect: "Target loses an influence", blockedBy: "Warden" },
  { role: "envoy", action: "Exchange", effect: "Swap cards with the deck", blocks: "stealing" },
  { role: "corsair", action: "Steal", effect: "Take 2 coins from a player", blocks: "stealing", blockedBy: "Corsair, Envoy" },
  { role: "warden", action: "No action", blocks: "assassination" },
];

/** Bounty games: what a challenge wins. */
const bountyChallenge = (bounty: number): Entry => ({
  badge: "?",
  action: "Challenge",
  effect: `Doubt any claim. Right: the liar loses a card and you collect ${bounty} coins, from their purse first. Wrong: you lose a card.`,
});

function Row({ e, seat }: { e: Entry; seat?: boolean }) {
  const info = e.role ? ROLES[e.role] : undefined;
  // The Rival Court: which seat the character holds.
  const seatName = seat && e.role && SEAT_OF[e.role] ? SEAT_INFO[SEAT_OF[e.role]!].name : null;
  const style = info
    ? ({ "--role": info.color, "--role-accent": info.accent } as CSSProperties)
    : undefined;
  return (
    <li className={`ref-row${info ? " is-role" : ""}${e.action === "No action" ? " no-action" : ""}`} style={style}>
      <span className="ref-medal" aria-hidden={!!e.role}>
        {e.role ? <RoleAvatar role={e.role} size={36} /> : (e.icon ?? <b className={e.badge && e.badge.length > 2 ? "small" : undefined}>{e.badge}</b>)}
      </span>
      <div className="ref-body">
        <div className="ref-head">
          <span className="ref-action">{e.action}</span>
          {info && <span className="ref-char">{info.name}</span>}
          {seatName && <span className="ref-seat">{seatName}</span>}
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
export function ReferenceChart({ variant, court }: { variant: VariantId; court?: Role[] }) {
  const VARIANT = variantOf({ variant });
  // The Rival Court: the rows follow the court in play.
  const rivals = isRivalCourt({ variant });
  const inPlay = courtRoles({ variant, court });
  const general = rivals ? rivalGeneralEntries(inPlay) : GENERAL;
  const characters = rivals ? rivalCharacterEntries(inPlay) : CHARACTERS;
  const rt = rosesAndThorns({ variant });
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
          {rivals && <RivalSeatsNote />}
        </>
      )}
      <h3 className="ref-group">Anyone may</h3>
      <ul className="ref-list">
        {general.map((e) => (
          <Row key={e.action} e={e.action === "Coup" ? { ...e, ...coupEntry({ variant }) } : e} />
        ))}
      </ul>
      {bountyFor({ variant }) > 0 && (
        <>
          <h3 className="ref-group">Challenges</h3>
          <ul className="ref-list">
            <Row e={bountyChallenge(bountyFor({ variant }))} />
          </ul>
        </>
      )}
      {rt && (
        <>
          <h3 className="ref-group">The houses</h3>
          <HousesRule view={{ variant }} />
          <ul className="ref-list">
            {ROSE_HOUSE_ENTRIES.map((e) => (
              <Row key={e.action} e={e} />
            ))}
          </ul>
        </>
      )}
      <h3 className="ref-group">{rivals ? "In this Court" : "By character"}</h3>
      <ul className="ref-list">
        {(rt ? roseCharacterEntries({ variant }) : characters).map((e) => (
          <Row key={e.action + (e.role ?? "")} e={e.role === "shade" ? { ...e, effect: shadeReferenceEffect({ variant }) ?? e.effect } : e} seat={rivals} />
        ))}
      </ul>
      {playsTwins({ variant }) && <PairReference />}
    </section>
  );
}

const HIDE_KEY = "treason:hideReference";

/** The chart as it sits in the table sidebar: shown by default, can be tucked away. */
export function ReferencePanel({ variant, court }: { variant: VariantId; court?: Role[] }) {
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
      {open && <ReferenceChart variant={variant} court={court} />}
    </div>
  );
}

/** The chart as a dismissible sheet, opened from the top bar on screens too narrow for the sidebar. */
export function ReferenceSheet({ variant, court, onClose }: { variant: VariantId; court?: Role[]; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal reference-sheet" onClick={(e) => e.stopPropagation()}>
        <ReferenceChart variant={variant} court={court} />
      </div>
    </div>
  );
}
