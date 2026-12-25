import { expect, test } from 'vitest';
import { SIZE } from '../src/wires/geometry';
import { Rig, type Shot } from '../src/wires/rig';
import { blank, type Scene, setLamp } from '../src/wires/scene';

/** Ten straight wires at a height, so it is plain where everything should end up. */
const flat = (height: number, color: string): Scene => ({
  colors: Array<string>(10).fill(color), radius: 0.05,
  draw(out, leds) {
    for (let i = 0; i < SIZE; i += 3) { out[i] = ((i / 3) % 72) / 72; out[i + 1] = height; out[i + 2] = 0; }
    leds.forEach(led => setLamp(led, 0, height, 0.1, color));
  },
});
const stage = { x: 300, y: 200, width: 400, height: 400, floor: Infinity };
const low: Shot = { scene: flat(-0.5, '#ff0000'), stage, progress: 0 };
const high: Shot = { scene: flat(0.5, '#0000ff'), stage, progress: 0 };
const rig = () => Object.assign(new Rig(), { width: 1000, height: 800 });
const run = (r: Rig, frames: number, a: Shot, b: Shot | null, change: number, dt = 1 / 60) => { for (let i = 0; i < frames; i++) r.update(dt, a, b, change); };

test('wires come to rest on the drawing, in window space', () => {
  const r = rig();
  run(r, 200, low, null, 0);
  // The stage's centre is (500, 400), the window's own centre, and half a unit down is 100 pixels.
  expect(r.position[1]).toBeCloseTo(-100, 1);
  expect(r.radius[0]).toBeCloseTo(10, 3);
  expect([r.color[0], r.color[2]]).toEqual([1, 0]);
});
test('a finished change is exactly the next drawing', () => {
  const r = rig();
  run(r, 60, low, high, 0);
  run(r, 300, low, high, 1);
  expect(r.position[1]).toBeCloseTo(100, 1);
  expect(r.position[SIZE - 2]).toBeCloseTo(100, 1);
  expect([r.color[0], r.color[2]]).toEqual([0, 1]);
  expect(r.leds[0]!.color).toBe('#0000ff');
});
test('halfway through, the first wire is ahead of the last', () => {
  const r = rig();
  run(r, 200, low, high, 0.45);
  expect(r.color[2]!).toBeGreaterThan(r.color[SIZE - 1]!);
});
test('a pluck, a push and slow frames never blow the springs up', () => {
  const r = rig();
  run(r, 30, low, null, 0);
  r.pluck(4000);
  r.point(500, 500, 2500, -2500);
  run(r, 200, low, high, 0.5, 0.05);
  r.release();
  run(r, 300, low, null, 0, 0.05);
  const still = blank();
  still.set(r.position);
  expect(still.every(v => Number.isFinite(v) && Math.abs(v) < 2000)).toBe(true);
  expect(r.position[1]).toBeCloseTo(-100, 0);
});
