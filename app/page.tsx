"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CardFace } from "@/components/cards";
import { createGameReq, joinGameReq, saveSeat } from "@/lib/client";
import { ALL_ROLES } from "@/lib/roles";
import { CLASSIC_COURT, RIVAL_COURT } from "@/lib/variants/rivalCourt";
import { VariantPicker, useChosenVariant } from "@/components/game/VariantPicker";
import { rememberName, useRememberedName } from "@/components/game/Lobby";

const BEATS = [
  {
    title: "Claim",
    text: "Say you hold any character, truth optional.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 8l4 3 4-6 4 6 4-3-2 10H6L4 8z" />
        <path d="M6 21h12" />
      </svg>
    ),
  },
  {
    title: "Challenge",
    text: "Call a bluff. Someone loses a card.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 19L17 7" />
        <path d="M14 4h6v6" />
        <path d="M4 14l6 6" />
        <path d="M3 17l4 4" />
      </svg>
    ),
  },
  {
    title: "Outlast",
    text: "Be the last player with influence.",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z" />
        <path d="M9 12l2.2 2.2L15.5 10" />
      </svg>
    ),
  },
];

export default function Home() {
  const router = useRouter();
  const [name, setName] = useRememberedName();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [variant, setVariant] = useChosenVariant();

  useEffect(() => {
    const removed = new URLSearchParams(window.location.search).get("removed");
    if (removed) {
      setNotice(`You're no longer in game ${removed.toUpperCase().slice(0, 4)}.`);
      window.history.replaceState(null, "", "/");
    }
  }, []);

  async function run(fn: () => Promise<{ code: string; token: string; playerId: string }>) {
    setError("");
    if (!name.trim()) return setError("Enter your name first");
    setBusy(true);
    try {
      const r = await fn();
      rememberName(name);
      saveSeat(r.code, { token: r.token, playerId: r.playerId });
      router.push(`/g/${r.code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="home">
      <header className="masthead">
        <div className="orn" aria-hidden="true">
          <span className="orn-line" />
          <svg viewBox="0 0 24 24" className="orn-gem">
            <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
          </svg>
          <span className="orn-line" />
        </div>
        <h1 className="logo">Treason</h1>
        <p className="tagline">Bluff, bribe and betray your way to sole power.</p>
      </header>

      {variant === "rival-court" ? (
        // The Rival Court: the classics and, below them, the rivals who may take their seats.
        <div className="fans" role="group" aria-label="The ten characters: five classics and their five rivals">
          {[CLASSIC_COURT, RIVAL_COURT].map((row, k) => (
            <div key={k} className={`fan${k ? " fan-rivals" : ""}`}>
              <span className="fan-label">{k ? "and their rivals" : "The classics"}</span>
              {row.map((r, i) => (
                <div key={r} className="fan-card" tabIndex={0} style={{ ["--i" as string]: i - 2, ["--n" as string]: i + 5 * k }}>
                  <CardFace role={r} />
                </div>
              ))}
            </div>
          ))}
          <p className="fan-note">Each game seats five: the host picks the classic or the rival for each seat.</p>
        </div>
      ) : (
        <div className="fan" role="group" aria-label="The five characters">
          {ALL_ROLES.map((r, i) => (
            <div key={r} className="fan-card" tabIndex={0} style={{ ["--i" as string]: i - 2, ["--n" as string]: i }}>
              <CardFace role={r} />
            </div>
          ))}
        </div>
      )}

      <form
        className="panel home-form"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => createGameReq(name, variant));
        }}
      >
        {notice && <p className="notice">{notice}</p>}
        <label>
          Your name
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="e.g. Natasha" autoComplete="nickname" />
        </label>
        <VariantPicker value={variant} onChange={setVariant} disabled={busy} />
        <button type="submit" className="btn primary big" disabled={busy}>
          {busy ? "One moment…" : "Create a game"}
        </button>
        <div className="divider">or join one</div>
        <div className="row">
          <input
            value={code}
            maxLength={4}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
            placeholder="CODE"
            aria-label="Game code"
            className="code-input"
            autoComplete="off"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (code.length === 4) run(() => joinGameReq(code, name));
              }
            }}
          />
          <button type="button" className="btn" disabled={busy || code.length !== 4} onClick={() => run(() => joinGameReq(code, name))}>
            Join
          </button>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </form>

      <ol className="beats">
        {BEATS.map((b, i) => (
          <li key={b.title} className="beat">
            <span className="beat-icon">{b.icon}</span>
            <strong>
              <span className="beat-n">{i + 1}</span> {b.title}
            </strong>
            <span className="beat-text">{b.text}</span>
          </li>
        ))}
      </ol>
    </main>
  );
}
