"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { clearSeat, fetchView, loadSeat, saveSeat, sendMove, type Seat } from "@/lib/client";
import type { Flash, Move, Notice } from "@/lib/engine";
import type { GameView } from "@/lib/view";
import { CardVariant } from "./cards";
import { FlashReveal } from "./game/FlashReveal";
import { GameEffects } from "./game/GameEffects";
import { JoinHere, Lobby } from "./game/Lobby";
import { GameLoading, GameNotFound } from "./game/StatusScreens";
import { Table } from "./game/Table";
import { TopBar } from "./game/TopBar";
import { RivalCardText } from "./game/variants/RivalCourt";

const POLL_MS = 1200;
const HIDDEN_POLL_MS = 5000;
const FLASH_MS = 4500;
const NOTICE_MS = 6000;

/**
 * The /g/[code] page: owns the seat, the polling loop and the current view, and hands the
 * view to the screen for the current phase. All presentation lives in components/game/*.
 */
export function GameClient({ code }: { code: string }) {
  const router = useRouter();
  const [seat, setSeat] = useState<Seat | null>(null);
  const [seatLoaded, setSeatLoaded] = useState(false);
  const [view, setView] = useState<GameView | null>(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const seenNoticeRef = useRef<number | null>(null);
  const versionRef = useRef<number | undefined>(undefined);
  const inLobbyRef = useRef(false);
  const leavingRef = useRef(false);
  const seenFlashRef = useRef<number | null>(null);

  useEffect(() => {
    setSeat(loadSeat(code));
    setSeatLoaded(true);
  }, [code]);

  const applyView = useCallback((v: GameView) => {
    if (versionRef.current && v.version < versionRef.current) return;
    versionRef.current = v.version;
    inLobbyRef.current = v.phase.type === "lobby";
    setView(v);
  }, []);

  // Polling loop
  useEffect(() => {
    if (!seatLoaded) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const res = await fetchView(code, seat?.token, versionRef.current, inLobbyRef.current || !versionRef.current);
        if (!("unchanged" in res)) applyView(res);
      } catch (e) {
        if ((e as { status?: number }).status === 404) {
          setNotFound(true);
          return;
        }
      }
      if (!stop) timer = setTimeout(tick, document.hidden ? HIDDEN_POLL_MS : POLL_MS);
    };
    tick();
    const onVis = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        tick();
      }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [code, seat, seatLoaded, applyView]);

  // Removed from the lobby (left, kicked, or dropped as inactive): back to the main menu.
  useEffect(() => {
    if (!view || !seat || view.phase.type !== "lobby" || view.youId) return;
    clearSeat(code);
    router.replace(leavingRef.current ? "/" : `/?removed=${code}`);
  }, [view, seat, code, router]);

  // Show a card that was flipped to win a challenge.
  useEffect(() => {
    if (!view) return;
    const f = view.flash;
    if (seenFlashRef.current === null) {
      // Don't replay an old reveal when the page first loads.
      seenFlashRef.current = f?.id ?? 0;
      return;
    }
    if (f && f.id > seenFlashRef.current) {
      seenFlashRef.current = f.id;
      setFlash(f);
    }
  }, [view]);

  // Announce someone walking out ("Rowan left the game."), once, to everyone still here.
  useEffect(() => {
    if (!view) return;
    const n = view.notice;
    if (seenNoticeRef.current === null) {
      seenNoticeRef.current = n?.id ?? 0;
      return;
    }
    if (n && n.id > seenNoticeRef.current) {
      seenNoticeRef.current = n.id;
      setNotice(n);
    }
  }, [view]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), NOTICE_MS);
    return () => clearTimeout(t);
  }, [notice]);

  useEffect(() => {
    if (!flash) return;
    const t = setTimeout(() => setFlash(null), FLASH_MS);
    return () => clearTimeout(t);
  }, [flash]);

  const send = useCallback(
    async (move: Move) => {
      if (!seat) return;
      setBusy(true);
      setError("");
      try {
        applyView(await sendMove(code, seat.token, move));
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [code, seat, applyView],
  );

  const leave = useCallback(() => {
    leavingRef.current = true;
    send({ type: "leave" });
  }, [send]);

  // Walking out of a game in progress: tell the server, forget the seat, back to the main menu.
  const leaveGame = useCallback(async () => {
    if (seat) {
      leavingRef.current = true;
      try {
        await sendMove(code, seat.token, { type: "leave" });
      } catch {
        /* the game may already be gone; leave anyway */
      }
    }
    clearSeat(code);
    router.replace("/");
  }, [code, seat, router]);

  if (notFound) return <GameNotFound code={code} />;
  if (!view) return <GameLoading code={code} />;

  const me = view.players.find((p) => p.id === view.youId) ?? null;
  const inLobby = view.phase.type === "lobby";

  return (
    <CardVariant value={view.variant}>
    <RivalCardText view={view}>
      <main className="game">
        <TopBar view={view} inGame={!inLobby} onLeave={leaveGame} />
        {notice && (
          <div className="notice-banner" role="status" onClick={() => setNotice(null)}>
            {notice.text}
          </div>
        )}
        {error && (
          <div className="toast" onClick={() => setError("")}>
            {error}
          </div>
        )}
        <GameEffects view={view} />
        {flash && <FlashReveal flash={flash} view={view} onClose={() => setFlash(null)} />}
        {inLobby && !me && !seat ? (
          <JoinHere
            code={code}
            onJoined={(s) => {
              saveSeat(code, s);
              versionRef.current = undefined;
              setSeat(s);
            }}
          />
        ) : inLobby ? (
          me && <Lobby view={view} send={send} leave={leave} busy={busy} />
        ) : (
          <Table view={view} me={me} send={send} busy={busy} />
        )}
      </main>
    </RivalCardText>
    </CardVariant>
  );
}
