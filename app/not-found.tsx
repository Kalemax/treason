import Link from "next/link";

export default function NotFound() {
  return (
    <main className="center-page">
      <div className="panel status-panel">
        <div className="status-seal" aria-hidden="true">
          ?
        </div>
        <h2>Nothing to see here</h2>
        <p className="muted">This chamber does not exist. Perhaps it was never built, or someone had it quietly removed.</p>
        <Link className="btn primary" href="/">
          Back home
        </Link>
      </div>
    </main>
  );
}
