/** The idea map: one concept in the middle, its connections around it, theirs further out. */
import { byId, neighbors, say, type Concept } from './content';

interface Spot { x: number; y: number; depth: number; }

/** Positions for every concept near `focus`. */
export function layout(focus: string, width: number, height: number): Map<string, Spot> {
  const cx = width / 2;
  const cy = height / 2;
  const rx = Math.min(width * 0.27, 230);
  const ry = Math.min(height * 0.27, 190);
  const spots = new Map<string, Spot>([[focus, { x: cx, y: cy, depth: 0 }]]);
  const first = neighbors(focus);
  const angles = new Map<string, number>();
  first.forEach((c, i) => {
    const a = -Math.PI / 2 + ((i + 0.35) / first.length) * Math.PI * 2;
    angles.set(c.id, a);
    spots.set(c.id, { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), depth: 1 });
  });
  const second: { id: string; angle: number }[] = [];
  for (const parent of first) for (const c of neighbors(parent.id)) {
    if (!spots.has(c.id) && !second.some((s) => s.id === c.id)) second.push({ id: c.id, angle: angles.get(parent.id)! });
  }
  second.sort((a, b) => a.angle - b.angle);
  const start = second[0]?.angle ?? 0;
  second.forEach(({ id }, i) => {
    const a = start + (i / second.length) * Math.PI * 2;
    // Keep the names inside the drawing.
    const x = cx + Math.min(width * 0.43, 420) * Math.cos(a);
    spots.set(id, { x: Math.min(width - 90, Math.max(90, x)), y: cy + Math.min(height * 0.43, 330) * Math.sin(a), depth: 2 });
  });
  return spots;
}

export function createMap(onPick: (id: string) => void) {
  const el = document.createElement('div');
  el.className = 'map';
  let current = new Map<string, Spot>();
  let frame = 0;
  let focus = '';

  const node = (c: Concept, s: Spot) =>
    `<g class="node d${s.depth} cat-${c.cat}" data-id="${c.id}" tabindex="0" role="button" aria-label="${say(c.name)}" transform="translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})"><circle class="hit" r="24"/><circle class="dot" r="${[17, 9, 6][s.depth]}"/><text y="${[42, 27, 21][s.depth]}">${say(c.name)}</text></g>`;

  const paint = (spots: Map<string, Spot>) => {
    let lines = '';
    const list = [...spots.keys()];
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
      const A = spots.get(a)!;
      const B = spots.get(b)!;
      if (!byId.get(a)!.links.includes(b) && !byId.get(b)!.links.includes(a)) return;
      lines += `<path class="link ${A.depth && B.depth ? '' : 'near'}" d="M${A.x} ${A.y}L${B.x} ${B.y}"/>`;
    }));
    el.innerHTML = `<svg width="100%" height="100%">${lines}${list.map((id) => node(byId.get(id)!, spots.get(id)!)).join('')}</svg>`;
  };

  const pick = (event: Event) => {
    const id = (event.target as Element).closest<SVGGElement>('[data-id]')?.dataset.id;
    if (id) onPick(id);
  };
  el.addEventListener('click', pick);
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      pick(e);
    }
  });

  const show = (id: string, animate = true) => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    cancelAnimationFrame(frame);
    const hadFocus = el.contains(document.activeElement);
    const from = current;
    const to = layout(id, w, h);
    focus = id;
    const finish = () => {
      paint((current = to));
      if (hadFocus) el.querySelector<SVGGElement>(`[data-id="${id}"]`)?.focus();
    };
    if (!animate || !from.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 480));
      if (k === 1) return finish();
      const e = 1 - (1 - k) ** 3;
      current = new Map([...to].map(([key, s]) => {
        const f = from.get(key) ?? from.get(id) ?? s;
        return [key, { ...s, x: f.x + (s.x - f.x) * e, y: f.y + (s.y - f.y) * e }];
      }));
      paint(current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => focus && show(focus, false)).observe(el);
  return { el, show };
}
