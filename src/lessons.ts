/** The basics, for someone who has never touched these pieces. One idea and one short sentence per screen. */
import type { Both } from './content';
import { bentAxle, cylinder, gauge, hose, pump, pushRod, tank, tee, valve } from './airparts';
import { t } from './i18n';
import { gearDistance, gearRadius, meshAngle, U, type Point } from './mech';
import { axle, beam, beamTo, gear, label, measure, part, pin, tube, turnArrow, weights, type Part, type Tone } from './parts';
import type { View } from './stage';

export interface Step {
  text: Both;
  /** The drawing, `time` seconds after the screen opened. */
  parts(time: number): Part[];
  view?: View;
  /** A pause to do it with real pieces. */
  yours?: true;
}
export interface Lesson {
  name: Both;
  steps: Step[];
}

/** Goes from 0 to 1, waits so you can look, and starts over. `delay` lets one move follow another. */
const go = (time: number, delay = 0) => {
  const x = Math.min(1, Math.max(0, ((time % 5.5) - 0.7 - delay) / 1.3));
  return x * x * (3 - 2 * x);
};
const swing = (time: number, size: number) => Math.sin(time * 1.6) * size;

const pair = (time: number, a: number, b: number) => {
  const x2 = 280 + gearDistance(a, b) * U;
  const spin = time * 1.2;
  const other = meshAngle(spin, a, b);
  const one = (x: number, n: number, angle: number, tone: Tone) => [axle(x, 200, 0.5, 3, angle), gear(x, 200, 1, n, angle, tone), turnArrow(x, 200, 1.4, gearRadius(n) + 0.5, tone === 'in' ? 1 : -1, tone)];
  return [beam(240, 200, 0, gearDistance(a, b) + 3), ...one(280, a, spin, 'in'), ...one(x2, b, other, 'out')];
};

const frame = (tilt: number, brace: number): Part[] => {
  const A = { x: 240, y: 260 };
  const B = { x: 400, y: 260 };
  const D = { x: A.x + 120 * Math.sin(tilt), y: A.y - 120 * Math.cos(tilt) };
  const C = { x: D.x + 160, y: D.y };
  const parts = [beamTo(A, B, 0, 5), beamTo(D, C, 0, 5), beamTo(A, D, 1, 4), beamTo(B, C, 1, 4), pin(A, 0.5), pin(C, 0.5)];
  if (brace < 0) return [...parts, pin(B, 0.5), pin(D, 0.5)];
  return [...parts, pin(B, 1, false, 3), pin(D, 1, false, 3), beamTo(D, B, 2 + (1 - brace) * 3, 6, 'out')];
};

const P = { x: 320, y: 200 };
const close: View = { yaw: 0.9, pitch: 0.3 };

export const lessons: Lesson[] = [
  {
    name: ['The beam', 'La viga'],
    steps: [
      { text: ['This is a beam. Drag it to look at it from every side.', 'Esta es una viga. Arrástrala para verla por todos lados.'], parts: () => [beam(240, 200, 0, 5)] },
      {
        text: ['It is full of holes. Everything connects through them.', 'Está llena de agujeros. Todo se conecta por ahí.'],
        parts: (time) => [beam(240, 200, 0, 5), part('ring', [(Math.floor(time * 1.5) % 5) - 2, 0, 0.52], { tone: 'out' })],
      },
      {
        text: ['Count the holes to know its name. This one is a 5.', 'Cuenta los agujeros para saber su nombre. Esta es una 5.'],
        view: { yaw: 0.2, pitch: 0.15 },
        parts: () => [beam(240, 200, 0, 5), ...[0, 1, 2, 3, 4].map((i) => label(240 + i * U, 200, 0.5, String(i + 1)))],
      },
      { text: ['Your turn: find a beam with 5 holes.', 'Te toca: busca una viga de 5 agujeros.'], yours: true, parts: () => [beam(240, 200, 0, 5)] },
    ],
  },
  {
    name: ['The pin', 'El pasador'],
    steps: [
      { text: ['This is a pin. It joins two beams.', 'Este es un pasador. Sirve para unir dos vigas.'], view: close, parts: () => [pin(P, 0)] },
      { text: ['It has a ring in the middle. That is the stopper.', 'Tiene un anillo en el medio. Ese es el tope.'], view: close, parts: () => [pin(P, 0), label(320, 172, 0, t('Stopper', 'Tope'), 'out')] },
      { text: ['Push it into a hole until the ring stops it. Half stays outside.', 'Mételo en un agujero hasta que el anillo lo frene. La mitad queda afuera.'], parts: (time) => [beam(240, 200, 0, 5), pin(P, 0.5 + (1 - go(time)) * 2.5)] },
      { text: ['Put another beam on the half that sticks out. Joined!', 'Pon otra viga en la mitad que sobra. ¡Unidas!'], parts: (time) => [beam(240, 200, 0, 5), pin(P, 0.5), beam(320, 200, 1 + (1 - go(time)) * 2.5, 5, 0.9, 'in')] },
      { text: ['With one pin, they turn like scissors.', 'Con un pasador, giran como unas tijeras.'], parts: (time) => [beam(240, 200, 0, 5), pin(P, 0.5), beam(320, 200, 1, 5, 0.9 + swing(time, 0.7), 'in')] },
      {
        text: ['With two pins, they do not turn. Now it is firm.', 'Con dos pasadores ya no giran. Ahora está firme.'],
        parts: (time) => [beam(240, 200, 0, 5), pin(P, 0.5 + (1 - go(time)) * 2), pin({ x: 360, y: 200 }, 0.5 + (1 - go(time)) * 2), beam(320, 200, 1 + (1 - go(time, 0.5)) * 3.5, 5, 0, 'in')],
      },
      { text: ['Your turn: join two beams with one pin and turn them. Then add a second pin.', 'Te toca: une dos vigas con un pasador y gíralas. Luego ponles otro.'], yours: true, parts: () => [beam(240, 200, 0, 5), pin(P, 0.5), pin({ x: 360, y: 200 }, 0.5), beam(320, 200, 1, 5, 0, 'in')] },
    ],
  },
  {
    name: ['Two kinds of pin', 'Dos tipos de pasador'],
    steps: [
      {
        text: ['They look alike. The dark one has little ridges. The light one is smooth.', 'Se parecen mucho. El oscuro tiene rayitas. El claro es liso.'], view: close,
        parts: () => [pin({ x: 320, y: 170 }, 0), pin({ x: 320, y: 230 }, 0, true)],
      },
      {
        text: ['The ridges grip: the beam stays where you leave it. The smooth one lets it swing.', 'Las rayitas aprietan: la viga se queda donde la dejas. El liso la deja columpiarse.'],
        parts: (time) => {
          const a = swing(time * 1.5, 0.9);
          return [beam(160, 120, 0, 9), pin({ x: 200, y: 120 }, 0.5), beam(200, 120, 1, 5, 0.75, 'in'), pin({ x: 440, y: 120 }, 0.5, true), beam(440, 120, 1, 5, Math.PI / 2 + a, 'out')];
        },
      },
      { text: ['Your turn: find one of each. The one with ridges is usually black.', 'Te toca: busca uno de cada tipo. El de las rayitas suele ser negro.'], yours: true, view: close, parts: () => [pin({ x: 320, y: 170 }, 0), pin({ x: 320, y: 230 }, 0, true)] },
    ],
  },
  {
    name: ['The axle', 'El eje'],
    steps: [
      { text: ['This is an axle. Look at its end: it is a cross.', 'Este es un eje. Mira su punta: es una cruz.'], view: { yaw: 0.75, pitch: 0.35 }, parts: () => [axle(320, 200, 0, 5)] },
      { text: ['Measure it with the dots of a brick. It covers 5 dots, so it is a 5.', 'Mídelo con los puntos de un bloque. Tapa 5 puntos: es un eje de 5.'], view: { yaw: 0.12, pitch: 0.5 }, parts: () => measure(5, 8) },
      { text: ['No dots? Use a beam and count the holes. Same number!', '¿No tienes puntos? Usa una viga y cuenta los agujeros. ¡Da lo mismo!'], view: { yaw: 0.12, pitch: 0.5 }, parts: () => measure(5, 8, true) },
      { text: ['In a round hole, it spins and the beam stays still.', 'En un agujero redondo, el eje gira y la viga se queda quieta.'], view: { yaw: 0.7, pitch: 0.3 }, parts: (time) => [beam(240, 200, 0, 5), axle(320, 200, 0.5, 4, time * 1.5, 'in')] },
      { text: ['In a cross hole, it grips. The axle and the gear turn together.', 'En un agujero en cruz, agarra. El eje y el engranaje giran juntos.'], view: { yaw: 0.7, pitch: 0.3 }, parts: (time) => [gear(320, 200, 0, 24, time * 1.2, 'out'), axle(320, 200, 0.5, 4, time * 1.2, 'in')] },
      {
        text: ['This small ring is a bush. Slide it on so nothing falls off.', 'Este anillo pequeño es un buje. Ponlo para que nada se salga.'], view: { yaw: 0.8, pitch: 0.3 },
        parts: (time) => [beam(240, 200, -1, 5), axle(320, 200, 0, 5, 0), gear(320, 200, 0, 24, 0), part('bush', [0, 0, 1 + (1 - go(time)) * 2.6], { tone: 'out' }), part('bush', [0, 0, -2], { tone: 'out' })],
      },
      {
        text: ['Your turn: an axle, a beam, a gear and a bush on each end. Turn it!', 'Te toca: un eje, una viga, un engranaje y un buje en cada punta. ¡Hazlo girar!'], yours: true, view: { yaw: 0.8, pitch: 0.3 },
        parts: (time) => [beam(240, 200, -1, 5), axle(320, 200, 0, 5, time), gear(320, 200, 0, 24, time), part('bush', [0, 0, 1], { tone: 'out', spin: -time }), part('bush', [0, 0, -2], { tone: 'out', spin: -time })],
      },
    ],
  },
  {
    name: ['Gears', 'Los engranajes'],
    steps: [
      { text: ['The teeth of one gear push the teeth of the other.', 'Los dientes de un engranaje empujan los dientes del otro.'], parts: (time) => pair(time, 24, 24) },
      { text: ['Look at the arrows: they always turn opposite ways.', 'Mira las flechas: siempre giran al revés uno del otro.'], view: { yaw: 0.15, pitch: 0.12 }, parts: (time) => pair(time, 24, 24) },
      { text: ['Small moves big: slow, but strong.', 'El pequeño mueve al grande: lento, pero fuerte.'], parts: (time) => pair(time * 1.4, 8, 24) },
      { text: ['Big moves small: fast, but weak.', 'El grande mueve al pequeño: rápido, pero débil.'], parts: (time) => pair(time * 0.7, 24, 8) },
      { text: ['Your turn: put an 8-tooth and a 24-tooth gear on a beam. Leave one empty hole between their axles.', 'Te toca: pon un engranaje de 8 dientes y uno de 24 en una viga. Deja un agujero libre entre los dos ejes.'], yours: true, parts: (time) => pair(time, 8, 24) },
    ],
  },
  {
    name: ['Make it strong', 'Que no se tuerza'],
    steps: [
      { text: ['Four beams and four pins. Push it, and it folds.', 'Cuatro vigas y cuatro pasadores. Si lo empujas, se dobla.'], parts: (time) => frame(0.3 + swing(time, 0.3), -1) },
      { text: ['Add one beam across. Now it cannot fold: you made triangles.', 'Ponle una viga atravesada. Ya no se dobla: hiciste triángulos.'], parts: (time) => frame(0, go(time)) },
      { text: ['Your turn: two beams of 5, two of 4, and one of 6 across.', 'Te toca: dos vigas de 5, dos de 4 y una de 6 atravesada.'], yours: true, parts: () => frame(0, 1) },
    ],
  },
];


/* ------------------------------------------------- The pneumatic parts kit */

const p2 = (x: number, y: number): Point => ({ x, y });
/** Up and down, like a hand on the pump. */
const beat = (time: number) => (1 - Math.cos(time * 5)) / 2;
/** Fills up, waits, and starts over. */
const fill = (time: number) => Math.min(1, Math.max(0, ((time % 6) - 0.6) / 3));
const front: View = { yaw: 0.3, pitch: 0.22 };
const cyl = (x: number, pos: number, side: number, y = 335) => cylinder(p2(x, y), p2(x, y - 135 - pos * 72), 115, { pos, fill: side });

interface Circuit { press?: number; pos?: number; side?: number; lever?: number; tank?: boolean; gauge?: boolean; level?: number; outputs?: boolean; two?: boolean; }
/** Pump, switch and cylinder, with the parts that each screen adds. */
function circuit({ press = 0, pos = 0, side = 0, lever = 0, tank: store = false, gauge: dial = false, level = 0, outputs = true, two = false }: Circuit): Part[] {
  const hand = pump(p2(70, 330), press, press > 0.1);
  const box3 = valve(p2(345, 175), lever);
  const one = cyl(520, pos, side);
  const on = level > 0.02 || press > 0.1;
  const parts = [...hand.parts, ...box3.parts, ...one.parts, ...(two ? cyl(610, pos, side).parts : [])];
  if (outputs) {
    parts.push(hose(box3.right, p2(0, 24), one.low, p2(-26, 0), side > 0, 0.3), hose(box3.left, p2(0, 22), one.high, p2(-26, 0), side < 0, 1.6));
    if (two) {
      const other = cyl(610, pos, side);
      parts.push(hose(p2(one.low.x - 14, one.low.y), p2(0, 40), other.low, p2(-20, 34), side > 0, 1.2), hose(p2(one.high.x - 14, one.high.y), p2(0, -30), other.high, p2(-20, -24), side < 0, 1.6),
        ...tee(p2(one.low.x - 14, one.low.y)), ...tee(p2(one.high.x - 14, one.high.y)));
    }
  }
  if (!store) return [...parts, hose(hand.out, p2(60, 0), box3.middle, p2(0, 50), on, 0.2)];
  const can = tank(p2(205, 345), level);
  parts.push(...can.parts, hose(hand.out, p2(14, 0), can.a, p2(-8, 0), on, 0.2));
  if (!dial) return [...parts, hose(can.b, p2(20, 0), box3.middle, p2(0, 40), on, 0.3)];
  const clock = gauge(p2(215, 210), level);
  return [...parts, ...clock.parts, ...tee(p2(300, 300)), hose(can.b, p2(12, 0), p2(314, 300), p2(10, 6), on, 0.4), hose(p2(286, 300), p2(-14, 0), clock.nozzle, p2(0, 16), on, 0.2), hose(p2(300, 284), p2(2, -16), box3.middle, p2(0, 22), on, 0.2)];
}
/** The lever goes to one side, the rod follows; then the other side. */
const backAndForth = (time: number) => {
  const x = time % 6;
  const out = x < 3;
  const move = Math.min(1, Math.max(0, ((x % 3) - 0.6) / 1.2));
  return { side: out ? 1 : -1, lever: out ? 1 : -1, pos: out ? move : 1 - move };
};

const three = (time: number, moving: boolean): Part[] => {
  const pos = moving ? go(time) : 0;
  const make = (x: number, barrel: number, r: number, stroke: number) => cylinder(p2(x, 300), p2(x, 300 - barrel - 22 - pos * stroke), barrel, { pos, fill: moving ? 1 : 0 }, r).parts;
  return [...make(230, 78, 0.4, 34), ...make(310, 150, 0.4, 104), ...make(410, 130, 0.85, 84)];
};
const rodOut = (time: number) => (1 - Math.cos(time * 0.5)) / 2;

/** For a 33-piece pneumatic kit: two pumps, two switches, tank, gauge, four cylinders, push rods and joints. */
export const kitLessons: Lesson[] = [
  {
    name: ['Meet the pieces', 'Conoce las piezas'],
    steps: [
      { text: ['This thin tube is the pump. Push and pull it: it makes air.', 'Este tubo delgado es la bomba. La empujas y la jalas: hace aire.'], view: front, parts: (time) => pump(p2(320, 260), beat(time), true).parts },
      { text: ['This is the tank. It saves air for later.', 'Este es el tanque. Guarda aire para después.'], view: front, parts: (time) => tank(p2(320, 200), fill(time)).parts },
      { text: ['This one looks like a clock. The needle shows how much air you have.', 'Este parece un reloj. La aguja muestra cuánto aire tienes.'], view: front, parts: (time) => gauge(p2(320, 200), fill(time)).parts },
      { text: ['The box with a lever is the switch. It decides where the air goes.', 'La cajita con palanca es la llave. Decide a dónde va el aire.'], view: front, parts: (time) => valve(p2(320, 200), Math.sin(time * 1.6)).parts },
      { text: ['These are the cylinders. Air goes in, the rod comes out.', 'Estos son los cilindros. Entra aire y sale la varilla.'], view: front, parts: (time) => three(time, true) },
      { text: ['This little T splits one hose into two.', 'Esta pequeña T divide una manguera en dos.'], view: front, parts: () => [...tee(p2(320, 210)), tube([[-2, -0.25, 0], [-1.2, -0.25, 0], [-0.3, -0.25, 0]], 'base', 0.1), tube([[0.3, -0.25, 0], [1.2, -0.25, 0], [2, -0.25, 0]], 'base', 0.1), tube([[0, 0.1, 0], [0, 0.8, 0], [0, 1.6, 0]], 'base', 0.1)] },
      { text: ['Your turn: put your pieces on the table and find each one.', 'Te toca: pon tus piezas en la mesa y busca cada una.'], yours: true, view: front, parts: () => [...pump(p2(190, 290), 0).parts, ...tank(p2(320, 270), 0).parts, ...gauge(p2(320, 170), 0).parts, ...valve(p2(460, 200), 0).parts] },
    ],
  },
  {
    name: ['First push', 'Primer empujón'],
    steps: [
      { text: ['Cut a piece of hose as long as your hand. Push it onto the pump, all the way.', 'Corta un pedazo de manguera del largo de tu mano. Mételo en la bomba hasta el fondo.'], view: front, parts: () => { const h = pump(p2(240, 280), 0); return [...h.parts, hose(h.out, p2(30, 0), p2(400, 290), p2(-30, 0), false, 0.4)]; } },
      { text: ['The other end goes to the bottom nozzle of a cylinder.', 'La otra punta va en la boquilla de abajo de un cilindro.'], view: front, parts: () => { const h = pump(p2(200, 330), 0); const c = cyl(420, 0, 0); return [...h.parts, ...c.parts, hose(h.out, p2(40, 20), c.low, p2(-30, 0), false)]; } },
      { text: ['Push the pump. The rod comes out!', 'Empuja la bomba. ¡Sale la varilla!'], view: front, parts: (time) => { const pos = fill(time); const h = pump(p2(200, 330), pos < 1 ? beat(time) : 0, true); const c = cyl(420, pos, 1); return [...h.parts, ...c.parts, hose(h.out, p2(40, 20), c.low, p2(-30, 0), true)]; } },
      { text: ['Move the hose to the top nozzle and pump. The rod goes back.', 'Pasa la manguera a la boquilla de arriba y bombea. La varilla regresa.'], view: front, parts: (time) => { const pos = 1 - fill(time); const h = pump(p2(200, 330), pos > 0 ? beat(time) : 0, true); const c = cyl(420, pos, -1); return [...h.parts, ...c.parts, hose(h.out, p2(40, 20), c.high, p2(-40, 0), true)]; } },
      { text: ['Your turn: make the rod go out and back.', 'Te toca: haz que la varilla salga y regrese.'], yours: true, view: front, parts: () => { const h = pump(p2(200, 330), 0); const c = cyl(420, 0.5, 1); return [...h.parts, ...c.parts, hose(h.out, p2(40, 20), c.low, p2(-30, 0), true)]; } },
    ],
  },
  {
    name: ['With the switch', 'Con la llave'],
    steps: [
      { text: ['Hose from the pump to the middle nozzle of the switch.', 'Manguera de la bomba a la boquilla del medio de la llave.'], view: front, parts: () => circuit({ outputs: false }) },
      { text: ['The two outer nozzles go to the two nozzles of the cylinder.', 'Las dos boquillas de afuera van a las dos del cilindro.'], view: front, parts: () => circuit({}) },
      { text: ['Pump, and move the lever: one side pushes out, the other pulls in.', 'Bombea y mueve la palanca: un lado empuja y el otro recoge.'], view: front, parts: (time) => circuit({ ...backAndForth(time), press: beat(time) }) },
      { text: ['Add the tank after the pump. Now you can pump first and move later.', 'Pon el tanque después de la bomba. Ahora puedes bombear primero y mover después.'], view: front, parts: (time) => circuit({ tank: true, level: fill(time), press: fill(time) < 1 ? beat(time) : 0 }) },
      { text: ['Add the gauge with a T. If the needle drops by itself, a hose is loose.', 'Agrega el medidor con una T. Si la aguja baja sola, hay una manguera floja.'], view: front, parts: (time) => circuit({ tank: true, gauge: true, level: fill(time), press: fill(time) < 1 ? beat(time) : 0 }) },
      { text: ['Your turn: build the whole path. Pump, tank, switch, cylinder.', 'Te toca: arma todo el camino. Bomba, tanque, llave, cilindro.'], yours: true, view: front, parts: (time) => circuit({ tank: true, gauge: true, level: 0.6, ...backAndForth(time) }) },
    ],
  },
  {
    name: ['More than one', 'Más de uno'],
    steps: [
      { text: ['Thick is strong. Long reaches far. Small is quick.', 'El grueso es fuerte. El largo llega lejos. El pequeño es rápido.'], view: front, parts: (time) => three(time, true) },
      { text: ['With two T pieces, one switch moves two cylinders.', 'Con dos conectores en T, una llave mueve dos cilindros.'], view: front, parts: (time) => circuit({ two: true, ...backAndForth(time), press: beat(time) }) },
      { text: ['Want them to move separately? Use one switch for each cylinder.', '¿Quieres moverlos por separado? Usa una llave para cada cilindro.'], view: front, parts: (time) => {
        const a = backAndForth(time);
        const b = backAndForth(time * 1.7);
        return [a, b].flatMap((m, i) => { const v = valve(p2(200 + i * 250, 175), m.lever); const c = cyl(310 + i * 250, m.pos, m.side); return [...v.parts, ...c.parts, hose(v.right, p2(0, 24), c.low, p2(-20, 0), m.side > 0, 0.3), hose(v.left, p2(0, 22), c.high, p2(-20, 0), m.side < 0, 1.6)]; });
      } },
      { text: ['Your turn: move two cylinders with a single switch.', 'Te toca: mueve dos cilindros con una sola llave.'], yours: true, view: front, parts: () => circuit({ two: true, pos: 0.6, side: 1, lever: 1 }) },
    ],
  },
  {
    name: ['Rods without air', 'Varillas sin aire'],
    steps: [
      { text: ['This looks like a cylinder, but it has no nozzles. It does not use air.', 'Este parece un cilindro, pero no tiene boquillas. No usa aire.'], view: front, parts: () => pushRod(p2(240, 200), p2(420, 200), 150, 0) },
      { text: ['It has a screw inside. Turn the axle and the rod comes out slowly.', 'Tiene un tornillo adentro. Gira el eje y la varilla sale despacio.'], view: front, parts: (time) => pushRod(p2(200, 200), p2(380 + rodOut(time) * 110, 200), 150, rodOut(time) * 60) },
      { text: ['Let go and it stays there, even with weight on top.', 'Suéltalo y ahí se queda, aunque tenga peso encima.'], view: front, parts: () => [...pushRod(p2(320, 330), p2(320, 110), 130, 0), ...weights(320, 90, 0, 3, 'out')] },
      { text: ['This metal piece joins two axles, and they can bend.', 'Esta pieza de metal une dos ejes, y se pueden doblar.'], view: front, parts: (time) => bentAxle(p2(320, 200), 0.3 + Math.sin(time * 0.8) * 0.3, time * 2) },
      { text: ['Your turn: put an axle in a push rod and turn it with your fingers.', 'Te toca: mete un eje en una varilla y gíralo con los dedos.'], yours: true, view: front, parts: (time) => pushRod(p2(200, 200), p2(380 + rodOut(time) * 110, 200), 150, rodOut(time) * 60) },
    ],
  },
];
