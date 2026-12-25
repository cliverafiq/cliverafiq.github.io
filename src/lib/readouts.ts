import { clamp } from '../wires/geometry';

/** The day a photo has reached: slow up to day 14, when WhatsApp's copy used to vanish, then years. */
export function dayAt(progress: number): number {
  const p = clamp(progress);
  return p < 0.3 ? 1 + Math.round((p / 0.3) * 13) : Math.round(14 + ((p - 0.3) / 0.7) ** 2.2 * 1446);
}

const points = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
/** The compass point nearest to a heading in degrees clockwise from north. */
export const direction = (degrees: number) => points[Math.round((((degrees % 360) + 360) % 360) / 45) % 8]!;
