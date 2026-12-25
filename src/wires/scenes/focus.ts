import { hash, NODES, put, WIRES } from '../geometry';
import { type Scene, setLamp } from '../scene';

/** Drift: ten traces that wander when your attention does and run straight when you're typing well. */
let target = 34;
let score = 34;
export function setFocus(value: number): void { target = value; }
export const focusScore = () => score;

export const focusScene: Scene = {
  colors: Array.from({ length: WIRES }, () => '#17120f'),
  radius: 0.03,
  draw(out, leds, { time, left, right, halfHeight }) {
    score += (target - score) * 0.045;
    const drift = Math.max(0, 1 - score / 92);
    const width = right - left + 0.3;
    const spread = halfHeight * 0.92;
    const at = (w: number, x: number) => {
      const rest = (0.5 - w / (WIRES - 1)) * 2 * spread;
      const seed = hash(w + 11) * 6.3;
      const envelope = 0.35 + 0.65 * Math.exp(-((x - Math.sin(time * 0.35 + w * 0.2) * 0.7) ** 2) * 1.1);
      const jag = Math.sin(x * 4.1 - time * 2.1 + seed) * 0.6 + Math.sin(x * 9.1 - time * 3.7 + seed * 2) * 0.34;
      return rest + (jag * envelope * 0.52 + Math.sin(x * 1.3 + time * 0.7 + w * 0.5) * 0.2) * drift
        + Math.sin(x * 2 - time * 2 + w * 0.35) * 0.012;
    };
    for (let w = 0; w < WIRES; w++) {
      for (let n = 0; n < NODES; n++) {
        const x = left - 0.15 + (n / (NODES - 1)) * width;
        put(out, w, n, x, at(w, x), 0.03 * (w % 3));
      }
    }
    leds.forEach((led, i) => {
      const x = left + ((time * (0.13 + i * 0.05) + i * 0.4) % 1) * width;
      setLamp(led, x, at(3 + i * 4, x), 0.095, '#fff1c4', 0.2);
    });
  },
};
