import { lerp, NODES, put, ramp, TAU, WIRES } from '../geometry';
import { blend, type Scene, setLamp } from '../scene';

/** BFI Finance: media that used to vanish after 14 days. The wires cover a stub of the loop, then run round it forever. */
export const FOREVER_FROM = 0.45;

export const loopScene: Scene = {
  colors: blend('#ffe45c', '#ff9d3d', '#ff5d5d', '#ffc6d9'),
  radius: 0.036,
  draw(out, leds, { time, progress, halfWidth, halfHeight }) {
    const a = Math.min(halfWidth * 0.86, halfHeight * 1.7);
    const b = Math.min(halfHeight * 0.9, a * 0.62);
    const length = lerp(0.2, 0.9, ramp(0.08, 0.7, progress));
    const lane = Math.min(0.085, b * 0.11);
    const head = time * 0.9;
    const at = (angle: number, offset: number): [number, number, number] => {
      const x = Math.cos(angle) * a;
      const y = Math.sin(angle * 2) * b * 0.5 * 1.35;
      const dx = -Math.sin(angle) * a;
      const dy = Math.cos(angle * 2) * b * 1.35;
      const d = Math.hypot(dx, dy) || 1;
      return [x - (dy / d) * offset, y + (dx / d) * offset, Math.sin(angle) * 0.42];
    };
    for (let w = 0; w < WIRES; w++) {
      const offset = (w - (WIRES - 1) / 2) * lane;
      const start = head - w * 0.05;
      for (let n = 0; n < NODES; n++) {
        const [x, y, z] = at(start - (1 - n / (NODES - 1)) * length * TAU, offset);
        put(out, w, n, x, y, z);
      }
    }
    leds.forEach((led, i) => {
      const [x, y, z] = at(head + 0.2 + i * 0.16, 0);
      setLamp(led, x, y, 0.12 - i * 0.03, '#fff1c4', z + 0.1);
    });
  },
};
