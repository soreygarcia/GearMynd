/** Pneumatics: a small, simplified model of air going from the pump to a cylinder. */
import { cylinder, gauge, hose, place, pump, tank, tee, valve } from './airparts';
import { t } from './i18n';
import type { Control, Lab, State } from './labs';
import { U, clamp, joint, num, type Point } from './mech';
import { at, bar, beam, beamTo, box, label, part, pin, tube, weights, type Part } from './parts';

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

export function addAir(s: State): void {
  s.press = 1;
  s.air = Math.min(capacity(s), s.air + 1);
}

type Kind = 'direct' | 'valve' | 'arm' | 'claw';

const to = (x: number, y: number): Point => ({ x, y });

function draw(kind: Kind, s: State): Part[] {
  const hasAir = s.air > 0.05;
  let load: Part[];
  let base = to(520, 335);
  let tip = to(520, 200 - s.pos * 72);
  let barrel = 115;

  if (kind === 'arm') {
    const pivot = to(440, 250);
    base = to(520, 350);
    tip = joint(pivot, 2 * U, base, 100 + s.pos * 66, -1);
    barrel = 84;
    const a = Math.atan2(tip.y - pivot.y, tip.x - pivot.x);
    const end = to(pivot.x + 4 * U * Math.cos(a), pivot.y + 4 * U * Math.sin(a));
    load = [beam(440, 250, -2, 4, Math.PI / 2), beam(440, 370, -1, 3), pin(to(440, 370), -1.5), beamTo(pivot, end, -1, 5, 'out'), pin(pivot, -1.5, true),
      tube([place(end, -1), at(end.x, end.y + 34, -1)], 'dark', 0.05), box(end.x, end.y + 50, -1, [1.1, 0.8, 0.9], 'green')];
  } else if (kind === 'claw') {
    const open = ((s.pos * 55 - 12) * Math.PI) / 180;
    const phi = ((27 - s.pos * 55) * Math.PI) / 180;
    base = to(520, 366);
    tip = to(520, 200 + 60 * Math.tan(phi));
    barrel = 98;
    load = [part('ball', at(520, 118, -1), { scale: [1.2, 1.2, 1.2], tone: 'green' }), beam(440, 200, -2, 5)];
    for (const side of [1, -1]) {
      const p = to(520 + side * 60, 200);
      load.push(bar(p, tip, -1, 'out', 0.18), beam(p.x, p.y, -1, 3, -Math.PI / 2 + side * open, 'out'), pin(p, -1.5, true));
    }
  } else {
    load = [...weights(tip.x, tip.y - 20, 0, 2, 'out'), beam(480, 335, -1, 3)];
  }

  const cyl = cylinder(base, tip, barrel, { pos: s.pos, fill: s.valve });
  const hand = pump(to(70, 330), s.press, s.press > 0);
  const parts = [...load, ...cyl.parts, pin(base, -0.5, true), pin(tip, -0.5, true), ...hand.parts,
    label(70, 378, 0, t('Pump', 'Bomba')), label(70, 118, 0, t('Push', 'Empuja'), 'in')];
  if (kind === 'direct') {
    parts.push(hose(hand.out, to(40, 20), s.valve > 0 ? cyl.low : cyl.high, to(-40, 0), hasAir || s.press > 0), label(cyl.low.x - 10, cyl.low.y + 28, 0, 'A'), label(cyl.high.x - 10, cyl.high.y - 26, 0, 'B'));
    return parts;
  }
  const v = valve(to(345, 175), s.valve);
  parts.push(...v.parts, label(345, 112, 0, s.valve ? t('Switch', 'Llave') : t('Switch: closed', 'Llave: cerrada')),
    hose(v.right, to(0, 24), cyl.low, to(-26, 0), s.valve > 0, 0.3), hose(v.left, to(0, 22), cyl.high, to(-26, 0), s.valve < 0, 1.6));
  if (s.tank) {
    const level = s.air / capacity(s);
    const store = tank(to(205, 345), level);
    const dial = gauge(to(215, 210), level);
    const split = to(300, 300);
    parts.push(...store.parts, ...dial.parts, ...tee(split), label(205, 388, 0, t('Tank', 'Tanque')), label(215, 156, 0, t('Gauge', 'Medidor')),
      hose(hand.out, to(14, 0), store.a, to(-8, 0), hasAir, 0.2), hose(store.b, to(12, 0), to(314, 300), to(10, 6), hasAir, 0.4),
      hose(to(286, 300), to(-14, 0), dial.nozzle, to(0, 16), hasAir, 0.2), hose(to(300, 284), to(2, -16), v.middle, to(0, 22), hasAir, 0.2));
  } else parts.push(hose(hand.out, to(60, 0), v.middle, to(0, 50), hasAir, 0.2));
  return parts;
}

function airLab(kind: Kind, tank = 0): Lab {
  return {
    view: { yaw: 0.28, pitch: 0.22 },
    state: { air: 0, pos: 0, valve: kind === 'direct' ? 1 : 0, press: 0, tank },
    controls(): Control[] {
      const pumpButton: Control = { type: 'button', label: t('Push the pump', 'Empujar la bomba'), act: addAir };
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

const sizes = [
  { barrel: 78, r: 0.4, stroke: 34, cost: 1, load: 1 },
  { barrel: 150, r: 0.4, stroke: 104, cost: 3, load: 1 },
  { barrel: 130, r: 0.85, stroke: 84, cost: 6, load: 4 },
];
/** The same pump and three cylinders. Air and force are only roughly to scale. */
const airSizes: Lab = {
  state: { size: 0, pos: 0, press: 0, target: 0 },
  controls: () => [
    { type: 'button', label: t('Push the pump', 'Empujar la bomba'), act: (s) => { s.press = 1; s.target = s.target >= 1 ? 0 : Math.min(1, s.target + 1 / sizes[s.size].cost); } },
    { type: 'seg', key: 'size', label: t('Cylinder', 'Cilindro'), options: [[0, t('Small', 'Pequeño')], [1, t('Long', 'Largo')], [2, t('Thick', 'Grueso')]] },
  ],
  view: { yaw: 0.28, pitch: 0.22 },
  step(s, dt) {
    s.press = Math.max(0, s.press - dt * 4);
    s.pos += (s.target - s.pos) * Math.min(1, dt * 6);
  },
  parts(s) {
    const hand = pump(to(120, 330), s.press, s.press > 0);
    const spots = [270, 390, 520];
    return [...hand.parts, label(120, 118, 0, t('Push', 'Empuja'), 'in'), beam(230, 335, -1, 9), ...sizes.flatMap((size, i) => {
      const on = i === s.size;
      const pos = on ? s.pos : 0;
      const base = to(spots[i], 335);
      const tip = to(spots[i], 335 - size.barrel - 22 - pos * size.stroke);
      const c = cylinder(base, tip, size.barrel, { pos, fill: on ? 1 : 0 }, size.r);
      return [...c.parts, pin(base, -0.5), ...weights(tip.x, tip.y - 20, 0, size.load, on ? 'out' : 'base'), ...(on ? [hose(hand.out, to(30, 40), c.low, to(-20, 30), true, 1.8)] : [])];
    })];
  },
  facts: (s) => [
    [t('Pumps needed', 'Bombeos necesarios'), t(`about ${sizes[s.size].cost}`, `unos ${sizes[s.size].cost}`)],
    [t('Good for', 'Sirve para'), [t('Small quick moves', 'Movimientos cortos y rápidos'), t('Reaching far', 'Llegar lejos'), t('Lifting heavy things', 'Levantar cosas pesadas')][s.size]],
  ],
  say: (s) => s.target >= 1
    ? t('All the way out. Push again to start over.', 'Salió del todo. Empuja otra vez para volver a empezar.')
    : [t('It fills quickly, but moves and lifts only a little.', 'Se llena rápido, pero se mueve y levanta poquito.'), t('It reaches far, but it is not stronger than the small one.', 'Llega lejos, pero no es más fuerte que el pequeño.'), t('The air pushes on a bigger disc: much stronger, but it needs more air.', 'El aire empuja un disco más grande: mucho más fuerte, pero necesita más aire.')][s.size],
};

export const airLabs = { airDirect: airLab('direct'), airValve: airLab('valve'), airTank: airLab('valve', 1), airArm: airLab('arm', 1), airClaw: airLab('claw', 1), airSizes };
