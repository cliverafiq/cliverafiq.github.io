import { clamp, LEDS, NODES, SIZE, WIRES } from './geometry';

/** What a scene knows when it draws itself. Lengths are in scene units: the stage's shorter side runs from -1 to 1. */
export interface Moment {
  /** Seconds since the page started. */
  time: number;
  /** How far the visitor has scrolled through this scene, 0 to 1. */
  progress: number;
  /** Half the stage's width and height. */
  halfWidth: number;
  halfHeight: number;
  /** The edges of the whole window, so a wire can run off the screen. */
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** How far down wires may hang before they cross the words: the window's edge beside them, the stage's edge above them. */
  floor: number;
  /** The pointer, or null when there is none nearby. */
  pointer: { x: number; y: number } | null;
}

export interface Led { x: number; y: number; z: number; size: number; color: string; /** 1 is wide open, 0 is shut. */ open: number }

export interface Scene {
  /** One color per wire. */
  colors: readonly string[];
  /** Wire radius in scene units, which may depend on half the stage's width and height. Some wires can be thinner or thicker. */
  radius: number | ((halfWidth: number, halfHeight: number) => number);
  weight?: (wire: number) => number;
  /** The wires' ends are plugged into the board, so their pins don't show. */
  plugged?: boolean;
  draw(out: Float32Array, leds: Led[], moment: Moment): void;
  /** Extra shake added after the springs, in scene units. */
  shake?: (moment: Moment) => number;
}

export const blank = () => new Float32Array(SIZE);
export const lamps = (): Led[] => Array.from({ length: LEDS }, () => ({ x: 0, y: 0, z: 0, size: 0.1, color: '#ff2a1a', open: 1 }));
export function setLamp(led: Led, x: number, y: number, size: number, color: string, z = 0.1, open = 1): void {
  led.x = x; led.y = y; led.size = size; led.color = color; led.z = z; led.open = open;
}

export const radiusOf = (scene: Scene, halfWidth: number, halfHeight: number) =>
  (typeof scene.radius === 'number' ? scene.radius : scene.radius(halfWidth, halfHeight));

/** The moment a still picture shows. */
export function stillMoment(progress: number, halfWidth = 1, halfHeight = 1): Moment {
  return {
    time: 1.2, progress, halfWidth, halfHeight, pointer: null,
    left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight, floor: -halfHeight,
  };
}

const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);

export function mix(a: string, b: string, t: number): string {
  const k = clamp(t);
  return `#${[0, 1, 2].map(i => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * k).toString(16).padStart(2, '0')).join('')}`;
}

/** Ten colors spread evenly over the stops. */
export function blend(...stops: string[]): string[] {
  return Array.from({ length: WIRES }, (_, w) => {
    const at = (w / (WIRES - 1)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(at));
    return stops.length === 1 ? stops[0]! : mix(stops[i]!, stops[i + 1]!, at - i);
  });
}

/** An SVG path for one wire of a drawing. SVG's y runs down, so it is flipped. */
export function wirePath(out: Float32Array, wire: number): string {
  let d = '';
  for (let n = 0; n < NODES; n++) {
    const i = (wire * NODES + n) * 3;
    d += `${n ? 'L' : 'M'}${(out[i]! * 100).toFixed(1)} ${(-out[i + 1]! * 100).toFixed(1)}`;
  }
  return d;
}
