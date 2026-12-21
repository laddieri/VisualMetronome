// ── Conducting motion (pure) ─────────────────────────────────────────────────
// The hand path shared by the 2D and 3D conductors. No DOM, Tone or shared
// state, so it can be unit-tested under Node.
//
// A pattern is one entry per beat: { ictus: [x, y, …], rebound: [x, y, …] }.
// `rebound` is a Bézier-style control point: the stroke bends toward it and
// peaks about halfway there. `up` is +1 where y grows upward (3D), −1 where
// it grows downward (canvas).
//
// How a stroke moves:
//   • vertically the hand leaves the beat fast, slows to a float at the top of
//     the rebound, then falls accelerating into the next beat;
//   • sideways it follows one smooth closed curve through the whole bar, so it
//     loops around each beat instead of stopping and changing direction;
//   • the turn at the beat is rounded over a few hundredths of a second. An
//     arm has mass: it can't reverse in an instant.
// The rounding averages the path equally before and after each moment, so it
// adds no lag: the lowest point still falls on the click.

const ROUNDING_SECONDS = 0.024;
const MAX_ROUNDING_BEATS = 0.07; // keeps fast tempos from blurring into a wave

// 9-tap Gaussian, ±2σ.
const KERNEL = (() => {
  const taps = [];
  for (let i = -4; i <= 4; i++) taps.push([i / 2, Math.exp(-(i * i) / 8)]);
  const sum = taps.reduce((s, [, w]) => s + w, 0);
  return taps.map(([d, w]) => [d, w / sum]);
})();

const mod = (a, n) => ((a % n) + n) % n;

// Precomputes the path for one bar: knots alternate beat, rebound top, beat, …
export function buildPath(pattern, { up = 1, minBounce = 0 } = {}) {
  const n = pattern.length;
  const dims = pattern[0].ictus.length;
  const knots = [];
  for (let i = 0; i < n; i++) {
    const a = pattern[i].ictus;
    const c = pattern[i].rebound;
    const b = pattern[(i + 1) % n].ictus;
    const top = a.map((v, d) => 0.25 * v + 0.5 * c[d] + 0.25 * b[d]);
    // Always clear the higher neighbour, or a beat that lands higher than the
    // last one would drift up and stall with no visible click.
    top[1] = up * Math.max(up * top[1], Math.max(up * a[1], up * b[1]) + minBounce);
    // Ordinary rebounds are quick; the big preparation for beat 1 takes longer.
    const topAt = i === n - 1 ? 0.5 : 0.44;
    knots.push({ t: i, p: a }, { t: i + topAt, p: top });
  }
  const K = knots.length;
  for (let k = 0; k < K; k++) {
    const prev = knots[mod(k - 1, K)];
    const next = knots[(k + 1) % K];
    const span = mod(next.t - prev.t, n) || n;
    knots[k].m = knots[k].p.map((_, d) => (next.p[d] - prev.p[d]) / span);
  }
  return { n, dims, knots };
}

// Un-rounded position at `beat` (in beats; wraps around the bar).
function rawPosition(path, beat) {
  const { n, dims, knots } = path;
  const b = mod(beat, n);
  const i = Math.min(n - 1, Math.floor(b));
  const falling = b >= knots[2 * i + 1].t;
  const k0 = knots[2 * i + (falling ? 1 : 0)];
  const k1 = knots[(2 * i + (falling ? 2 : 1)) % knots.length];
  const span = falling ? i + 1 - k0.t : k1.t - k0.t;
  const u = (b - k0.t) / span;

  // Sideways/depth: cubic Hermite.
  const u2 = u * u, u3 = u2 * u;
  const out = new Array(dims);
  for (let d = 0; d < dims; d++) {
    if (d === 1) continue;
    out[d] = (2 * u3 - 3 * u2 + 1) * k0.p[d] + (u3 - 2 * u2 + u) * span * k0.m[d]
      + (3 * u2 - 2 * u3) * k1.p[d] + (u3 - u2) * span * k1.m[d];
  }

  // Vertical: a toss, with slightly more hang at the top than a real ball.
  const top = falling ? k0.p[1] : k1.p[1];
  const low = falling ? k1.p[1] : k0.p[1];
  const fromTop = falling ? u : 1 - u;
  out[1] = top + (low - top) * Math.pow(fromTop, 2.2);
  return out;
}

export function positionAt(path, beat, beatSeconds) {
  const sigma = Math.min(MAX_ROUNDING_BEATS, ROUNDING_SECONDS / beatSeconds);
  const out = new Array(path.dims).fill(0);
  for (const [d, w] of KERNEL) {
    const p = rawPosition(path, beat + d * sigma);
    for (let i = 0; i < out.length; i++) out[i] += w * p[i];
  }
  return out;
}

// Velocity in units per second. Vertically it passes through zero on the beat,
// so a wrist or baton angle driven by it trails the stroke and snaps level
// exactly on the click, at any frame rate.
export function velocityAt(path, beat, beatSeconds) {
  const h = 0.012 / beatSeconds;
  const a = positionAt(path, beat - h, beatSeconds);
  const b = positionAt(path, beat + h, beatSeconds);
  return a.map((v, i) => (b[i] - v) / 0.024);
}

// Pattern amplitude scales with tempo: bigger, calmer strokes at slow tempos,
// tighter ones when fast — like a real conductor.
export function tempoScale(bpm) {
  const s = 1.15 - (bpm - 60) * 0.0032;
  return Math.max(0.65, Math.min(1.15, s));
}

// Slow drift in roughly [−1, 1] so no two bars are identical. Its periods are
// many seconds long, so it never competes with the beat.
export function drift(seconds, seed = 0) {
  return 0.5 * Math.sin(seconds * 0.61 + seed)
    + 0.3 * Math.sin(seconds * 0.97 + seed * 2.3)
    + 0.2 * Math.sin(seconds * 1.43 + seed * 4.1);
}

// Which beat was heard last, and how far (0–1) the hand is toward the next.
// `animBeat` is the index of the NEXT beat. During the Bluetooth delay window
// the beat has fired but isn't audible yet, so the previous stroke continues.
export function beatClock({ now, lastBeatTime, delay, beatSeconds, animBeat, beats }) {
  const since = now - lastBeatTime - delay;
  let index = animBeat - 1;
  let progress = since / beatSeconds;
  if (since < 0) {
    index -= 1;
    progress = Math.max(0, progress + 1);
  }
  return { index: mod(index, beats), progress: Math.min(1, progress) };
}

// Two-bone arm: elbow position for a shoulder and hand ([x, y, z]). The elbow
// bends toward `pole`; an out-of-reach hand gives a straight arm.
export function elbowPosition(shoulder, hand, upper, fore, pole) {
  const d = hand.map((v, i) => v - shoulder[i]);
  const len = Math.hypot(...d) || 1e-6;
  const u = d.map((v) => v / len);
  const reach = Math.min(len, upper + fore);
  const along = (upper * upper - fore * fore + reach * reach) / (2 * reach);
  const off = Math.sqrt(Math.max(0, upper * upper - along * along));
  const dot = pole.reduce((sum, v, i) => sum + v * u[i], 0);
  const side = pole.map((v, i) => v - dot * u[i]);
  const sideLen = Math.hypot(...side) || 1e-6;
  return shoulder.map((v, i) => v + u[i] * along + (side[i] / sideLen) * off);
}

// Follows a target exactly, except when `key` changes (start, stop, new
// meter): then it eases from wherever it was over `duration` seconds.
export class PoseBlend {
  constructor(duration = 0.45) {
    this.duration = duration;
    this.key = undefined;
    this.pos = null;
    this.offset = null;
    this.left = 0;
  }

  update(target, key, dt) {
    if (this.pos && key !== this.key) {
      this.offset = this.pos.map((v, i) => v - target[i]);
      this.left = 1;
    }
    this.key = key;
    this.left = Math.max(0, this.left - dt / this.duration);
    const w = this.left * this.left * (3 - 2 * this.left);
    this.pos = target.map((v, i) => v + (w > 0 ? this.offset[i] * w : 0));
    return this.pos;
  }
}
