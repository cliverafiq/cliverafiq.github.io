import { hash, lerp, NODES, type Point, put, trace, turn, WIRES } from '../geometry';
import { blend, type Scene, setLamp } from '../scene';

/** World Salon: a notification bell, ten bells deep, that swings. `ring()` sets it going harder. */
const outline = trace([
  [-1, -0.78], [-0.82, -0.6], [-0.7, -0.3], [-0.66, 0.1], [-0.56, 0.48], [-0.32, 0.76], [0, 0.86],
  [0.32, 0.76], [0.56, 0.48], [0.66, 0.1], [0.7, -0.3], [0.82, -0.6], [1, -0.78],
] satisfies Point[]);

const PIVOT = 0.9;
let struck = -9;
let time = 0;
export function ring(): void { struck = time; }

export const bellScene: Scene = {
  colors: blend('#fff3d6', '#ffd23f', '#ffa51f', '#fff3d6'),
  radius: 0.034,
  draw(out, leds, moment) {
    time = moment.time;
    const energy = Math.exp(-(time - struck) * 0.75) * 0.42;
    const swing = (lag: number) => Math.sin((time - lag) * 3.1) * (0.075 + energy);
    for (let w = 0; w < WIRES; w++) {
      const scale = lerp(0.18, 0.86, w / (WIRES - 1));
      const lag = (WIRES - 1 - w) * 0.035;
      for (let n = 0; n < NODES; n++) {
        const [x, y] = outline[n]!;
        put(out, w, n, x * scale, (y + 0.78) * scale - 0.66, 0.05 * w);
      }
      turn(out, w, 0, PIVOT, swing(lag));
      // Each bell hums on its own after a strike.
      if (energy > 0.01) {
        for (let n = 0; n < NODES; n++) out[(w * NODES + n) * 3 + 2]! += Math.sin(time * 40 + n * 0.5 + hash(w) * 6) * energy * 0.06;
      }
    }
    const clapper = swing(0.32) * 1.25;
    const reach = PIVOT + 0.8;
    setLamp(leds[0]!, Math.sin(clapper) * reach, PIVOT - Math.cos(clapper) * reach, 0.12, '#fff1c4', 0.3);
    const beat = 1 + Math.max(0, Math.sin(time * 2.4)) ** 6 * 0.16 + energy * 0.5;
    setLamp(leds[1]!, 0.66, 0.66, 0.14 * beat, '#2b2bff', 0.7);
  },
};
