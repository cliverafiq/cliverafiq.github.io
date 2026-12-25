import { box, clamp, lerp, NODES, place, type Point, put, ramp, rounded, spread, trace } from '../geometry';
import { type Scene, setLamp } from '../scene';

/** TechTrek: a small robot, like the ones the students built. It watches the pointer, blinks, and waves back. */
let time = 0;
let greeted = -9;
export function greet(): void { greeted = time; }

const head = spread(box(0, 0, 0.42, 0.29, 0.13));
const body = spread(box(0, 0, 0.33, 0.29, 0.1));
let gazeX = 0;
let gazeY = 0;

export const robotScene: Scene = {
  colors: ['#17181c', '#e5262c', '#ffffff', '#17181c', '#e5262c', '#e5262c', '#2340e8', '#2340e8', '#ffcf1a', '#0c8f57'],
  radius: 0.036,
  weight: w => (w === 2 ? 0.8 : w === 6 || w === 7 ? 1.25 : 1),
  draw(out, leds, moment) {
    time = moment.time;
    const { pointer, floor, left } = moment;
    const since = time - greeted;
    const joy = since < 3.4 ? ramp(0, 0.25, since) * (1 - ramp(2.6, 3.4, since)) : 0;
    const hop = Math.abs(Math.sin(since * 6.2)) * 0.12 * joy;
    const bob = Math.sin(time * 2.1) * 0.014 + hop;
    gazeX += ((pointer ? clamp(pointer.x, -1.6, 1.6) : Math.sin(time * 0.7) * 0.7) - gazeX) * 0.09;
    gazeY += ((pointer ? clamp(pointer.y - 0.4, -1.6, 1.6) : Math.sin(time * 0.43) * 0.3) - gazeY) * 0.09;
    const tilt = gazeX * 0.07 + Math.sin(since * 9) * 0.07 * joy;
    const hx = gazeX * 0.05;
    const hy = 0.4 + bob * 1.4 + gazeY * 0.02;
    const by = -0.25 + bob;

    const c = Math.cos(-tilt);
    const s = Math.sin(-tilt);
    const onHead = (x: number, y: number, z = 0): Point => [hx + x * c - y * s, hy + x * s + y * c, z];
    place(out, 0, head.map(([x, y]) => onHead(x, y, 0.1)));
    const whip = Math.sin(time * 3.3) * 0.05 - gazeX * 0.05 + Math.sin(since * 13) * 0.12 * joy;
    place(out, 1, trace([onHead(0, 0.29, 0.1), onHead(0.0, 0.36, 0.1), onHead(whip * 0.5 - 0.04, 0.42, 0.1), onHead(whip * 0.8 + 0.05, 0.47, 0.1), onHead(whip - 0.04, 0.53, 0.1), onHead(whip * 1.3 + 0.02, 0.6, 0.1)]));
    const grin = lerp(0.055, 0.12, joy);
    const talk = joy * Math.abs(Math.sin(time * 11)) * 0.035;
    const mouth = spread([[-0.17, 0], [-0.1, -grin * 0.8], [0, -grin - talk], [0.1, -grin * 0.8], [0.17, 0]]);
    place(out, 2, trace(mouth.filter((_, i) => i % 9 === 0 || i === NODES - 1).map(([x, y]) => onHead(x + gazeX * 0.035, y - 0.1, 0.16))));
    place(out, 3, body, 0, by, 1, 0.06);

    // Left arm rests on the hip and swings; the right one waves.
    const rest = Math.sin(time * 2.1 + 1) * 0.03;
    place(out, 4, trace([[-0.33, by + 0.17, 0.08], [-0.5, by + 0.13, 0.1], [-0.63, by - 0.05 + rest, 0.12], [-0.58, by - 0.23 + rest, 0.14], [-0.66, by - 0.32 + rest, 0.14], [-0.6, by - 0.4 + rest, 0.14], [-0.5, by - 0.33 + rest, 0.14], [-0.54, by - 0.24 + rest, 0.16]]));
    const up = 0.35 + 0.65 * Math.max(joy, ramp(0.6, 0.9, Math.sin(time * 0.5)) * 0.9);
    const wave = Math.sin(time * 8.5) * 0.16 * up * Math.max(joy, 0.6);
    const ex = 0.6, ey = lerp(by - 0.02, by + 0.18, up);
    const reach = lerp(-1.2, 1.15, up) + wave;
    const hand = (r: number, a: number): Point => [ex + Math.cos(reach + a) * r, ey + Math.sin(reach + a) * r, 0.18];
    place(out, 5, trace([[0.33, by + 0.17, 0.08], [0.48, by + 0.12, 0.12], [ex, ey, 0.16], hand(0.2, 0), hand(0.33, 0.24), hand(0.42, 0.12), hand(0.4, -0.12), hand(0.3, -0.2), hand(0.24, 0)]));

    const ground = -0.92;
    for (const [w, side] of [[6, -1], [7, 1]] as const) {
      const x = 0.17 * side;
      place(out, w, spread(rounded([[x, by - 0.29, 0.04], [x, -0.72], [x, ground], [x + 0.2 * side, ground], [x + 0.2 * side, ground + 0.09], [x - 0.07 * side, ground + 0.09]], 0.05)), 0, joy ? hop * 0.6 : 0, 1, 0.05);
    }
    // A readout on its chest, and the cable that feeds it from off the page.
    for (let n = 0; n < NODES; n++) {
      const u = n / (NODES - 1);
      const x = lerp(-0.22, 0.22, u);
      put(out, 8, n, x, by + Math.sin(u * 19 - time * 4) * Math.sin(u * Math.PI) * lerp(0.05, 0.13, joy), 0.12);
      put(out, 9, n, lerp(-0.33, left - 0.2, u ** 1.4), lerp(by - 0.16, Math.max(floor, -1.4) + 0.12, Math.sin(u * Math.PI / 2) ** 0.8) + Math.sin(u * 8 - time * 1.3) * 0.05 * u, 0.02);
    }
    const blink = (time + 0.4) % 3.7 < 0.13 || (time % 9.1) < 0.12 ? 0.08 : lerp(1, 0.62, joy * 0.5);
    [-1, 1].forEach((side, i) => {
      const [x, y] = onHead(side * 0.17 + gazeX * 0.05, 0.075 + gazeY * 0.04);
      setLamp(leds[i]!, x, y, 0.088, '#ffcf1a', 0.2, blink);
    });
  },
};
