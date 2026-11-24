"use client";
import type { CSSProperties, ReactNode } from "react";
import { ALL_ROLES, HOUSES, ROLES, type House } from "@/lib/roles";
import { HouseGlyph } from "../Houses";
import type { Sfx } from "@/lib/sfx";

/** What kind of event a log line describes: picks the icon and the sound. */
export type HeraldKind =
  | "coins"
  | "gain"
  | "challenge"
  | "block"
  | "lost"
  | "exile"
  | "win"
  | "reveal"
  | "blade"
  | "exchange"
  | "house"
  | "question"
  | "miss"
  | "start"
  | "info";

export interface HeraldEntry {
  id: number;
  text: string;
  kind: HeraldKind;
}

/** Classifies a log line by its wording (see the log() calls in lib/engine.ts). */
export function classify(text: string): HeraldKind {
  if (/ wins!$/.test(text)) return "win";
  if (/ is no .* coins are lost/.test(text)) return "miss";
  if (/has been exiled/.test(text)) return "exile";
  if (/loses influence|cannot prove|loses the challenge/.test(text)) return "lost";
  if (/(reveals|shows) .* wins the challenge/.test(text)) return "reveal";
  if (/ challenges /.test(text)) return "challenge";
  if (/ blocks |block stands|block fails/.test(text)) return "block";
  if (/\(\+\d+\)|steals \d/.test(text)) return "gain";
  if (/defect|sway|now stands with|With the Rose|houses are divided|No house protects/.test(text)) return "house";
  if (/question|looks at .* card|swap that card|hands the card back/.test(text)) return "question";
  if (/denounce/.test(text)) return "blade";
  if (/Foreign Aid|Tax|steal from|Alms box/.test(text)) return "coins";
  if (/assassinate|Coup/.test(text)) return "blade";
  if (/exchange|consult/i.test(text)) return "exchange";
  if (/game begins/.test(text)) return "start";
  return "info";
}

/** The sound that goes with an announcement, if any. */
export const KIND_SOUND: Partial<Record<HeraldKind, Sfx>> = {
  gain: "coin",
  challenge: "challenge",
  block: "block",
  lost: "hit",
  exile: "exile",
  blade: "slash",
  exchange: "flip",
  house: "flip",
  question: "flip",
  miss: "block",
  start: "flip",
};

const ROLE_BY_NAME = new Map(ALL_ROLES.map((r) => [ROLES[r].name, r]));
const HOUSE_BY_NAME = new Map((Object.keys(HOUSES) as House[]).map((h) => [HOUSES[h].name, h]));

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Splits a log line into text, tinted character names and emphasised player names. */
export function richText(text: string, playerNames: string[]): ReactNode[] {
  const roleNames = [...ALL_ROLES.map((r) => ROLES[r].name), ...HOUSE_BY_NAME.keys()];
  const names = [...new Set(playerNames.filter(Boolean))].sort((a, b) => b.length - a.length);
  const all = [...roleNames, ...names].map(escapeRe);
  if (!all.length) return [text];
  const re = new RegExp(`(${all.join("|")})`, "g");
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const word = m[0];
    const role = ROLE_BY_NAME.get(word);
    const house = HOUSE_BY_NAME.get(word);
    if (house) {
      out.push(
        <span key={k++} className="herald-role herald-house" style={{ ["--role-accent"]: HOUSES[house].color } as CSSProperties}>
          {word}
        </span>,
      );
    } else if (role) {
      out.push(
        <span key={k++} className="herald-role" style={{ ["--role-accent"]: ROLES[role].accent } as CSSProperties}>
          {word}
        </span>,
      );
    } else {
      out.push(
        <span key={k++} className="herald-name">
          {word}
        </span>,
      );
    }
    last = i + word.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Small inline icon for each kind of event. 24x24, currentColor. */
export function HeraldIcon({ kind }: { kind: HeraldKind }) {
  const common = { viewBox: "0 0 24 24", width: 20, height: 20, "aria-hidden": true } as const;
  switch (kind) {
    case "coins":
    case "gain":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.5">
          <ellipse cx="10" cy="16.5" rx="6.5" ry="2.5" fill="currentColor" fillOpacity=".25" />
          <path d="M3.5 16.5v-3M16.5 16.5v-3" />
          <ellipse cx="10" cy="13.5" rx="6.5" ry="2.5" fill="currentColor" fillOpacity=".35" />
          <circle cx="16.5" cy="7.5" r="4.5" fill="currentColor" fillOpacity=".3" />
          <circle cx="16.5" cy="7.5" r="2.3" />
        </svg>
      );
    case "challenge":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <path d="M4 4l11 11M20 4L9 15" />
          <path d="M13 17l4-4M11 17l-4-4" />
          <path d="M16.5 16.5l3 3M7.5 16.5l-3 3" strokeWidth="2.4" />
        </svg>
      );
    case "block":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <path d="M12 3l7.5 2.8v5.6c0 4.6-3.2 8.2-7.5 9.6-4.3-1.4-7.5-5-7.5-9.6V5.8z" fill="currentColor" fillOpacity=".25" />
          <path d="M12 6.5v11M7.5 10.5h9" />
        </svg>
      );
    case "lost":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <path d="M5 3.5h7l-1.6 4.2 2.4 3.3-2.2 3.6 1.6 5.9H5z" fill="currentColor" fillOpacity=".25" />
          <path d="M14.6 3.5H19v17h-4.2l-1.5-5.6 2.2-3.7-2.4-3.4z" fill="currentColor" fillOpacity=".25" transform="rotate(8 17 12)" />
        </svg>
      );
    case "exile":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity=".2" />
          <path d="M8 8l8 8M16 8l-8 8" strokeWidth="2" />
        </svg>
      );
    case "win":
      return (
        <svg {...common} fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round">
          <path d="M3.5 8l4.3 3.6L12 5l4.2 6.6L20.5 8l-1.8 9.5H5.3z" fillOpacity=".4" />
          <path d="M5.3 19.8h13.4" strokeWidth="1.8" />
          <circle cx="3.5" cy="7.5" r="1.3" />
          <circle cx="12" cy="4.3" r="1.3" />
          <circle cx="20.5" cy="7.5" r="1.3" />
        </svg>
      );
    case "reveal":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <rect x="6" y="3.5" width="12" height="17" rx="1.6" fill="currentColor" fillOpacity=".2" />
          <path d="M12 7.5l1.3 3.2 3.2 1.3-3.2 1.3-1.3 3.2-1.3-3.2-3.2-1.3 3.2-1.3z" fill="currentColor" />
        </svg>
      );
    case "blade":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19.5 4.5L9 15l-1.8-.2-.2-1.8L17.5 2.5h2z" fill="currentColor" fillOpacity=".3" />
          <path d="M5 13l6 6M8 16l-3.8 3.8" />
        </svg>
      );
    case "exchange":
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
          <rect x="3.5" y="5" width="9" height="13" rx="1.3" fill="currentColor" fillOpacity=".2" transform="rotate(-10 8 11.5)" />
          <rect x="11.5" y="5" width="9" height="13" rx="1.3" fill="currentColor" fillOpacity=".2" transform="rotate(10 16 11.5)" />
          <path d="M9 21.5h6m-2-2l2 2-2 2" />
        </svg>
      );
    case "house":
      return (
        <svg {...common}>
          <g transform="translate(0 0) scale(0.62)">
            <HouseGlyph house="rose" size={24} />
          </g>
          <g transform="translate(9 9) scale(0.62)">
            <HouseGlyph house="thorn" size={24} />
          </g>
        </svg>
      );
    case "question":
      // A keyhole: someone is being looked into.
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
          <rect x="5" y="3" width="14" height="18" rx="2" fill="currentColor" fillOpacity=".2" />
          <circle cx="12" cy="10" r="2.6" fill="currentColor" />
          <path d="M10.8 12h2.4l1 5h-4.4z" fill="currentColor" />
        </svg>
      );
    case "miss":
      // A name called, and wrong: a circle struck through.
      return (
        <svg {...common} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="8.5" fill="currentColor" fillOpacity=".18" />
          <path d="M6 18 18 6" strokeWidth="2.2" />
        </svg>
      );
    case "start":
    case "info":
    default:
      return (
        <svg {...common} fill="currentColor">
          <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2z" fillOpacity=".75" />
        </svg>
      );
  }
}

/** One announcement on its brass-edged ribbon. */
export function HeraldLine({ entry, fresh, playerNames }: { entry: HeraldEntry; fresh: boolean; playerNames: string[] }) {
  return (
    <div className={`herald ${fresh ? "fresh" : "settled"}`} data-kind={entry.kind} key={entry.id}>
      <span className="herald-icon">
        <HeraldIcon kind={entry.kind} />
      </span>
      <span className="herald-text">{richText(entry.text, playerNames)}</span>
    </div>
  );
}
