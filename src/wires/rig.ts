import { clamp, LEDS, NODES, SIZE, smooth, WIRES } from './geometry';
import { blank, type Led, lamps, type Moment, radiusOf, type Scene } from './scene';

/** Where a scene sits in the window, in CSS pixels from its top left corner. */
export interface Stage { x: number; y: number; width: number; height: number; /** Lowest point wires may reach, or none. */ floor: number }
export interface Shot { scene: Scene; stage: Stage; progress: number }

const STIFFNESS = 210;
const DAMPING = 15;
/** How strongly a wire's nodes pull on their neighbours, so a pluck travels along it. */
const TENSION = 900;
const STEP = 1 / 120;
/** During a change, each wire starts a little after the last, and its far end starts after its near end. */
const WIRE_LAG = 0.028;
const NODE_LAG = 0.3;
const MOVE = 1 - WIRE_LAG * (WIRES - 1) - NODE_LAG;

function linear(hex: string): [number, number, number] {
  return [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
}
const palettes = new WeakMap<Scene, Float32Array>();
function palette(scene: Scene): Float32Array {
  let colors = palettes.get(scene);
  if (!colors) palettes.set(scene, colors = new Float32Array(scene.colors.flatMap(linear)));
  return colors;
}

/** Blends two scenes by scroll, then lets every wire catch up on springs. World units are CSS pixels, y up, centred. */
export class Rig {
  /** What to render: node positions, one radius and one color per node, and the lights. */
  readonly position = blank();
  readonly radius = new Float32Array(WIRES * NODES);
  readonly color = blank();
  readonly leds = lamps();
  /** 1 when wire ends show their pins, 0 when they are plugged into the board. */
  pins = 1;

  private readonly from = blank();
  private readonly to = blank();
  private readonly goal = blank();
  private readonly offset = blank();
  private readonly speed = blank();
  private readonly ledsFrom = lamps();
  private readonly ledsTo = lamps();
  private readonly push = { x: 0, y: 0, vx: 0, vy: 0, on: false };
  private fresh = true;
  private spare = 0;
  width = 1;
  height = 1;
  time = 0;

  /** The pointer in window pixels. */
  point(x: number, y: number, vx: number, vy: number): void { Object.assign(this.push, { x: x - this.width / 2, y: this.height / 2 - y, vx, vy: -vy, on: true }); }
  release(): void { this.push.on = false; }

  /** Kicks every wire, harder near a point if one is given. */
  pluck(strength: number, x?: number, y?: number): void {
    for (let i = 0; i < SIZE; i += 3) {
      const near = x === undefined || y === undefined ? 1
        : Math.exp(-(((this.position[i]! - (x - this.width / 2)) ** 2 + (this.position[i + 1]! - (this.height / 2 - y)) ** 2) / 14000));
      this.speed[i]! += (Math.random() - 0.5) * strength * near;
      this.speed[i + 1]! += (Math.random() - 0.5) * strength * near;
      this.speed[i + 2]! += Math.random() * strength * near;
    }
  }

  /** Starts the wires somewhere else, so the first frames show them flying in. */
  scatter(place: (wire: number, node: number) => readonly [number, number, number]): void {
    for (let w = 0; w < WIRES; w++) {
      for (let n = 0; n < NODES; n++) {
        const i = (w * NODES + n) * 3;
        const [x, y, z] = place(w, n);
        this.offset[i] = x - this.goal[i]!;
        this.offset[i + 1] = y - this.goal[i + 1]!;
        this.offset[i + 2] = z - this.goal[i + 2]!;
      }
    }
  }

  private moment({ stage, progress }: Shot): Moment {
    const unit = Math.min(stage.width, stage.height) / 2;
    const cx = stage.x + stage.width / 2;
    const cy = stage.y + stage.height / 2;
    const px = (this.push.x + this.width / 2 - cx) / unit;
    const py = (cy - (this.height / 2 - this.push.y)) / unit;
    return {
      time: this.time, progress,
      halfWidth: stage.width / 2 / unit, halfHeight: stage.height / 2 / unit,
      left: -cx / unit, right: (this.width - cx) / unit, top: cy / unit, bottom: (cy - this.height) / unit, floor: (cy - Math.min(this.height + 40, stage.floor)) / unit,
      pointer: this.push.on ? { x: px, y: py } : null,
    };
  }

  /** Draws one scene into window space. */
  private shoot(shot: Shot, out: Float32Array, leds: Led[]): Moment {
    const moment = this.moment(shot);
    shot.scene.draw(out, leds, moment);
    const { stage } = shot;
    const unit = Math.min(stage.width, stage.height) / 2;
    const cx = stage.x + stage.width / 2 - this.width / 2;
    const cy = this.height / 2 - (stage.y + stage.height / 2);
    for (let i = 0; i < SIZE; i += 3) {
      out[i] = cx + out[i]! * unit;
      out[i + 1] = cy + out[i + 1]! * unit;
      out[i + 2] = out[i + 2]! * unit;
    }
    for (const led of leds) {
      led.x = cx + led.x * unit; led.y = cy + led.y * unit; led.z *= unit; led.size *= unit;
    }
    return moment;
  }

  /** `change` runs from 0 (all of `a`) to 1 (all of `b`). */
  update(dt: number, a: Shot, b: Shot | null, change: number): void {
    this.time += dt;
    const { from, to, goal, offset } = this;
    const momentA = this.shoot(a, from, this.ledsFrom);
    const mixing = b !== null && change > 0;
    const momentB = mixing ? this.shoot(b, to, this.ledsTo) : null;
    const unitA = Math.min(a.stage.width, a.stage.height) / 2;
    const unitB = b ? Math.min(b.stage.width, b.stage.height) / 2 : unitA;
    const colorsA = palette(a.scene);
    const colorsB = b ? palette(b.scene) : colorsA;
    const reach = Math.min(this.width, this.height);
    const shakeA = (a.scene.shake?.(momentA) ?? 0) * unitA;
    const shakeB = momentB && b ? (b.scene.shake?.(momentB) ?? 0) * unitB : 0;

    for (let w = 0; w < WIRES; w++) {
      const ra = radiusOf(a.scene, momentA.halfWidth, momentA.halfHeight) * unitA * (a.scene.weight?.(w) ?? 1);
      const rb = b && momentB ? radiusOf(b.scene, momentB.halfWidth, momentB.halfHeight) * unitB * (b.scene.weight?.(w) ?? 1) : ra;
      for (let n = 0; n < NODES; n++) {
        const node = w * NODES + n;
        const i = node * 3;
        const u = n / (NODES - 1);
        const e = mixing ? smooth((change - w * WIRE_LAG - u * NODE_LAG) / MOVE) : 0;
        const arc = Math.sin(e * Math.PI);
        // Halfway between two drawings a wire swings out and up, so it travels instead of melting.
        const swing = arc * reach * 0.13;
        const angle = w * 0.63 + u * 6.5 + change * 5;
        const gx = from[i]! + (mixing ? (to[i]! - from[i]!) * e : 0) + Math.cos(angle) * swing;
        const gy = from[i + 1]! + (mixing ? (to[i + 1]! - from[i + 1]!) * e : 0) + Math.sin(angle) * swing;
        const gz = from[i + 2]! + (mixing ? (to[i + 2]! - from[i + 2]!) * e : 0) + arc * reach * (0.1 + 0.022 * w);
        if (!this.fresh) {
          // Keep the wire where it was; the springs bring it to the new goal.
          offset[i]! -= (gx - goal[i]!) * 0.8;
          offset[i + 1]! -= (gy - goal[i + 1]!) * 0.8;
          offset[i + 2]! -= (gz - goal[i + 2]!) * 0.8;
        }
        goal[i] = gx; goal[i + 1] = gy; goal[i + 2] = gz;
        this.radius[node] = ra + (rb - ra) * e;
        for (let c = 0; c < 3; c++) this.color[i + c] = colorsA[w * 3 + c]! + (colorsB[w * 3 + c]! - colorsA[w * 3 + c]!) * e;
      }
    }
    this.fresh = false;
    this.spring(dt);

    const shake = shakeA + (shakeB - shakeA) * (mixing ? smooth(change) : 0);
    const beat = Math.floor(this.time * 14);
    for (let i = 0; i < SIZE; i++) {
      let v = goal[i]! + offset[i]!;
      if (shake > 0.05 && i % 3 !== 2) {
        const noise = Math.sin(i * 127.1 + beat * 311.7) * 43758.5453;
        v += (noise - Math.floor(noise) - 0.5) * 2 * shake;
      }
      this.position[i] = v;
    }

    const ledMix = mixing ? smooth((change - 0.2) / 0.6) : 0;
    const follow = 1 - Math.exp(-dt * 16);
    for (let l = 0; l < LEDS; l++) {
      const led = this.leds[l]!;
      const one = this.ledsFrom[l]!;
      const two = this.ledsTo[l]!;
      const goalOf = (key: 'x' | 'y' | 'z' | 'size' | 'open') => one[key] + (mixing ? (two[key] - one[key]) * ledMix : 0);
      const lift = Math.sin(ledMix * Math.PI) * reach * 0.16;
      led.x += (goalOf('x') - led.x) * follow;
      led.y += (goalOf('y') + lift - led.y) * follow;
      led.z += (goalOf('z') + lift - led.z) * follow;
      led.size += (goalOf('size') - led.size) * follow;
      led.open += (goalOf('open') - led.open) * Math.min(1, follow * 2);
      led.color = ledMix > 0.5 ? two.color : one.color;
    }
    const pinsA = a.scene.plugged ? 0 : 1;
    const pinsB = b ? (b.scene.plugged ? 0 : 1) : pinsA;
    this.pins = pinsA + (pinsB - pinsA) * clamp(change * 4 - (pinsB ? 0 : 3));
  }

  private spring(dt: number): void {
    const { offset, speed, goal, push } = this;
    this.spare = Math.min(this.spare + dt, STEP * 6);
    while (this.spare >= STEP) {
      this.spare -= STEP;
      for (let w = 0; w < WIRES; w++) {
        for (let n = 0; n < NODES; n++) {
          const i = (w * NODES + n) * 3;
          const before = n > 0 ? i - 3 : i;
          const after = n < NODES - 1 ? i + 3 : i;
          for (let c = 0; c < 3; c++) {
            const o = offset[i + c]!;
            speed[i + c]! += (-STIFFNESS * o - DAMPING * speed[i + c]! + TENSION * (offset[before + c]! + offset[after + c]! - 2 * o)) * STEP;
          }
          if (push.on) {
            const dx = goal[i]! + offset[i]! - push.x;
            const dy = goal[i + 1]! + offset[i + 1]! - push.y;
            const far = dx * dx + dy * dy;
            const near = 1 - far / (PUSH * PUSH);
            if (near > 0) {
              const d = Math.sqrt(far) || 1;
              const force = near * near * 5200;
              speed[i]! += ((dx / d) * force + push.vx * near * 5) * STEP;
              speed[i + 1]! += ((dy / d) * force + push.vy * near * 5) * STEP;
              speed[i + 2]! += force * 0.7 * STEP;
            }
          }
        }
      }
      for (let i = 0; i < SIZE; i++) offset[i]! += speed[i]! * STEP;
    }
  }
}

/** How near the pointer has to come to push a wire, in pixels. */
const PUSH = 120;
