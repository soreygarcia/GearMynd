/** Pneumatics: a small, simplified model of air going from the pump to a cylinder. */
import { t } from './i18n';
import type { Control, Lab, State } from './labs';
import { U, clamp, joint, num, type Point } from './mech';
import { at, bar, beam, beamTo, box, label, part, pin, tube, weights, type Part, type Tone } from './parts';

/** Pump strokes needed to move the cylinder all the way. */
export const STROKE = 3;
const FLOW = 1.6;

export const capacity = (s: State) => (s.tank ? STROKE * 4 : STROKE);

/** Moves air from the pump side into the cylinder. `s.valve`: 1 pushes out, -1 pulls in, 0 is closed. */
export function flow(s: State, dt: number): void {
  s.press = Math.max(0, s.press - dt * 4);
  const room = s.valve > 0 ? 1 - s.pos : s.valve < 0 ? s.pos : 0;
  const used = Math.min(s.air, room * STROKE, FLOW * dt);
  s.air -= used;
  s.pos = clamp(s.pos + (s.valve * used) / STROKE, 0, 1);
}

export function pump(s: State): void {
  s.press = 1;
  s.air = Math.min(capacity(s), s.air + 1);
}

type Kind = 'direct' | 'valve' | 'arm' | 'claw';

const place = (p: Point, z = 0) => at(p.x, p.y, z);

/** A cylinder from `base` towards `tip`, and where its two hoses go. */
function cylinder(base: Point, tip: Point, barrel: number, s: State) {
  const angle = Math.atan2(tip.y - base.y, tip.x - base.x);
  const length = Math.hypot(tip.x - base.x, tip.y - base.y);
  const piston = clamp(24 + s.pos * (barrel - 42), 24, barrel - 18);
  const along = (d: number, side = 0): Point => ({ x: base.x + d * Math.cos(angle) + side * Math.sin(angle), y: base.y + d * Math.sin(angle) - side * Math.cos(angle) });
  /** A round piece along the cylinder, between two distances. */
  const round = (from: number, to: number, r: number, tone: Tone) => bar(along(from), along(to), 0, tone, r);
  const parts = [
    round(16, 20, 0.52, 'base'), round(barrel - 4, barrel, 0.52, 'base'), round(piston - 3, piston + 3, 0.43, 'dark'), round(piston, length - 8, 0.12, 'dark'),
    part('beam:1', place(base)), part('beam:1', place(tip)), pin(base, -0.5, true), pin(tip, -0.5, true),
    ...(s.valve > 0 ? [round(20, piston - 3, 0.4, 'air')] : []), ...(s.valve < 0 && piston + 5 < barrel - 5 ? [round(piston + 3, barrel - 4, 0.4, 'air')] : []),
    bar(along(24, 16), along(24, 30), 0, 'base', 0.12), bar(along(barrel - 9, 16), along(barrel - 9, 30), 0, 'base', 0.12), round(18, barrel - 2, 0.48, 'clear'),
  ];
  return { parts, low: along(24, 30), high: along(barrel - 9, 30) };
}

function draw(kind: Kind, s: State): Part[] {
  const squeeze = s.press * 26;
  const hasAir = s.air > 0.05;
  let load: Part[];
  let base: Point = { x: 520, y: 335 };
  let tip: Point = { x: 520, y: 200 - s.pos * 72 };
  let barrel = 115;

  if (kind === 'arm') {
    const pivot = { x: 440, y: 250 };
    base = { x: 520, y: 350 };
    tip = joint(pivot, 2 * U, base, 100 + s.pos * 66, -1);
    barrel = 84;
    const a = Math.atan2(tip.y - pivot.y, tip.x - pivot.x);
    const end = { x: pivot.x + 4 * U * Math.cos(a), y: pivot.y + 4 * U * Math.sin(a) };
    load = [beam(440, 250, -2, 4, Math.PI / 2), beam(440, 370, -1, 3), pin({ x: 440, y: 370 }, -1.5), beamTo(pivot, end, -1, 5, 'out'), pin(pivot, -1.5, true),
      tube([place(end, -1), at(end.x, end.y + 34, -1)], 'dark', 0.05), box(end.x, end.y + 50, -1, [1.1, 0.8, 0.9], 'green')];
  } else if (kind === 'claw') {
    const open = ((s.pos * 55 - 12) * Math.PI) / 180;
    const phi = ((27 - s.pos * 55) * Math.PI) / 180;
    base = { x: 520, y: 366 };
    tip = { x: 520, y: 200 + 60 * Math.tan(phi) };
    barrel = 98;
    load = [part('ball', at(520, 118, -1), { scale: [1.2, 1.2, 1.2], tone: 'green' }), beam(440, 200, -2, 5)];
    for (const side of [1, -1]) {
      const p = { x: 520 + side * 60, y: 200 };
      load.push(bar(p, tip, -1, 'out', 0.18), beam(p.x, p.y, -1, 3, -Math.PI / 2 + side * open, 'out'), pin(p, -1.5, true));
    }
  } else {
    load = [...weights(tip.x, tip.y - 20, 0, 2, 'out'), beam(480, 335, -1, 3)];
  }

  const cyl = cylinder(base, tip, barrel, s);
  /** A hose that leaves sideways, hangs a little and arrives sideways. */
  const hose = (from: Point, to: Point, on: boolean, sag = 14) => {
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 + sag };
    return tube([place(from), at(from.x + 14, from.y), place(mid, 0.5), at(to.x - 14, to.y), place(to)], on ? 'air' : 'base', 0.1);
  };
  const out: Point = { x: 118, y: 262 };
  const parts = [...load, ...cyl.parts];
  if (kind === 'direct') {
    parts.push(hose(out, s.valve > 0 ? cyl.low : cyl.high, hasAir || s.press > 0, 40), label(cyl.low.x - 10, cyl.low.y + 28, 0, 'A'), label(cyl.high.x - 10, cyl.high.y - 26, 0, 'B'));
  } else {
    const v = { x: 330, y: 215 };
    const mouth = (x: number, y: number) => part('rod', at(x, y), { face: 'x', scale: [0.22, 0.22, 0.4], tone: 'base' });
    if (s.tank) {
      const level = s.air / capacity(s);
      const middle = { x: 211, y: 330 };
      parts.push(hose(out, { x: 152, y: 330 }, hasAir, 0), hose({ x: 270, y: 330 }, { x: v.x - 38, y: v.y }, hasAir, 0), part('rod', place(middle), { face: 'x', scale: [1.15, 1.15, 2.6], tone: 'clear' }),
        ...[-1, 1].map((side) => part('rod', at(middle.x + side * 54, 330), { face: 'x', scale: [1.2, 1.2, 0.15], tone: 'base' })), label(211, 372, 0, t('Tank', 'Tanque')));
      if (level > 0.02) parts.push(part('rod', at(middle.x - 52 + level * 52, 330), { face: 'x', scale: [0.95, 0.95, level * 2.6], tone: 'air' }));
    } else parts.push(hose(out, { x: v.x - 38, y: v.y }, hasAir, 20));
    // The lever leans toward the hose that gets the air.
    const lean = s.valve * 0.6;
    parts.push(hose({ x: v.x + 38, y: v.y + 28 }, cyl.low, s.valve > 0), hose({ x: v.x + 38, y: v.y - 28 }, cyl.high, s.valve < 0),
      box(v.x, v.y, 0, [1.4, 2.1, 1.1], 'solid'), mouth(v.x - 34, v.y), mouth(v.x + 34, v.y + 28), mouth(v.x + 34, v.y - 28),
      tube([at(v.x, v.y, 0.5), at(v.x, v.y + lean * 40, 1.6)], 'in', 0.14), part('ball', at(v.x, v.y + lean * 40, 1.6), { scale: [0.5, 0.5, 0.5], tone: 'in' }),
      label(v.x, v.y - 66, 0, s.valve ? t('Switch', 'Llave') : t('Switch: closed', 'Llave: cerrada')));
  }
  const top = 140 + squeeze;
  const gap = (212 - top - 10) / U;
  parts.push(
    part('rod', at(80, 255), { face: 'y', scale: [1.3, 1.3, 2.1], tone: 'clear' }), part('rod', at(80, 298), { face: 'y', scale: [1.4, 1.4, 0.2] }), part('rod', at(80, 212), { face: 'y', scale: [1.4, 1.4, 0.15] }),
    bar({ x: 80, y: top }, { x: 80, y: 238 + squeeze }, 0, 'dark', 0.13), part('rod', at(80, 238 + squeeze), { face: 'y', scale: [1.15, 1.15, 0.15], tone: 'dark' }),
    part('spring', at(80, (top + 212) / 2 + 2), { face: 'y', scale: [1, 1, gap] }), part('rod', at(80, top), { face: 'y', scale: [1.7, 1.7, 0.4], tone: 'in' }),
    part('rod', at(110, 262), { face: 'x', scale: [0.22, 0.22, 0.5] }), label(80, 330, 0, t('Pump', 'Bomba')), label(80, 104, 0, t('Press', 'Presiona'), 'in'),
  );
  return parts;
}

function airLab(kind: Kind, tank = 0): Lab {
  return {
    view: { yaw: 0.28, pitch: 0.22 },
    state: { air: 0, pos: 0, valve: kind === 'direct' ? 1 : 0, press: 0, tank },
    controls(): Control[] {
      const pumpButton: Control = { type: 'button', label: t('Press the pump', 'Presionar la bomba'), act: pump };
      if (kind === 'direct') {
        return [pumpButton, { type: 'seg', key: 'valve', label: t('Hose goes to', 'La manguera va a'), options: [[1, t('A (bottom)', 'A (abajo)')], [-1, t('B (top)', 'B (arriba)')]] }];
      }
      const names: [string, string] = kind === 'arm' ? [t('Up', 'Subir'), t('Down', 'Bajar')] : kind === 'claw' ? [t('Open', 'Abrir'), t('Close', 'Cerrar')] : [t('Push out', 'Empujar'), t('Pull in', 'Recoger')];
      return [pumpButton, { type: 'seg', key: 'valve', label: t('Switch', 'Llave'), options: [[1, names[0]], [0, t('Closed', 'Cerrada')], [-1, names[1]]] }];
    },
    step: flow,
    parts: (s) => draw(kind, s),
    facts: (s) => [
      [t('Air ready', 'Aire listo'), `${num(s.air, 0)} / ${capacity(s)}`],
      [t('Rod', 'Varilla'), s.pos > 0.98 ? t('All the way out', 'Afuera del todo') : s.pos < 0.02 ? t('All the way in', 'Adentro del todo') : t('Part way', 'A medio camino')],
    ],
    say(s) {
      const done = s.valve > 0 ? s.pos > 0.98 : s.valve < 0 ? s.pos < 0.02 : false;
      if (!s.valve) {
        return s.air > 0.5
          ? t('The air is waiting behind the closed switch. Now move the switch.', 'El aire espera detrás de la llave cerrada. Ahora mueve la llave.')
          : t('There is no air yet. Press the pump a few times.', 'Todavía no hay aire. Presiona la bomba unas cuantas veces.');
      }
      if (done) {
        return kind === 'direct'
          ? t('It got to the end. To bring it back, move the hose to the other nozzle and pump again.', 'Llegó al final. Para regresarla, cambia la manguera a la otra boquilla y bombea otra vez.')
          : t('It got to the end. Move the switch to the other side to bring it back.', 'Llegó al final. Mueve la llave al otro lado para regresarla.');
      }
      return s.air > 0.05
        ? t('Air is filling one side of the cylinder and pushing the disc inside.', 'El aire llena un lado del cilindro y empuja el disco que hay dentro.')
        : t('The air ran out half way. Press the pump again.', 'El aire se acabó a medio camino. Presiona la bomba otra vez.');
    },
  };
}

export const airLabs = { airDirect: airLab('direct'), airValve: airLab('valve'), airTank: airLab('valve', 1), airArm: airLab('arm', 1), airClaw: airLab('claw', 1) };
