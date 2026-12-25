import { hash, lerp, NODES, put, TAU, WIRES } from '../geometry';
import { blend, mix, type Scene, setLamp } from '../scene';

/** SlackDB: a database, ten rings high. The riskier the statement, the more it comes apart. */
let risk = 0;
let shown = 0;
export function setRisk(score: number): void { risk = score / 100; }

export const ringsScene: Scene = {
  colors: blend('#1b1464', '#4a25d9', '#d91e8c', '#ff4d3d'),
  radius: 0.036,
  draw(out, leds, { time, pointer }) {
    shown += (risk - shown) * 0.06;
    const loose = Math.max(0, shown - 0.3) / 0.7;
    const lean = pointer ? Math.max(-1, Math.min(1, pointer.x)) * 0.12 : Math.sin(time * 0.6) * 0.06;
    for (let w = 0; w < WIRES; w++) {
      const level = w / (WIRES - 1);
      const y = lerp(-0.66, 0.66, level) * (1 + loose * 0.14);
      const wave = Math.sin(time * 1.7 - w * 0.55);
      const slip = loose * (hash(w + 3) - 0.5) * 0.7;
      const rx = 0.72 + wave * 0.03;
      const ry = 0.2 + wave * 0.012;
      const tilt = loose * (hash(w + 40) - 0.5) * 0.9 + Math.sin(time * 9 + w * 2) * loose * 0.05;
      for (let n = 0; n < NODES; n++) {
        const angle = -Math.PI / 2 + time * 0.5 + w * 0.35 + (n / (NODES - 1)) * TAU * 0.985;
        const ex = Math.cos(angle) * rx;
        const ey = Math.sin(angle) * ry;
        put(out, w, n, ex * Math.cos(tilt) - ey * Math.sin(tilt) + slip + lean * (level - 0.5) * 2,
          y + ex * Math.sin(tilt) + ey * Math.cos(tilt), -Math.sin(angle) * 0.3 + 0.3);
      }
    }
    const color = shown < 0.35 ? '#12c46b' : mix('#ffb000', '#ff2a1a', (shown - 0.35) / 0.4);
    const blink = shown > 0.5 ? 0.75 + 0.25 * Math.sin(time * 9) : 1;
    setLamp(leds[0]!, lean, 0.66 + 0.02, 0.14 * blink, color, 0.5);
    setLamp(leds[1]!, 0.88 + Math.sin(time) * 0.02, -0.84, 0.07, '#fff1c4', 0.5);
  },
};
