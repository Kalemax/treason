"use client";
import Link from "next/link";
import { useState } from "react";
import type { GameView } from "@/lib/view";
import { ReferenceSheet } from "./ReferenceChart";
import { SoundToggle } from "./SoundToggle";

export function TopBar({ view, inGame }: { view: GameView; inGame: boolean }) {
  const [copied, setCopied] = useState(false);
  const [refOpen, setRefOpen] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(`${location.origin}/g/${view.code}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <header className="topbar">
      <div className="topbar-left">
        <Link href="/" className="logo small">
          Treason
        </Link>
        {inGame && (
          <button className="btn tiny topbar-ref-btn" onClick={() => setRefOpen(true)}>
            Reference
          </button>
        )}
      </div>
      <div className="topbar-right">
        <div className="code-chip">
          Code <strong>{view.code}</strong>
          <button className="btn tiny" onClick={copy}>
            {copied ? "Copied" : "Copy invite link"}
          </button>
        </div>
        <SoundToggle />
      </div>
      {refOpen && <ReferenceSheet onClose={() => setRefOpen(false)} />}
    </header>
  );
}
