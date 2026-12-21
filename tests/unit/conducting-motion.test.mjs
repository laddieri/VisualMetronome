import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  beatClock, buildPath, drift, elbowPosition, PoseBlend, positionAt, velocityAt,
} from '../../js/modules/conducting-motion.js';

// 4/4 with y up: down, in, out, up.
const FOUR = [
  { ictus: [0.10, 0.88], rebound: [-0.06, 1.10] },
  { ictus: [-0.14, 0.95], rebound: [0.04, 1.14] },
  { ictus: [0.36, 0.98], rebound: [0.30, 1.18] },
  { ictus: [0.16, 1.10], rebound: [0.08, 1.52] },
];
const path = buildPath(FOUR, { minBounce: 0.08 });

describe('conducting path', () => {
  for (const bpm of [40, 100, 200, 300]) {
    const sec = 60 / bpm;

    test(`lowest point of every beat lands on the click at ${bpm} BPM`, () => {
      for (let beat = 0; beat < 4; beat++) {
        let best = null;
        for (let d = -0.3; d <= 0.3; d += 0.002) {
          const y = positionAt(path, beat + d, sec)[1];
          if (!best || y < best.y) best = { y, d };
        }
        assert.ok(Math.abs(best.d * sec) < 0.02, `beat ${beat + 1} off by ${best.d * sec}s`);
      }
    });

    test(`moves without jumps, including across the barline, at ${bpm} BPM`, () => {
      const dt = 1 / 240;
      let prev = velocityAt(path, 0, sec);
      for (let t = dt; t <= 4 * sec; t += dt) {
        const v = velocityAt(path, t / sec, sec);
        const change = Math.hypot(v[0] - prev[0], v[1] - prev[1]);
        assert.ok(change < 1.5, `velocity jumped by ${change} at ${t}s`);
        prev = v;
      }
    });
  }

  test('wraps around the bar', () => {
    const a = positionAt(path, 0.3, 0.6), b = positionAt(path, 4.3, 0.6);
    a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9));
  });

  test('works upside down for canvas coordinates, and with one beat', () => {
    const p = buildPath([{ ictus: [465, 440], rebound: [465, 175] }], { up: -1 });
    assert.ok(positionAt(p, 0, 0.6)[1] > positionAt(p, 0.5, 0.6)[1] + 80);
  });
});

test('drift stays within ±1', () => {
  for (let t = 0; t < 200; t += 0.1) assert.ok(Math.abs(drift(t, 2)) <= 1);
});

describe('beatClock', () => {
  const at = (now, over) => beatClock({
    now, lastBeatTime: 10, delay: 0, beatSeconds: 0.5, animBeat: 1, beats: 4, ...over,
  });
  test('progress runs from the last beat', () => {
    assert.deepEqual(at(10.25), { index: 0, progress: 0.5 });
    assert.deepEqual(at(11), { index: 0, progress: 1 });
  });
  test('stays on the previous stroke until a delayed beat is heard', () => {
    const c = at(10, { delay: 0.1 });
    assert.equal(c.index, 3);
    assert.ok(Math.abs(c.progress - 0.8) < 1e-9);
  });
  test('the count-in "go" starts from the last beat', () => {
    assert.equal(at(10, { animBeat: 0 }).index, 3);
  });
});

test('elbowPosition keeps bone lengths and bends toward the pole', () => {
  for (const side of [1, -1]) {
    const e = elbowPosition([0, 0, 0], [0, 100, 30], 80, 70, [side, 0.3, -0.2]);
    assert.ok(Math.abs(Math.hypot(...e) - 80) < 1e-9);
    assert.ok(Math.abs(Math.hypot(e[0], e[1] - 100, e[2] - 30) - 70) < 1e-9);
    assert.equal(Math.sign(e[0]), side);
  }
});

test('PoseBlend eases across a key change, then tracks exactly', () => {
  const blend = new PoseBlend(0.4);
  assert.deepEqual(blend.update([0], 'rest', 0.016), [0]);
  assert.ok(blend.update([10], 'play', 0.016)[0] < 0.5);
  for (let i = 0; i < 40; i++) blend.update([10], 'play', 0.016);
  assert.deepEqual(blend.update([12], 'play', 0.016), [12]);
});
