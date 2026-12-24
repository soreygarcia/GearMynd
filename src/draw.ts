/** A flat gear in SVG, for the logo. The lessons use the 3D parts in parts.ts. */
import { TAU, U, deg, gearRadius } from './mech';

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
const cross = (cls = 'axle') => `<path class="${cls}" d="M-3-9H3V-3H9V3H3V9H-3V3H-9V-3H-3Z"/>`;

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
