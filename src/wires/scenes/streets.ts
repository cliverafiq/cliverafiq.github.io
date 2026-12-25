import { Annealer, type City, type Plan, randomPlan, Router } from '../../lib/routing';
import { hash, lerp, NODES, type Point, put, rounded, spread, WIRES } from '../geometry';
import { type Scene, setLamp } from '../scene';

/**
 * Routing research: three inspectors must cover every street and get home. Seven wires are the streets,
 * three are the routes, and `solve()` anneals them live, as in the study.
 */
const COLUMNS = 4;
const ROWS = 3;
/** Street corners in scene units before the stage's proportions are applied. A little crooked, like a real town. */
const corners = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
  const c = i % COLUMNS;
  const r = Math.floor(i / COLUMNS);
  return { x: (c / (COLUMNS - 1)) * 2 - 1 + (hash(i + 5) - 0.5) * 0.16, y: (1 - r) * 0.78 + (hash(i + 77) - 0.5) * 0.22 };
});
const streets = corners.flatMap((_, i) => {
  const next = [];
  if (i % COLUMNS < COLUMNS - 1) next.push(i + 1);
  if (i < COLUMNS * (ROWS - 1)) next.push(i + COLUMNS);
  return next.map(j => ({ a: i, b: j, length: Math.hypot((corners[i]!.x - corners[j]!.x) * 2, corners[i]!.y - corners[j]!.y) }));
});
const city: City = { nodes: corners, streets, depot: 5 };
const router = new Router(city);

let seed = 3;
const random = () => hash(seed++);
let plan: Plan = randomPlan(streets.length, 3, random);
let annealer: Annealer | null = null;
let walks: number[][] = plan.map(route => router.walk(route));
let started = false;
let dealt = router.longest(plan);

/** Finds a good plan at once, for a still picture. It takes a moment, so only the build does it. */
export function settle(): void {
  const settled = new Annealer(router, plan, 5200, random);
  settled.run(5200);
  plan = settled.best;
  walks = plan.map(route => router.walk(route));
}

/** Deals the streets out again at random and starts annealing. */
export function solve(): void {
  plan = randomPlan(streets.length, 3, random);
  annealer = new Annealer(router, plan, 5200, random);
  walks = plan.map(route => router.walk(route));
  dealt = router.longest(plan);
  started = true;
}

/** How much shorter the longest route is than when the streets were dealt out at random, in percent. */
export const saved = () => Math.max(0, Math.round((1 - router.longest(plan) / dealt) * 100));

const horizontal = (r: number) => Array.from({ length: COLUMNS }, (_, c) => corners[r * COLUMNS + c]!);
const vertical = (c: number) => Array.from({ length: ROWS }, (_, r) => corners[r * COLUMNS + c]!);
/** Three streets run across and four run down. */
const roads = [horizontal(0), horizontal(1), horizontal(2), vertical(0), vertical(1), vertical(2), vertical(3)];

export const streetsScene: Scene = {
  colors: ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff', '#e5202b', '#1f35e0', '#141414'],
  radius: 0.036,
  weight: w => (w < 7 ? 1.9 : 1),
  draw(out, leds, { time, halfWidth, halfHeight }) {
    if (annealer) {
      if (!annealer.run(34)) annealer = null;
      else if (hash(Math.floor(time * 7)) < 0.6) { plan = annealer.best; walks = plan.map(route => router.walk(route)); }
      if (!annealer) walks = plan.map(route => router.walk(route));
    }
    const sx = Math.min(halfWidth * 0.86, halfHeight * 2.3);
    const sy = Math.min(halfHeight * 0.92, sx * 1.25);
    for (let w = 0; w < 7; w++) {
      const road = roads[w]!;
      const [first, second] = [road[0]!, road[1]!];
      const [last, before] = [road[road.length - 1]!, road[road.length - 2]!];
      const over = 0.32;
      const path: Point[] = [
        [(first.x + (first.x - second.x) * over) * sx, (first.y + (first.y - second.y) * over) * sy],
        ...road.map(p => [p.x * sx, p.y * sy] as const),
        [(last.x + (last.x - before.x) * over) * sx, (last.y + (last.y - before.y) * over) * sy],
      ];
      spread(rounded(path, 0.12)).forEach(([x, y], n) => put(out, w, n, x, y, -0.02));
    }
    const lane = 0.066;
    walks.forEach((walk, k) => {
      // Each route keeps to its own side of the street, so all three stay visible.
      const path = walk.map((corner, i): Point => {
        const p = corners[corner]!;
        const a = corners[walk[Math.max(0, i - 1)]!]!;
        const b = corners[walk[Math.min(walk.length - 1, i + 1)]!]!;
        const dx = (b.x - a.x) * sx;
        const dy = (b.y - a.y) * sy;
        const d = Math.hypot(dx, dy) || 1;
        const side = (k - 1) * lane + 0.012;
        return [p.x * sx + (-dy / d) * side + side * 0.4, p.y * sy + (dx / d) * side + side * 0.4];
      });
      spread(rounded(path, 0.09)).forEach(([x, y], n) => put(out, 7 + k, n, x, y, 0.1 + k * 0.07));
    });
    const home = corners[city.depot]!;
    setLamp(leds[0]!, home.x * sx, home.y * sy, 0.14, '#ffd400', 0.45);
    // A van drives the longest route.
    const u = (time * 0.07) % 1;
    const at = u * (NODES - 1);
    const n = Math.min(NODES - 2, Math.floor(at));
    const i = ((WIRES - 3 + (Math.floor(time * 0.07) % 3)) * NODES + n) * 3;
    setLamp(leds[1]!, lerp(out[i]!, out[i + 3]!, at - n), lerp(out[i + 1]!, out[i + 4]!, at - n), 0.1, '#ff7a00', 0.5);
  },
};

export const hasStarted = () => started;
