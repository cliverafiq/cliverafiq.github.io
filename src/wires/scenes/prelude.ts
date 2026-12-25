import { NODES, put, ramp, WIRES } from '../geometry';
import { type Scene, setLamp } from '../scene';
import { nameScene } from './name';

/** Before the name: ten wires shoot in from the left as one ribbon, the way they leave at the end of the page. `progress` pulls them in. */
export const preludeScene: Scene = {
  colors: nameScene.colors,
  radius: nameScene.radius,
  draw(out, leds, { time, progress, left, right, halfHeight }) {
    const width = right - left + 0.4;
    for (let w = 0; w < WIRES; w++) {
      const reach = ramp(w * 0.03, 0.62 + w * 0.03, progress) * width;
      const lane = (0.5 - w / (WIRES - 1)) * Math.min(1.1, halfHeight);
      for (let n = 0; n < NODES; n++) {
        const x = left - 0.4 + (n / (NODES - 1)) * reach;
        put(out, w, n, x, lane + Math.sin(x * 2.4 - time * 5 + w * 0.12) * 0.12, 0.12);
      }
    }
    leds.forEach((led, i) => setLamp(led, left - 0.3, 0.2 - i * 0.4, 0.001, '#ff2a1a'));
  },
};
