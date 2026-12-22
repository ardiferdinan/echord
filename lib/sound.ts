// Tiny synth for Echord Learn: notes and drum sounds made in the browser with Web Audio, no audio files.
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/**
 * Play MIDI notes together, or one after another with `gap` seconds between (a scale, an arpeggio).
 * A gap under 0.1 is a strum: the notes ring together as one chord.
 * `hold` keeps each note sounding that many seconds (note lengths); otherwise it rings and fades.
 */
export function playNotes(midis: number[], gap = 0, hold?: number) {
  const c = audio();
  if (!c || !midis.length) return;
  const t0 = c.currentTime + 0.02;
  const together = gap < 0.1;
  const level = 0.22 / Math.sqrt(together ? midis.length : 1);
  midis.forEach((m, i) => {
    const t = t0 + i * gap;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = "triangle";
    osc.frequency.value = 440 * 2 ** ((m - 69) / 12);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + 0.015);
    const end = hold ? t + hold : t + (together ? 1.6 : Math.max(0.6, gap * 2));
    if (hold) amp.gain.setValueAtTime(level * 0.8, end - 0.05);
    amp.gain.exponentialRampToValueAtTime(0.0008, end + (hold ? 0.08 : 0));
    osc.connect(amp).connect(c.destination);
    osc.start(t);
    osc.stop(end + 0.2);
  });
}

export type Drum = "kick" | "snare" | "hat" | "open" | "tom" | "floor" | "crash" | "ride" | "click" | "accent" | "clap";

function hiss(c: AudioContext, t: number, dur: number, freq: number, level: number, type: BiquadFilterType = "highpass") {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t);
  src.stop(t + dur + 0.05);
}

function tone(c: AudioContext, t: number, from: number, to: number, dur: number, level: number, type: OscillatorType = "sine") {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7);
  const g = c.createGain();
  g.gain.setValueAtTime(level, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** One drum hit, `delay` seconds from now. */
export function playDrum(kind: Drum, delay = 0) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + 0.01 + delay;
  switch (kind) {
    case "kick": return tone(c, t, 150, 42, 0.45, 0.9);
    case "snare": tone(c, t, 220, 160, 0.12, 0.35, "triangle"); return hiss(c, t, 0.22, 1200, 0.5);
    case "clap": return hiss(c, t, 0.16, 1500, 0.55, "bandpass");
    case "hat": return hiss(c, t, 0.05, 7500, 0.35);
    case "open": return hiss(c, t, 0.35, 7000, 0.3);
    case "tom": return tone(c, t, 200, 130, 0.35, 0.7);
    case "floor": return tone(c, t, 120, 75, 0.5, 0.8);
    case "crash": return hiss(c, t, 1.4, 4500, 0.35);
    case "ride": tone(c, t, 620, 600, 0.6, 0.06, "triangle"); return hiss(c, t, 0.7, 6500, 0.18);
    case "click": return tone(c, t, 1500, 1500, 0.04, 0.25, "square");
    case "accent": return tone(c, t, 2200, 2200, 0.05, 0.3, "square");
  }
}
