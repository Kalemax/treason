"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { GameView } from "@/lib/view";
import { variantOf } from "@/lib/variant";
import { ReferenceSheet } from "./ReferenceChart";
import { SoundToggle } from "./SoundToggle";

export function TopBar({ view, inGame, onLeave }: { view: GameView; inGame: boolean; onLeave?: () => void }) {
  const [copied, setCopied] = useState(false);
  const [refOpen, setRefOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const variant = variantOf(view);
  const seated = !!view.players.find((p) => p.id === view.youId);
  const over = view.phase.type === "ended";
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
        {variant.id !== "base" && (
          <span className="mode-chip" title={variant.blurb}>
            {variant.name}
          </span>
        )}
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
        {inGame && seated && onLeave && (
          <button className="btn tiny ghost topbar-leave-btn" onClick={() => (over ? onLeave() : setConfirmLeave(true))}>
            Leave
          </button>
        )}
        <SoundToggle />
      </div>
      {refOpen && <ReferenceSheet variant={view.variant} court={view.court} onClose={() => setRefOpen(false)} />}
      {confirmLeave && onLeave && (
        <div className="modal-backdrop" onClick={() => setConfirmLeave(false)}>
          <div className="modal leave-confirm" role="dialog" aria-modal="true" aria-labelledby="leave-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="leave-title">Leave the game?</h2>
            <p className="muted">
              {view.players.some((p) => !p.isBot && p.id !== view.youId && !p.left)
                ? "You will be exiled on the spot and lose both cards. The others play on."
                : "With only bots left at the table, the game ends."}
            </p>
            <div className="btn-row">
              <button className="btn" onClick={() => setConfirmLeave(false)} autoFocus>
                Stay
              </button>
              <button
                className="btn danger"
                onClick={() => {
                  setConfirmLeave(false);
                  onLeave();
                }}
              >
                Leave game
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
