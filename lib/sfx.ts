// A tiny WebAudio synthesiser for game sounds. No audio files: every sound is built from
// oscillators and a little noise. Safe to import anywhere; it does nothing on the server,
// never throws, and only creates its AudioContext after a user gesture.

export type Sfx =
  | "coin"
  | "flip"
  | "turn"
  | "challenge"
  | "block"
  | "hit"
  | "exile"
  | "victory"
  | "defeat"
  | "reveal"
  | "slash"
  | "tick";

const STORAGE_KEY = "treason:sound";
const MASTER = 0.25;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let gestureHooked = false;
let enabled: boolean | null = null;
const listeners = new Set<() => void>();

// ---------- on / off (persisted) ----------

export function isSoundOn(): boolean {
  if (enabled === null) {
    enabled = true;
    try {
      if (typeof localStorage !== "undefined") enabled = localStorage.getItem(STORAGE_KEY) !== "off";
    } catch {
      /* storage blocked: default on */
    }
  }
  return enabled;
}

export function setSoundOn(on: boolean): void {
  enabled = on;
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    /* ignore */
  }
  if (on) {
    unlock();
    play("tick");
  }
  listeners.forEach((l) => l());
}

export function subscribeSound(cb: () => void): () => void {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      enabled = e.newValue !== "off";
      cb();
    }
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

// ---------- context ----------

/** Creates / resumes the AudioContext. Call from a user gesture. */
function unlock(): void {
  try {
    if (!ctx) {
      const AC =
        typeof window !== "undefined"
          ? window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          : undefined;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = MASTER;
      // A gentle compressor keeps stacked sounds from clipping.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      master.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  } catch {
    ctx = null;
    master = null;
  }
}

/** Arms a one-shot listener so the first click / key / touch anywhere unlocks audio. */
export function armSound(): void {
  if (gestureHooked || typeof window === "undefined") return;
  gestureHooked = true;
  const go = () => {
    unlock();
    if (ctx && ctx.state !== "suspended") {
      window.removeEventListener("pointerdown", go, true);
      window.removeEventListener("keydown", go, true);
      window.removeEventListener("touchend", go, true);
    }
  };
  window.addEventListener("pointerdown", go, true);
  window.addEventListener("keydown", go, true);
  window.addEventListener("touchend", go, true);
}

function noise(c: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

// ---------- building blocks ----------

interface ToneOpts {
  freq: number;
  to?: number; // glide target
  type?: OscillatorType;
  at?: number; // start offset, seconds
  dur: number;
  gain?: number;
  attack?: number;
}

function tone(c: AudioContext, out: AudioNode, o: ToneOpts): void {
  const t0 = c.currentTime + (o.at ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.freq, t0);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  const peak = o.gain ?? 0.5;
  const a = o.attack ?? 0.005;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  osc.connect(g).connect(out);
  osc.start(t0);
  osc.stop(t0 + o.dur + 0.05);
}

interface NoiseOpts {
  at?: number;
  dur: number;
  gain?: number;
  filter: BiquadFilterType;
  freq: number;
  to?: number;
  q?: number;
}

function hiss(c: AudioContext, out: AudioNode, o: NoiseOpts): void {
  const t0 = c.currentTime + (o.at ?? 0);
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const f = c.createBiquadFilter();
  f.type = o.filter;
  f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.freq, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  const g = c.createGain();
  g.gain.setValueAtTime(o.gain ?? 0.4, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  src.connect(f).connect(g).connect(out);
  src.start(t0);
  src.stop(t0 + o.dur + 0.05);
}

/** A bell-ish strike: a fundamental plus inharmonic partials that decay faster. */
function bell(c: AudioContext, out: AudioNode, freq: number, at: number, dur: number, gain: number): void {
  const partials: [number, number][] = [
    [1, 1],
    [2.0, 0.45],
    [2.76, 0.3],
    [5.4, 0.12],
  ];
  for (const [ratio, amp] of partials) {
    tone(c, out, { freq: freq * ratio, at, dur: dur / Math.sqrt(ratio), gain: gain * amp, attack: 0.004 });
  }
}

const NOTE = (semitonesFromA4: number) => 440 * Math.pow(2, semitonesFromA4 / 12);
const C5 = NOTE(3),
  E5 = NOTE(7),
  G5 = NOTE(10),
  C6 = NOTE(15),
  B5 = NOTE(14),
  G4 = NOTE(-2),
  Eb4 = NOTE(-6),
  C4 = NOTE(-9),
  D4 = NOTE(-7);

const SOUNDS: Record<Sfx, (c: AudioContext, out: AudioNode) => void> = {
  // Two small metal pings, slightly detuned and offset: a coin landing on another.
  coin(c, out) {
    tone(c, out, { freq: 2350, dur: 0.16, gain: 0.32, type: "triangle" });
    tone(c, out, { freq: 3520, dur: 0.1, gain: 0.12 });
    tone(c, out, { freq: 2790, at: 0.07, dur: 0.22, gain: 0.28, type: "triangle" });
    tone(c, out, { freq: 4190, at: 0.07, dur: 0.12, gain: 0.1 });
    hiss(c, out, { dur: 0.04, gain: 0.12, filter: "highpass", freq: 6000 });
  },
  // A card snapped over: a short filtered swish with a soft knock at the end.
  flip(c, out) {
    hiss(c, out, { dur: 0.16, gain: 0.35, filter: "bandpass", freq: 1800, to: 4200, q: 1.2 });
    tone(c, out, { freq: 220, to: 120, at: 0.12, dur: 0.08, gain: 0.25 });
  },
  // "Your move": a soft two-note bell, rising.
  turn(c, out) {
    bell(c, out, E5, 0, 0.55, 0.32);
    bell(c, out, B5, 0.13, 0.7, 0.28);
  },
  // Challenge: a dissonant brass stab that drops away.
  challenge(c, out) {
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(3200, c.currentTime);
    f.frequency.exponentialRampToValueAtTime(400, c.currentTime + 0.45);
    f.connect(out);
    tone(c, f, { freq: 311, to: 290, dur: 0.45, gain: 0.3, type: "sawtooth", attack: 0.01 });
    tone(c, f, { freq: 330, to: 305, dur: 0.45, gain: 0.25, type: "sawtooth", attack: 0.01 });
    tone(c, f, { freq: 155, to: 140, dur: 0.5, gain: 0.25, type: "square", attack: 0.01 });
    hiss(c, out, { dur: 0.12, gain: 0.2, filter: "highpass", freq: 3000 });
  },
  // Block: a muffled thud, like a shield taking a blow.
  block(c, out) {
    tone(c, out, { freq: 150, to: 55, dur: 0.28, gain: 0.7 });
    hiss(c, out, { dur: 0.09, gain: 0.35, filter: "lowpass", freq: 900 });
    tone(c, out, { freq: 620, to: 480, dur: 0.12, gain: 0.08, type: "triangle" });
  },
  // Lost influence: a low hit with a falling tail.
  hit(c, out) {
    tone(c, out, { freq: 180, to: 60, dur: 0.45, gain: 0.6, type: "triangle" });
    tone(c, out, { freq: 90, to: 45, dur: 0.5, gain: 0.4 });
    hiss(c, out, { dur: 0.15, gain: 0.25, filter: "lowpass", freq: 1400, to: 200 });
  },
  // Exile: one low, slow bell toll.
  exile(c, out) {
    bell(c, out, 110, 0, 1.8, 0.5);
    bell(c, out, 110 * 1.5, 0.02, 1.0, 0.12);
  },
  // Victory: a bright rising arpeggio landing on a held major chord.
  victory(c, out) {
    const notes = [C5, E5, G5, C6];
    notes.forEach((f, i) => tone(c, out, { freq: f, at: i * 0.11, dur: 0.3, gain: 0.28, type: "triangle" }));
    for (const f of [C5, E5, G5, C6]) tone(c, out, { freq: f, at: 0.46, dur: 1.1, gain: 0.16, type: "triangle", attack: 0.02 });
    bell(c, out, C6, 0.46, 1.2, 0.18);
  },
  // Defeat: a slow minor phrase falling to the tonic.
  defeat(c, out) {
    const notes: [number, number][] = [
      [G4, 0],
      [Eb4, 0.28],
      [D4, 0.56],
      [C4, 0.84],
    ];
    notes.forEach(([f, at], i) =>
      tone(c, out, { freq: f, at, dur: i === 3 ? 1.0 : 0.34, gain: 0.26, type: "triangle", attack: 0.02 }),
    );
    tone(c, out, { freq: C4 / 2, at: 0.84, dur: 1.0, gain: 0.2, attack: 0.03 });
  },
  // A challenged card proven true: a card flip, then a shimmering rising chord.
  reveal(c, out) {
    hiss(c, out, { at: 0.3, dur: 0.18, gain: 0.3, filter: "bandpass", freq: 1600, to: 4400, q: 1.2 });
    [G5, C6, E5 * 2, G5 * 2].forEach((f, i) => bell(c, out, f, 0.5 + i * 0.07, 0.9, 0.12));
    tone(c, out, { freq: C5 / 2, at: 0.48, dur: 0.9, gain: 0.22, type: "triangle", attack: 0.02 });
  },
  // A blade drawn: a fast falling swish.
  slash(c, out) {
    hiss(c, out, { dur: 0.22, gain: 0.4, filter: "bandpass", freq: 5200, to: 900, q: 2.5 });
    tone(c, out, { freq: 1400, to: 500, dur: 0.18, gain: 0.05, type: "sawtooth" });
  },
  // A tiny tick, used to confirm the sound toggle.
  tick(c, out) {
    tone(c, out, { freq: 1760, dur: 0.07, gain: 0.2, type: "triangle" });
  },
};

/** Plays a sound if sound is on and audio is available. Never throws. */
export function play(name: Sfx): void {
  if (typeof window === "undefined" || !isSoundOn()) return;
  try {
    if (!ctx) return; // not unlocked by a gesture yet
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    if (!master) return;
    SOUNDS[name](ctx, master);
  } catch {
    /* audio unavailable: stay silent */
  }
}

/** For the dev harness: is the AudioContext up and running? */
export function audioState(): string {
  return ctx ? ctx.state : "none";
}
