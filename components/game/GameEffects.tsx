"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { armSound, play } from "@/lib/sfx";
import type { GameView } from "@/lib/view";
import { Celebration } from "./fx/Celebration";
import { ExileStamp, STAMP_MS } from "./fx/ExileStamp";
import { classify, HeraldLine, KIND_SOUND, type HeraldEntry } from "./fx/herald";

const MAX_QUEUE = 6;
const WIN_FALLBACK_MS = 6000;
const BASE_TITLE = "Treason";
const YOUR_MOVE_TITLE = "Your move - Treason";

/** Is the game waiting on the viewer? Returns a key for that decision, or null. */
function decisionKey(v: GameView): string | null {
  const me = v.youId;
  if (!me) return null;
  const ph = v.phase;
  switch (ph.type) {
    case "action":
      return v.currentPlayerId === me ? `action|${me}` : null;
    case "respondAction":
      return ph.awaiting.includes(me) ? `respond|${ph.act.actorId}|${ph.act.type}` : null;
    case "respondBlock":
      return ph.awaiting.includes(me) ? `block|${ph.block.blockerId}|${ph.block.role}` : null;
    case "challengeDefense":
      return ph.defenderId === me ? `defend|${ph.challengerId}` : null;
    case "loseInfluence":
      return ph.playerId === me ? `lose|${ph.reason}` : null;
    case "exchange":
      return ph.act.actorId === me ? "exchange" : null;
    // The Rival Court
    case "masquerade":
      return ph.act.actorId === me ? "masquerade" : null;
    case "antidote":
      return ph.playerId === me ? `antidote|${v.version}` : null;
    // Rose & Thorn: Questioned (show a card), or the Questioner deciding.
    case "showCard":
      return ph.act.targetId === me ? `show|${ph.act.actorId}` : null;
    case "examine":
      return ph.act.actorId === me ? `examine|${ph.act.targetId}` : null;
    default:
      return null;
  }
}

interface CelebrationState {
  key: number;
  mode: "win" | "lose";
  title: string;
  sub: string;
  sound: "victory" | "defeat";
}

/**
 * Mounted once per game page. Watches successive views and produces everything that is
 * "feel" rather than layout: the herald (announcements of what just happened, portalled into
 * #table-herald), sound, the your-move tab title, exile stamps and the end-of-game celebration.
 */
export function GameEffects({ view }: { view: GameView }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [line, setLine] = useState<{ entry: HeraldEntry; fresh: boolean } | null>(null);
  const [celebration, setCelebration] = useState<CelebrationState | null>(null);
  const [stamp, setStamp] = useState<{ key: number; name: string; you: boolean } | null>(null);

  const prevRef = useRef<GameView | null>(null);
  const lastLogRef = useRef(0);
  const queueRef = useRef<HeraldEntry[]>([]);
  const pumpTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const pendingWin = useRef<CelebrationState | null>(null);
  const viewRef = useRef(view);
  viewRef.current = view;

  const later = useCallback((fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }, []);

  // The herald slot belongs to the Table; find it after every commit (it vanishes in the lobby).
  useEffect(() => {
    const el = document.getElementById("table-herald");
    setTarget((t) => (t === el ? t : el));
  });

  useEffect(() => {
    armSound();
    const pending = timers.current;
    return () => {
      if (pumpTimer.current) clearTimeout(pumpTimer.current);
      pending.forEach(clearTimeout);
      pending.clear();
      document.title = BASE_TITLE;
    };
  }, []);

  const fireCelebration = useCallback(() => {
    const c = pendingWin.current;
    if (!c) return;
    pendingWin.current = null;
    setCelebration(c);
    play(c.sound);
  }, []);

  const pump = useCallback(() => {
    if (pumpTimer.current) return;
    const next = queueRef.current.shift();
    if (!next) {
      setLine((l) => (l && l.fresh ? { ...l, fresh: false } : l));
      return;
    }
    setLine({ entry: next, fresh: true });
    const sound = KIND_SOUND[next.kind];
    if (sound) play(sound);
    if (next.kind === "exile") {
      const name = next.text.replace(/ has been exiled\.?$/, "");
      const v = viewRef.current;
      const you = v.players.some((p) => p.id === v.youId && p.name === name);
      const key = next.id;
      setStamp({ key, name, you });
      later(() => setStamp((s) => (s?.key === key ? null : s)), STAMP_MS);
    }
    if (next.kind === "win") fireCelebration();
    const left = queueRef.current.length;
    const dwell = left >= 3 ? 800 : left >= 1 ? 1250 : 1500;
    pumpTimer.current = setTimeout(() => {
      pumpTimer.current = null;
      pump();
    }, dwell);
  }, [later, fireCelebration]);

  useEffect(() => {
    const prev = prevRef.current;
    const lastId = view.log.at(-1)?.id ?? 0;
    if (prev && prev.version === view.version && (prev.log.at(-1)?.id ?? 0) === lastId && prev.phase === view.phase) return;
    prevRef.current = view;

    const key = decisionKey(view);
    document.title = key && view.phase.type !== "ended" ? YOUR_MOVE_TITLE : BASE_TITLE;

    const inLobby = view.phase.type === "lobby";

    // First view: don't replay history, just quietly show the latest line.
    if (!prev || lastId < lastLogRef.current) {
      lastLogRef.current = lastId;
      const latest = view.log.at(-1);
      setLine(latest && !inLobby ? { entry: { ...latest, kind: classify(latest.text) }, fresh: false } : null);
      return;
    }

    // New announcements.
    const fresh = view.log.filter((e) => e.id > lastLogRef.current).map((e) => ({ ...e, kind: classify(e.text) }));
    lastLogRef.current = lastId;
    if (inLobby) {
      queueRef.current = [];
      setLine(null);
    } else if (fresh.length) {
      queueRef.current.push(...fresh);
      if (queueRef.current.length > MAX_QUEUE) queueRef.current.splice(0, queueRef.current.length - MAX_QUEUE);
      pump();
    }

    // Coins: the announcements carry their own clink; this catches gains with no line of their own.
    const meNow = view.players.find((p) => p.id === view.youId);
    const meBefore = prev.players.find((p) => p.id === view.youId);
    if (meNow && meBefore && meNow.coins > meBefore.coins && !fresh.some((e) => e.kind === "gain")) play("coin");

    // Your move.
    if (key && key !== decisionKey(prev) && view.phase.type !== "ended") later(() => play("turn"), fresh.length ? 350 : 0);

    // The game just ended: celebrate when the herald reaches the winning line (or soon anyway).
    if (view.phase.type === "ended" && prev.phase.type !== "ended") {
      const winnerId = view.phase.winnerId;
      const winner = view.players.find((p) => p.id === winnerId)?.name ?? "Someone";
      const won = winnerId === view.youId;
      const spectator = !view.youId;
      pendingWin.current = {
        key: view.version,
        mode: won || spectator ? "win" : "lose",
        title: won ? "Victory" : spectator ? `${winner} wins` : "Defeat",
        sub: won ? "The crown is yours" : spectator ? "Long may they reign" : `${winner} takes the crown`,
        sound: won || spectator ? "victory" : "defeat",
      };
      const winQueued = queueRef.current.some((e) => e.kind === "win");
      if (!winQueued) fireCelebration();
      else later(fireCelebration, WIN_FALLBACK_MS);
    }
    if (view.phase.type !== "ended") pendingWin.current = null;
  }, [view, pump, later, fireCelebration]);

  const names = view.players.map((p) => p.name);
  return (
    <>
      {target &&
        createPortal(
          <div className={`herald-slot${celebration ? " hushed" : ""}`} aria-live="polite" aria-atomic="true">
            {line && <HeraldLine key={line.entry.id} entry={line.entry} fresh={line.fresh} playerNames={names} />}
          </div>,
          target,
        )}
      {stamp && !celebration && <ExileStamp key={stamp.key} name={stamp.name} you={stamp.you} />}
      {celebration && (
        <Celebration
          key={celebration.key}
          mode={celebration.mode}
          title={celebration.title}
          sub={celebration.sub}
          onDone={() => setCelebration(null)}
        />
      )}
    </>
  );
}
