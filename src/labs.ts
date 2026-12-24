/** The moving drawings. Blue = what you move; orange = what comes out. */
import { arrow, beam, beamTo, cross, gear, measure, pin, rack, rod, text, turn, weights, worm } from './draw';
import { airLabs } from './air';
import { t } from './i18n';
import {
  TAU, U, clamp, deg, fitsHoles, gearDistance, gearRadius, joint, leverEffort, meshAngle, num, rackPerTurn,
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
  draw(s: State): string;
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
  draw(s) {
    const x = 320 - ((s.n - 1) * U) / 2;
    return beam(x, 180, s.n) + measure(x, x + (s.n - 1) * U, 230, plural(s.n - 1, t('space', 'espacio'), t('spaces', 'espacios'))) +
      measure(x, x + U, 120, '') + text(x + 20, 104, '8 mm');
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
  draw(s) {
    const p = { x: 320, y: 120 };
    return beam(160, 120, 9, 0) + beam(p.x, p.y, 5, Math.PI / 2 - s.a, 'in') + pin(p, s.free ? 'free' : 'tight');
  },
  facts: (s) => [[t('The beam', 'La viga'), s.free ? t('Swings freely', 'Gira suelta') : t('Stays where you leave it', 'Se queda donde la dejas')], [t('Use it for', 'Úsalo para'), s.free ? t('Wheels and hinges', 'Ruedas y bisagras') : t('Structures', 'Estructuras')]],
  say: (s) => s.free
    ? t('Without friction the beam drops and swings until it stops, like a playground swing.', 'Sin fricción la viga cae y se balancea hasta parar, como un columpio.')
    : t('Tiny ridges on the pin grip the hole. That is why the beam does not drop by itself.', 'Las rayitas del pasador aprietan el agujero. Por eso la viga no se cae sola.'),
};

const axle: Lab = {
  state: { hole: 0, a: 0 },
  controls: () => [{ type: 'seg', key: 'hole', label: t('Hole', 'Agujero'), options: [[0, t('Round', 'Redondo')], [1, t('Cross', 'En cruz')]] }],
  step: spin,
  pivot: () => ({ x: 320, y: 180 }),
  draw(s) {
    const a = s.hole ? s.a : 0;
    const body = `<rect class="body" x="-78" y="-52" width="156" height="104" rx="52"/>`;
    const hole = s.hole ? `<g transform="scale(3.7)">${cross('hole')}</g>` : '<circle class="hole" r="34"/>';
    return `<g transform="translate(320 180)"><g class="beam ${s.hole ? 'out' : ''}" transform="rotate(${deg(a)})">${body}${hole}</g><g class="in-axle" transform="rotate(${deg(s.a)}) scale(3.4)">${cross()}</g></g>` +
      turn(320, 180, 118, 1, 'in');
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
  draw(s) {
    const slide = s.on ? 0 : Math.sin(s.a * 1.3) * 72;
    const collar = (x: number) => `<rect class="collar" x="${x}" y="158" width="40" height="44" rx="6"/><path class="thin" d="M${x + 20} 158V202"/>`;
    let teethLines = '';
    for (let i = 0; i < 24; i++) {
      const a = s.a + (i / 24) * TAU;
      if (Math.cos(a) > 0) teethLines += `<path class="thin" d="M${300 + slide} ${180 + 64 * Math.sin(a)}h40"/>`;
    }
    const wall = (x: number) => `<rect class="solid" x="${x}" y="100" width="40" height="190" rx="6"/>`;
    return rod(90, 180, 550, 180) + wall(130) + wall(470) +
      `<rect class="gear-side" x="${300 + slide}" y="116" width="40" height="128" rx="5"/>${teethLines}` +
      (s.on ? collar(260) + collar(340) + collar(90) + collar(510) : '');
  },
  facts: (s) => [[t('The gear', 'El engranaje'), s.on ? t('Stays in place', 'Queda en su sitio') : t('Wanders along the axle', 'Se pasea por el eje')]],
  say: (s) => s.on
    ? t('One bush on each side and nothing moves out of place. The outer ones stop the axle from sliding out.', 'Un buje a cada lado y nada se mueve de su sitio. Los de fuera evitan que el eje se salga.')
    : t('Nothing holds the gear. Sooner or later it slips away from its partner and everything stops.', 'Nada sujeta el engranaje. Tarde o temprano se separa de su pareja y todo deja de girar.'),
};

const connector: Lab = {
  state: { on: 0 },
  controls: () => [{ type: 'seg', key: 'on', label: t('New beam', 'Viga nueva'), options: [[0, t('Apart', 'Separada')], [1, t('Joined', 'Unida')]] }],
  draw(s) {
    const y = s.on ? 0 : -44;
    // The upright beam is seen edge-on, so its holes don't show.
    return beam(140, 270, 10, 0) +
      `<g transform="translate(0 ${y})"><rect class="solid out-body" x="342" y="60" width="36" height="${s.on ? 150 : 150}" rx="8"/>` +
      [84, 124, 164].map((cy) => `<path class="dash" d="M342 ${cy - 10}h36M342 ${cy + 10}h36"/>`).join('') + '</g>' +
      `<g transform="translate(0 ${y / 2})"><path class="solid in-body" d="M322 210h76a10 10 0 0 1 10 10v50a18 18 0 0 1-36 0v-16h-24v16a18 18 0 0 1-36 0v-50a10 10 0 0 1 10-10Z"/></g>` +
      pin({ x: 340, y: 270 + y / 2 }) + pin({ x: 380, y: 270 + y / 2 }) +
      text(120, 320, t('Beam from the front: you see its holes', 'Viga de frente: ves sus agujeros'), '', 'start') + text(396, 90 + y / 2, t('Beam from the edge:', 'Viga de canto:'), '', 'start') + text(396, 110 + y / 2, t('its holes face sideways', 'sus agujeros miran al lado'), '', 'start');
  },
  facts: () => [[t('Joins', 'Une'), t('Two directions', 'Dos direcciones')], [t('Good for', 'Sirve para'), t('Going from flat to 3D', 'Pasar de plano a 3D')]],
  say: () => t('Pins only stack beams face to face. The connector turns the holes sideways, so your build stops being flat.', 'Los pasadores solo unen vigas una sobre otra. El conector gira los agujeros, y así tu construcción deja de ser plana.'),
};

const gearLab: Lab = {
  state: { n: 24, a: 0 },
  controls: () => [{ type: 'seg', key: 'n', label: t('Teeth', 'Dientes'), options: teeth(8, 16, 24, 40) }],
  step: spin,
  pivot: () => ({ x: 320, y: 165 }),
  draw(s) {
    const r = gearRadius(s.n) * U;
    return beam(160, 165, 9, 0) + gear(320, 165, s.n, s.a, 'in') + measure(320, 320 + r, 290, plural(gearRadius(s.n), t('space', 'espacio'), t('spaces', 'espacios')));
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
  draw(s) {
    const y = 175;
    const x1 = trainStart(s);
    const x2 = x1 + trainLength(s) * U;
    const holes = Math.ceil(trainLength(s)) + 3;
    let out = beam(x1 - U, y, holes, 0);
    if (s.idler) {
      const mid = meshAngle(s.a, s.in, s.idler);
      const mx = x1 + gearDistance(s.in, s.idler) * U;
      out += gear(mx, y, s.idler, mid) + gear(x2, y, s.out, meshAngle(mid, s.idler, s.out), 'out');
    } else out += gear(x2, y, s.out, meshAngle(s.a, s.in, s.out), 'out');
    return out + gear(x1, y, s.in, s.a, 'in') + turn(x1, y, gearRadius(s.in) * U + 24, 1, 'in') +
      turn(x2, y, gearRadius(s.out) * U + 24, s.idler ? 1 : -1, 'out');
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
  draw(s) {
    const tilt = s.shape === 0 ? s.push * 0.075 : 0;
    const A = { x: 240, y: 270 };
    const B = { x: 400, y: 270 };
    const D = { x: A.x + 120 * Math.sin(tilt), y: A.y - 120 * Math.cos(tilt) };
    const C = { x: D.x + 160, y: D.y };
    const push = s.push ? arrow(D.x - 40 - s.push * 6, D.y, D.x - 28, D.y, 'in') : '';
    const pins = (s.shape === 2 ? [A, B, D] : [A, B, C, D]).map((p) => pin(p)).join('');
    const frame = beamTo(A, B, 5) + beamTo(A, D, 4) + (s.shape === 2 ? '' : beamTo(D, C, 5) + beamTo(B, C, 4));
    return frame + (s.shape ? beamTo(D, B, 6, 'out') : '') + pins + push;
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
  draw(s) {
    const px = 120 + s.pivot * U;
    const y = 250;
    return `<path class="solid" d="M${px} ${y}L${px + 34} 330H${px - 34}Z"/>` +
      `<g transform="rotate(${deg(s.tilt)} ${px} ${y})">${beam(120, y, 11)}${weights(120, y - 20, LOAD, 'load')}${weights(520, y - 20, s.push, 'push')}</g>` + pin({ x: px, y });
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
  draw(s) {
    const ra = s.in * 4.4;
    const rb = s.out * 4.4;
    const P = { x: 350, y: 120 };
    const k = 0.62;
    const lines = (n: number, angle: number, line: (sin: number) => string) => {
      let out = '';
      for (let i = 0; i < n; i++) {
        const a = angle + (i / n) * TAU;
        if (Math.cos(a) > 0.02) out += `<path class="tooth-line" d="${line(Math.sin(a))}"/>`;
      }
      return out;
    };
    const A = `M${P.x - rb} ${P.y - ra}V${P.y + ra}L${P.x - rb * k} ${P.y + ra * k}V${P.y - ra * k}Z`;
    const B = `M${P.x - rb} ${P.y + ra}H${P.x + rb}L${P.x + rb * k} ${P.y + ra * k}H${P.x - rb * k}Z`;
    return rod(110, P.y, P.x - rb * k, P.y, 'in') + rod(P.x, P.y + ra * k, P.x, 340, 'out') +
      `<path class="cone in" d="${A}"/>${lines(s.in, s.a, (v) => `M${P.x - rb} ${P.y + ra * v}L${P.x - rb * k} ${P.y + ra * k * v}`)}` +
      `<path class="cone out" d="${B}"/>${lines(s.out, (s.a * s.in) / s.out, (v) => `M${P.x - rb * v} ${P.y + ra}L${P.x - rb * k * v} ${P.y + ra * k}`)}` +
      text(110, P.y - 22, t('Input', 'Entrada'), 'in', 'start') + text(P.x + 20, 338, t('Output', 'Salida'), 'out', 'start');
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
  draw(s) {
    const r = gearRadius(s.out) * U;
    const wy = 90;
    const gy = wy + 20 + r;
    const jam = s.who ? Math.sin(s.t * 22) * 0.012 : 0;
    return rod(190, wy, 450, wy) + gear(320, gy, s.out, s.a / s.out + jam, s.who ? 'in' : 'out') + worm(320, wy, s.a, s.who ? 'out' : 'in') +
      (s.who ? turn(320, gy, r + 24, 1, 'in blocked') + text(470, 96, t('Locked', 'Bloqueado'), 'out', 'start') : text(470, 96, t('Worm', 'Tornillo'), 'in', 'start'));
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
  draw(s) {
    const r = gearRadius(s.n) * U;
    // The bottom of the pinion moves opposite to its top, so the rack goes the other way.
    return rack(320, 240, 18, -s.a * r, 1, 'out') + `<path class="ground" d="M60 270H580"/>` + gear(320, 240 - r, s.n, s.a, 'in') +
      arrow(250, 305, 190, 305, 'out') + arrow(390, 305, 450, 305, 'out');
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
  draw(s) {
    const O = { x: 190, y: 180 };
    const tip = { x: O.x + s.r * U * Math.cos(s.a), y: O.y + s.r * U * Math.sin(s.a) };
    const x = O.x + sliderPosition(s.a, s.r, 6) * U;
    const S = { x, y: O.y };
    const track = O.x + 6 * U;
    return `<rect class="solid" x="${track - 110}" y="206" width="220" height="16" rx="4"/><rect class="solid" x="${track - 110}" y="138" width="220" height="16" rx="4"/>` +
      `<rect class="slider" x="${x - 34}" y="156" width="68" height="48" rx="8"/>` +
      `<circle class="orbit" cx="${O.x}" cy="${O.y}" r="${s.r * U}"/>` +
      beamTo(tip, S, 7) + beamTo(O, tip, s.r + 1, 'in') + pin(O) + pin(tip, 'free') + pin(S, 'free') +
      measure(track - s.r * U, track + s.r * U, 262, t(`Travel: ${s.r * 2} spaces`, `Recorrido: ${s.r * 2} espacios`));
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
  draw(s) {
    const sag = s.tri ? 0 : s.load * 5;
    const at = (i: number, top: boolean): Point => ({ x: 80 + i * 120, y: (top ? 120 : 240) + sag * [0, 0.72, 1, 0.72, 0][i] });
    const line = (a: Point, b: Point, cls: string) => `<path class="bar ${cls}" d="M${a.x} ${a.y}L${b.x} ${b.y}"/>`;
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += line(at(i, false), at(i + 1, false), '');
      if (s.tri) out += i < 2 ? line(at(i, false), at(i + 1, true), 'out') : line(at(i, true), at(i + 1, false), 'out');
      if (!s.tri || (i > 0 && i < 3)) out += line(at(i, true), at(i + 1, true), '');
      if (i > 0 || !s.tri) out += line(at(i, true), at(i, false), '');
    }
    if (!s.tri) out += line(at(4, true), at(4, false), '');
    for (let i = 0; i < 5; i++) out += pin(at(i, false)) + (s.tri && (i === 0 || i === 4) ? '' : pin(at(i, true)));
    const mid = at(2, false);
    return `<path class="solid" d="M40 262h80v70H40zM520 262h80v70h-80z"/>${out}${weights(mid.x, mid.y - 16, s.load, 'load')}`;
  },
  facts: (s) => [[t('Weight', 'Peso'), plural(s.load, t('block', 'bloque'), t('blocks', 'bloques'))], [t('The bridge', 'El puente'), s.tri || !s.load ? t('Holds', 'Aguanta') : t('Sags', 'Se hunde')]],
  say: (s) => s.tri ? t('Each diagonal carries weight out toward the ends.', 'Cada diagonal reparte el peso hacia los extremos.') : t('There are only rectangles, and rectangles lean over.', 'Solo hay rectángulos, y los rectángulos se acuestan.'),
};

const fan: Lab = {
  state: { in: 40, a: 0 },
  controls: () => [{ type: 'seg', key: 'in', label: t('Crank gear', 'Engranaje de la manivela'), options: teeth(8, 24, 40) }],
  step: (s, dt) => { s.a += dt * 0.9; },
  pivot: (s) => ({ x: 380 - gearDistance(s.in, 8) * U, y: 180 }),
  draw(s) {
    const x = 380 - gearDistance(s.in, 8) * U;
    const b = meshAngle(s.a, s.in, 8);
    let blades = '';
    for (let i = 0; i < 3; i++) blades += `<path class="blade" transform="rotate(${i * 120})" d="M0 0C20-40 52-78 34-118C22-140-12-128-14-96C-16-60-6-30 0 0Z"/>`;
    const arm = Math.max(2, Math.ceil(gearRadius(s.in)));
    const handle = { x: x + arm * U * Math.cos(s.a), y: 180 + arm * U * Math.sin(s.a) };
    return beam(380 - 4 * U, 180, 5) + beam(380, 180, 5, Math.PI / 2) + `<path class="ground" d="M140 366H560"/>` +
      `<g transform="translate(380 180) rotate(${deg(b)})">${blades}</g>` + gear(380, 180, 8, b, 'out') + gear(x, 180, s.in, s.a, 'in') +
      beamTo({ x, y: 180 }, handle, arm + 1, 'in') + pin(handle, 'free');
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
  draw(s) {
    const g = s.a / 24;
    const rope = 275 - g * 24;
    const crank = 26 * Math.cos(s.a);
    return `<path class="ground" d="M80 366H560"/>` + beam(200, 340, 8, -Math.PI / 2) + beam(200, 60, 8, 0) + beamTo({ x: 200, y: 180 }, { x: 320, y: 60 }, 5) +
      rod(110, 160, 330, 160) + `<path class="rod-edge" d="M110 160V${160 + crank}"/><circle class="knob" cx="110" cy="${160 + crank}" r="9"/>` +
      `<path class="rope" d="M296 240A24 24 0 0 1 272 264M296 240L468 60A12 12 0 0 1 492 66V${rope}"/><circle class="pulley" cx="480" cy="62" r="13"/>` +
      gear(272, 240, 24, g, 'out') + `<circle class="drum" cx="272" cy="240" r="24"/>` + worm(272, 160, s.a, 'in') +
      `<rect class="weight load" x="462" y="${rope}" width="60" height="44" rx="5"/>`;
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
  draw(s) {
    const P = { x: 200, y: 240 };
    const end = { x: P.x - 80 * Math.cos(s.tilt), y: P.y - 80 * Math.sin(s.tilt) };
    return `<path class="ground" d="M80 366H590"/>` + beam(P.x, 360 - 18, 4, -Math.PI / 2) + beam(P.x + 240, 342, 2, -Math.PI / 2) +
      `<g transform="rotate(${deg(s.tilt)} ${P.x} ${P.y})">${beam(P.x - 80, P.y, 9, 0, 'out')}</g>` + pin(P, 'free') +
      `<path class="rope" d="M${end.x} ${end.y}v14"/><rect class="weight push" x="${end.x - 24}" y="${end.y + 10}" width="48" height="${s.w * 5}" rx="3"/>` +
      pin(end);
  },
  facts: (s) => [[t('Counterweight', 'Contrapeso'), plural(s.w, t('block', 'bloque'), t('blocks', 'bloques'))], [t('Your effort', 'Tu esfuerzo'), s.w === 6 ? t('Almost none', 'Casi nada') : Math.abs(s.w - 6) <= 1 ? t('A little', 'Poco') : t('Quite a lot', 'Bastante')]],
  say: (s) => s.w < 6 ? t('The long side is heavier: you have to help it up.', 'La barrera larga pesa más: tienes que ayudarla a subir.') : s.w > 6 ? t('Now there is too much counterweight, and it is hard to lower.', 'Ahora sobra contrapeso y cuesta bajarla.') : t('With just the right weight, one finger moves it.', 'Con el peso justo la mueves con un dedo.'),
};

const steering: Lab = {
  state: { a: 0, dir: 1 },
  controls: () => [{ type: 'range', key: 'a', label: t('Steering wheel', 'Volante'), min: -1.4, max: 1.4 }],
  limit: () => 1.4,
  step: pingPong(() => 1.4),
  pivot: () => ({ x: 320, y: 172 }),
  draw(s) {
    const dx = -s.a * gearRadius(8) * U;
    const wheel = (x: number) => {
      const angle = -Math.atan2(dx, 72);
      return `<path class="bar in" d="M${x} 120L${x + dx} 192"/><rect class="tire" x="${x - 20}" y="66" width="40" height="108" rx="12" transform="rotate(${deg(angle)} ${x} 120)"/>${pin({ x, y: 120 }, 'free')}`;
    };
    return `<path class="bar" d="M150 120H490M320 120V330M190 330H450"/><rect class="tire" x="170" y="278" width="40" height="104" rx="12"/><rect class="tire" x="430" y="278" width="40" height="104" rx="12"/>` +
      `<path class="bar out" d="M${150 + dx} 204H${490 + dx}"/>` + rack(320, 192, 12, dx, 1, 'out') + wheel(150) + wheel(490) +
      gear(320, 172, 8, s.a, 'in') + pin({ x: 150 + dx, y: 196 }, 'free') + pin({ x: 490 + dx, y: 196 }, 'free') + text(320, 40, t('Front', 'Adelante')) + arrow(320, 84, 320, 54);
  },
  facts: (s) => [[t('The car goes', 'El auto gira'), Math.abs(s.a) < 0.15 ? t('Straight', 'Recto') : s.a > 0 ? t('Right', 'A la derecha') : t('Left', 'A la izquierda')]],
  say: () => t('The pinion slides the rack, and the rack pushes both wheels at once.', 'El piñón desliza la cremallera, y la cremallera empuja las dos ruedas a la vez.'),
};

const bird: Lab = {
  state: { a: 0 },
  controls: () => [],
  step: (s, dt) => { s.a += dt * 2.2; },
  pivot: () => ({ x: 220, y: 270 }),
  draw(s) {
    const O = { x: 220, y: 270 };
    const P = { x: 380, y: 210 };
    const C = { x: O.x + U * Math.cos(s.a), y: O.y + U * Math.sin(s.a) };
    const Q = joint(P, 2 * U, C, 4 * U, -1);
    const neck = Math.atan2(P.y - Q.y, P.x - Q.x);
    return `<path class="ground" d="M100 372H560"/>` +
      `<path class="feather" d="M150 200C190 120 330 110 400 190C430 240 390 320 290 322C200 324 150 280 96 214Q124 214 150 200Z"/>` +
      beam(270, 360, 2, -Math.PI / 2) + beam(330, 360, 2, -Math.PI / 2) +
      beamTo(Q, P, 6) + beamTo(C, Q, 5) + beamTo(O, C, 2, 'in') + pin(O) + pin(C, 'free') + pin(Q, 'free') + pin(P, 'free') +
      `<g transform="translate(${P.x + 120 * Math.cos(neck)} ${P.y + 120 * Math.sin(neck)}) rotate(${deg(neck) + 90})"><path class="beak" d="M30-16L82 6L28 18Z"/><circle class="head" r="38"/><circle class="eye" cx="12" cy="-8" r="6"/></g>`;
  },
  facts: () => [[t('You make', 'Tú haces'), t('Turns', 'Vueltas')], [t('The bird', 'El pájaro'), t('Pecks', 'Picotea')]],
  say: () => t('The rod turns each spin into a push that comes and goes, and the neck is a lever that makes it bigger.', 'La biela convierte la vuelta en un empujón que va y viene, y el cuello es una palanca que lo agranda.'),
};

export const labs: Record<string, Lab> = {
  beam: beamLab, pin: pinLab, axle, bush, connector, gear: gearLab, gears, triangle, lever, corner, worm: wormLab,
  rack: rackLab, crank, bridge, fan, crane, barrier, steering, bird, ...airLabs,
};
