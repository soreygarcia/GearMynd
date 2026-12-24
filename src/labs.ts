/** The moving drawings. Blue = what you move; orange = what comes out. */
import { airLabs } from './air';
import { bentAxle, cylinder, pushRod } from './airparts';
import { t } from './i18n';
import { at, axle as axlePart, bar, beam, beamTo, box, gear, label, measure, part, pin, tube, turnArrow, weights, type Part, type Tone } from './parts';
import type { View } from './stage';
import {
  TAU, U, clamp, fitsHoles, gearDistance, gearRadius, joint, leverEffort, meshAngle, num, rackPerTurn,
  sliderPosition, speedRatio, type Point,
} from './mech';

export type State = Record<string, number>;

export type Control =
  | { type: 'seg'; key: string; label: string; options: [number, string][] }
  | { type: 'range'; key: string; label: string; min: number; max: number }
  | { type: 'button'; label: string; act(s: State): void };

export interface Lab {
  state: State;
  /** A function, so its labels follow the current language. */
  controls(): Control[];
  /** Advances the motion. Without it, the drawing never moves on its own. */
  step?(s: State, dt: number): void;
  /** Center of the part you can drag around. Turning it changes `s.a`. */
  pivot?(s: State): Point;
  /** Turning limit (radians) for mechanisms that can't go all the way around. */
  limit?(s: State): number;
  parts(s: State): Part[];
  /** Where to look from, when the usual corner isn't the best one. */
  view?: View;
  facts(s: State): [string, string][];
  say(s: State): string;
}

const SPEED = 1.1;
const spin = (s: State, dt: number) => {
  s.a += dt * SPEED;
};
/** Back and forth between -max and max. */
const pingPong = (max: (s: State) => number) => (s: State, dt: number) => {
  const limit = max(s);
  s.a += s.dir * dt * SPEED;
  if (Math.abs(s.a) >= limit) {
    s.dir = s.a > 0 ? -1 : 1;
    s.a = clamp(s.a, -limit, limit);
  }
};
const teeth = (...sizes: number[]): [number, string][] => sizes.map((n) => [n, String(n)]);
const times = (n: number) => `× ${num(n)}`;
const plural = (n: number, one: string, many: string) => `${num(n)} ${n === 1 ? one : many}`;

/* ------------------------------------------------------------------ Pieces */

const beamLab: Lab = {
  state: { n: 7 },
  controls: () => [{ type: 'range', key: 'n', label: t('Holes', 'Agujeros'), min: 2, max: 13 }],
  parts(s) {
    const x = 320 - ((s.n - 1) * U) / 2;
    return [beam(x, 200, 0, s.n), label(x, 158, 0.5, '1'), label(x + (s.n - 1) * U, 158, 0.5, String(s.n))];
  },
  facts: (s) => [[t('Holes', 'Agujeros'), num(s.n)], [t('First to last hole', 'Distancia entre extremos'), `${(s.n - 1) * 8} mm`], [t('Total length', 'Largo total'), `${s.n * 8} mm`]],
  say: (s) => t(`From first to last you count ${plural(s.n - 1, 'space', 'spaces')}: always one less than the holes. When you design, count the spaces.`, `De la primera a la última hay ${plural(s.n - 1, t('space', 'espacio'), t('spaces', 'espacios'))}, uno menos que agujeros. Lo que cuenta al diseñar son los espacios.`),
};

const pinLab: Lab = {
  state: { free: 0, a: 1.1, v: 0 },
  controls: () => [
    { type: 'seg', key: 'free', label: t('Pin', 'Pasador'), options: [[0, t('With friction', 'Con fricción')], [1, t('Frictionless', 'Sin fricción')]] },
    { type: 'button', label: t('Push the beam', 'Empujar la viga'), act: (s) => { s.v = s.free ? 5 : 3; } },
  ],
  step(s, dt) {
    if (s.free) s.v += (-9 * Math.sin(s.a) - 0.5 * s.v) * dt;
    else s.v *= Math.max(0, 1 - dt * 6);
    s.a += s.v * dt;
  },
  pivot: () => ({ x: 320, y: 120 }),
  parts(s) {
    const p = { x: 320, y: 120 };
    return [beam(160, 120, 0, 9), beam(p.x, p.y, 1, 5, Math.PI / 2 - s.a, 'in'), pin(p, 0.5, !!s.free)];
  },
  facts: (s) => [[t('The beam', 'La viga'), s.free ? t('Swings freely', 'Gira suelta') : t('Stays where you leave it', 'Se queda donde la dejas')], [t('Use it for', 'Úsalo para'), s.free ? t('Wheels and hinges', 'Ruedas y bisagras') : t('Structures', 'Estructuras')]],
  say: (s) => s.free
    ? t('Without friction the beam drops and swings until it stops, like a playground swing.', 'Sin fricción la viga cae y se balancea hasta parar, como un columpio.')
    : t('Tiny ridges on the pin grip the hole. That is why the beam does not drop by itself.', 'Las rayitas del pasador aprietan el agujero. Por eso la viga no se cae sola.'),
};

const axleSize: Lab = {
  state: { n: 5, by: 0 },
  view: { yaw: 0.12, pitch: 0.5 },
  controls: () => [
    { type: 'range', key: 'n', label: t('Axle', 'Eje'), min: 2, max: 12 },
    { type: 'seg', key: 'by', label: t('Measure with', 'Medir con'), options: [[0, t('Dots', 'Puntos')], [1, t('A beam', 'Una viga')]] },
  ],
  parts: (s) => measure(s.n, 12, !!s.by),
  facts: (s) => [[t('Its name', 'Se llama'), t(`Axle ${s.n}`, `Eje de ${s.n}`)], [t('Length', 'Largo'), `${s.n * 8} mm`]],
  say: (s) => s.by
    ? t(`No dots? Use a beam. This axle is as long as a beam with ${s.n} holes.`, `¿No tienes puntos? Usa una viga. Este eje mide lo mismo que una viga de ${s.n} agujeros.`)
    : t(`It covers ${s.n} dots, so it is a ${s.n}. Each dot is 8 mm.`, `Tapa ${s.n} puntos, así que es de ${s.n}. Cada punto son 8 mm.`),
};

const axle: Lab = {
  state: { hole: 0, a: 0 },
  controls: () => [{ type: 'seg', key: 'hole', label: t('Hole', 'Agujero'), options: [[0, t('Round', 'Redondo')], [1, t('Cross', 'En cruz')]] }],
  step: spin,
  pivot: () => ({ x: 320, y: 180 }),
  parts(s) {
    const piece = s.hole ? gear(320, 200, 0, 24, s.a, 'out') : beam(280, 200, 0, 3);
    return [piece, axlePart(320, 200, 0.4, 4, s.a, 'in'), turnArrow(320, 200, 2.4, 0.75, 1, 'in')];
  },
  facts: (s) => [[t('The axle', 'El eje'), t('Turns', 'Gira')], [t('The part', 'La pieza'), s.hole ? t('Turns with it', 'Gira con él') : t('Stays still', 'Se queda quieta')]],
  say: (s) => s.hole
    ? t('The cross locks into the cross, so the axle takes the part with it. That is how it drives gears and wheels.', 'La cruz encaja en la cruz: el eje arrastra la pieza. Así empuja a engranajes y ruedas.')
    : t('In a round hole the axle turns freely. The beam just holds it up.', 'En un agujero redondo el eje gira libre. La viga solo lo sostiene.'),
};

const bush: Lab = {
  state: { on: 0, a: 0 },
  controls: () => [{ type: 'seg', key: 'on', label: t('Bushes', 'Bujes'), options: [[0, t('No bushes', 'Sin bujes')], [1, t('With bushes', 'Con bujes')]] }],
  step: spin,
  parts(s) {
    const slide = s.on ? 0 : Math.sin(s.a * 1.3) * 1.9;
    const across = (shape: string, x: number, tone: Tone, spin = -s.a) => part(shape, [x, 0, 0], { face: 'x', spin, tone });
    const wall = (x: number) => part('beam:5', [x, -2, 0], { face: 'x', spin: Math.PI / 2 });
    return [wall(-3), wall(3), across('axle:10', 0, 'dark'), across('gear:24', slide, 'in'), ...(s.on ? [-1, 1, -4, 4].map((x) => across('bush', x, 'out')) : [])];
  },
  facts: (s) => [[t('The gear', 'El engranaje'), s.on ? t('Stays in place', 'Queda en su sitio') : t('Wanders along the axle', 'Se pasea por el eje')]],
  say: (s) => s.on
    ? t('One bush on each side and nothing moves out of place. The outer ones stop the axle from sliding out.', 'Un buje a cada lado y nada se mueve de su sitio. Los de fuera evitan que el eje se salga.')
    : t('Nothing holds the gear. Sooner or later it slips away from its partner and everything stops.', 'Nada sujeta el engranaje. Tarde o temprano se separa de su pareja y todo deja de girar.'),
};

const connector: Lab = {
  state: { on: 0 },
  controls: () => [{ type: 'seg', key: 'on', label: t('New beam', 'Viga nueva'), options: [[0, t('Apart', 'Separada')], [1, t('Joined', 'Unida')]] }],
  parts(s) {
    const gap = s.on ? 0 : 1.3;
    const hub = at(380, 200, 1);
    return [
      beam(140, 240, 0, 10),
      // The connector: two holes facing you and one facing sideways.
      beam(340, 240, 1 + gap, 2, 0, 'in'), part('beam:1', [hub[0], hub[1], 1 + gap], { face: 'x', tone: 'in' }),
      pin({ x: 340, y: 240 }, 0.5 + gap / 2), pin({ x: 380, y: 240 }, 0.5 + gap / 2),
      part('pin:2:0', [hub[0] + 0.5 + gap / 2, hub[1], 1 + gap], { face: 'x', tone: 'dark' }),
      part('beam:5', [hub[0] + 1 + gap, hub[1], 1 + gap], { face: 'x', spin: Math.PI / 2, tone: 'out' }),
    ];
  },
  facts: () => [[t('Joins', 'Une'), t('Two directions', 'Dos direcciones')], [t('Good for', 'Sirve para'), t('Going from flat to 3D', 'Pasar de plano a 3D')]],
  say: () => t('Pins only stack beams face to face. The connector turns the holes sideways, so your build stops being flat.', 'Los pasadores solo unen vigas una sobre otra. El conector gira los agujeros, y así tu construcción deja de ser plana.'),
};

const gearLab: Lab = {
  state: { n: 24, a: 0 },
  controls: () => [{ type: 'seg', key: 'n', label: t('Teeth', 'Dientes'), options: teeth(8, 16, 24, 40) }],
  step: spin,
  pivot: () => ({ x: 320, y: 165 }),
  parts(s) {
    return [beam(160, 200, 0, 9), axlePart(320, 200, 0.5, 3, s.a), gear(320, 200, 1, s.n, s.a, 'in')];
  },
  facts: (s) => [[t('Teeth', 'Dientes'), num(s.n)], [t('Radius', 'Radio'), `${num(gearRadius(s.n) * 8)} mm`]],
  say: () => t('All these teeth are the same size, so big and small gears mesh with each other.', 'Todos estos dientes tienen el mismo tamaño, por eso los engranajes grandes y pequeños encajan entre sí.'),
};

/* --------------------------------------------------------------- Mechanisms */

const gears: Lab = {
  state: { in: 8, out: 24, idler: 0, a: 0 },
  controls: () => [
    { type: 'seg', key: 'in', label: t('You turn', 'Tú mueves'), options: teeth(8, 16, 24, 40) },
    { type: 'seg', key: 'out', label: t('Output', 'Sale'), options: teeth(8, 16, 24, 40) },
    { type: 'seg', key: 'idler', label: t('In between', 'En medio'), options: [[0, t('Nothing', 'Nada')], [24, t('A 24-tooth', 'Uno de 24')]] },
  ],
  step: spin,
  pivot: (s) => ({ x: trainStart(s), y: 175 }),
  parts(s) {
    const y = 200;
    const x1 = trainStart(s);
    const x2 = x1 + trainLength(s) * U;
    const one = (x: number, n: number, a: number, tone: Tone) => [axlePart(x, y, 0.5, 3, a), gear(x, y, 1, n, a, tone)];
    const out = [beam(x1 - U, y, 0, Math.ceil(trainLength(s)) + 3), ...one(x1, s.in, s.a, 'in'),
      turnArrow(x1, y, 1.4, gearRadius(s.in) + 0.5, 1, 'in'), turnArrow(x2, y, 1.4, gearRadius(s.out) + 0.5, s.idler ? 1 : -1, 'out')];
    if (!s.idler) return [...out, ...one(x2, s.out, meshAngle(s.a, s.in, s.out), 'out')];
    const mid = meshAngle(s.a, s.in, s.idler);
    return [...out, ...one(x1 + gearDistance(s.in, s.idler) * U, s.idler, mid, 'base'), ...one(x2, s.out, meshAngle(mid, s.idler, s.out), 'out')];
  },
  facts(s) {
    const ratio = speedRatio(s.in, s.out);
    return [[t('Speed', 'Velocidad'), times(ratio)], [t('Force', 'Fuerza'), times(1 / ratio)], [t('Direction', 'Sentido'), s.idler ? t('Same', 'El mismo') : t('Opposite', 'Al revés')]];
  },
  say(s) {
    const ratio = speedRatio(s.in, s.out);
    const main = ratio > 1 ? t('It comes out faster, but with less force.', 'Sale más rápido, pero con menos fuerza.') : ratio < 1 ? t('It comes out slower, but with more force.', 'Sale más lento, pero con más fuerza.') : t('It comes out at the same speed and force.', 'Sale igual de rápido y con la misma fuerza.');
    const gaps = s.idler ? [gearDistance(s.in, s.idler), gearDistance(s.idler, s.out)] : [gearDistance(s.in, s.out)];
    const fit = gaps.every(fitsHoles)
      ? t(` The axles fit in a straight beam, ${gaps.map((g) => num(g)).join(' and ')} spaces apart.`, ` Los ejes caben en una viga recta, a ${gaps.map((g) => num(g)).join(' y ')} espacios.`)
      : t(` Careful: ${gaps.map((g) => num(g)).join(' and ')} spaces does not land on the holes of a straight beam.`, ` Ojo: ${gaps.map((g) => num(g)).join(' y ')} espacios no cae en los agujeros de una viga recta.`);
    return `${main}${s.idler ? t(' The one in between changes the direction, not the speed.', ' El de en medio cambia el sentido, pero no la velocidad.') : ''}${fit}`;
  },
};
const trainLength = (s: State) => (s.idler ? gearDistance(s.in, s.idler) + gearDistance(s.idler, s.out) : gearDistance(s.in, s.out));
/** Centers the train, counting the radius at both ends. */
const trainStart = (s: State) => 320 - ((trainLength(s) + gearRadius(s.out) - gearRadius(s.in)) * U) / 2;

const triangle: Lab = {
  state: { shape: 0, push: 5 },
  controls: () => [
    { type: 'seg', key: 'shape', label: t('Shape', 'Forma'), options: [[0, t('Rectangle', 'Rectángulo')], [1, t('With diagonal', 'Con diagonal')], [2, t('Triangle', 'Triángulo')]] },
    { type: 'range', key: 'push', label: t('Push', 'Empuja'), min: 0, max: 10 },
  ],
  parts(s) {
    const tilt = s.shape === 0 ? s.push * 0.075 : 0;
    const A = { x: 240, y: 260 };
    const B = { x: 400, y: 260 };
    const D = { x: A.x + 120 * Math.sin(tilt), y: A.y - 120 * Math.cos(tilt) };
    const C = { x: D.x + 160, y: D.y };
    const out = [beamTo(A, B, 0, 5), beamTo(A, D, 1, 4)];
    if (s.shape !== 2) out.push(beamTo(D, C, 0, 5), beamTo(B, C, 1, 4), pin(C, 0.5));
    if (s.shape) out.push(beamTo(D, B, 2, 6, 'out'));
    out.push(pin(A, 0.5), ...[B, D].map((p) => (s.shape ? pin(p, 1, false, 3) : pin(p, 0.5))));
    if (s.push) out.push(tube([at(D.x - 70 - s.push * 6, D.y, 0.5), at(D.x - 48, D.y, 0.5)], 'in', 0.09), part('cone', at(D.x - 40, D.y, 0.5), { face: 'x', scale: [0.45, 0.45, 0.45], tone: 'in' }));
    return out;
  },
  facts: (s) => [[t('Beams', 'Vigas'), s.shape === 0 ? t('4, 5, 4 and 5', '4, 5, 4 y 5') : s.shape === 1 ? t('The diagonal has 6', 'La diagonal es de 6') : t('4, 5 and 6', '4, 5 y 6')], [t('Bends out of shape', 'Se deforma'), s.shape === 0 ? t('Yes', 'Sí') : 'No']],
  say: (s) => s.shape === 0
    ? t('The corners are hinges: push, and the rectangle leans over even though no beam bends.', 'Las esquinas son bisagras: al empujar, el rectángulo se acuesta aunque las vigas no se doblen.')
    : `${s.shape === 1 ? t('The diagonal splits the rectangle into two triangles.', 'La diagonal parte el rectángulo en dos triángulos.') : t('Three fixed sides can only make one triangle.', 'Tres lados fijos solo pueden formar un triángulo.')} ${t('To move it you would have to break a beam. Counting spaces, 3, 4 and 5 make an exact square corner.', 'Para moverlo tendrías que romper una viga. Contando espacios, 3, 4 y 5 dan una esquina recta exacta.')}`,
};

const LOAD = 4;
const lever: Lab = {
  state: { pivot: 3, push: 1, tilt: 0 },
  controls: () => [
    { type: 'range', key: 'pivot', label: t('Pivot point', 'Punto de apoyo'), min: 1, max: 9 },
    { type: 'range', key: 'push', label: t('Your force (blocks)', 'Tu fuerza (bloques)'), min: 1, max: 12 },
  ],
  step(s, dt) {
    const moment = s.push * (10 - s.pivot) - LOAD * s.pivot;
    s.tilt += (Math.sign(moment) * 0.13 - s.tilt) * Math.min(1, dt * 5);
  },
  parts(s) {
    const P = { x: 120 + s.pivot * U, y: 220 };
    const on = (x: number, y: number) => ({ x: P.x + (x - P.x) * Math.cos(s.tilt) - (y - P.y) * Math.sin(s.tilt), y: P.y + (x - P.x) * Math.sin(s.tilt) + (y - P.y) * Math.cos(s.tilt) });
    const start = on(120, 220);
    const load = on(120, 200);
    const push = on(520, 200);
    return [beam(start.x, start.y, 0, 11, s.tilt), beam(P.x, P.y, -1, 4, Math.PI / 2), beam(P.x - 80, P.y + 120, -2, 5), pin({ x: P.x, y: P.y + 120 }, -1.5), pin(P, -0.5, true),
      ...weights(load.x, load.y, 0, LOAD, 'out', -s.tilt), ...weights(push.x, push.y, 0, s.push, 'in', -s.tilt)];
  },
  facts: (s) => [[t('Load', 'Carga'), t(`${LOAD} blocks`, `${LOAD} bloques`)], [t('To balance it', 'Para equilibrar'), plural(leverEffort(LOAD, s.pivot, 10 - s.pivot), t('block', 'bloque'), t('blocks', 'bloques'))]],
  say(s) {
    const moment = s.push * (10 - s.pivot) - LOAD * s.pivot;
    const result = moment > 0 ? t('Your side goes down and the load goes up.', 'Tu lado baja y la carga sube.') : moment < 0 ? t('The load wins. Move the pivot closer to it, or push harder.', 'La carga gana. Acerca el apoyo a ella o pon más fuerza.') : t('Perfect balance.', 'Equilibrio perfecto.');
    return t(`${result} Multiply force by distance: ${LOAD} × ${s.pivot} against ${s.push} × ${10 - s.pivot}.`, `${result} Se multiplica fuerza por distancia: ${LOAD} × ${s.pivot} contra ${s.push} × ${10 - s.pivot}.`);
  },
};

const corner: Lab = {
  state: { in: 12, out: 20, a: 0 },
  controls: () => [
    { type: 'seg', key: 'in', label: t('You turn', 'Tú mueves'), options: teeth(12, 20) },
    { type: 'seg', key: 'out', label: t('Output', 'Sale'), options: teeth(12, 20) },
  ],
  step: spin,
  parts(s) {
    const ra = gearRadius(s.in);
    const rb = gearRadius(s.out);
    // Both gears point at the same corner: that is what makes their teeth meet.
    return [
      part(`bevel:${s.in}`, [-rb, 0, 0], { face: 'x', spin: -s.a, tone: 'in' }), part('axle:4', [-rb - 1.4, 0, 0], { face: 'x', spin: -s.a }),
      part(`bevel:${s.out}`, [0, -ra, 0], { face: 'y', spin: (s.a * s.in) / s.out + Math.PI / s.out, tone: 'out' }), part('axle:4', [0, -ra - 1.4, 0], { face: 'y', spin: (s.a * s.in) / s.out }),
      part('beam:3', [-rb - 1.6, -1, 0], { face: 'x', spin: Math.PI / 2 }), part('beam:3', [-1, -ra - 1.6, 0], { face: 'y' }),
    ];
  },
  facts: (s) => [[t('The rotation', 'El giro'), t('Goes around the corner', 'Dobla la esquina')], [t('Speed', 'Velocidad'), times(speedRatio(s.in, s.out))], [t('Force', 'Fuerza'), times(speedRatio(s.out, s.in))]],
  say: (s) => `${t('The lying axle turns the standing one.', 'El eje acostado mueve al eje de pie.')} ${s.in === s.out ? t('With two equal gears, the speed stays the same.', 'Con dos iguales, la velocidad no cambia.') : t('And with different sizes, the speed changes too.', 'Y si los tamaños son distintos, también cambia la velocidad.')}`,
};

const wormLab: Lab = {
  state: { out: 24, who: 0, a: 0, t: 0 },
  controls: () => [
    { type: 'seg', key: 'out', label: t('Gear', 'Engranaje'), options: teeth(8, 24, 40) },
    { type: 'seg', key: 'who', label: t('Push', 'Empuja'), options: [[0, t('The worm', 'El tornillo')], [1, t('The gear', 'El engranaje')]] },
  ],
  step(s, dt) {
    if (!s.who) s.a += dt * 5;
    s.t += dt;
  },
  parts(s) {
    const jam = s.who ? Math.sin(s.t * 22) * 0.012 : 0;
    const wy = 120;
    const gy = wy + 20 + gearRadius(s.out) * U;
    const a = s.a / s.out + jam;
    return [part('worm', at(320, wy, 0), { face: 'x', spin: -s.a, tone: s.who ? 'out' : 'in' }), part('axle:6', at(320, wy, 0), { face: 'x', spin: -s.a }),
      gear(320, gy, 0, s.out, a, s.who ? 'in' : 'out'), axlePart(320, gy, -0.5, 3, a), beam(320, gy, -1, 3, Math.PI / 2),
      turnArrow(320, gy, 0.5, gearRadius(s.out) + 0.5, 1, s.who ? 'in' : 'out')].slice(0, s.who ? 6 : 5);
  },
  facts: (s) => s.who
    ? [[t('The worm', 'El tornillo'), t('Does not move', 'No se mueve')], [t('Works as', 'Funciona como'), t('A brake', 'Freno')]]
    : [[t('Speed', 'Velocidad'), t(`${s.out} times slower`, `${s.out} veces más lento`)], [t('Force', 'Fuerza'), t('Much, much more', 'Muchísima más')]],
  say: (s) => s.who
    ? t('You can not turn the worm from the gear. That is why a load does not drop when you let go of the crank.', 'Desde el engranaje no puedes mover el tornillo. Por eso una carga no se cae al soltar la manivela.')
    : t(`Each turn of the worm moves just one tooth: it takes ${s.out} turns to turn the gear once.`, `Cada vuelta del tornillo avanza un solo diente: necesitas ${s.out} vueltas para que el engranaje dé una.`),
};

const rackLab: Lab = {
  state: { n: 16, a: 0, dir: 1 },
  controls: () => [{ type: 'seg', key: 'n', label: t('Pinion teeth', 'Dientes del piñón'), options: teeth(8, 16, 24) }],
  limit: (s) => 100 / (gearRadius(s.n) * U),
  step: (s, dt) => rackStep(s, dt),
  pivot: (s) => ({ x: 320, y: 240 - gearRadius(s.n) * U }),
  parts(s) {
    const r = gearRadius(s.n) * U;
    // The bottom of the pinion moves opposite to its top, so the rack goes the other way.
    return [part('rack:18', [(-s.a * r) / U, at(0, 240)[1], 0], { tone: 'out' }), box(320, 278, 0, [13, 0.2, 1.6]), gear(320, 240 - r, 0, s.n, s.a, 'in'), axlePart(320, 240 - r, -0.4, 3, s.a), beam(320, 240 - r, -1.1, 3, -Math.PI / 2)];
  },
  facts: (s) => [[t('One turn', 'Una vuelta'), t(`moves ${num(rackPerTurn(s.n) * 8, 0)} mm`, `mueve ${num(rackPerTurn(s.n) * 8, 0)} mm`)], [t('That is', 'Son'), t(`${num(rackPerTurn(s.n), 1)} spaces`, `${num(rackPerTurn(s.n), 1)} espacios`)]],
  say: () => t('A big pinion moves the rack farther on each turn. A small one pushes with more force and precision.', 'Un piñón grande la mueve más lejos en cada vuelta. Uno pequeño empuja con más fuerza y más precisión.'),
};
const rackStep = pingPong((s) => 100 / (gearRadius(s.n) * U));

const crank: Lab = {
  state: { r: 2, a: 0.6 },
  controls: () => [{ type: 'seg', key: 'r', label: t('Crank', 'Manivela'), options: [[1, t('1 space', '1 espacio')], [2, t('2 spaces', '2 espacios')]] }],
  step: spin,
  pivot: () => ({ x: 190, y: 180 }),
  parts(s) {
    const O = { x: 190, y: 200 };
    const tip = { x: O.x + s.r * U * Math.cos(s.a), y: O.y + s.r * U * Math.sin(s.a) };
    const S = { x: O.x + sliderPosition(s.a, s.r, 6) * U, y: O.y };
    const track = O.x + 6 * U;
    return [beam(O.x - U, O.y, -1, 11), beamTo(O, tip, 0, s.r + 1, 'in'), beamTo(tip, S, 1, 7), pin(O, -0.5), pin(tip, 0.5, true), pin(S, 0.5, true),
      box(S.x, S.y, 0, [1.6, 1, 0.9], 'out'), box(track, S.y - 28, 0, [6, 0.3, 0.9]), box(track, S.y + 28, 0, [6, 0.3, 0.9])];
  },
  facts: (s) => [[t('Crank', 'Manivela'), plural(s.r, t('space', 'espacio'), t('spaces', 'espacios'))], [t('Travel', 'Recorrido'), t(`${s.r * 2} spaces`, `${s.r * 2} espacios`)]],
  say: () => t('You go around and the orange part goes back and forth. It always travels twice the length of the crank.', 'Tú das vueltas y la pieza naranja va y viene. Siempre recorre el doble del largo de la manivela.'),
};

/* ------------------------------------------------------------------- Builds */

const bridge: Lab = {
  state: { tri: 1, load: 4 },
  controls: () => [
    { type: 'seg', key: 'tri', label: t('Structure', 'Estructura'), options: [[0, t('No triangles', 'Sin triángulos')], [1, t('With triangles', 'Con triángulos')]] },
    { type: 'range', key: 'load', label: t('Weight', 'Peso'), min: 0, max: 8 },
  ],
  parts(s) {
    const sag = s.tri ? 0 : s.load * 5;
    const spot = (i: number, top: boolean): Point => ({ x: 80 + i * 120, y: (top ? 120 : 240) + sag * [0, 0.72, 1, 0.72, 0][i] });
    const out: Part[] = [box(60, 300, 0, [2.6, 2.4, 5]), box(580, 300, 0, [2.6, 2.4, 5])];
    for (const z of [-1.6, 1.6]) for (let i = 0; i < 4; i++) {
      out.push(bar(spot(i, false), spot(i + 1, false), z, 'base'));
      if (s.tri) out.push(i < 2 ? bar(spot(i, false), spot(i + 1, true), z, 'out') : bar(spot(i, true), spot(i + 1, false), z, 'out'));
      if (!s.tri || (i > 0 && i < 3)) out.push(bar(spot(i, true), spot(i + 1, true), z, 'base'));
      if (i > 0 || !s.tri) out.push(bar(spot(i, true), spot(i, false), z, 'base'));
      if (!s.tri && i === 3) out.push(bar(spot(4, true), spot(4, false), z, 'base'));
    }
    for (let i = 0; i < 4; i++) {
      const a = spot(i, false);
      const b = spot(i + 1, false);
      out.push(box((a.x + b.x) / 2, (a.y + b.y) / 2, 0, [Math.hypot(b.x - a.x, b.y - a.y) / U, 0.15, 3.1], 'solid', -Math.atan2(b.y - a.y, b.x - a.x)));
    }
    const mid = spot(2, false);
    return [...out, ...weights(mid.x, mid.y - 4, 0, s.load, 'in')];
  },
  facts: (s) => [[t('Weight', 'Peso'), plural(s.load, t('block', 'bloque'), t('blocks', 'bloques'))], [t('The bridge', 'El puente'), s.tri || !s.load ? t('Holds', 'Aguanta') : t('Sags', 'Se hunde')]],
  say: (s) => s.tri ? t('Each diagonal carries weight out toward the ends.', 'Cada diagonal reparte el peso hacia los extremos.') : t('There are only rectangles, and rectangles lean over.', 'Solo hay rectángulos, y los rectángulos se acuestan.'),
};

const fan: Lab = {
  state: { in: 40, a: 0 },
  controls: () => [{ type: 'seg', key: 'in', label: t('Crank gear', 'Engranaje de la manivela'), options: teeth(8, 24, 40) }],
  step: (s, dt) => { s.a += dt * 0.9; },
  pivot: (s) => ({ x: 380 - gearDistance(s.in, 8) * U, y: 180 }),
  parts(s) {
    const x = 380 - gearDistance(s.in, 8) * U;
    const b = meshAngle(s.a, s.in, 8);
    const arm = Math.max(2, Math.ceil(gearRadius(s.in)));
    const handle = { x: x + arm * U * Math.cos(s.a), y: 180 + arm * U * Math.sin(s.a) };
    return [beam(220, 180, 0, 5), beam(380, 180, -1, 6, Math.PI / 2), box(340, 392, -0.5, [7, 0.25, 4]), gear(x, 180, 1, s.in, s.a, 'in'), axlePart(x, 180, 0.8, 4, s.a), gear(380, 180, 1, 8, b, 'out'), axlePart(380, 180, -0.4, 4, b),
      beamTo({ x, y: 180 }, handle, 2, arm + 1, 'in'), pin(handle, 2.7, true), ...[0, 1, 2].map((i) => part('blade', at(380, 180, -1.9), { spin: -b + (i * TAU) / 3, tone: 'out' }))];
  },
  facts: (s) => [[t('One turn of yours', 'Una vuelta tuya'), plural(speedRatio(s.in, 8), t('turn of the blades', 'vuelta de las aspas'), t('turns of the blades', 'vueltas de las aspas'))]],
  say: (s) => s.in === 40 ? t('Big drives small: the blades spin five times faster than your hand.', 'Grande moviendo a pequeño: las aspas van cinco veces más rápido que tu mano.') : t('Try a bigger one and watch the blades.', 'Prueba con uno más grande y mira las aspas.'),
};

const crane: Lab = {
  state: { a: 0, dir: 1, go: 1 },
  controls: () => [{ type: 'seg', key: 'go', label: t('Crank', 'Manivela'), options: [[1, t('Turning', 'Girando')], [0, t('Let go', 'Suelta')]] }],
  step(s, dt) {
    if (!s.go) return;
    s.a += s.dir * dt * 7;
    if (s.a > 120 || s.a < 0) {
      s.dir *= -1;
      s.a = clamp(s.a, 0, 120);
    }
  },
  parts(s) {
    const g = s.a / 24;
    const load = 275 - g * 24;
    return [box(280, 392, 0.5, [8, 0.3, 4]), beam(200, 370, 0, 9, -Math.PI / 2), beam(200, 50, 0, 8), beamTo({ x: 200, y: 170 }, { x: 320, y: 50 }, -1, 5, 'base'), pin({ x: 320, y: 50 }, -0.5), pin({ x: 200, y: 210 }, -0.5),
      beam(200, 240, 0, 4), gear(272, 240, 1, 24, g, 'out'), axlePart(272, 240, 1.2, 4, g), part('rod', at(272, 240, 2.1), { scale: [1.1, 1.1, 1], tone: 'dark' }),
      part('worm', at(272, 160, 1), { face: 'x', spin: -s.a, tone: 'in' }), part('axle:8', at(240, 160, 1), { face: 'x', spin: -s.a }), part('beam:2', at(90, 160, 1), { face: 'x', spin: -s.a, tone: 'in' }),
      tube([at(286, 224, 2.1), at(470, 48, 2.1)], 'dark', 0.05), tube([at(492, 50, 2.1), at(492, load, 2.1)], 'dark', 0.05),
      part('rod', at(478, 60, 2.1), { scale: [0.8, 0.8, 0.4], tone: 'base' }), axlePart(478, 50, 1, 3), box(492, load + 24, 2.1, [1.6, 1.2, 1.4], 'out')];
  },
  facts: (s) => [[t('The load', 'La carga'), s.go ? (s.dir > 0 ? t('Goes up', 'Sube') : t('Goes down', 'Baja')) : t('Stays still', 'Se queda quieta')], [t('Turns per turn', 'Vueltas por vuelta'), t('24 to 1', '24 a 1')]],
  say: (s) => s.go ? t('Many easy turns of the crank lift a heavy load little by little.', 'Muchas vueltas fáciles de la manivela levantan una carga pesada poco a poco.') : t('You let go and the load does not fall: the worm gear is the brake.', 'Soltaste la manivela y la carga no cae: el tornillo sin fin hace de freno.'),
};

const barrier: Lab = {
  state: { w: 5, up: 1, tilt: -1 },
  controls: () => [
    { type: 'range', key: 'w', label: t('Counterweight (blocks)', 'Contrapeso (bloques)'), min: 1, max: 8 },
    { type: 'button', label: t('Raise or lower', 'Subir o bajar'), act: (s) => { s.up = s.up ? 0 : 1; } },
  ],
  step(s, dt) {
    s.tilt += ((s.up ? -1.05 : 0) - s.tilt) * Math.min(1, dt * 2.5);
  },
  parts(s) {
    const P = { x: 200, y: 240 };
    const end = { x: P.x - 80 * Math.cos(s.tilt), y: P.y - 80 * Math.sin(s.tilt) };
    const h = 0.3 + s.w * 0.12;
    return [box(320, 390, 0.5, [10, 0.25, 4]), beam(P.x, 360, 0, 4, -Math.PI / 2), beam(P.x + 240, 360, 0, 3, -Math.PI / 2),
      beam(end.x, end.y, 1, 9, s.tilt, 'out'), pin(P, 0.5, true), pin(end, 1.5), box(end.x, end.y + h * 20 - 12, 2, [1.1, h, 0.9], 'in')];
  },
  facts: (s) => [[t('Counterweight', 'Contrapeso'), plural(s.w, t('block', 'bloque'), t('blocks', 'bloques'))], [t('Your effort', 'Tu esfuerzo'), s.w === 6 ? t('Almost none', 'Casi nada') : Math.abs(s.w - 6) <= 1 ? t('A little', 'Poco') : t('Quite a lot', 'Bastante')]],
  say: (s) => s.w < 6 ? t('The long side is heavier: you have to help it up.', 'La barrera larga pesa más: tienes que ayudarla a subir.') : s.w > 6 ? t('Now there is too much counterweight, and it is hard to lower.', 'Ahora sobra contrapeso y cuesta bajarla.') : t('With just the right weight, one finger moves it.', 'Con el peso justo la mueves con un dedo.'),
};

const steering: Lab = {
  view: { yaw: 0.25, pitch: -0.7 },
  state: { a: 0, dir: 1 },
  controls: () => [{ type: 'range', key: 'a', label: t('Steering wheel', 'Volante'), min: -1.4, max: 1.4 }],
  limit: () => 1.4,
  step: pingPong(() => 1.4),
  pivot: () => ({ x: 320, y: 172 }),
  parts(s) {
    const dx = -s.a * gearRadius(8) * U;
    const lean = -Math.atan2(dx, 72);
    const wheel = (x: number): Part[] => [
      part('tire', at(x, 120, 0), { face: 'x', roll: -lean, tone: 'dark' }), bar({ x, y: 120 }, { x: x + dx, y: 196 }, 0.7, 'in', 0.16), pin({ x, y: 120 }, 0.6, true), pin({ x: x + dx, y: 196 }, 0.4, true),
    ];
    return [bar({ x: 170, y: 120 }, { x: 470, y: 120 }, -0.9, 'base'), bar({ x: 320, y: 120 }, { x: 320, y: 330 }, -0.9, 'base'), bar({ x: 190, y: 330 }, { x: 450, y: 330 }, 0, 'base'),
      ...[180, 460].map((x) => part('tire', at(x, 330, 0), { face: 'x', tone: 'dark' })), bar({ x: 150 + dx, y: 206 }, { x: 490 + dx, y: 206 }, 0, 'out', 0.16),
      part('rack:12', [dx / U, at(0, 192)[1], 0], { tone: 'out' }), ...wheel(150), ...wheel(490), gear(320, 172, 0, 8, s.a, 'in'), axlePart(320, 172, 1.2, 4, s.a), part('ring', at(320, 172, 3), { scale: [2.6, 2.6, 2], tone: 'in' }), beam(300, 172, 3, 2, s.a, 'in'),
      label(320, 10, 0, t('Front', 'Adelante'))];
  },
  facts: (s) => [[t('The car goes', 'El auto gira'), Math.abs(s.a) < 0.15 ? t('Straight', 'Recto') : s.a > 0 ? t('Right', 'A la derecha') : t('Left', 'A la izquierda')]],
  say: () => t('The pinion slides the rack, and the rack pushes both wheels at once.', 'El piñón desliza la cremallera, y la cremallera empuja las dos ruedas a la vez.'),
};

const bird: Lab = {
  state: { a: 0 },
  controls: () => [],
  step: (s, dt) => { s.a += dt * 2.2; },
  pivot: () => ({ x: 220, y: 270 }),
  parts(s) {
    const O = { x: 220, y: 270 };
    const P = { x: 380, y: 210 };
    const C = { x: O.x + U * Math.cos(s.a), y: O.y + U * Math.sin(s.a) };
    const Q = joint(P, 2 * U, C, 4 * U, -1);
    const neck = Math.atan2(P.y - Q.y, P.x - Q.x);
    const head = { x: P.x + 125 * Math.cos(neck), y: P.y + 125 * Math.sin(neck) };
    const ahead = neck + 1.75;
    return [box(300, 382, 0, [8, 0.25, 4]), beam(O.x, 370, -1, 4, -Math.PI / 2), beam(P.x, 370, -1, 5, -Math.PI / 2), part('ball', at(290, 215, -2.3), { scale: [6.4, 3.8, 2], tone: 'green' }),
      beamTo(Q, P, 0, 6), beamTo(C, Q, 1, 5), beamTo(O, C, 0, 2, 'in'), pin(O, -0.5), pin(C, 0.5, true), pin(Q, 0.5, true), pin(P, -0.5, true),
      part('ball', at(head.x, head.y, 0), { scale: [1.9, 1.9, 1.9], tone: 'green' }), part('cone', at(head.x + 50 * Math.cos(ahead), head.y + 50 * Math.sin(ahead), 0), { face: 'x', roll: -ahead, scale: [0.8, 0.8, 1.2], tone: 'out' }),
      ...[-0.75, 0.75].map((z) => part('ball', at(head.x + 16 * Math.cos(ahead - 0.7), head.y + 16 * Math.sin(ahead - 0.7), z), { scale: [0.4, 0.4, 0.4], tone: 'dark' }))];
  },
  facts: () => [[t('You make', 'Tú haces'), t('Turns', 'Vueltas')], [t('The bird', 'El pájaro'), t('Pecks', 'Picotea')]],
  say: () => t('The rod turns each spin into a push that comes and goes, and the neck is a lever that makes it bigger.', 'La biela convierte la vuelta en un empujón que va y viene, y el cuello es una palanca que lo agranda.'),
};

/* ------------------------------------------------- Push rods and examples */

const ROD_TURNS = 14;
const pushRodLab: Lab = {
  state: { a: 0, dir: 1, go: 1 },
  view: { yaw: 0.35, pitch: 0.3 },
  controls: () => [{ type: 'seg', key: 'go', label: t('Axle', 'Eje'), options: [[1, t('Turning', 'Girando')], [0, t('Let go', 'Suelto')]] }],
  step(s, dt) {
    if (!s.go) return;
    s.a += s.dir * dt * 14;
    if (s.a > ROD_TURNS * TAU || s.a < 0) {
      s.dir *= -1;
      s.a = clamp(s.a, 0, ROD_TURNS * TAU);
    }
  },
  parts(s) {
    const out = (s.a / (ROD_TURNS * TAU)) * 110;
    return [...pushRod({ x: 210, y: 200 }, { x: 390 + out, y: 200 }, 150, s.a), box(428 + out, 200, 0, [0.8, 1.6, 1.6], 'out'), box(340, 226, 0, [12, 0.2, 2.4])];
  },
  facts: (s) => [[t('Uses', 'Usa'), t('Turning, not air', 'Giro, no aire')], [t('The rod', 'La varilla'), !s.go ? t('Stays there', 'Ahí se queda') : s.dir > 0 ? t('Comes out', 'Sale') : t('Goes in', 'Entra')]],
  say: (s) => s.go
    ? t('A screw inside turns and pushes the rod out, very slowly. Turn the other way and it comes back.', 'Un tornillo por dentro gira y empuja la varilla, muy despacio. Al girar al revés, regresa.')
    : t('You let go and it does not move. Nothing pushes it back, even with weight.', 'Lo soltaste y no se mueve. Nada lo devuelve, ni con peso.'),
};

const bentLab: Lab = {
  state: { a: 0, bend: 30 },
  controls: () => [{ type: 'range', key: 'bend', label: t('Bend', 'Doblez'), min: 0, max: 45 }],
  step: spin,
  parts: (s) => bentAxle({ x: 320, y: 220 }, (s.bend * Math.PI) / 180, s.a),
  facts: (s) => [[t('Bend', 'Doblez'), `${s.bend}°`], [t('The turning', 'El giro'), t('Still gets there', 'Llega igual')]],
  say: (s) => s.bend > 38
    ? t('That is almost too much: the more you bend it, the rougher it turns.', 'Eso ya es casi demasiado: mientras más lo doblas, más a tirones gira.')
    : t('The orange axle points somewhere else and still turns with the blue one.', 'El eje naranja apunta a otro lado y aun así gira con el azul.'),
};

const dump: Lab = {
  state: { a: 0, dir: 1, kind: 0, wait: 0 },
  controls: () => [{ type: 'seg', key: 'kind', label: t('What lifts the bed', 'Qué levanta la caja'), options: [[0, t('Air', 'Aire')], [1, t('Push rod', 'Varilla que gira')]] }],
  step(s, dt) {
    if (s.wait > 0) {
      s.wait -= dt;
      return;
    }
    s.a = clamp(s.a + s.dir * dt * (s.kind ? 0.22 : 0.9), 0, 1);
    if (s.a === 0 || s.a === 1) {
      s.dir *= -1;
      s.wait = 0.8;
    }
  },
  parts(s) {
    const hinge = { x: 180, y: 240 };
    const tilt = s.a * 0.75;
    const on = (x: number, y: number): Point => ({ x: hinge.x + x * Math.cos(tilt) + y * Math.sin(tilt), y: hinge.y - x * Math.sin(tilt) + y * Math.cos(tilt) });
    const base = { x: 370, y: 296 };
    const tip = on(150, 6);
    const floor = on(125, -14);
    const cargo = on(130 - s.a * 20, -40);
    const wheel = (x: number, z: number) => part('tire', at(x, 330, z), { tone: 'dark', scale: [0.85, 0.85, 0.8] });
    return [box(320, 290, 0, [10.4, 0.5, 1.6]), ...[-1.5, 1.5].flatMap((z) => [wheel(190, z), wheel(290, z), wheel(480, z)]), box(480, 230, 0, [2, 2.6, 3], 'in'), box(498, 210, 0, [1.75, 1, 3.05], 'dark'),
      box(floor.x, floor.y, 0, [7, 0.25, 3], 'out', tilt), ...[-1.45, 1.45].map((z) => box(on(125, -36).x, on(125, -36).y, z, [7, 1.1, 0.15], 'out', tilt)), box(on(262, -36).x, on(262, -36).y, 0, [0.15, 1.1, 3], 'out', tilt),
      ...(s.a < 0.75 ? [-0.7, 0, 0.7].map((z, i) => part('ball', at(cargo.x + (i - 1) * 24, cargo.y, z), { scale: [0.9, 0.9, 0.9], tone: 'green' })) : [0, 1, 2].map((i) => part('ball', at(70 + i * 26, 348, (i - 1) * 0.8), { scale: [0.9, 0.9, 0.9], tone: 'green' }))),
      ...(s.kind ? pushRod(base, tip, 62, s.a * 60) : cylinder(base, tip, 62, { pos: s.a, fill: s.dir }).parts), box(320, 358, 0, [14, 0.12, 5])];
  },
  facts: (s) => [[t('Speed', 'Velocidad'), s.kind ? t('Slow', 'Lento') : t('Fast', 'Rápido')], [t('Stopping half way', 'Parar a la mitad'), s.kind ? t('Exact', 'Exacto') : t('A bit springy', 'Queda algo blando')]],
  say: (s) => s.kind
    ? t('You turn an axle and the bed goes up slowly. It stops exactly where you stop.', 'Giras un eje y la caja sube despacio. Se detiene justo donde tú paras.')
    : t('A puff of air and the bed goes up at once.', 'Un soplo de aire y la caja sube de una vez.'),
};

const croc: Lab = {
  state: { open: 1, a: 0.2, v: 0 },
  controls: () => [{ type: 'seg', key: 'open', label: t('Switch', 'Llave'), options: [[1, t('Open', 'Abrir')], [0, t('Bite!', '¡Morder!')]] }],
  step(s, dt) { s.a += (s.open - s.a) * Math.min(1, dt * (s.open ? 3 : 12)); },
  parts(s) {
    const hinge = { x: 230, y: 260 };
    const lift = s.a * 0.62;
    const on = (x: number, y: number): Point => ({ x: hinge.x + x * Math.cos(lift) + y * Math.sin(lift), y: hinge.y - x * Math.sin(lift) + y * Math.cos(lift) });
    // Behind the hinge the jaw goes down when the mouth opens, so the rod pushes to open.
    const tail = on(-80, 0);
    const base = { x: 130, y: 120 };
    const teeth = [90, 140, 190, 240];
    const eye = on(50, -34);
    return [beam(hinge.x, hinge.y + 40, 0, 8, 0, 'green'), beam(hinge.x, hinge.y + 40, -2, 8, 0, 'green'), beam(hinge.x, hinge.y + 40, 1, 2, -Math.PI / 2), pin({ x: hinge.x, y: hinge.y + 40 }, 0.5), pin(hinge, 0.5, true),
      ...[0, -2].map((z) => beam(tail.x, tail.y, z, 10, -lift, 'green')), ...[0, -2].flatMap((z) => teeth.flatMap((x) => [
        part('cone', at(on(x, 26).x, on(x, 26).y, z), { face: 'y', roll: lift + Math.PI, scale: [0.35, 0.35, 0.5], tone: 'solid' }), part('cone', at(hinge.x + x + 22, hinge.y + 16, z), { face: 'y', scale: [0.35, 0.35, 0.4], tone: 'solid' })])),
      ...[0.1, -2.1].flatMap((z) => [part('ball', at(eye.x, eye.y, z), { scale: [0.9, 0.9, 0.9], tone: 'solid' }), part('ball', at(eye.x + 10, eye.y - 4, z + (z > 0 ? 0.3 : -0.3)), { scale: [0.4, 0.4, 0.4], tone: 'dark' })]),
      ...cylinder(base, tail, 72, { pos: s.a, fill: s.open ? 1 : -1 }, 0.4, -1).parts, pin(tail, -1, true, 3), pin(base, -1.5, true), beam(base.x - 40, base.y, -2, 3)];
  },
  facts: (s) => [[t('Mouth', 'Boca'), s.open ? t('Open', 'Abierta') : t('Closed', 'Cerrada')], [t('Cylinder', 'Cilindro'), t('Behind the hinge', 'Detrás de la bisagra')]],
  say: () => t('The rod only moves the short end, behind the hinge. The long snout moves much more.', 'La varilla solo mueve la punta corta, detrás de la bisagra. El hocico largo se mueve mucho más.'),
};

const robot: Lab = {
  state: { grip: 0, lift: 0, g: 0, l: 0, held: 0 },
  view: { yaw: 0.3, pitch: 0.2 },
  controls: () => [
    { type: 'seg', key: 'grip', label: t('Switch 1: hand', 'Llave 1: mano'), options: [[0, t('Open', 'Abrir')], [1, t('Grab', 'Agarrar')]] },
    { type: 'seg', key: 'lift', label: t('Switch 2: arm', 'Llave 2: brazo'), options: [[0, t('Down', 'Bajar')], [1, t('Up', 'Subir')]] },
  ],
  step(s, dt) {
    s.g += (s.grip - s.g) * Math.min(1, dt * 5);
    s.l += (s.lift - s.l) * Math.min(1, dt * 3);
    // It only carries the ball if the hand was closed before going up.
    if (s.l < 0.08) s.held = s.g > 0.85 ? 1 : 0;
    else if (s.g < 0.8) s.held = 0;
  },
  parts(s) {
    const P = { x: 170, y: 190 };
    const a = 0.3 - s.l * 0.8;
    const on = (x: number, y: number, by = a): Point => ({ x: P.x + x * Math.cos(by) - y * Math.sin(by), y: P.y + x * Math.sin(by) + y * Math.cos(by) });
    const base = { x: 250, y: 345 };
    const elbow = on(80, 0);
    const wrist = on(280, 0);
    const open = 0.55 - s.g * 0.45;
    const upper = on(280, -18);
    const lower = on(280, 18);
    const finger = (from: Point, side: 1 | -1) => beam(from.x, from.y, 1, 3, a + side * open, 'out');
    const spot = on(352, 0, s.held ? a : 0.3);
    return [beam(P.x, 350, -1, 5, -Math.PI / 2), beam(P.x - 40, 350, -2, 8), pin({ x: P.x, y: 350 }, -1.5), beam(P.x, P.y, 0, 8, a), pin(P, -0.5, true), finger(upper, -1), finger(lower, 1), pin(upper, 0.5, true), pin(lower, 0.5, true),
      ...cylinder(base, elbow, 84, { pos: s.l, fill: s.lift ? 1 : -1 }, 0.48, 1).parts, pin(elbow, 0.5, true), pin(base, -0.5, true, 4),
      ...cylinder(on(130, -44), on(236, -44), 62, { pos: s.g, fill: s.grip ? 1 : -1 }, 0.36, 0).parts, bar(on(236, -44), { x: (upper.x + wrist.x) / 2, y: (upper.y + wrist.y) / 2 }, 0, 'dark', 0.12),
      part('ball', at(spot.x, spot.y, 1), { scale: [0.95, 0.95, 0.95], tone: 'green' }), box(320, 376, 0, [12, 0.2, 5])];
  },
  facts: (s) => [[t('Hand', 'Mano'), s.grip ? t('Closed', 'Cerrada') : t('Open', 'Abierta')], [t('Arm', 'Brazo'), s.lift ? t('Up', 'Arriba') : t('Down', 'Abajo')]],
  say: (s) => s.lift && !s.held
    ? t('The arm went up without the ball. Lower it, grab, and only then lift.', 'El brazo subió sin la bola. Bájalo, agarra, y solo entonces sube.')
    : s.held ? (s.lift ? t('Got it! Two switches, two moves, one after the other.', '¡La tienes! Dos llaves, dos movimientos, uno después del otro.') : t('It has the ball. Now lift.', 'Ya tiene la bola. Ahora sube.'))
      : t('First grab, then lift. Each switch moves one cylinder.', 'Primero agarra, luego sube. Cada llave mueve un cilindro.'),
};

export const labs: Record<string, Lab> = {
  beam: beamLab, pin: pinLab, axle, axleSize, bush, connector, gear: gearLab, gears, triangle, lever, corner, worm: wormLab,
  rack: rackLab, crank, bridge, fan, crane, barrier, steering, bird, ...airLabs,
  pushRod: pushRodLab, bent: bentLab, dump, croc, robot,
};
