import { lerp, NODES, put, TAU } from '../geometry';
import { blend, type Scene, setLamp } from '../scene';

/** The wearable: a compass whose rings move like a voice when it speaks. The needle follows the pointer. */
let heading = 0.5;
let speaking = 0;
let time = 0;
let until = -1;
/** Move the rings as a voice would for this many seconds. */
export function speak(seconds: number): void { until = time + seconds; }
export function hush(): void { until = time; }
/** The direction the needle points, in degrees clockwise from north. */
export const headingDegrees = () => ((((heading * 360) / TAU) % 360) + 360) % 360;

const RINGS = 8;

export const compassScene: Scene = {
  colors: [...blend('#fff36b', '#ffe500', '#ffb800').slice(0, 8), '#ff3b2f', '#ffffff'],
  radius: 0.03,
  weight: w => (w >= RINGS ? 1.5 : 1),
  draw(out, leds, moment) {
    time = moment.time;
    const { pointer } = moment;
    // Near the dial the needle follows you. Over the words it wanders, so the answer isn't always "at the button".
    const away = pointer ? Math.hypot(pointer.x, pointer.y) : Infinity;
    const aim = pointer && away > 0.12 && away < 1.35 ? Math.atan2(pointer.x, pointer.y) : Math.sin(time * 0.33) * 1.5 + Math.sin(time * 0.9) * 0.22;
    heading += Math.atan2(Math.sin(aim - heading), Math.cos(aim - heading)) * 0.07;
    speaking += ((time < until ? 1 : 0) - speaking) * 0.12;
    for (let w = 0; w < RINGS; w++) {
      const base = 0.3 + (w / (RINGS - 1)) * 0.68;
      const lobes = 3 + (w % 4);
      for (let n = 0; n < NODES; n++) {
        const u = n / (NODES - 1);
        const angle = heading * -1 + Math.PI / 2 + 0.05 + u * (TAU - 0.1) + w * 0.02;
        const idle = Math.sin(time * 1.6 - w * 0.6) * 0.012;
        const voice = (Math.sin(angle * lobes + time * 9 - w * 0.9) * 0.05 + Math.sin(angle * (lobes * 2 + 1) - time * 15) * 0.028) * speaking * lerp(0.5, 1.2, w / RINGS);
        const r = base + idle + voice;
        put(out, w, n, Math.cos(angle) * r, Math.sin(angle) * r, voice * 1.5);
      }
    }
    // Two halves of the needle: red points the way you're facing.
    for (const [w, sign] of [[8, 1], [9, -1]] as const) {
      for (let n = 0; n < NODES; n++) {
        const u = n / (NODES - 1);
        const along = 1 - Math.abs(u * 2 - 1);
        const across = (u < 0.5 ? 1 : -1) * 0.085 * (1 - along);
        const reach = along * 0.8 * sign;
        put(out, w, n, Math.sin(heading) * reach + Math.cos(heading) * across, Math.cos(heading) * reach - Math.sin(heading) * across, 0.22 + (sign > 0 ? 0.02 : 0));
      }
    }
    setLamp(leds[0]!, 0, 0, 0.11, '#fff1c4', 0.4);
    setLamp(leds[1]!, Math.sin(heading) * 0.98, Math.cos(heading) * 0.98, 0.1, '#ff3b2f', 0.3);
  },
};
