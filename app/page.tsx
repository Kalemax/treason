"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CardFace } from "@/components/cards";
import { createGameReq, joinGameReq, saveSeat } from "@/lib/client";
import { ALL_ROLES } from "@/lib/roles";

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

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
      saveSeat(r.code, { token: r.token, playerId: r.playerId });
      router.push(`/g/${r.code}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="home">
      <h1 className="logo">Treason</h1>
      <p className="tagline">Bluff, bribe and betray your way to sole power.</p>
      <div className="fan">
        {ALL_ROLES.map((r, i) => (
          <div key={r} className="fan-card" style={{ ["--i" as string]: i - 2 }}>
            <CardFace role={r} />
          </div>
        ))}
      </div>
      <div className="panel home-form">
        {notice && <p className="notice">{notice}</p>}
        <label>
          Your name
          <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="e.g. Natasha" />
        </label>
        <button className="btn primary" disabled={busy} onClick={() => run(() => createGameReq(name))}>
          Create a game
        </button>
        <div className="divider">or join one</div>
        <div className="row">
          <input
            value={code}
            maxLength={4}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
            placeholder="CODE"
            className="code-input"
            onKeyDown={(e) => e.key === "Enter" && code.length === 4 && run(() => joinGameReq(code, name))}
          />
          <button className="btn" disabled={busy || code.length !== 4} onClick={() => run(() => joinGameReq(code, name))}>
            Join
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
    </main>
  );
}
