/** Original SVG drawings of the parts. Each function returns a piece of SVG as text. */
import { TAU, U, deg, gearRadius, type Point } from './mech';

const f = (n: number) => String(Math.round(n * 100) / 100);

const gearPaths = new Map<number, string>();

function gearPath(teeth: number): string {
  let path = gearPaths.get(teeth);
  if (path) return path;
  const r = gearRadius(teeth) * U;
  const pitch = TAU / teeth;
  const points: string[] = [];
  for (let i = 0; i < teeth; i++) {
    for (const [radius, offset] of [[r - 6, -0.33], [r + 4.6, -0.13], [r + 4.6, 0.13], [r - 6, 0.33]]) {
      const angle = (i + offset) * pitch;
      points.push(`${f(radius * Math.cos(angle))} ${f(radius * Math.sin(angle))}`);
    }
  }
  path = `M${points.join('L')}Z`;
  gearPaths.set(teeth, path);
  return path;
}

/** An axle seen from its end: a cross. */
export const cross = (cls = 'axle') => `<path class="${cls}" d="M-3-9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z"/>`;

export function gear(x: number, y: number, teeth: number, angle: number, cls = ''): string {
  const r = gearRadius(teeth) * U;
  const ring = teeth >= 40 ? 62 : teeth >= 24 ? 35 : 0;
  const size = teeth >= 40 ? 15 : 9;
  let holes = '';
  if (ring) {
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * TAU) / 4;
      holes += `<circle class="${i ? 'hole' : 'mark'}" cx="${f(ring * Math.cos(a))}" cy="${f(ring * Math.sin(a))}" r="${size}"/>`;
    }
  } else if (teeth > 8) {
    holes = `<circle class="mark" cx="${f(r - 14)}" cy="0" r="4"/>`;
  }
  return `<g class="gear ${cls}" transform="translate(${f(x)} ${f(y)}) rotate(${f(deg(angle))})"><path class="body" d="${gearPath(teeth)}"/>${holes}${cross()}</g>`;
}

/** A beam. (x, y) is the center of its first hole. */
export function beam(x: number, y: number, holes: number, angle = 0, cls = ''): string {
  const length = (holes - 1) * U;
  let circles = '';
  for (let i = 0; i < holes; i++) circles += `<circle class="hole" cx="${i * U}" cy="0" r="11"/>`;
  return `<g class="beam ${cls}" transform="translate(${f(x)} ${f(y)}) rotate(${f(deg(angle))})"><rect class="body" x="-18" y="-18" width="${length + 36}" height="36" rx="18"/>${circles}</g>`;
}

/** A beam that starts at `a` and points to `b`. */
export const beamTo = (a: Point, b: Point, holes: number, cls = '') =>
  beam(a.x, a.y, holes, Math.atan2(b.y - a.y, b.x - a.x), cls);

export const pin = (p: Point, cls = '') =>
  `<g class="pin ${cls}" transform="translate(${f(p.x)} ${f(p.y)})"><circle r="11"/><circle class="slot" r="4.5"/></g>`;

const PITCH = (Math.PI * U) / 8;

/** A rack. `y` is the contact line; `up` = 1 has the teeth facing up, -1 down. */
export function rack(cx: number, y: number, teeth: number, shift: number, up: 1 | -1, cls = ''): string {
  const half = (teeth / 2) * PITCH;
  const root = y + up * 6;
  const tip = y - up * 4.6;
  let d = `M${f(cx + shift - half)} ${f(root + up * 22)}V${f(root)}`;
  for (let i = 0; i < teeth; i++) {
    const c = cx + shift - half + (i + 0.5) * PITCH;
    d += `L${f(c - 5.2)} ${f(root)}L${f(c - 2)} ${f(tip)}H${f(c + 2)}L${f(c + 5.2)} ${f(root)}`;
  }
  return `<path class="rack ${cls}" d="${d}H${f(cx + shift + half)}V${f(root + up * 22)}Z"/>`;
}

/** A worm gear from the side, touching its gear at the bottom. */
export function worm(cx: number, cy: number, angle: number, cls = ''): string {
  const half = 38;
  const offset = ((((angle / TAU) * PITCH) % PITCH) + PITCH) % PITCH;
  let threads = '';
  for (let i = -4; i < 5; i++) {
    const x = (i + 0.5) * PITCH + offset - PITCH;
    if (x < -half + 2 || x + PITCH / 2 > half - 1) continue;
    threads += `<path class="thread" d="M${f(cx + x)} ${cy + 22}L${f(cx + x + PITCH / 2)} ${cy - 22}"/>`;
  }
  return `<g class="worm ${cls}"><rect class="body" x="${cx - half}" y="${cy - 15}" width="${half * 2}" height="30" rx="4"/>${threads}</g>`;
}

/** An axle from the side. */
export const rod = (x1: number, y1: number, x2: number, y2: number, cls = '') =>
  `<path class="rod-edge" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/><path class="rod ${cls}" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}"/>`;

export const text = (x: number, y: number, value: string, cls = '', anchor = 'middle') =>
  `<text class="t ${cls}" x="${f(x)}" y="${f(y)}" text-anchor="${anchor}">${value}</text>`;

/** A straight arrow. */
export function arrow(x1: number, y1: number, x2: number, y2: number, cls = ''): string {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const head = [2.6, -2.6].map((o) => `M${f(x2)} ${f(y2)}L${f(x2 + 11 * Math.cos(a + o))} ${f(y2 + 11 * Math.sin(a + o))}`);
  return `<path class="arrow ${cls}" d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}${head.join('')}"/>`;
}

/** A curved arrow around a center: dir 1 = clockwise. */
export function turn(cx: number, cy: number, r: number, dir: 1 | -1, cls = ''): string {
  const from = -Math.PI / 2 - dir * 0.55;
  const to = -Math.PI / 2 + dir * 0.55;
  const at = (a: number) => ({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
  const s = at(from);
  const e = at(to);
  const t = to + (dir * Math.PI) / 2;
  const head = [2.6, -2.6].map((o) => `M${f(e.x)} ${f(e.y)}L${f(e.x + 11 * Math.cos(t + o))} ${f(e.y + 11 * Math.sin(t + o))}`);
  return `<path class="arrow ${cls}" d="M${f(s.x)} ${f(s.y)}A${r} ${r} 0 0 ${dir > 0 ? 1 : 0} ${f(e.x)} ${f(e.y)}${head.join('')}"/>`;
}

/** A horizontal dimension line. */
export const measure = (x1: number, x2: number, y: number, label: string) =>
  `<path class="measure" d="M${f(x1)} ${y - 6}V${y + 6}M${f(x2)} ${y - 6}V${y + 6}M${f(x1)} ${y}H${f(x2)}"/>${text((x1 + x2) / 2, y + 24, label)}`;

/** Weight blocks stacked on a point. */
export function weights(x: number, y: number, count: number, cls: string): string {
  let out = '';
  for (let i = 0; i < count; i++) out += `<rect class="weight ${cls}" x="${f(x - 17)}" y="${f(y - 20 * (i + 1))}" width="34" height="18" rx="3"/>`;
  return out;
}
