/** The basics, for someone who has never touched these pieces. One idea and one short sentence per screen. */
import type { Both } from './content';
import { t } from './i18n';
import { gearDistance, gearRadius, meshAngle, U } from './mech';
import { axle, beam, beamTo, gear, label, part, pin, turnArrow, type Part, type Tone } from './parts';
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

