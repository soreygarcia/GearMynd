/**
 * The parts, in 3D. A drawing is a list of parts; the stage builds and moves them.
 *
 * Mechanisms are planned on a flat sheet of 640 × 400 (y goes down, 40 = one space), and `z` is
 * the layer: beams are 1 thick, so neighbors sit on layers 0, 1, 2…
 */
import * as THREE from 'three';
import { TAU, U, gearRadius, type Point } from './mech';

export type Vec = [number, number, number];
export type Tone = 'base' | 'solid' | 'in' | 'out' | 'dark' | 'tan' | 'green' | 'air' | 'clear';

export interface Part {
  /** What to build, e.g. "beam:5". Parts with the same shape share it. */
  shape: string;
  at: Vec;
  /** Where the piece's axis (its holes, or its length for axles) points. */
  face: 'x' | 'y' | 'z';
  /** Turn around that axis, counter-clockwise, in radians. */
  spin: number;
  /** Turn on the sheet, after everything else. */
  roll: number;
  scale: Vec;
  tone: Tone;
  text?: string;
  path?: Vec[];
}

type Extra = Partial<Omit<Part, 'shape' | 'at'>>;
export const part = (shape: string, at: Vec, extra: Extra = {}): Part => ({ shape, at, face: 'z', spin: 0, roll: 0, scale: [1, 1, 1], tone: 'base', ...extra });

/** From the flat sheet to 3D. */
export const at = (x: number, y: number, z = 0): Vec => [(x - 320) / U, (200 - y) / U, z];

/* -------------------------------------------------------- Parts on a sheet */

/** (x, y) is the first hole. Angles are clockwise, as on a screen. */
export const beam = (x: number, y: number, z: number, holes: number, angle = 0, tone: Tone = 'base') => part(`beam:${holes}`, at(x, y, z), { spin: -angle, tone });
export const beamTo = (a: Point, b: Point, z: number, holes: number, tone: Tone = 'base') => beam(a.x, a.y, z, holes, Math.atan2(b.y - a.y, b.x - a.x), tone);
export const gear = (x: number, y: number, z: number, teeth: number, angle: number, tone: Tone = 'base') => part(`gear:${teeth}`, at(x, y, z), { spin: -angle, tone });
/** `z` is the middle of the pin: between two layers. */
export const pin = (p: Point, z: number, loose = false, length = 2) => part(`pin:${length}:${loose ? 1 : 0}`, at(p.x, p.y, z), { tone: loose ? 'tan' : 'dark' });
export const axle = (x: number, y: number, z: number, length: number, angle = 0, tone: Tone = 'dark') => part(`axle:${length}`, at(x, y, z), { spin: -angle, tone });
export const box = (x: number, y: number, z: number, size: Vec, tone: Tone = 'solid', roll = 0) => part('box', at(x, y, z), { scale: size, tone, roll });
export const label = (x: number, y: number, z: number, text: string, tone: Tone = 'base') => part('label', at(x, y, z), { text, tone });
export const turnArrow = (x: number, y: number, z: number, r: number, dir: 1 | -1, tone: Tone) => part(`turn:${r.toFixed(2)}:${dir}`, at(x, y, z), { tone });
export const tube = (path: Vec[], tone: Tone, r = 0.1) => part(`tube:${r}`, [0, 0, 0], { path, tone });
/** A round bar between two points of the sheet. */
export const bar = (a: Point, b: Point, z: number, tone: Tone, r = 0.2) => tube([at(a.x, a.y, z), at(b.x, b.y, z)], tone, r);
export const weights = (x: number, y: number, z: number, count: number, tone: Tone, roll = 0) =>
  Array.from({ length: count }, (_, i) => {
    const up = (i + 0.5) * 0.5;
    return part('box', [at(x, y, z)[0] - up * Math.sin(roll), at(x, y, z)[1] + up * Math.cos(roll), z], { scale: [0.9, 0.45, 0.9], tone, roll });
  });

/** An axle lying next to a row of dots (or a beam): it is as long as the ones it covers. `max` is how many there are. */
export function measure(length: number, max: number, useBeam = false): Part[] {
  const left = 320 - (max / 2) * U;
  const dot = (i: number) => left + (i + 0.5) * U;
  const row = Array.from({ length: max }, (_, i) => i);
  const end = left + length * U;
  return [
    ...(useBeam ? [beam(dot(0), 200, -0.6, max)] : [box(320, 200, -0.6, [max, 1, 1], 'base'), ...row.map((i) => part('rod', at(dot(i), 176, -0.6), { face: 'y', scale: [0.6, 0.6, 0.2], tone: i < length ? 'out' : 'base' }))]),
    ...row.map((i) => label(dot(i), useBeam ? 164 : 156, -0.6, String(i + 1), i === length - 1 ? 'out' : 'base')),
    part(`axle:${length}`, at((left + end) / 2, 208, 0.7), { face: 'x', tone: 'in' }),
    ...[left, end].map((x) => box(x, 200, 0.3, [0.04, 1.1, 1.5], 'out')),
  ];
}

/* --------------------------------------------------------------- Geometry */

const HOLE = 0.31;
const PITCH = Math.PI / 8;
/** Smaller angles count as smooth, so round parts have no lines on their sides. */
export const EDGE_ANGLE = 32;

const extrude = (shape: THREE.Shape, depth: number, z = -depth / 2, curveSegments = 14) =>
  new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments }).translate(0, 0, z);

const circle = (x: number, y: number, r: number) => new THREE.Path().absarc(x, y, r, 0, TAU, true);
const polygon = (points: number[][]) => points.map(([x, y]) => new THREE.Vector2(x, y));

const crossPoints = (r: number, w: number) => polygon([[w, r], [-w, r], [-w, w], [-r, w], [-r, -w], [-w, -w], [-w, -r], [w, -r], [w, -w], [r, -w], [r, w], [w, w]]);
const crossHole = () => new THREE.Path(crossPoints(0.32, 0.13));

function beamShape(holes: number, r: number) {
  const s = new THREE.Shape();
  s.absarc(holes - 1, 0, 0.48, -Math.PI / 2, Math.PI / 2, false);
  s.absarc(0, 0, 0.48, Math.PI / 2, Math.PI * 1.5, false);
  for (let i = 0; i < holes; i++) s.holes.push(circle(i, 0, r));
  return s;
}

function gearOutline(teeth: number): THREE.Vector2[] {
  const r = gearRadius(teeth);
  const step = TAU / teeth;
  const out: THREE.Vector2[] = [];
  for (let i = 0; i < teeth; i++) {
    for (const [radius, offset] of [[r - 0.15, -0.33], [r + 0.11, -0.13], [r + 0.11, 0.13], [r - 0.15, 0.33]]) {
      out.push(new THREE.Vector2(radius * Math.cos((i + offset) * step), radius * Math.sin((i + offset) * step)));
    }
  }
  return out;
}

/** A gear whose teeth shrink toward a point: bevel gears. */
function bevel(teeth: number): THREE.BufferGeometry {
  const big = gearOutline(teeth);
  const k = 0.62;
  const h = gearRadius(teeth) * (1 - k);
  const vertices: number[] = [];
  const hole = crossPoints(0.32, 0.13);
  const faces = THREE.ShapeUtils.triangulateShape(big, [hole]);
  const all = [...big, ...hole];
  const point = (p: THREE.Vector2, top: boolean) => (top ? [p.x * k, p.y * k, h] : [p.x, p.y, 0]);
  const capPoint = (index: number, top: boolean) => (index < big.length ? point(all[index], top) : [all[index].x, all[index].y, top ? h : 0]);
  for (const [a, b, c] of faces) {
    vertices.push(...capPoint(a, true), ...capPoint(b, true), ...capPoint(c, true));
    vertices.push(...capPoint(c, false), ...capPoint(b, false), ...capPoint(a, false));
  }
  big.forEach((p, i) => {
    const q = big[(i + 1) % big.length];
    vertices.push(...point(p, false), ...point(q, false), ...point(q, true), ...point(p, false), ...point(q, true), ...point(p, true));
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  return g;
}

class Helix extends THREE.Curve<THREE.Vector3> {
  constructor(private r: number, private pitch: number, private turns: number, private shift = 0) { super(); }
  getPoint(t: number, target = new THREE.Vector3()) {
    const turn = (t - 0.5) * this.turns;
    return target.set(this.r * Math.cos(turn * TAU), this.r * Math.sin(turn * TAU), turn * this.pitch + this.shift);
  }
}

const cylinder = (r: number, length: number, z = 0, r2 = r, open = false) => new THREE.CylinderGeometry(r2, r, length, 28, 1, open).rotateX(Math.PI / 2).translate(0, 0, z);

/** Pieces of geometry for a shape. They all share the part's color. */
function build(shape: string): THREE.BufferGeometry[] {
  const [kind, a, b] = shape.split(':');
  const n = Number(a);
  switch (kind) {
    case 'beam': return [extrude(beamShape(n, HOLE), 0.8), extrude(beamShape(n, 0.4), 0.1, 0.4), extrude(beamShape(n, 0.4), 0.1, -0.5)];
    case 'gear': {
      const r = gearRadius(n);
      const thick = n <= 8 ? 1 : 0.55;
      const wheel = new THREE.Shape(gearOutline(n));
      wheel.holes.push(crossHole());
      const spots = n >= 40 ? [[1, 0], [0, 1], [-1, 0], [0, -1], [1.15, 1.15], [-1.15, 1.15], [1.15, -1.15], [-1.15, -1.15]] : n >= 24 ? [[0.95, 0], [0, 0.95], [-0.95, 0], [0, -0.95]] : [];
      for (const [x, y] of spots) wheel.holes.push(circle(x, y, HOLE));
      const out = [extrude(wheel, thick)];
      if (n > 8) {
        const hub = new THREE.Shape().absarc(0, 0, 0.47, 0, TAU, false) as unknown as THREE.Shape;
        hub.holes.push(crossHole());
        out.push(extrude(hub, 1));
      }
      if (n >= 24) {
        const rim = new THREE.Shape().absarc(0, 0, r - 0.16, 0, TAU, false) as unknown as THREE.Shape;
        rim.holes.push(circle(0, 0, r - 0.27));
        out.push(extrude(rim, 0.75, -0.375, 40));
      }
      return out;
    }
    case 'bevel': return [bevel(n)];
    case 'pin': {
      const half = n / 2;
      const loose = b === '1';
      const out: THREE.BufferGeometry[] = [cylinder(0.29, n), cylinder(0.385, 0.16)];
      for (const side of [-1, 1]) {
        out.push(cylinder(0.325, 0.09, side * (half - 0.06)));
        // The grip: little ridges that rub against the hole.
        if (!loose) for (let i = 0; i < 4; i++) out.push(new THREE.BoxGeometry(0.05, 0.05, half - 0.35).translate(0.295 * Math.cos((i + 0.5) * TAU / 4), 0.295 * Math.sin((i + 0.5) * TAU / 4), side * (half / 2 + 0.02)));
      }
      return out;
    }
    case 'axle': return [extrude(new THREE.Shape(crossPoints(0.295, 0.11)), n)];
    case 'bush': {
      const ring = (r: number, depth: number, z: number) => {
        const s = new THREE.Shape().absarc(0, 0, r, 0, TAU, false) as unknown as THREE.Shape;
        s.holes.push(crossHole());
        return extrude(s, depth, z);
      };
      return [ring(0.46, 0.22, -0.5), ring(0.38, 0.56, -0.28), ring(0.46, 0.22, 0.28)];
    }
    case 'worm': return [cylinder(0.38, 1.9), new THREE.TubeGeometry(new Helix(0.46, PITCH, 4.6, 0.75 * PITCH), 150, 0.085, 6)];
    case 'rack': {
      const half = (n / 2) * PITCH;
      const points = [[-half, -0.85], [half, -0.85], [half, -0.15]];
      for (let i = n - 1; i >= 0; i--) {
        const c = -half + (i + 0.5) * PITCH;
        points.push([c + 0.13, -0.15], [c + 0.05, 0.11], [c - 0.05, 0.11], [c - 0.13, -0.15]);
      }
      points.push([-half, -0.15]);
      return [extrude(new THREE.Shape(polygon(points)), 1)];
    }
    case 'box': return [new THREE.BoxGeometry(1, 1, 1)];
    case 'rod': return [cylinder(0.5, 1)];
    case 'ball': return [new THREE.SphereGeometry(0.5, 28, 18)];
    case 'cone': return [cylinder(0.5, 1, 0, 0.02)];
    case 'tire': return [cylinder(1.25, 0.95), cylinder(0.7, 1.05)];
    case 'ring': return [new THREE.TorusGeometry(0.44, 0.06, 8, 32)];
    case 'fork': return [...[-1, 1].map<THREE.BufferGeometry>((side) => new THREE.BoxGeometry(0.16, 0.44, 0.8).translate(side * 0.34, 0, 0.3)), cylinder(0.45, 0.6, 0.9)];
    case 'blade': {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(0.5, 1, 1.3, 2, 0.85, 3);
      s.bezierCurveTo(0.5, 3.6, -0.3, 3.2, -0.35, 2.4);
      s.bezierCurveTo(-0.4, 1.5, -0.15, 0.7, 0, 0);
      return [extrude(s, 0.1).rotateY(0.35)];
    }
    case 'turn': {
      const dir = Number(b);
      const arc = new THREE.TorusGeometry(n, 0.07, 8, 28, 1.15).rotateZ(Math.PI / 2 - 0.575);
      const end = Math.PI / 2 - dir * 0.575;
      const head = new THREE.ConeGeometry(0.2, 0.42, 16).rotateZ(end + (dir > 0 ? Math.PI : 0)).translate(n * Math.cos(end), n * Math.sin(end), 0);
      return [arc, head];
    }
    default: throw new Error(`Unknown shape: ${shape}`);
  }
}

const cache = new Map<string, THREE.BufferGeometry[]>();
/** Tubes follow a path, so they are the only shape that isn't shared. */
export function geometry(p: Part): THREE.BufferGeometry[] {
  if (p.path) {
    const points = p.path.map((v) => new THREE.Vector3(...v));
    const straight = points.length === 2;
    const curve = straight ? new THREE.LineCurve3(points[0], points[1]) : new THREE.CatmullRomCurve3(points);
    return [new THREE.TubeGeometry(curve, straight ? 1 : 32, Number(p.shape.split(':')[1]), 10)];
  }
  let g = cache.get(p.shape);
  if (!g) cache.set(p.shape, (g = build(p.shape)));
  return g;
}
