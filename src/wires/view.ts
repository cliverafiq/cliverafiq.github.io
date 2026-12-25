import {
  AddEquation, BufferAttribute, BufferGeometry, CustomBlending, CylinderGeometry, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight,
  InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, NoToneMapping, OneFactor, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Quaternion, Scene, ShadowMaterial, Sprite, SpriteMaterial, CanvasTexture, Vector2, Vector3, WebGLRenderer, ZeroFactor,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LEDS, NODES, WIRES } from './geometry';
import type { Rig } from './rig';

const FOV = 26;
/** Rings between two nodes, and the extra ones that round off each end. */
const FINE = 2;
const CAP = 3;
const RINGS = (NODES - 1) * FINE + 1 + CAP * 2;

/** Draws the rig: glossy insulated wires and two LEDs on a clear canvas, with shadows that fall on the page behind it. */
export class View {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 10, 6000);
  private readonly root = new Group();
  private readonly sun = new DirectionalLight('#fff7ec', 2.1);
  private readonly floor: Mesh;
  private readonly sides: number;
  private readonly geometry = new BufferGeometry();
  private readonly position: BufferAttribute;
  private readonly normal: BufferAttribute;
  private readonly color: BufferAttribute;
  private readonly pins: InstancedMesh;
  private readonly lamps: { body: Group; lens: MeshPhysicalMaterial; glow: Sprite }[] = [];
  private lean = new Vector2();

  constructor(canvas: HTMLCanvasElement, small: boolean) {
    this.sides = small ? 8 : 12;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.toneMapping = NoToneMapping;

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene.environmentIntensity = 0.36;
    pmrem.dispose();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
    this.sun.shadow.radius = 5;
    this.scene.add(this.sun, this.sun.target, new HemisphereLight('#ffffff', '#cfd6dc', 0.5), this.root);

    this.floor = new Mesh(new PlaneGeometry(1, 1), new ShadowMaterial({ color: '#05060a', opacity: 0.3 }));
    this.floor.receiveShadow = true;
    this.root.add(this.floor);

    const count = WIRES * RINGS * this.sides;
    const attribute = () => new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage);
    this.geometry.setAttribute('position', this.position = attribute());
    this.geometry.setAttribute('normal', this.normal = attribute());
    this.geometry.setAttribute('color', this.color = attribute());
    const index: number[] = [];
    for (let w = 0; w < WIRES; w++) {
      const base = w * RINGS * this.sides;
      for (let r = 0; r < RINGS - 1; r++) {
        for (let s = 0; s < this.sides; s++) {
          const a = base + r * this.sides + s;
          const b = base + r * this.sides + ((s + 1) % this.sides);
          index.push(a, b, a + this.sides, b, b + this.sides, a + this.sides);
        }
      }
    }
    this.geometry.setIndex(index);
    const wires = new Mesh(this.geometry, new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.2 }));
    wires.castShadow = wires.receiveShadow = true;
    wires.frustumCulled = false;
    this.root.add(wires);

    const metal = new MeshStandardMaterial({ color: '#d5d9de', metalness: 1, roughness: 0.25 });
    this.pins = new InstancedMesh(new CylinderGeometry(0.3, 0.3, 2.6, 8).translate(0, 1.3, 0), metal, WIRES * 2);
    this.pins.castShadow = true;
    this.pins.frustumCulled = false;
    this.root.add(this.pins);

    const profile = [[0, 0], [1.16, 0], [1.16, 0.3], [0.96, 0.34], [0.95, 0.9], [0.86, 1.3], [0.62, 1.62], [0.32, 1.78], [0, 1.82]].map(([r, z]) => new Vector2(r, z));
    const dome = new LatheGeometry(profile, 32).rotateX(Math.PI / 2);
    const halo = haloTexture();
    for (let l = 0; l < LEDS; l++) {
      const lens = new MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, emissiveIntensity: 0.55 });
      const mesh = new Mesh(dome, lens);
      mesh.castShadow = true;
      // Light adds to the page behind the canvas without covering it.
      const glow = new Sprite(new SpriteMaterial({
        map: halo, transparent: true, depthWrite: false, opacity: 0.6,
        blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor,
      }));
      glow.scale.setScalar(5.5);
      // Behind the lens, so the lens keeps its shape and nearer wires cover the glow.
      glow.position.z = -0.4;
      const body = new Group();
      body.add(mesh, glow);
      this.root.add(body);
      this.lamps.push({ body, lens, glow });
    }
    this.root.matrixAutoUpdate = false;
  }

  resize(width: number, height: number, ratio: number): void {
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    const distance = height / 2 / Math.tan((FOV * Math.PI) / 360);
    this.camera.aspect = width / height;
    this.camera.position.set(0, 0, distance);
    this.camera.far = distance * 2;
    this.camera.updateProjectionMatrix();
    this.floor.scale.set(width * 1.4, height * 1.4, 1);
    const reach = Math.max(width, height);
    this.sun.position.set(-reach * 0.34, reach * 0.5, reach * 1.05);
    const { shadow } = this.sun;
    Object.assign(shadow.camera, { left: -width * 0.6, right: width * 0.6, top: height * 0.62, bottom: -height * 0.62, near: reach * 0.2, far: reach * 2.2 });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -0.0008;
    shadow.normalBias = 0.6;
  }

  /** Leans the drawing's depth toward the pointer. x and y run from -1 to 1. */
  look(x: number, y: number): void {
    this.lean.lerp(aim.set(x, y), 0.06);
    this.root.matrix.set(1, 0, this.lean.x * 0.16, 0, 0, 1, this.lean.y * 0.16, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    this.root.matrixWorldNeedsUpdate = true;
  }

  render(rig: Rig): void {
    this.tubes(rig);
    this.floor.position.z = -Math.max(3, rig.radius[0]! * 1.1);
    rig.leds.forEach((led, l) => {
      const { body, lens, glow } = this.lamps[l]!;
      const size = Math.max(0.01, led.size);
      body.position.set(led.x, led.y, led.z);
      body.scale.set(size, size * Math.max(0.06, led.open), size);
      lens.color.set(led.color).multiplyScalar(0.42);
      lens.emissive.set(led.color);
      (glow.material as SpriteMaterial).color.set(led.color);
    });
    this.renderer.render(this.scene, this.camera);
  }

  private tubes(rig: Rig): void {
    const { sides } = this;
    const P = this.position.array as Float32Array;
    const N = this.normal.array as Float32Array;
    const C = this.color.array as Float32Array;
    const src = rig.position;
    let k = 0;
    for (let w = 0; w < WIRES; w++) {
      const base = w * NODES;
      for (let r = 0; r < RINGS; r++) {
        const inner = r - CAP;
        const along = Math.max(0, Math.min((NODES - 1) * FINE, inner));
        const n = Math.min(NODES - 2, Math.floor(along / FINE));
        const t = along / FINE - n;
        const i1 = (base + n) * 3;
        const i2 = i1 + 3;
        const i0 = n > 0 ? i1 - 3 : i1;
        const i3 = n < NODES - 2 ? i2 + 3 : i2;
        const t2 = t * t;
        const t3 = t2 * t;
        const a0 = -0.5 * t3 + t2 - 0.5 * t, a1 = 1.5 * t3 - 2.5 * t2 + 1, a2 = -1.5 * t3 + 2 * t2 + 0.5 * t, a3 = 0.5 * t3 - 0.5 * t2;
        const b0 = -1.5 * t2 + 2 * t - 0.5, b1 = 4.5 * t2 - 5 * t, b2 = -4.5 * t2 + 4 * t + 0.5, b3 = 1.5 * t2 - t;
        centre.set(
          a0 * src[i0]! + a1 * src[i1]! + a2 * src[i2]! + a3 * src[i3]!,
          a0 * src[i0 + 1]! + a1 * src[i1 + 1]! + a2 * src[i2 + 1]! + a3 * src[i3 + 1]!,
          a0 * src[i0 + 2]! + a1 * src[i1 + 2]! + a2 * src[i2 + 2]! + a3 * src[i3 + 2]!);
        tangent.set(
          b0 * src[i0]! + b1 * src[i1]! + b2 * src[i2]! + b3 * src[i3]!,
          b0 * src[i0 + 1]! + b1 * src[i1 + 1]! + b2 * src[i2 + 1]! + b3 * src[i3 + 1]!,
          b0 * src[i0 + 2]! + b1 * src[i1 + 2]! + b2 * src[i2 + 2]! + b3 * src[i3 + 2]!);
        if (tangent.lengthSq() < 1e-8) tangent.copy(before); else tangent.normalize();
        before.copy(tangent);
        if (r === 0) normal.set(Math.abs(tangent.z) < 0.9 ? 0 : 1, 0, Math.abs(tangent.z) < 0.9 ? 1 : 0);
        // Carry the last ring's normal along so the tube never twists.
        normal.addScaledVector(tangent, -normal.dot(tangent));
        if (normal.lengthSq() < 1e-6) normal.set(tangent.y, -tangent.x, 0.01);
        normal.normalize();
        side.crossVectors(tangent, normal);
        const full = rig.radius[base + n]! * (1 - t) + rig.radius[base + n + 1]! * t;
        // The first and last rings shrink over a quarter circle, which rounds the ends.
        const over = inner < 0 ? -inner / CAP : inner > (NODES - 1) * FINE ? (inner - (NODES - 1) * FINE) / CAP : 0;
        const bulge = Math.sqrt(1 - over * over);
        const slide = (inner < 0 ? -1 : 1) * over * full * 0.9;
        const c = (base + n) * 3;
        for (let s = 0; s < sides; s++) {
          const angle = (s / sides) * Math.PI * 2;
          const cos = Math.cos(angle);
          const sin = Math.sin(angle);
          const nx = normal.x * cos + side.x * sin;
          const ny = normal.y * cos + side.y * sin;
          const nz = normal.z * cos + side.z * sin;
          const cap = over * (inner < 0 ? -1 : 1);
          N[k] = nx * bulge + tangent.x * cap;
          N[k + 1] = ny * bulge + tangent.y * cap;
          N[k + 2] = nz * bulge + tangent.z * cap;
          P[k] = centre.x + nx * full * bulge + tangent.x * slide;
          P[k + 1] = centre.y + ny * full * bulge + tangent.y * slide;
          P[k + 2] = centre.z + nz * full * bulge + tangent.z * slide;
          C[k] = rig.color[c]!; C[k + 1] = rig.color[c + 1]!; C[k + 2] = rig.color[c + 2]!;
          k += 3;
        }
      }
      for (let end = 0; end < 2; end++) {
        const tip = (base + (end ? NODES - 1 : 0)) * 3;
        const next = (base + (end ? NODES - 3 : 2)) * 3;
        const size = rig.radius[base]! * Math.max(0.001, rig.pins);
        centre.set(src[tip]!, src[tip + 1]!, src[tip + 2]!);
        tangent.set(centre.x - src[next]!, centre.y - src[next + 1]!, centre.z - src[next + 2]!).normalize();
        this.pins.setMatrixAt(w * 2 + end, matrix.compose(centre, turn.setFromUnitVectors(up, tangent), side.setScalar(size)));
      }
    }
    this.position.needsUpdate = this.normal.needsUpdate = this.color.needsUpdate = this.pins.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.scene.traverse(object => {
      if (object instanceof Mesh) { object.geometry.dispose(); (object.material as MeshStandardMaterial).dispose(); }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}

function haloTexture(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d')!;
  // Black adds nothing, so the glow fades out to the page.
  context.fillStyle = '#000';
  context.fillRect(0, 0, 128, 128);
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,.75)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,.28)');
  gradient.addColorStop(0.6, 'rgba(255,255,255,.06)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
}

const aim = new Vector2();
const centre = new Vector3();
const tangent = new Vector3();
const before = new Vector3(1, 0, 0);
const normal = new Vector3();
const side = new Vector3();
const up = new Vector3(0, 1, 0);
const turn = new Quaternion();
const matrix = new Matrix4();
