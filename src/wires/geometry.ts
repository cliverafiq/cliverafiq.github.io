/**
 * Everything the site draws is drawn with the same ten wires. A drawing is a flat array of
 * WIRES * NODES points (x right, y up, z toward the viewer), so any drawing can turn into any other.
 */
export const WIRES = 10;
export const NODES = 72;
export const LEDS = 2;
/** Numbers in one drawing: x, y and z for each node of each wire. */
export const SIZE = WIRES * NODES * 3;

export type Point = readonly [x: number, y: number, z?: number];

export const TAU = Math.PI * 2;
export const clamp = (v: number, low = 0, high = 1) => (v < low ? low : v > high ? high : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };
/** Progress of `v` from `a` to `b`, eased at both ends. */
export const ramp = (a: number, b: number, v: number) => smooth((v - a) / (b - a));

export function put(out: Float32Array, wire: number, node: number, x: number, y: number, z = 0): void {
  const i = (wire * NODES + node) * 3;
  out[i] = x;
  out[i + 1] = y;
  out[i + 2] = z;
}

/** A repeatable random number from 0 to 1 for a whole-number seed. */
export function hash(seed: number): number {
  let t = (seed * 0x6d2b79f5 + 0x9e3779b9) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A curve through the points (centripetal enough for hand-placed ones), cut into evenly spaced nodes. */
export function trace(points: readonly Point[], count = NODES): Point[] {
  const dense: [number, number, number][] = [];
  const last = points.length - 1;
  for (let i = 0; i < last; i++) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(last, i + 2)]!;
    for (let s = 0; s < 14; s++) {
      const t = s / 14;
      dense.push([0, 1, 2].map(k => {
        const a = p0[k] ?? 0, b = p1[k] ?? 0, c = p2[k] ?? 0, d = p3[k] ?? 0;
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
      }) as [number, number, number]);
    }
  }
  const end = points[last]!;
  dense.push([end[0], end[1], end[2] ?? 0]);
  return spread(dense, count);
}

/** The same path with its nodes evenly spaced along its length. */
export function spread(path: readonly Point[], count = NODES): Point[] {
  const at = [0];
  for (let i = 1; i < path.length; i++) {
    at.push(at[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]));
  }
  const total = at[at.length - 1]! || 1;
  const nodes: Point[] = [];
  let k = 0;
  for (let n = 0; n < count; n++) {
    const target = (n / (count - 1)) * total;
    while (k < path.length - 2 && at[k + 1]! < target) k++;
    const span = at[k + 1]! - at[k]! || 1;
    const t = clamp((target - at[k]!) / span);
    const a = path[k]!;
    const b = path[k + 1]!;
    nodes.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2] ?? 0, b[2] ?? 0, t)]);
  }
  return nodes;
}

/** Rounds the corners of a path of straight lines. */
export function rounded(path: readonly Point[], radius: number): Point[] {
  const result: Point[] = [path[0]!];
  for (let i = 1; i < path.length - 1; i++) {
    const [a, b, c] = [path[i - 1]!, path[i]!, path[i + 1]!];
    const inLength = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const outLength = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r = Math.min(radius, inLength / 2, outLength / 2);
    if (r < 1e-6) continue;
    const p: Point = [b[0] + ((a[0] - b[0]) / inLength) * r, b[1] + ((a[1] - b[1]) / inLength) * r];
    const q: Point = [b[0] + ((c[0] - b[0]) / outLength) * r, b[1] + ((c[1] - b[1]) / outLength) * r];
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      const u = 1 - t;
      result.push([u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]);
    }
  }
  result.push(path[path.length - 1]!);
  return result;
}

/** A closed rounded box, starting in the middle of its bottom edge. */
export function box(x: number, y: number, w: number, h: number, radius: number): Point[] {
  return rounded([[x, y - h], [x - w, y - h], [x - w, y + h], [x + w, y + h], [x + w, y - h], [x + 0.001, y - h]], radius);
}

export function place(out: Float32Array, wire: number, nodes: readonly Point[], x = 0, y = 0, scale = 1, z = 0): void {
  for (let n = 0; n < NODES; n++) {
    const p = nodes[n]!;
    put(out, wire, n, x + p[0] * scale, y + p[1] * scale, z + (p[2] ?? 0) * scale);
  }
}

/** Rotates part of a drawing about a point, in place. */
export function turn(out: Float32Array, wire: number, cx: number, cy: number, angle: number, from = 0, to = NODES): void {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  for (let n = from; n < to; n++) {
    const i = (wire * NODES + n) * 3;
    const dx = out[i]! - cx;
    const dy = out[i + 1]! - cy;
    out[i] = cx + dx * c - dy * s;
    out[i + 1] = cy + dx * s + dy * c;
  }
}
