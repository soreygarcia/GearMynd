/** The maths behind the mechanisms. Lengths are in spaces: the distance between two holes, 8 mm. */

import { lang } from './i18n';

export const TAU = Math.PI * 2;
/** Drawing pixels per space. */
export const U = 40;

export interface Point {
  x: number;
  y: number;
}

/** Pitch radius: a 16-tooth gear has a radius of 1 space. */
export const gearRadius = (teeth: number) => teeth / 16;
/** Output turns per input turn. */
export const speedRatio = (input: number, output: number) => input / output;
/** Distance between the axles of two meshed gears. */
export const gearDistance = (a: number, b: number) => gearRadius(a) + gearRadius(b);
export const fitsHoles = (distance: number) => Number.isInteger(distance);

/** Angle of a gear that meshes with another one, placed in direction `dir` from it (radians). */
export function meshAngle(angle: number, teeth: number, otherTeeth: number, dir = 0): number {
  return dir + Math.PI + Math.PI / otherTeeth - (angle - dir) * (teeth / otherTeeth);
}

/** How far a rack moves per pinion turn, in spaces. */
export const rackPerTurn = (teeth: number) => TAU * gearRadius(teeth);

/** Slider position of a crank and rod, measured from the crank's center. */
export const sliderPosition = (angle: number, crank: number, rod: number) =>
  crank * Math.cos(angle) + Math.sqrt(rod ** 2 - (crank * Math.sin(angle)) ** 2);

/** Force that balances a lever. */
export const leverEffort = (load: number, loadArm: number, effortArm: number) => (load * loadArm) / effortArm;

/** The point at `ra` from `a` and `rb` from `b`; `side` picks which of the two. */
export function joint(a: Point, ra: number, b: Point, rb: number, side: 1 | -1): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const along = (ra ** 2 - rb ** 2 + d ** 2) / (2 * d);
  const off = side * Math.sqrt(Math.max(0, ra ** 2 - along ** 2));
  return { x: a.x + (dx * along - dy * off) / d, y: a.y + (dy * along + dx * off) / d };
}

export const deg = (rad: number) => (rad * 180) / Math.PI;
export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** A short number in the current language: 1.5 or 1,5 */
export const num = (value: number, digits = 2) => value.toLocaleString(lang(), { maximumFractionDigits: digits });
