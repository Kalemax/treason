import Link from "next/link";

/** Full-page states shown instead of a game: loading, and no such game. */
export function GameLoading({ code }: { code: string }) {
  return <main className="center-page muted">Loading game {code}…</main>;
}

export function GameNotFound({ code }: { code: string }) {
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
}
