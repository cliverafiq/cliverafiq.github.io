/**
 * The k-Chinese Postman problem on a small street map, as in cliverafiq/postman: every street must be
 * covered, each inspector starts and ends at the depot, and the goal is to shorten the longest route.
 * A plan is one list of streets per inspector; walking between them takes shortest paths.
 */
export interface Street { a: number; b: number; length: number }
export interface City { nodes: { x: number; y: number }[]; streets: Street[]; depot: number }
export type Plan = number[][];

export class Router {
  private readonly distance: Float64Array;
  private readonly via: Int16Array;
  private readonly n: number;

  constructor(readonly city: City) {
    const n = (this.n = city.nodes.length);
    this.distance = new Float64Array(n * n).fill(Infinity);
    this.via = new Int16Array(n * n).fill(-1);
    for (let i = 0; i < n; i++) this.distance[i * n + i] = 0;
    for (const { a, b, length } of city.streets) {
      this.distance[a * n + b] = this.distance[b * n + a] = length;
    }
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const d = this.distance[i * n + k]! + this.distance[k * n + j]!;
          if (d < this.distance[i * n + j]!) { this.distance[i * n + j] = d; this.via[i * n + j] = k; }
        }
      }
    }
  }

  between(a: number, b: number): number { return this.distance[a * this.n + b]!; }

  private hops(a: number, b: number): number[] {
    if (a === b) return [];
    const k = this.via[a * this.n + b]!;
    return k < 0 ? [b] : [...this.hops(a, k), ...this.hops(k, b)];
  }

  /** Length of one inspector's day. Each street is entered from its nearer end. */
  cost(route: number[]): number {
    let at = this.city.depot;
    let total = 0;
    for (const index of route) {
      const { a, b, length } = this.city.streets[index]!;
      const toA = this.between(at, a);
      const toB = this.between(at, b);
      total += Math.min(toA, toB) + length;
      at = toA <= toB ? b : a;
    }
    return total + this.between(at, this.city.depot);
  }

  /** The corners one inspector passes, in order, depot to depot. */
  walk(route: number[]): number[] {
    const path = [this.city.depot];
    for (const index of route) {
      const { a, b } = this.city.streets[index]!;
      const at = path[path.length - 1]!;
      const [near, far] = this.between(at, a) <= this.between(at, b) ? [a, b] : [b, a];
      path.push(...this.hops(at, near), far);
    }
    path.push(...this.hops(path[path.length - 1]!, this.city.depot));
    return path;
  }

  longest(plan: Plan): number { return Math.max(...plan.map(r => this.cost(r))); }

  /** What annealing minimizes: the longest route first, then the total, so idle inspectors still tidy up. */
  score(plan: Plan): number {
    const costs = plan.map(r => this.cost(r));
    return Math.max(...costs) + costs.reduce((a, b) => a + b, 0) * 0.08;
  }
}

/** Streets dealt out at random, evenly: the starting point in genetic.py. */
export function randomPlan(streets: number, inspectors: number, random: () => number): Plan {
  const order = Array.from({ length: streets }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return Array.from({ length: inspectors }, (_, k) => order.filter((_, i) => i % inspectors === k));
}

/** Simulated annealing. Call `run` in slices; `best` only ever improves. */
export class Annealer {
  best: Plan;
  bestScore: number;
  current: Plan;
  private score: number;
  private done = 0;

  constructor(private readonly router: Router, start: Plan, private readonly steps: number, private readonly random: () => number) {
    this.best = this.current = start;
    this.bestScore = this.score = router.score(start);
  }

  get progress(): number { return this.done / this.steps; }

  run(count: number): boolean {
    const hot = 14;
    const cold = 0.05;
    for (let i = 0; i < count && this.done < this.steps; i++, this.done++) {
      const heat = hot * (cold / hot) ** (this.done / this.steps);
      const next = this.neighbour();
      const score = this.router.score(next);
      if (score < this.score || this.random() < Math.exp((this.score - score) / heat)) {
        this.current = next;
        this.score = score;
        if (score < this.bestScore) { this.best = next; this.bestScore = score; }
      }
    }
    return this.done < this.steps;
  }

  private neighbour(): Plan {
    const plan = this.current.map(r => r.slice());
    const pick = () => plan[Math.floor(this.random() * plan.length)]!;
    const kind = this.random();
    if (kind < 0.45) {
      // Hand one street to another inspector, or another time of day.
      const from = pick();
      if (from.length > 1) {
        const [street] = from.splice(Math.floor(this.random() * from.length), 1);
        const to = pick();
        to.splice(Math.floor(this.random() * (to.length + 1)), 0, street!);
      }
    } else if (kind < 0.7) {
      const a = pick();
      const b = pick();
      const i = Math.floor(this.random() * a.length);
      const j = Math.floor(this.random() * b.length);
      const held = a[i]!;
      a[i] = b[j]!;
      b[j] = held;
    } else {
      // Reverse a stretch of one inspector's day.
      const r = pick();
      const i = Math.floor(this.random() * r.length);
      const j = Math.floor(this.random() * r.length);
      const [low, high] = i < j ? [i, j] : [j, i];
      r.splice(low, high - low + 1, ...r.slice(low, high + 1).reverse());
    }
    return plan;
  }
}
