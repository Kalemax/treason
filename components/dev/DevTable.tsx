"use client";
import Link from "next/link";
import { useState } from "react";
import { CardVariant } from "@/components/cards";
import { FlashReveal } from "@/components/game/FlashReveal";
import { GameEffects } from "@/components/game/GameEffects";
import { JoinHere, Lobby } from "@/components/game/Lobby";
import { Table } from "@/components/game/Table";
import { TopBar } from "@/components/game/TopBar";
import { RivalCardText } from "@/components/game/variants/RivalCourt";
import { DEMO_FLASH, DEMO_PAIR_FLASH, LOBBY_FIXTURES, TABLE_FIXTURES } from "@/lib/devFixtures";
import type { Move } from "@/lib/engine";

function DevNav({ base, keys, current, last }: { base: string; keys: Record<string, { label: string }>; current: string; last: string }) {
  return (
    <nav style={{ margin: "3rem 0 1rem", padding: "0.75rem", border: "1px dashed var(--line-strong)", borderRadius: 8, fontSize: 12 }}>
      <strong>dev preview</strong> · <Link href="/dev">index</Link> · last move sent: <code>{last || "none"}</code>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem 0.9rem", marginTop: 6 }}>
        {Object.entries(keys).map(([k, f]) => (
          <Link key={k} href={`${base}?s=${k}`} style={{ fontWeight: k === current ? 700 : 400 }}>
            {f.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** The real in-game screen, fed a fixture instead of a live game. Mirrors GameClient's markup. */
export function DevTable({ state, flash, bare }: { state: string; flash: number; bare: boolean }) {
  const fixture = TABLE_FIXTURES[state] ?? TABLE_FIXTURES.myTurn;
  const view = fixture.view;
  const [last, setLast] = useState("");
  const [showFlash, setShowFlash] = useState(flash > 0);
  const me = view.players.find((p) => p.id === view.youId) ?? null;
  const send = (m: Move) => setLast(JSON.stringify(m));
  return (
    <CardVariant value={view.variant}>
    <RivalCardText view={view}>
      <main className="game">
        <TopBar view={view} inGame />
        <GameEffects view={view} />
        {showFlash && <FlashReveal flash={view.flash ?? (flash === 2 ? DEMO_PAIR_FLASH : DEMO_FLASH)} view={view} onClose={() => setShowFlash(false)} />}
        <Table view={view} me={me} send={send} busy={false} initial={fixture.ui} />
        {!bare && <DevNav base="/dev/table" keys={TABLE_FIXTURES} current={state} last={last} />}
      </main>
    </RivalCardText>
    </CardVariant>
  );
}

/** The real lobby / join screens, fed a fixture. */
export function DevLobby({ state, bare }: { state: string; bare: boolean }) {
  const [last, setLast] = useState("");
  const send = (m: Move) => setLast(JSON.stringify(m));
  const fixture = LOBBY_FIXTURES[state] ?? LOBBY_FIXTURES.host;
  return (
    <main className="game">
      <TopBar view={fixture.view} inGame={false} />
      {state === "join" ? (
        <JoinHere code="DEMO" onJoined={() => setLast("joined")} />
      ) : (
        <Lobby view={fixture.view} send={send} leave={() => setLast("leave")} busy={false} />
      )}
      {!bare && <DevNav base="/dev/lobby" keys={{ ...LOBBY_FIXTURES, join: { label: "Join by invite link" } }} current={state} last={last} />}
    </main>
  );
}
