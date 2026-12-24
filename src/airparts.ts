/** Pneumatic parts, made of simpler ones. Points and distances are on the flat sheet (see parts.ts). */
import { U, clamp, type Point } from './mech';
import { at, bar, box, part, tube, type Part, type Tone } from './parts';

export const place = (p: Point, z = 0) => at(p.x, p.y, z);
const move = (p: Point, x: number, y: number): Point => ({ x: p.x + x, y: p.y + y });

/** A hose from `a` to `b`. `da` and `db` say which way it leaves each nozzle. */
export const hose = (a: Point, da: Point, b: Point, db: Point, on: boolean, z = 0.5) => {
  const a2 = move(a, da.x, da.y);
  const b2 = move(b, db.x, db.y);
  return tube([place(a), place(a2, z / 3), place({ x: (a2.x + b2.x) / 2, y: (a2.y + b2.y) / 2 }, z), place(b2, z / 3), place(b)], on ? 'air' : 'base', 0.1);
};

/** The thin hand pump. `p` is its foot; `press` goes from 0 (up) to 1 (down). */
export function pump(p: Point, press: number, on = false) {
  const top = p.y - 176 + press * 46;
  const disc = p.y - 82 + press * 46;
  const parts = [
    ...(on ? [bar({ x: p.x, y: disc + 4 }, move(p, 0, -6), 0, 'air', 0.36)] : []),
    bar({ x: p.x, y: top + 14 }, { x: p.x, y: disc }, 0, 'dark', 0.14), bar({ x: p.x, y: disc - 3 }, { x: p.x, y: disc + 3 }, 0, 'dark', 0.39),
    part('beam:1', at(p.x, top), { tone: 'in' }), bar(p, move(p, 0, -6), 0, 'base', 0.48), bar(move(p, 0, -116), move(p, 0, -124), 0, 'base', 0.48),
    bar(move(p, 16, -14), move(p, 32, -14), 0, 'base', 0.12), part('beam:1', at(p.x, p.y + 16)), bar(p, move(p, 0, -120), 0, 'clear', 0.45),
  ];
  return { parts, out: move(p, 32, -14) };
}

/** The tank lies on its side, with a nozzle at each end. `level` goes from 0 to 1. */
export function tank(p: Point, level: number) {
  const long = 2.8;
  const half = (long / 2) * U;
  const parts = [
    ...(level > 0.02 ? [part('rod', at(p.x - half + (level * long * U) / 2, p.y), { face: 'x', scale: [1.2, 1.2, level * long], tone: 'air' })] : []),
    ...[-1, 1].flatMap((side) => [part('rod', at(p.x + side * half, p.y), { face: 'x', scale: [1.5, 1.5, 0.2] }), bar(move(p, side * half, 0), move(p, side * (half + 16), 0), 0, 'base', 0.12)]),
    part('rod', place(p), { face: 'x', scale: [1.4, 1.4, long], tone: 'clear' }),
  ];
  return { parts, a: move(p, -half - 16, 0), b: move(p, half + 16, 0) };
}

/** A round dial: the needle turns with the air. Its nozzle is at the bottom. */
export function gauge(p: Point, level: number) {
  const a = Math.PI * (0.75 + clamp(level, 0, 1) * 1.5);
  const ticks = [0, 1, 2, 3, 4].map((i) => {
    const b = Math.PI * (0.75 + (i / 4) * 1.5);
    return tube([at(p.x + 19 * Math.cos(b), p.y + 19 * Math.sin(b), 0.36), at(p.x + 25 * Math.cos(b), p.y + 25 * Math.sin(b), 0.36)], 'dark', 0.035);
  });
  const parts = [
    part('rod', place(p), { scale: [1.8, 1.8, 0.6] }), part('rod', place(p, 0.05), { scale: [1.5, 1.5, 0.6], tone: 'solid' }), ...ticks,
    tube([place(p, 0.42), at(p.x + 21 * Math.cos(a), p.y + 21 * Math.sin(a), 0.42)], 'out', 0.05), part('ball', place(p, 0.4), { scale: [0.28, 0.28, 0.2], tone: 'dark' }),
    bar(move(p, 0, 34), move(p, 0, 50), 0, 'base', 0.12),
  ];
  return { parts, nozzle: move(p, 0, 50) };
}

/** The switch: a box with a lever and three nozzles in a row. `lever` leans from -1 to 1. */
export function valve(p: Point, lever: number) {
  const tip: Point = move(p, lever * 26, -22);
  const down = (x: number) => bar(move(p, x, 24), move(p, x, 42), 0, 'base', 0.12);
  const parts = [
    box(p.x, p.y + 4, 0, [2.4, 1.15, 1.1], 'solid'), box(p.x, p.y - 24, 0, [1.1, 0.4, 0.9], 'solid'), down(-32), down(0), down(32),
    tube([place(move(p, 0, 2), 0.45), place(tip, 1.4)], 'in', 0.14), part('ball', place(tip, 1.4), { scale: [0.5, 0.5, 0.5], tone: 'in' }),
  ];
  return { parts, left: move(p, -32, 42), middle: move(p, 0, 42), right: move(p, 32, 42) };
}

/** Joins three hoses. */
export const tee = (p: Point): Part[] => [bar(move(p, -14, 0), move(p, 14, 0), 0, 'dark', 0.15), bar(p, move(p, 0, -16), 0, 'dark', 0.15)];

export interface Fill {
  /** How far out the rod is, from 0 to 1. */
  pos: number;
  /** 1: air pushes from below; -1: from above; 0: none coming in. */
  fill: number;
}

/** A cylinder from `base` towards `tip`, and where its two hoses go. `r` is how thick it is. */
export function cylinder(base: Point, tip: Point, barrel: number, { pos, fill }: Fill, r = 0.48, z = 0) {
  const angle = Math.atan2(tip.y - base.y, tip.x - base.x);
  const length = Math.hypot(tip.x - base.x, tip.y - base.y);
  const piston = clamp(24 + pos * (barrel - 42), 24, barrel - 18);
  const side = r * U + 11;
  const along = (d: number, out = 0): Point => ({ x: base.x + d * Math.cos(angle) + out * Math.sin(angle), y: base.y + d * Math.sin(angle) - out * Math.cos(angle) });
  const round = (from: number, to: number, width: number, tone: Tone) => bar(along(from), along(to), z, tone, width);
  const parts = [
    round(16, 20, r + 0.04, 'base'), round(barrel - 4, barrel, r + 0.04, 'base'), round(piston - 3, piston + 3, r - 0.05, 'dark'), round(piston, length - 8, 0.13, 'dark'),
    part('beam:1', place(base, z)), part('beam:1', place(tip, z)),
    ...(fill > 0 && piston > 24.5 ? [round(20, piston - 3, r - 0.08, 'air')] : []), ...(fill < 0 && piston + 5 < barrel - 5 ? [round(piston + 3, barrel - 4, r - 0.08, 'air')] : []),
    bar(along(25, r * U - 3), along(25, side), z, 'base', 0.12), bar(along(barrel - 10, r * U - 3), along(barrel - 10, side), z, 'base', 0.12), round(18, barrel - 2, r, 'clear'),
  ];
  return { parts, low: along(25, side), high: along(barrel - 10, side) };
}

/** A push rod that works by turning, not with air: there is a screw inside. */
export function pushRod(base: Point, tip: Point, barrel: number, spin: number, z = 0): Part[] {
  const angle = Math.atan2(tip.y - base.y, tip.x - base.x);
  const length = Math.hypot(tip.x - base.x, tip.y - base.y);
  const along = (d: number): Point => ({ x: base.x + d * Math.cos(angle), y: base.y + d * Math.sin(angle) });
  return [
    bar(base, along(barrel), z, 'base', 0.48), bar(base, along(10), z, 'dark', 0.52), bar(along(barrel - 8), along(barrel), z, 'dark', 0.52), bar(along(barrel), along(length - 8), z, 'dark', 0.28),
    part('beam:1', place(tip, z)), part('axle:2', place(along(-22), z), { face: 'x', roll: -angle, spin, tone: 'in' }),
  ];
}

/** Two axles joined at an angle. The turning goes around the bend. */
export function bentAxle(p: Point, bend: number, spin: number): Part[] {
  const far = { x: p.x + 86 * Math.cos(bend), y: p.y - 86 * Math.sin(bend) };
  return [
    part('ball', place(p), { scale: [0.5, 0.5, 0.5], tone: 'dark' }), part('fork', place(p), { face: 'x', roll: Math.PI, spin: -spin }), part('fork', place(p), { face: 'x', roll: bend, spin: spin + Math.PI / 2 }),
    part('axle:4', at(p.x - 86, p.y), { face: 'x', spin, tone: 'in' }), part('axle:4', place(far), { face: 'x', roll: bend, spin, tone: 'out' }),
  ];
}
