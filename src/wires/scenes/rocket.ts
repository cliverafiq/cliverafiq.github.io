import flight from '../../data/flight.json';
import { clamp, hash, lerp, NODES, put, ramp, spread, TAU, trace, WIRES } from '../geometry';
import { blend, type Scene, setLamp } from '../scene';

/** SEDS Rocketry: a flight the club's ASCENT flight computer logged, replayed by scrolling. */
const LIFTOFF = 0.1;
const APOGEE = 0.45;
/** Seconds into the flight: apogee, main parachutes, last sample. */
const T_APOGEE = 20;
const T_MAINS = 100.5;
const T_END = (flight.altitude.length - 1) * flight.step;

/** Scroll to flight time. The climb takes 20 of the 135 seconds, so it gets more than its share of the scroll. */
export function flightTime(progress: number): number {
  if (progress < LIFTOFF) return 0;
  if (progress < APOGEE) return ((progress - LIFTOFF) / (APOGEE - LIFTOFF)) * T_APOGEE;
  return lerp(T_APOGEE, T_END, clamp((progress - APOGEE) / (0.97 - APOGEE)));
}

export function altitudeAt(seconds: number): number {
  const at = clamp(seconds / flight.step, 0, flight.altitude.length - 1);
  const i = Math.min(flight.altitude.length - 2, Math.floor(at));
  return lerp(flight.altitude[i]!, flight.altitude[i + 1]!, at - i);
}

export function phaseAt(progress: number): string {
  const t = flightTime(progress);
  if (progress < LIFTOFF) return 'On the pad';
  if (t < 4) return 'Booster burning';
  if (t < T_APOGEE) return 'Coasting up';
  if (t < T_MAINS) return 'Under the drogue parachute';
  return progress > 0.96 ? 'Back on the ground' : 'Under the main parachutes';
}

export const rocketScene: Scene = {
  colors: blend('#ffffff', '#ffd9b0', '#ff9340', '#ff4b2b'),
  radius: 0.03,
  draw(out, leds, { time, progress, floor, halfHeight }) {
    const burn = ramp(LIFTOFF - 0.02, LIFTOFF + 0.03, progress) * (1 - ramp(0.165, 0.21, progress));
    const open = ramp(APOGEE - 0.03, APOGEE + 0.07, progress);
    const mains = ramp(0.8, 0.87, progress);
    const tall = Math.min(1.25, halfHeight);
    const rumble = burn * 0.018;
    const jx = Math.sin(time * 47) * rumble;
    const jy = Math.cos(time * 39) * rumble;
    const rise = ramp(LIFTOFF, LIFTOFF + 0.12, progress);
    const tail = lerp(-0.62, Math.min(floor, -0.8), rise);

    const size = lerp(0.52, 1, mains);
    const sway = Math.sin(time * 1.25) * lerp(0.2, 0.12, mains);
    const down = lerp(-0.08, 0, mains);

    for (let w = 0; w < WIRES; w++) {
      const k = (w + 1) / WIRES;
      const r = 0.035 + k * 0.27;
      const nose = tall * 0.42 + k * 0.5;
      const skirt = 0.07 * k;
      const body = spread([
        [-r - skirt - rise * k * 0.2, tail], [-r - skirt * 0.6, lerp(-0.5, -0.6, rise)], [-r, -0.36], [-r, nose - r * 2.6],
        [-r * 0.9, nose - r * 1.9], [-r * 0.62, nose - r * 0.95], [0, nose],
        [r * 0.62, nose - r * 0.95], [r * 0.9, nose - r * 1.9], [r, nose - r * 2.6], [r, -0.36],
        [r + skirt * 0.6, lerp(-0.5, -0.6, rise)], [r + skirt + rise * k * 0.2, tail],
      ]);
      const j = (w / (WIRES - 1)) * 2 - 1;
      const rim = j * 0.92 * size;
      const canopy = trace([
        [0, -0.86], [rim * 0.33, -0.5], [rim * 0.67, -0.14], [rim * 0.97, 0.2], [rim * 1.02, 0.2 + 0.18 * size, 0.1],
        [rim * 0.86, 0.2 + 0.38 * size, 0.2], [rim * 0.5, 0.2 + 0.54 * size, 0.3], [0, 0.2 + 0.62 * size, 0.35],
      ]);
      for (let n = 0; n < NODES; n++) {
        const b = body[n]!;
        const c = canopy[n]!;
        const below = Math.max(0, -0.45 - b[1]);
        const flutter = Math.sin(b[1] * 7 + time * (13 + w) + hash(w) * TAU) * below * lerp(0.03, 0.16, burn);
        const breathe = 1 + Math.sin(time * 2.2 + w) * 0.02;
        const cy = c[1] - down;
        const angle = sway * (1 - 0.2 * (n / NODES));
        const px = c[0] * breathe * Math.cos(angle) - (cy - 0.9) * Math.sin(angle);
        const py = 0.9 + c[0] * breathe * Math.sin(angle) + (cy - 0.9) * Math.cos(angle);
        const local = ramp(w * 0.03, 0.72 + w * 0.03, open);
        put(out, w, n, lerp(b[0] + jx + flutter, px, local), lerp(b[1] + jy, py, local) + Math.sin(local * Math.PI) * 0.2,
          lerp(0.02 * w, c[2] ?? 0, local) + Math.sin(local * Math.PI) * 0.5);
      }
    }
    // One light rides in the nose, then hangs under the parachute as the payload. The other is the motor.
    const ly = -0.88 - down - 0.9;
    setLamp(leds[0]!, lerp(jx, -ly * Math.sin(sway) , open), lerp(0.06 + jy, 0.9 + ly * Math.cos(sway), open), lerp(0.095, 0.13, open), '#35e07a', 0.35);
    const flame = burn * (0.2 + Math.sin(time * 31) * 0.03);
    setLamp(leds[1]!, jx, -0.62, Math.max(0.0001, flame + (1 - rise) * 0.08), '#ffb52e', 0.3);
  },
};
