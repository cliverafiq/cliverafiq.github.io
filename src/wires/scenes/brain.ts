import { lerp, NODES, put, ramp, TAU, WIRES } from '../geometry';
import { blend, type Scene, setLamp } from '../scene';

/** MRI denoising: a slice of a brain, buried in noise until you scroll it clean. */
export const MSE_BEFORE = 851;
export const MSE_AFTER = 81;

/** Mean squared error as you scroll. */
export const errorAt = (progress: number) => lerp(MSE_BEFORE, MSE_AFTER, ramp(0.12, 0.8, progress));

export const brainScene: Scene = {
  colors: blend('#ff5fa2', '#b026c9', '#5b1fd1', '#1f0d63'),
  radius: 0.027,
  draw(out, leds, { time }) {
    for (let w = 0; w < WIRES; w++) {
      const k = (w + 1) / WIRES;
      const size = lerp(0.12, 1, w / (WIRES - 1));
      const fold = 0.085 * k ** 1.5 * (w === WIRES - 1 ? 0.12 : 1);
      const breathe = 1 + Math.sin(time * 1.4 - w * 0.4) * 0.008;
      for (let n = 0; n < NODES; n++) {
        const u = n / (NODES - 1);
        const angle = -Math.PI / 2 + 0.02 + u * (TAU - 0.04);
        // The two halves meet at a groove, front and back, that deepens toward the middle.
        const groove = w === WIRES - 1 ? 0 : Math.exp(-((Math.cos(angle) / 0.16) ** 2)) * 0.2 * (1 - Math.abs(k - 0.55));
        // The two halves mirror each other, and each ring echoes the folds of the one outside it.
        const half = Math.abs(Math.atan2(Math.cos(angle), Math.sin(angle)));
        const folds = Math.sin(half * 9 + w * 0.34) * fold + Math.sin(half * 5 - w * 0.22 + 1) * fold * 0.7;
        const r = size * breathe * (1 - groove + folds);
        put(out, w, n, Math.cos(angle) * r * 0.8, Math.sin(angle) * r * (Math.sin(angle) > 0 ? 0.97 : 1), 0.02 * w);
      }
    }
    // Two thoughts chase each other round the outer folds.
    leds.forEach((led, i) => {
      const angle = time * 0.55 + i * Math.PI;
      setLamp(led, Math.cos(angle) * 0.85 * 0.8, Math.sin(angle) * 0.85, 0.055, '#ff2f7d', 0.35);
    });
  },
  // The noise shrinks in step with the error, tenfold from start to finish.
  shake: ({ progress }) => errorAt(progress) * 0.00016,
};
