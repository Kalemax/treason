"use client";
// Rose & Thorn's announcements: the houses, the Question, a missed Denounce (see herald.tsx).
import { HouseGlyph } from "../variants/Houses";
import { HOUSES, type House } from "@/lib/variants/roseThorn";
import type { HeraldKind } from "./herald";

/**
 * The kind of a Rose & Thorn log line (see the "Rose & Thorn" section of lib/engine.ts), or null.
 * Checked after the base game's own kinds (win, exile, lost, reveal, challenge, block, gain).
 */
export function roseKind(text: string): HeraldKind | null {
  if (/ is no .* coins are lost/.test(text)) return "miss";
  if (/\(\+\d{2,}\)/.test(text)) return "gain";
  if (/defect|sway|now stands with|With the Rose|houses are divided|No house protects/.test(text)) return "house";
  if (/question|looks at .* card|shows a card|swap that card|hands the card back/i.test(text)) return "question";
  if (/denounce/.test(text)) return "blade";
  if (/Alms box/.test(text)) return "coins";
  if (/consult/i.test(text)) return "exchange";
  return null;
}

/** "Rose" and "Thorn" as they appear in log lines. */
export const HOUSE_BY_NAME = new Map((Object.keys(HOUSES) as House[]).map((h) => [HOUSES[h].name, h]));

/** The icons of Rose & Thorn's kinds. 24x24, currentColor. */
export function RoseHeraldIcon({ kind }: { kind: HeraldKind }) {
  const common = { viewBox: "0 0 24 24", width: 20, height: 20, "aria-hidden": true } as const;
  switch (kind) {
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
  }
  return null;
}
