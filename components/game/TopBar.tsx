"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { GameView } from "@/lib/view";
import { ReferenceSheet } from "./ReferenceChart";
import { SoundToggle } from "./SoundToggle";

export function TopBar({ view, inGame }: { view: GameView; inGame: boolean }) {
  const [copied, setCopied] = useState(false);
  const [refOpen, setRefOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = () => {
    const done = () => {
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    };
    const url = `${location.origin}/g/${view.code}`;
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(done, () => {});
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link href="/" className="logo small">
          Treason
        </Link>
      </div>
      {/* The lobby shows the code itself, large; the bar only carries it once the game is on. */}
      {inGame ? (
        <div className="code-chip">
          <span className="code-label">Code</span>
          <strong aria-label={`Game code ${view.code.split("").join(" ")}`}>{view.code}</strong>
          <button
            className={`btn tiny copy-btn${copied ? " copied" : ""}`}
            onClick={copy}
            aria-label="Copy invite link"
          >
            {copied ? (
              <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
                <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
          ) : (
            <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
              <rect x="5.5" y="5.5" width="8" height="8" rx="1.8" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10.500 3.500V3.300A1.800 1.800 0 0 0 8.700 1.500H3.300A1.800 1.800 0 0 0 1.500 3.300v5.400a1.800 1.800 0 0 0 1.800 1.800h.2" fill="none" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          )}
          <span aria-live="polite">{copied ? "Copied" : "Invite"}</span>
        </button>
      </div>
      ) : (
        <span aria-hidden="true" />
      )}
      <div className="topbar-right">
        {inGame && (
          <button className="btn tiny topbar-ref-btn" onClick={() => setRefOpen(true)}>
            Reference
          </button>
        )}
        <SoundToggle />
      </div>
      {refOpen && <ReferenceSheet court={view.court} onClose={() => setRefOpen(false)} />}
    </header>
  );
}
