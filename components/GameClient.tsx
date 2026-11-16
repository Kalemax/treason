"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CardArt, CardBack } from "./CardArt";
import { fetchView, joinGameReq, loadSeat, saveSeat, sendMove, type Seat } from "@/lib/client";
import type { Act, Move } from "@/lib/engine";
import { ACTION_ORDER, ACTIONS, ALL_ROLES, ROLES, type ActionType, type Role } from "@/lib/roles";
import type { GameView, PublicCard, PublicPlayer } from "@/lib/view";

const POLL_MS = 1200;
const HIDDEN_POLL_MS = 5000;

export function GameClient({ code }: { code: string }) {
  const [seat, setSeat] = useState<Seat | null>(null);
  const [seatLoaded, setSeatLoaded] = useState(false);
  const [view, setView] = useState<GameView | null>(null);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const versionRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    setSeat(loadSeat(code));
    setSeatLoaded(true);
  }, [code]);

  const applyView = useCallback((v: GameView) => {
    if (versionRef.current && v.version < versionRef.current) return;
    versionRef.current = v.version;
    setView(v);
  }, []);

  // Polling loop
  useEffect(() => {
    if (!seatLoaded) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const res = await fetchView(code, seat?.token, versionRef.current);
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

  if (notFound)
    return (
      <main className="center-page">
        <div className="panel">
          <h2>No game with code {code}</h2>
          <p className="muted">Games expire a day after the last move.</p>
          <Link className="btn primary" href="/">
            Back home
          </Link>
        </div>
      </main>
    );

  if (!view) return <main className="center-page muted">Loading game {code}…</main>;

  const me = view.players.find((p) => p.id === view.youId) ?? null;

  return (
    <main className="game">
      <TopBar view={view} />
      {error && (
        <div className="toast" onClick={() => setError("")}>
          {error}
        </div>
      )}
      {!me && view.phase.type === "lobby" ? (
        <JoinHere
          code={code}
          onJoined={(s) => {
            saveSeat(code, s);
            versionRef.current = undefined;
            setSeat(s);
          }}
        />
      ) : view.phase.type === "lobby" ? (
        <Lobby view={view} send={send} busy={busy} />
      ) : (
        <Table view={view} me={me} send={send} busy={busy} />
      )}
    </main>
  );
}

// ---------------------------------------------------------------- top bar

function TopBar({ view }: { view: GameView }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(`${location.origin}/g/${view.code}`).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <header className="topbar">
      <Link href="/" className="logo small">
        Treason
      </Link>
      <div className="code-chip">
        Code <strong>{view.code}</strong>
        <button className="btn tiny" onClick={copy}>
          {copied ? "Copied" : "Copy invite link"}
        </button>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------- lobby

function JoinHere({ code, onJoined }: { code: string; onJoined: (s: Seat) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const join = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await joinGameReq(code, name);
      onJoined({ token: r.token, playerId: r.playerId });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="panel narrow">
      <h2>Join game {code}</h2>
      <label>
        Your name
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && join()} />
      </label>
      <button className="btn primary" disabled={busy || !name.trim()} onClick={join}>
        Join
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  );
}

function Lobby({ view, send, busy }: { view: GameView; send: (m: Move) => void; busy: boolean }) {
  const isHost = view.youId === view.hostId;
  return (
    <div className="panel narrow">
      <h2>Lobby</h2>
      <p className="muted">
        Share the code <strong>{view.code}</strong> or the invite link. 2–6 players.
      </p>
      <ul className="lobby-list">
        {view.players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === view.hostId && <span className="badge">host</span>}
            {p.id === view.youId && <span className="badge you">you</span>}
            {p.id === view.lastWinnerId && <span className="badge gold">last winner</span>}
          </li>
        ))}
      </ul>
      {isHost ? (
        <button className="btn primary" disabled={busy || view.players.length < 2} onClick={() => send({ type: "start" })}>
          {view.players.length < 2 ? "Waiting for players…" : "Start game"}
        </button>
      ) : (
        <p className="muted">Waiting for the host to start…</p>
      )}
      <button className="btn ghost" disabled={busy} onClick={() => send({ type: "leave" })}>
        Leave
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- table

function Table({
  view,
  me,
  send,
  busy,
}: {
  view: GameView;
  me: PublicPlayer | null;
  send: (m: Move) => void;
  busy: boolean;
}) {
  const others = view.players.filter((p) => p.id !== view.youId);
  const phase = view.phase;
  const awaiting = "awaiting" in phase ? phase.awaiting : [];
  const pickingCard =
    (phase.type === "loseInfluence" && phase.playerId === view.youId) ||
    (phase.type === "challengeDefense" && phase.defenderId === view.youId);

  return (
    <div className="table-layout">
      <section className="opponents">
        {others.map((p) => (
          <PlayerSeat
            key={p.id}
            p={p}
            isTurn={p.id === view.currentPlayerId}
            waiting={awaiting.includes(p.id)}
            isHost={p.id === view.hostId}
          />
        ))}
      </section>

      <section className="center">
        <div className="court">
          <div className="court-deck">
            <CardBack />
          </div>
          <div className="muted small">Court: {view.deckCount} cards</div>
        </div>
        <Prompt view={view} me={me} send={send} busy={busy} />
      </section>

      {me && (
        <section className={`my-area${me.id === view.currentPlayerId ? " turn" : ""}`}>
          <div className="my-info">
            <h3>
              {me.name} {!me.alive && <span className="badge danger">exiled</span>}
            </h3>
            <Coins n={me.coins} />
          </div>
          <div className="my-cards">
            {me.cards.map((c, i) => (
              <button
                key={i}
                className={`card big${pickingCard && !c.revealed ? " pickable" : ""}${c.revealed ? " revealed" : ""}`}
                disabled={!pickingCard || c.revealed || busy}
                onClick={() => send({ type: "reveal", cardIndex: i })}
              >
                {c.role ? <CardArt role={c.role} dim={c.revealed} /> : <CardBack />}
                {c.role && !c.revealed && <AbilityText role={c.role} />}
                {c.revealed && <span className="lost-tag">Lost</span>}
              </button>
            ))}
          </div>
        </section>
      )}

      <aside className="sidebar">
        <Log view={view} />
        <Reference />
      </aside>
    </div>
  );
}

function PlayerSeat({ p, isTurn, waiting, isHost }: { p: PublicPlayer; isTurn: boolean; waiting: boolean; isHost: boolean }) {
  return (
    <div className={`seat${isTurn ? " turn" : ""}${!p.alive ? " out" : ""}`}>
      <div className="seat-head">
        <strong>{p.name}</strong>
        {isHost && <span className="badge">host</span>}
        {waiting && <span className="badge pulse">deciding</span>}
        {!p.alive && <span className="badge danger">exiled</span>}
      </div>
      <Coins n={p.coins} />
      <div className="seat-cards">
        {p.cards.map((c, i) => (
          <SmallCard key={i} c={c} />
        ))}
      </div>
    </div>
  );
}

function SmallCard({ c }: { c: PublicCard }) {
  return (
    <div className={`card small${c.revealed ? " revealed" : ""}`} title={c.role ? ROLES[c.role].name : "Face down"}>
      {c.role ? <CardArt role={c.role} dim={c.revealed} /> : <CardBack />}
    </div>
  );
}

function Coins({ n }: { n: number }) {
  return (
    <div className="coins" title={`${n} coins`}>
      <span className="coin" /> {n}
    </div>
  );
}

function AbilityText({ role }: { role: Role }) {
  const r = ROLES[role];
  return (
    <div className="ability">
      {r.action && <div>{r.action}</div>}
      {r.block && <div>{r.block}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- prompt

function describeAct(view: GameView, act: Act): string {
  const name = (id?: string) => view.players.find((p) => p.id === id)?.name ?? "?";
  const actor = name(act.actorId);
  const t = name(act.targetId);
  switch (act.type) {
    case "foreignAid":
      return `${actor} is taking Foreign Aid.`;
    case "tax":
      return `${actor} claims Magnate to take Tax (3 coins).`;
    case "assassinate":
      return `${actor} claims Shade to assassinate ${t}.`;
    case "steal":
      return `${actor} claims Corsair to steal from ${t}.`;
    case "exchange":
      return `${actor} claims Envoy to exchange with the Court.`;
    case "coup":
      return `${actor} launches a Coup against ${t}.`;
    case "income":
      return `${actor} takes Income.`;
  }
}

function Prompt({ view, me, send, busy }: { view: GameView; me: PublicPlayer | null; send: (m: Move) => void; busy: boolean }) {
  const phase = view.phase;
  const name = (id?: string | null) => view.players.find((p) => p.id === id)?.name ?? "?";
  const waitingOn = (ids: string[]) => <p className="muted small">Waiting on: {ids.map((id) => name(id)).join(", ")}</p>;
  const you = view.you;

  switch (phase.type) {
    case "action":
      if (me && view.currentPlayerId === me.id) return <ActionPicker view={view} me={me} send={send} busy={busy} />;
      return (
        <div className="prompt">
          <h3>{name(view.currentPlayerId)}&apos;s turn</h3>
          <p className="muted">Waiting for them to choose an action…</p>
        </div>
      );

    case "respondAction": {
      const mine = me && phase.awaiting.includes(me.id);
      const blockStage = !phase.challengeAllowed;
      return (
        <div className="prompt">
          <h3>{describeAct(view, phase.act)}</h3>
          {blockStage && <p className="muted">The claim stands. {name(phase.act.targetId)} may still block.</p>}
          {mine && you ? (
            <div className="btn-row">
              {you.canChallenge && (
                <button className="btn danger" disabled={busy} onClick={() => send({ type: "challenge" })}>
                  Challenge
                </button>
              )}
              {you.blockOptions.map((r) => (
                <button key={r} className="btn role" style={roleStyle(r)} disabled={busy} onClick={() => send({ type: "block", role: r })}>
                  Block with {ROLES[r].name}
                </button>
              ))}
              <button className="btn" disabled={busy} onClick={() => send({ type: "pass" })}>
                Allow
              </button>
            </div>
          ) : (
            waitingOn(phase.awaiting)
          )}
        </div>
      );
    }

    case "respondBlock": {
      const mine = me && phase.awaiting.includes(me.id);
      return (
        <div className="prompt">
          <h3>
            {name(phase.block.blockerId)} claims {ROLES[phase.block.role].name} to block {name(phase.act.actorId)}&apos;s{" "}
            {ACTIONS[phase.act.type].label}.
          </h3>
          {mine ? (
            <div className="btn-row">
              <button className="btn danger" disabled={busy} onClick={() => send({ type: "challenge" })}>
                Challenge
              </button>
              <button className="btn" disabled={busy} onClick={() => send({ type: "pass" })}>
                Allow block
              </button>
            </div>
          ) : (
            waitingOn(phase.awaiting)
          )}
        </div>
      );
    }

    case "challengeDefense":
      return (
        <div className="prompt">
          <h3>
            {name(phase.challengerId)} challenges {name(phase.defenderId)}&apos;s {ROLES[phase.claimedRole].name}!
          </h3>
          {me?.id === phase.defenderId ? (
            <p className="hint">
              Click a card to reveal. Revealing <strong>{ROLES[phase.claimedRole].name}</strong> wins the challenge; revealing any other
              card loses it (and that influence).
            </p>
          ) : (
            <p className="muted">Waiting for {name(phase.defenderId)} to reveal a card…</p>
          )}
        </div>
      );

    case "loseInfluence":
      return (
        <div className="prompt">
          {me?.id === phase.playerId ? (
            <>
              <h3>{phase.reason}</h3>
              <p className="hint">Click one of your cards to lose that influence.</p>
            </>
          ) : (
            <>
              <h3>{name(phase.playerId)} must lose an influence.</h3>
              <p className="muted">Waiting for them to choose a card…</p>
            </>
          )}
        </div>
      );

    case "exchange":
      if (me?.id === phase.act.actorId && phase.options)
        return <ExchangePicker options={phase.options} keepCount={phase.keepCount} send={send} busy={busy} />;
      return (
        <div className="prompt">
          <h3>{name(phase.act.actorId)} is exchanging cards with the Court…</h3>
        </div>
      );

    case "ended": {
      const isHost = view.youId === view.hostId;
      return (
        <div className="prompt winner">
          <h3>{phase.winnerId === view.youId ? "You win!" : `${name(phase.winnerId)} wins!`}</h3>
          <p className="muted">There is no second place.</p>
          {isHost ? (
            <button className="btn primary" disabled={busy} onClick={() => send({ type: "rematch" })}>
              Play again
            </button>
          ) : (
            <p className="muted small">The host can start a rematch.</p>
          )}
        </div>
      );
    }
  }
  return null;
}

function roleStyle(r: Role): React.CSSProperties {
  return { ["--role" as string]: ROLES[r].color, ["--role-accent" as string]: ROLES[r].accent };
}

function ActionPicker({ view, me, send, busy }: { view: GameView; me: PublicPlayer; send: (m: Move) => void; busy: boolean }) {
  const [pending, setPending] = useState<ActionType | null>(null);
  const allowed = view.you?.actions ?? [];
  const targets = view.players.filter((p) => p.id !== me.id && p.alive);

  const choose = (a: ActionType) => {
    if (ACTIONS[a].needsTarget) setPending(a);
    else send({ type: "action", action: a });
  };

  if (pending) {
    return (
      <div className="prompt">
        <h3>{ACTIONS[pending].label}: choose a target</h3>
        <div className="btn-row">
          {targets.map((t) => (
            <button
              key={t.id}
              className="btn"
              disabled={busy}
              onClick={() => {
                setPending(null);
                send({ type: "action", action: pending, targetId: t.id });
              }}
            >
              {t.name} <span className="muted small">({t.coins}c)</span>
            </button>
          ))}
          <button className="btn ghost" onClick={() => setPending(null)}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="prompt">
      <h3>Your turn: choose an action</h3>
      {me.coins >= 10 && <p className="hint">You have 10+ coins and must launch a Coup.</p>}
      <div className="action-grid">
        {ACTION_ORDER.map((a) => {
          const info = ACTIONS[a];
          const style = info.claim ? roleStyle(info.claim) : undefined;
          return (
            <button
              key={a}
              className={`btn action${info.claim ? " role" : ""}`}
              style={style}
              disabled={busy || !allowed.includes(a)}
              onClick={() => choose(a)}
            >
              <span className="action-label">{info.label}</span>
              <span className="action-sub">{actionSub(a)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function actionSub(a: ActionType): string {
  switch (a) {
    case "income":
      return "+1 coin";
    case "foreignAid":
      return "+2 coins · blockable";
    case "coup":
      return "pay 7 · unstoppable";
    case "tax":
      return "Magnate · +3 coins";
    case "assassinate":
      return "Shade · pay 3";
    case "steal":
      return "Corsair · take 2";
    case "exchange":
      return "Envoy · swap cards";
  }
}

function ExchangePicker({
  options,
  keepCount,
  send,
  busy,
}: {
  options: Role[];
  keepCount: number;
  send: (m: Move) => void;
  busy: boolean;
}) {
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (i: number) =>
    setSel((s) => (s.includes(i) ? s.filter((x) => x !== i) : s.length < keepCount ? [...s, i] : s));
  return (
    <div className="prompt">
      <h3>
        Exchange: keep {keepCount} card{keepCount === 1 ? "" : "s"}
      </h3>
      <p className="muted small">The first {keepCount} are your current hand; the rest were drawn from the Court.</p>
      <div className="exchange-cards">
        {options.map((r, i) => (
          <button key={i} className={`card mid pickable${sel.includes(i) ? " selected" : ""}`} onClick={() => toggle(i)}>
            <CardArt role={r} />
          </button>
        ))}
      </div>
      <button
        className="btn primary"
        disabled={busy || sel.length !== keepCount}
        onClick={() => send({ type: "exchange", keep: sel })}
      >
        Keep selected
      </button>
    </div>
  );
}

// ---------------------------------------------------------------- sidebar

function Log({ view }: { view: GameView }) {
  const ref = useRef<HTMLOListElement>(null);
  const last = view.log[view.log.length - 1]?.id;
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [last]);
  return (
    <div className="panel log">
      <h4>Game log</h4>
      <ol ref={ref}>
        {view.log.map((e) => (
          <li key={e.id}>{e.text}</li>
        ))}
      </ol>
    </div>
  );
}

function Reference() {
  const [open, setOpen] = useState(false);
  return (
    <div className="panel reference">
      <button className="btn tiny ghost" onClick={() => setOpen((o) => !o)}>
        {open ? "Hide" : "Show"} rules summary
      </button>
      {open && (
        <div className="ref-body">
          <p>
            <strong>Income</strong> +1. <strong>Foreign Aid</strong> +2 (Magnate blocks). <strong>Coup</strong> pay 7, target loses
            an influence; mandatory at 10+ coins.
          </p>
          {ALL_ROLES.map((r) => (
            <p key={r}>
              <strong style={{ color: ROLES[r].accent }}>{ROLES[r].name}</strong> {ROLES[r].action} {ROLES[r].block}
            </p>
          ))}
          <p className="muted">
            Anyone may challenge a claim. Loser of a challenge loses an influence. A proven card is shuffled back into the Court and
            replaced.
          </p>
        </div>
      )}
    </div>
  );
}
