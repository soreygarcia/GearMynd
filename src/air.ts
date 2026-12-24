/** Pneumatics: a small, simplified model of air going from the pump to a cylinder. */
import { arrow, beam, beamTo, pin, text, weights } from './draw';
import { t } from './i18n';
import type { Control, Lab, State } from './labs';
import { U, clamp, deg, joint, num, type Point } from './mech';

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

const hose = (d: string, on: boolean, cls = '') => `<path class="hose-edge" d="${d}"/><path class="hose ${on ? 'full' : ''} ${cls}" d="${d}"/>`;

/** A cylinder from `base` towards `tip`. Returns the drawing and where its two hoses go. */
function cylinder(base: Point, tip: Point, barrel: number, s: State) {
  const angle = Math.atan2(tip.y - base.y, tip.x - base.x);
  const length = Math.hypot(tip.x - base.x, tip.y - base.y);
  const piston = clamp(14 + s.pos * (barrel - 32), 14, barrel - 18);
  const at = (along: number, side: number): Point => ({
    x: base.x + along * Math.cos(angle) + side * Math.sin(angle),
    y: base.y + along * Math.sin(angle) - side * Math.cos(angle),
  });
  const svg = `<g transform="translate(${base.x} ${base.y}) rotate(${deg(angle)})">` +
    `<rect class="barrel" x="0" y="-19" width="${barrel}" height="38" rx="6"/>` +
    `<rect class="air ${s.valve > 0 ? 'full' : ''}" x="4" y="-15" width="${piston - 4}" height="30" rx="3"/>` +
    `<rect class="air ${s.valve < 0 ? 'full' : ''}" x="${piston + 8}" y="-15" width="${Math.max(0, barrel - piston - 12)}" height="30" rx="3"/>` +
    `<rect class="piston" x="${piston}" y="-16" width="8" height="32" rx="2"/><rect class="piston" x="${piston + 6}" y="-4" width="${Math.max(6, length - piston - 6)}" height="8" rx="3"/>` +
    `<rect class="nozzle" x="8" y="-30" width="9" height="12"/><rect class="nozzle" x="${barrel - 17}" y="-30" width="9" height="12"/></g>`;
  return { svg: svg + pin(base) + pin(tip, 'free'), low: at(12.5, 30), high: at(barrel - 12.5, 30) };
}

function draw(kind: Kind, s: State): string {
  const squeeze = s.press * 34;
  const hasAir = s.air > 0.05;
  let load = '';
  let base: Point = { x: 520, y: 335 };
  let tip: Point = { x: 520, y: 200 - s.pos * 82 };
  let barrel = 115;

  if (kind === 'arm') {
    const pivot = { x: 440, y: 250 };
    base = { x: 520, y: 350 };
    tip = joint(pivot, 2 * U, base, 100 + s.pos * 66, -1);
    barrel = 80;
    const a = Math.atan2(tip.y - pivot.y, tip.x - pivot.x);
    const end = { x: pivot.x + 4 * U * Math.cos(a), y: pivot.y + 4 * U * Math.sin(a) };
    load = beam(440, 250, 4, Math.PI / 2) + `<path class="rope" d="M${end.x} ${end.y}v26"/>` + weights(end.x, end.y + 62, 2, 'load') + beamTo(pivot, end, 5, 'out') + pin(pivot, 'free') + pin(end, 'free');
  } else if (kind === 'claw') {
    const open = s.pos * 55 - 12;
    const phi = ((27 - s.pos * 55) * Math.PI) / 180;
    base = { x: 520, y: 366 };
    tip = { x: 520, y: 200 + 60 * Math.tan(phi) };
    barrel = 94;
    const jaw = (side: 1 | -1) => {
      const p = { x: 520 + side * 60, y: 200 };
      return `<path class="bar out" d="M${p.x} ${p.y}L${tip.x} ${tip.y}"/>` + beam(p.x, p.y, 3, -Math.PI / 2 + (side * open * Math.PI) / 180, 'out') + pin(p, 'free');
    };
    load = `<circle class="ball" cx="520" cy="118" r="24"/>` + jaw(1) + jaw(-1);
  } else {
    load = weights(tip.x, tip.y - 14, 2, 'load');
  }

  const cyl = cylinder(base, tip, barrel, s);
  const curve = (from: Point, to: Point, dx = 60) => `M${from.x} ${from.y}C${from.x + dx} ${from.y} ${to.x - dx} ${to.y} ${to.x} ${to.y}`;
  const out: Point = { x: 118, y: 262 };
  let pipes: string;
  let middle = '';
  if (kind === 'direct') {
    pipes = hose(curve(out, s.valve > 0 ? cyl.low : cyl.high, 130), hasAir || s.press > 0) +
      text(cyl.low.x - 8, cyl.low.y + 26, t('A: pushes', 'A: empuja'), '', 'end') + text(cyl.high.x - 8, cyl.high.y - 14, t('B: pulls', 'B: jala'), '', 'end');
  } else {
    const v = { x: 330, y: 215 };
    pipes = (s.tank ? hose(`M118 262C140 262 140 330 160 330`, hasAir) + hose(`M262 330C300 330 262 215 ${v.x - 30} 215`, hasAir) : hose(curve(out, { x: v.x - 30, y: v.y }), hasAir)) +
      hose(curve({ x: v.x + 28, y: v.y + 28 }, cyl.low, 40), s.valve > 0) + hose(curve({ x: v.x + 28, y: v.y - 28 }, cyl.high, 40), s.valve < 0);
    if (s.tank) {
      const level = (s.air / capacity(s)) * 92;
      middle += `<rect class="barrel" x="160" y="306" width="102" height="48" rx="20"/><rect class="air full" x="165" y="311" width="${level}" height="38" rx="${Math.min(16, level / 2)}"/>` + text(211, 378, t('Tank', 'Tanque'));
    }
    // The lever leans toward the hose that gets the air.
    const lean = s.valve * 32;
    middle += `<rect class="nozzle" x="${v.x - 40}" y="${v.y - 5}" width="14" height="10"/><rect class="nozzle" x="${v.x + 22}" y="${v.y - 33}" width="14" height="10"/><rect class="nozzle" x="${v.x + 22}" y="${v.y + 23}" width="14" height="10"/>` +
      `<rect class="solid" x="${v.x - 28}" y="${v.y - 42}" width="54" height="84" rx="8"/><g transform="translate(${v.x} ${v.y})"><path class="lever-arm" d="M0 0L0 ${lean}"/><circle class="knob" cy="${lean}" r="11"/></g>` +
      text(v.x - 2, v.y - 56, t('Switch', 'Llave')) + (s.valve ? '' : text(v.x - 2, v.y + 66, t('Closed', 'Cerrada')));
  }
  const spring = Array.from({ length: 7 }, (_, i) => `L${i % 2 ? 58 : 102} ${160 + squeeze + ((52 - squeeze) * (i + 1)) / 8}`).join('');
  const pumpSvg = `<rect class="piston" x="74" y="${148 + squeeze}" width="12" height="80"/><path class="spring" d="M80 ${156 + squeeze}${spring}L80 212"/><rect class="in-body solid" x="46" y="${132 + squeeze}" width="68" height="20" rx="8"/>` +
    `<rect class="barrel" x="56" y="212" width="48" height="84" rx="8"/><rect class="air ${s.press ? 'full' : ''}" x="60" y="${216 + squeeze}" width="40" height="${76 - squeeze}" rx="4"/><rect class="nozzle" x="102" y="257" width="16" height="10"/>` +
    arrow(80, 84, 80, 118, 'in') + text(80, 72, t('Press', 'Presiona'), 'in') + text(80, 320, t('Pump', 'Bomba'));
  return pipes + load + cyl.svg + middle + pumpSvg;
}

function airLab(kind: Kind, tank = 0): Lab {
  return {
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
    draw: (s) => draw(kind, s),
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
