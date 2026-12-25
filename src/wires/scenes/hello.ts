import { NODES, put } from '../geometry';
import { letter } from '../lettering';
import { type Scene, setLamp } from '../scene';
import { holeSize, onStage, RESISTOR } from './name';

/** The end: six wires say hi, and four run off the page. One line on wide screens, two on phones. */
const wide = letter([{ text: 'say', x: 0, y: 0, gap: [1.8, 1.6] }, { text: 'hi!', x: 18, y: 0, gap: [2, 3] }]);
const tall = letter([{ text: 'say', x: 0, y: 11, gap: [1.8, 1.6] }, { text: 'hi!', x: 0, y: 0, gap: [2, 2.4] }]);
export const HELLO_WIDE = { columns: 32, rows: 17 };
export const HELLO_TALL = { columns: 17, rows: 24 };
const isTall = (halfWidth: number, halfHeight: number) => halfWidth < halfHeight;

export const helloScene: Scene = {
  colors: [RESISTOR[2], RESISTOR[3], RESISTOR[4], RESISTOR[5], RESISTOR[6], RESISTOR[7], RESISTOR[0], RESISTOR[1], RESISTOR[8], RESISTOR[9]],
  radius: (w, h) => holeSize(w, h, isTall(w, h) ? HELLO_TALL : HELLO_WIDE) * 0.42,
  plugged: true,
  draw(out, leds, { time, halfWidth, halfHeight, left, right }) {
    const two = isTall(halfWidth, halfHeight);
    const text = two ? tall : wide;
    const { hole, x, y } = onStage(two ? [7, 5] : [15, 1], halfWidth, halfHeight, two ? HELLO_TALL : HELLO_WIDE);
    for (let w = 0; w < 6; w++) {
      const hop = Math.max(0, Math.sin(time * 2.6 - w * 0.5)) ** 8 * hole * 0.9;
      for (let n = 0; n < NODES; n++) {
        const p = text.strokes[w]![n]!;
        put(out, w, n, x + p[0] * hole, y + p[1] * hole + hop, (p[2] ?? 0) * hole + hop);
      }
    }
    for (let w = 6; w < 10; w++) {
      const lane = (w - 7.5) * hole * 1.15;
      for (let n = 0; n < NODES; n++) {
        const u = n / (NODES - 1);
        const px = left - 0.1 + u * (right - left + 0.2);
        put(out, w, n, px, y - (two ? 3.6 : 4.9) * hole - lane + Math.sin(px * 3.2 - time * 1.5 + w * 0.12) * hole * 0.8, 0);
      }
    }
    text.dots.forEach((dot, i) => {
      const hop = Math.max(0, Math.sin(time * 2.6 - (4 + i) * 0.5 - 0.2)) ** 8 * hole * 1.5;
      setLamp(leds[i]!, x + dot[0] * hole, y + dot[1] * hole + hop, hole * 0.8, '#ff2a1a', hole * 0.5 + hop);
    });
  },
};
