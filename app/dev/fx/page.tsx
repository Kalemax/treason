"use client";
import Link from "next/link";
import { useState } from "react";
import { FlashReveal } from "@/components/game/FlashReveal";
import { GameEffects } from "@/components/game/GameEffects";
import { Table } from "@/components/game/Table";
import { TopBar } from "@/components/game/TopBar";
import { DEMO_FLASH, TABLE_FIXTURES } from "@/lib/devFixtures";
import type { Flash } from "@/lib/engine";
import { audioState, play, type Sfx } from "@/lib/sfx";
import type { GameView } from "@/lib/view";

// /dev/fx — a harness for GameEffects: push log lines, change coins and phases, end the game,
// show the challenge reveal and play every sound, all against the real Table.

const SINGLES = [
  "Isolde claims Magnate to collect Tax.",
  "Isolde collects Tax (+3).",
  "Fenwick the Unready claims Corsair to steal from Rowan.",
  "Rowan blocks Fenwick the Unready's Steal claiming Confessor.",
  "Cassius pays 2 into the Alms box to sway Odette.",
  "Odette now stands with the Thorn.",
  "Isolde claims to hold no Magnate and reaches for the Alms box (3 coins).",
  "Isolde empties the Alms box (+3).",
  "Bram claims Confessor to question Fenwick the Unready.",
  "Bram looks at Fenwick the Unready's left card.",
  "Bram makes Fenwick the Unready swap that card with the Court.",
  "Bram takes 1 coin for the Question (+1).",
  "Isolde claims Confessor and pays 5 to denounce Cassius as a Magnate.",
  "Isolde denounces Cassius as a Magnate.",
  "Cassius is no Magnate. The 5 coins are lost.",
  "Everyone left stands with the Rose. No house protects anyone now.",
  "Cassius takes Income (+1).",
  "Bram attempts Foreign Aid.",
  "Odette claims Confessor to consult the Court.",
  "Isolde claims Shade and pays 3 to assassinate Cassius.",
  "Cassius loses influence: Warden is revealed.",
  "Fenwick the Unready pays 7 and launches a Coup against Bram.",
];

const BURST = [
  "Isolde claims Shade and pays 3 to assassinate Bram.",
  "Bram challenges Isolde's Shade.",
  "Isolde reveals Shade and wins the challenge.",
  "Bram loses influence: Confessor is revealed.",
  "Bram has been exiled.",
];

const SOUNDS: Sfx[] = ["coin", "flip", "turn", "challenge", "block", "hit", "exile", "victory", "defeat", "reveal", "slash"];

export default function DevFx() {
  const [view, setView] = useState<GameView>(() => ({ ...TABLE_FIXTURES.theirTurn.view }));
  const [flash, setFlash] = useState<Flash | null>(null);
  const [n, setN] = useState(0);
  const [audio, setAudio] = useState("none");
  const me = view.players.find((p) => p.id === view.youId) ?? null;

  const bump = (f: (v: GameView) => Partial<GameView>) => setView((v) => ({ ...v, ...f(v), version: v.version + 1 }));
  const addLog = (texts: string[]) =>
    bump((v) => {
      let id = v.log.at(-1)?.id ?? 0;
      return { log: [...v.log, ...texts.map((text) => ({ id: ++id, text }))] };
    });

  const btn = (id: string, label: string, onClick: () => void) => (
    <button key={id} id={id} className="btn tiny" onClick={onClick}>
      {label}
    </button>
  );

  return (
    <main className="game">
      <TopBar view={view} inGame />
      <GameEffects view={view} />
      {flash && <FlashReveal flash={flash} view={view} onClose={() => setFlash(null)} />}
      {view.phase.type === "lobby" ? (
        <p className="muted" style={{ padding: 40, textAlign: "center" }}>
          (lobby: no herald)
        </p>
      ) : (
        <Table view={view} me={me} send={() => {}} busy={false} />
      )}
      <nav style={{ margin: "2rem 0 1rem", padding: "0.75rem", border: "1px dashed var(--line-strong)", borderRadius: 8, fontSize: 12 }}>
        <strong>fx harness</strong> · <Link href="/dev">index</Link> · version {view.version} · audio: <code id="fx-audio">{audio}</code>
        <div className="btn-row" style={{ justifyContent: "flex-start", marginTop: 8 }}>
          {btn("fx-log1", "Log: one line", () => {
            addLog([SINGLES[n % SINGLES.length]]);
            setN(n + 1);
          })}
          {btn("fx-burst", "Log: burst of 5", () => addLog(BURST))}
          {btn("fx-exile", "Log: exile", () => addLog(["Cassius loses influence: Magnate is revealed.", "Cassius has been exiled."]))}
          {btn("fx-coins", "My coins +2", () =>
            bump((v) => ({ players: v.players.map((p) => (p.id === v.youId ? { ...p, coins: p.coins + 2 } : p)) })),
          )}
          {btn("fx-mymove", "Your move", () => bump(() => ({ phase: { type: "action" }, currentPlayerId: view.youId })))}
          {btn("fx-theirs", "Their turn", () => bump(() => ({ phase: { type: "action" }, currentPlayerId: "p1" })))}
          {btn("fx-respond", "Respond (awaiting me)", () => bump(() => ({ ...TABLE_FIXTURES.respondSteal.view, version: view.version })))}
          {btn("fx-win", "End: I win", () =>
            bump((v) => ({
              ...TABLE_FIXTURES.wonByMe.view,
              log: [...v.log, { id: (v.log.at(-1)?.id ?? 0) + 1, text: "Fenwick the Unready has been exiled." }, { id: (v.log.at(-1)?.id ?? 0) + 2, text: "Rowan wins!" }],
            })),
          )}
          {btn("fx-lose", "End: I lose", () =>
            bump((v) => ({
              ...TABLE_FIXTURES.wonByOther.view,
              log: [...v.log, { id: (v.log.at(-1)?.id ?? 0) + 1, text: "Fenwick the Unready wins!" }],
            })),
          )}
          {btn("fx-lobby", "Back to lobby", () => bump(() => ({ phase: { type: "lobby" } })))}
          {btn("fx-reset", "Reset", () => bump(() => ({ ...TABLE_FIXTURES.theirTurn.view, version: view.version })))}
          {btn("fx-flash", "Flash reveal", () => {
            addLog(["Bram challenges Isolde's Magnate.", "Isolde reveals Magnate and wins the challenge."]);
            setFlash({ ...DEMO_FLASH, id: Date.now() });
          })}
        </div>
        <div className="btn-row" style={{ justifyContent: "flex-start", marginTop: 8 }}>
          {SOUNDS.map((s) =>
            btn(`fx-sfx-${s}`, `♪ ${s}`, () => {
              play(s);
              setAudio(audioState());
            }),
          )}
        </div>
      </nav>
    </main>
  );
}
