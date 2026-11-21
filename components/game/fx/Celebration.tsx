"use client";
import { useEffect, useRef } from "react";

export const CELEBRATION_MS = 4200;

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  spin: number; // flip phase, for the 3D-ish wobble
  vs: number;
  size: number;
  color: string;
  coin: boolean;
  drag: number;
}

function cssVar(name: string, fallback: string): string {
  try {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  } catch {
    return fallback;
  }
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Confetti and coins over the table when the game ends. "win" is a burst from both
 * lower corners plus a shower from above; "lose" is a slow, sparse fall of dim coins under a
 * darkening vignette. Canvas, pointer-events none, removes itself via onDone.
 */
export function Celebration({ mode, title, sub, onDone }: { mode: "win" | "lose"; title: string; sub: string; onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    const end = setTimeout(() => doneRef.current(), CELEBRATION_MS);
    const canvas = canvasRef.current;
    const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return () => clearTimeout(end);

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const gold = cssVar("--gold", "#d8b04f");
    const palette = [gold, cssVar("--gold-2", "#f3d584"), cssVar("--room-hi", "#5c2036"), "#b0304a", cssVar("--felt-hi", "#218069"), cssVar("--parchment", "#f1e7cf")];
    const small = W < 600;
    const bits: Bit[] = [];
    const make = (b: Partial<Bit> & Pick<Bit, "x" | "y" | "vx" | "vy">, coin: boolean): Bit => ({
      rot: rand(0, Math.PI * 2),
      vr: rand(-6, 6),
      spin: rand(0, Math.PI * 2),
      vs: rand(5, 12),
      size: coin ? rand(9, 13) : rand(6, 11),
      color: coin ? gold : palette[(Math.random() * palette.length) | 0],
      coin,
      drag: coin ? 0.6 : 1.6,
      ...b,
    });

    if (mode === "win") {
      const scale = reduced ? 0.15 : small ? 0.55 : 1;
      // Two cannons from the lower corners.
      for (const side of [0, 1]) {
        for (let i = 0; i < 70 * scale; i++) {
          const ang = side === 0 ? rand(-1.35, -0.75) : rand(-2.4, -1.8);
          const sp = rand(H * 0.9, H * 1.55);
          const coin = Math.random() < 0.22;
          bits.push(make({ x: side === 0 ? -10 : W + 10, y: H * 0.95, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp }, coin));
        }
      }
      // A shower from above, staggered by starting height.
      for (let i = 0; i < 70 * scale; i++) {
        const coin = Math.random() < 0.3;
        bits.push(make({ x: rand(0, W), y: rand(-H * 0.45, -15), vx: rand(-40, 40), vy: rand(120, 320) }, coin));
      }
    } else {
      const n = reduced ? 0 : small ? 10 : 18;
      for (let i = 0; i < n; i++) {
        bits.push(make({ x: rand(0, W), y: rand(-H * 0.8, -20), vx: rand(-15, 15), vy: rand(60, 120), vs: rand(2, 5), drag: 3 }, true));
      }
    }

    const gravity = mode === "win" ? 900 : 120;
    let raf = 0;
    let lastT = performance.now();
    const t0 = lastT;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const age = now - t0;
      const fade = Math.max(0, Math.min(1, (CELEBRATION_MS - age) / 900));
      g.clearRect(0, 0, W, H);
      g.globalAlpha = fade * (mode === "lose" ? 0.55 : 1);
      for (const b of bits) {
        b.vy += gravity * dt;
        b.vx *= Math.exp(-b.drag * dt);
        // Air resistance: once falling, ease towards a terminal speed (confetti flutters, coins drop).
        const term = mode === "lose" ? 110 : b.coin ? 420 : 240;
        if (b.vy > term) b.vy += (term - b.vy) * (1 - Math.exp(-4 * dt));
        b.x += b.vx * dt + (b.coin ? 0 : Math.sin(b.spin) * 18 * dt);
        b.y += b.vy * dt;
        b.rot += b.vr * dt;
        b.spin += b.vs * dt;
        if (b.y > H + 30) continue;
        g.save();
        g.translate(b.x, b.y);
        if (b.coin) {
          // A coin seen turning: an ellipse whose width follows the spin.
          const w = Math.max(0.12, Math.abs(Math.cos(b.spin)));
          g.rotate(b.rot * 0.2);
          g.scale(w, 1);
          g.beginPath();
          g.arc(0, 0, b.size, 0, Math.PI * 2);
          g.fillStyle = "#8f6a1c";
          g.fill();
          g.beginPath();
          g.arc(0, 0, b.size * 0.82, 0, Math.PI * 2);
          g.fillStyle = Math.cos(b.spin) > 0 ? b.color : "#e9c96a";
          g.fill();
          g.beginPath();
          g.arc(0, 0, b.size * 0.48, 0, Math.PI * 2);
          g.strokeStyle = "rgba(90,60,10,.55)";
          g.lineWidth = 1.2;
          g.stroke();
        } else {
          g.rotate(b.rot);
          g.scale(1, Math.cos(b.spin));
          g.fillStyle = b.color;
          g.fillRect(-b.size / 2, -b.size * 0.3, b.size, b.size * 0.6);
        }
        g.restore();
      }
      if (age < CELEBRATION_MS) raf = requestAnimationFrame(frame);
    };
    if (bits.length) raf = requestAnimationFrame(frame);

    return () => {
      clearTimeout(end);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [mode]);

  return (
    <div className={`fx-celebration ${mode}`} aria-hidden="true">
      <canvas ref={canvasRef} className="fx-canvas" />
      <div className="fx-banner">
        <span className="fx-banner-title">{title}</span>
        <span className="fx-banner-sub">{sub}</span>
      </div>
    </div>
  );
}
