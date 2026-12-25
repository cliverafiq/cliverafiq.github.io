import { expect, test } from 'vitest';
import { NODES, SIZE, WIRES } from '../src/wires/geometry';
import { letter } from '../src/wires/lettering';
import { blank, blend, lamps, mix, radiusOf, stillMoment } from '../src/wires/scene';
import { scenes } from '../src/wires/scenes';
import { preludeScene } from '../src/wires/scenes/prelude';
import { errorAt } from '../src/wires/scenes/brain';
import { altitudeAt, flightTime, phaseAt } from '../src/wires/scenes/rocket';
import { saved, solve, streetsScene } from '../src/wires/scenes/streets';

const shapes = [[1, 1], [2.6, 1], [1, 2.1], [1.3, 1]] as const;

test('every drawing uses all ten wires and stays near its stage, whatever the shape, scroll and time', () => {
  for (const [id, scene] of Object.entries({ ...scenes, prelude: preludeScene })) {
    expect(scene.colors, id).toHaveLength(WIRES);
    for (const color of scene.colors) expect(color, id).toMatch(/^#[0-9a-f]{6}$/i);
    for (const [w, h] of shapes) {
      expect(radiusOf(scene, w, h), id).toBeGreaterThan(0.01);
      for (const progress of [0, 0.13, 0.5, 1]) {
        for (const time of [0, 7.3]) {
          const out = blank().fill(NaN);
          const leds = lamps();
          scene.draw(out, leds, { ...stillMoment(progress, w, h), time });
          const far = Math.max(w, h) * 1.6 + 0.6;
          for (let i = 0; i < SIZE; i++) {
            if (!(Math.abs(out[i]!) <= far)) throw new Error(`${id} at ${progress}, ${w} by ${h}: number ${i} is ${out[i]}`);
          }
          for (const led of leds) expect([led.x, led.y, led.z, led.size, led.open].every(Number.isFinite), id).toBe(true);
        }
      }
    }
  }
});
test('the name takes one wire a letter, and its wires end in holes', () => {
  const { strokes, dots } = letter([{ text: 'Clive', x: 0, y: 0 }, { text: 'Rafiq', x: 25, y: 0 }]);
  expect(strokes).toHaveLength(10);
  expect(dots).toHaveLength(2);
  const plain = [1, 2, 3, 5];
  for (const s of plain) {
    for (const [x, y] of [strokes[s]![0]!, strokes[s]![NODES - 1]!]) {
      expect(x).toBeCloseTo(Math.round(x), 5);
      expect(y).toBeCloseTo(Math.round(y), 5);
    }
  }
  expect(() => letter([{ text: 'Z', x: 0, y: 0 }])).toThrow('No wire letter for "Z"');
});
test('the replayed flight peaks where the log does and runs through its phases in order', () => {
  expect(altitudeAt(flightTime(0))).toBe(0);
  let top = 0;
  for (let p = 0; p <= 1; p += 0.002) top = Math.max(top, altitudeAt(flightTime(p)));
  expect(Math.round(top)).toBe(1708);
  expect(altitudeAt(flightTime(1))).toBe(0);
  expect([0, 0.15, 0.3, 0.6, 0.85, 1].map(phaseAt)).toEqual([
    'On the pad', 'Booster burning', 'Coasting up', 'Under the drogue parachute', 'Under the main parachutes', 'Back on the ground',
  ]);
});
test('the error falls from 851 to 81', () => {
  expect([errorAt(0), errorAt(1)]).toEqual([851, 81]);
  expect(errorAt(0.5)).toBeLessThan(errorAt(0.3));
});
test('replanning shortens the longest route', () => {
  solve();
  expect(saved()).toBe(0);
  const out = blank();
  for (let i = 0; i < 260; i++) streetsScene.draw(out, lamps(), { ...stillMoment(1, 2.4), time: i / 60 });
  expect(saved()).toBeGreaterThan(5);
});
test('colors mix and spread evenly', () => {
  expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  const ten = blend('#000000', '#ff0000');
  expect([ten[0], ten[9], ten.length]).toEqual(['#000000', '#ff0000', 10]);
});
