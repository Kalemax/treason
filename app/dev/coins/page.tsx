"use client";
import { useState } from "react";
import { Coin, Coins } from "@/components/Coins";

/** Interactive test bench for the treasury change animation: /dev/coins */
export default function DevCoins() {
  const [n, setN] = useState(2);
  const add = (d: number) => setN((v) => Math.max(0, v + d));
  return (
    <main style={{ padding: 24, maxWidth: 760, margin: "0 auto", display: "grid", gap: 20 }}>
      <h1>Coins</h1>
      <div className="btn-row" style={{ justifyContent: "flex-start" }}>
        {[-7, -3, -2, -1, 1, 2, 3].map((d) => (
          <button key={d} id={`d${d}`} className="btn tiny" onClick={() => add(d)}>
            {d > 0 ? `+${d}` : d}
          </button>
        ))}
        <button id="reset" className="btn tiny ghost" onClick={() => setN(0)}>
          0
        </button>
        <button id="ten" className="btn tiny ghost" onClick={() => setN(10)}>
          10
        </button>
      </div>
      <section id="bench" className="panel" style={{ display: "flex", gap: 32, alignItems: "center", flexWrap: "wrap" }}>
        <Coins n={n} size="sm" />
        <Coins n={n} size="md" />
        <Coins n={n} size="lg" />
      </section>
      <section className="panel" style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
        {[120, 64, 32, 20, 14].map((s) => (
          <span key={s} style={{ fontSize: s }}>
            <Coin />
          </span>
        ))}
        <span>
          Inline with text: pay 7 <Coin /> to launch a Coup.
        </span>
      </section>
    </main>
  );
}
