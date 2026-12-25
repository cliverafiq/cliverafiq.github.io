import { hash, lerp, NODES, put, ramp, WIRES } from '../geometry';
import { type Scene, setLamp } from '../scene';

/** PhysioActive: ten thousand mixed-up messages come in from the left and leave in three neat groups. */
const GOOD = '#00875a';
const FLAT = '#2c36b8';
const BAD = '#e5262c';
const group = [0, 2, 1, 0, 1, 2, 0, 2, 1, 0] as const;
const place = group.map((g, w) => group.slice(0, w).filter(x => x === g).length);
const count = [0, 1, 2].map(g => group.filter(x => x === g).length);

export const sortScene: Scene = {
  colors: group.map(g => [GOOD, FLAT, BAD][g]!),
  radius: 0.034,
  draw(out, leds, { time, progress, left, right, halfHeight }) {
    const width = right - left;
    // Scrolling pushes the sorting point from right to left.
    const gate = lerp(right - width * 0.08, left + width * 0.2, ramp(0, 0.85, progress));
    const reach = Math.min(1, halfHeight) * 0.86;
    for (let w = 0; w < WIRES; w++) {
      const g = group[w]!;
      const lane = (1 - g) * reach * 0.62 + (place[w]! - (count[g]! - 1) / 2) * 0.105;
      const seed = (k: number) => hash(w * 7 + k);
      for (let n = 0; n < NODES; n++) {
        const u = n / (NODES - 1);
        const x0 = left - 0.15 + u * (width + 0.3);
        const mess = 1 - ramp(gate - 0.55, gate + 0.25, x0);
        const flow = x0 * 3.1 - time * (0.7 + seed(1) * 0.5);
        const y = Math.sin(flow * (0.8 + seed(2)) + seed(3) * 6.3) * reach * (0.45 + seed(4) * 0.35)
          + Math.sin(flow * (1.9 + seed(5) * 1.4) + seed(6) * 6.3) * reach * 0.3;
        const curl = Math.cos(flow * (1.5 + seed(7) * 1.2) + seed(8) * 6.3) * 0.34;
        put(out, w, n, x0 + curl * mess, lerp(lane + Math.sin(x0 * 2 - time * 1.6) * 0.018, y, mess),
          (Math.sin(flow * 2.3 + seed(9) * 6.3) * 0.22 + 0.1) * mess);
      }
    }
    // Two messages on their way through.
    leds.forEach((led, i) => {
      const u = (time * 0.16 + i * 0.5) % 1;
      const x = left + u * width;
      const g = [0, 2][i]!;
      const sorted = ramp(gate - 0.4, gate + 0.3, x);
      setLamp(led, x, lerp(Math.sin(x * 4 + time * 2 + i) * 0.4, (1 - g) * reach * 0.62, sorted), 0.12,
        sorted > 0.5 ? [GOOD, FLAT, BAD][g]! : '#fff1c4', 0.3);
    });
  },
};
