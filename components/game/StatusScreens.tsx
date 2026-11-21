import Link from "next/link";

/** Three cards being dealt, over and over. Pure CSS (see lobby.css). */
export function DealSpinner() {
  return (
    <div className="deal" aria-hidden="true">
      <span className="deal-card" />
      <span className="deal-card" />
      <span className="deal-card" />
    </div>
  );
}

/** Full-page states shown instead of a game: loading, and no such game. */
export function GameLoading({ code }: { code: string }) {
  return (
    <main className="center-page">
      <div className="status" role="status">
        <DealSpinner />
        <p className="status-title">Summoning the court…</p>
        <p className="muted small">
          Loading game <span className="status-code">{code}</span>
        </p>
      </div>
    </main>
  );
}

export function GameNotFound({ code }: { code: string }) {
  return (
    <main className="center-page">
      <div className="panel status-panel">
        <div className="status-seal" aria-hidden="true">
          ?
        </div>
        <h2>
          No game with code <span className="status-code">{code}</span>
        </h2>
        <p className="muted">The court is empty. Games expire a day after the last move.</p>
        <Link className="btn primary" href="/">
          Back home
        </Link>
      </div>
    </main>
  );
}
