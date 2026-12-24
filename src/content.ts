/** Everything the app teaches. Written for people who know nothing about mechanics: plain words first. */
import { t } from './i18n';
import type { State } from './labs';

/** The same text in English and Spanish. */
export type Both = [en: string, es: string];
export const say = (text: Both) => t(text[0], text[1]);

export type Category = 'piece' | 'move' | 'air' | 'build';

export interface Concept {
  id: string;
  cat: Category;
  name: Both;
  /** One line, for cards. */
  short: Both;
  /** The idea, with no jargon. For builds, the mission. */
  what: Both;
  /** Something from daily life that works the same way. */
  like: Both;
  /** What to try in the drawing. */
  task: Both;
  /** One-minute exercise with real pieces. */
  hands?: Both;
  /** The usual problem and how to fix it. */
  oops?: Both;
  /** Only for builds. Hints open one by one; twists take the idea further. */
  build?: { need: Both; hints: Both[]; twists: Both[] };
  lab: string;
  preset?: State;
  links: string[];
}

export const categories: Record<Category, { name: Both; route: string; lead: Both }> = {
  piece: { name: ['Pieces', 'Piezas'], route: 'pieces', lead: ['What each piece is for. Forget the names for now: look at what it does.', 'Para qué sirve cada pieza. Olvida los nombres por ahora: mira lo que hace.'] },
  move: { name: ['Movement', 'Movimiento'], route: 'movement', lead: ['What happens when you put pieces together. Move each drawing and see what changes.', 'Lo que pasa cuando juntas piezas. Mueve cada dibujo y mira qué cambia.'] },
  air: { name: ['Air', 'Aire'], route: 'air', lead: ['Pneumatics from zero, in seven exercises. Pneumatics just means moving things with air. Do them in order.', 'Neumática desde cero, en siete ejercicios. Neumática solo quiere decir mover cosas con aire. Hazlos en orden.'] },
  build: { name: ['Builds', 'Construir'], route: 'builds', lead: ['Missions, not instructions. There are hints if you get stuck, and many right answers.', 'Misiones, no instrucciones. Hay pistas si te atascas, y muchas respuestas correctas.'] },
};

export const concepts: Concept[] = [
  {
    id: 'beam', cat: 'piece', lab: 'beam', links: ['pin', 'triangle', 'lever'],
    name: ['Beam', 'Viga'],
    short: ['The bone of everything you build.', 'El hueso de todo lo que construyes.'],
    what: ['A long bar full of holes. It gives your build its shape and holds everything else in place.', 'Una barra larga llena de agujeros. Le da forma a tu construcción y sostiene todo lo demás.'],
    like: ['The bones in your arm: they do not move by themselves, but without them nothing holds up.', 'Los huesos de tu brazo: no se mueven solos, pero sin ellos nada se sostiene.'],
    task: ['Slide to change the number of holes. Compare the holes with the spaces between them.', 'Desliza para cambiar los agujeros. Compara los agujeros con los espacios que hay entre ellos.'],
    hands: ['Find three beams and count their holes. People name beams by that number: a “7” has 7 holes.', 'Busca tres vigas y cuenta sus agujeros. Las vigas se nombran por ese número: una “7” tiene 7 agujeros.'],
    oops: ['Two parts do not line up? You probably counted holes on one side and spaces on the other.', '¿Dos partes no coinciden? Seguramente contaste agujeros en un lado y espacios en el otro.'],
  },
  {
    id: 'pin', cat: 'piece', lab: 'pin', preset: { free: 0 }, links: ['beam', 'triangle', 'connector', 'free-pin'],
    name: ['Tight pin', 'Pasador firme'],
    short: ['Joins beams and stays where you leave it.', 'Une vigas y se queda donde lo dejas.'],
    what: ['The little plug that joins two beams. This kind squeezes the hole, so the beams do not swing around. It is the one you will use most.', 'El taquito que une dos vigas. Este tipo aprieta el agujero, así que las vigas no se mueven solas. Es el que más vas a usar.'],
    like: ['The hinge of a stiff laptop screen: it moves if you push, and stays there.', 'La bisagra dura de un portátil: se mueve si empujas, y ahí se queda.'],
    task: ['Press “Push the beam” with each kind of pin. One stays, the other swings.', 'Pulsa “Empujar la viga” con cada tipo de pasador. Uno se queda, el otro se balancea.'],
    hands: ['Join two beams with one black pin and turn them. Now add a second pin: they no longer turn at all.', 'Une dos vigas con un pasador negro y gíralas. Ahora agrega otro pasador: ya no giran nada.'],
    oops: ['Is a part wobbling? One pin is a hinge. Two pins make a firm joint.', '¿Una parte baila? Un pasador es una bisagra. Dos pasadores hacen una unión firme.'],
  },
  {
    id: 'free-pin', cat: 'piece', lab: 'pin', preset: { free: 1 }, links: ['pin', 'crank', 'lever'],
    name: ['Loose pin', 'Pasador suelto'],
    short: ['For parts that have to turn.', 'Para partes que tienen que girar.'],
    what: ['It looks almost the same as the tight pin, but it is smooth and turns easily. Use it wherever something must move.', 'Se parece mucho al pasador firme, pero es liso y gira con facilidad. Úsalo donde algo tenga que moverse.'],
    like: ['A door hinge with oil.', 'La bisagra de una puerta con aceite.'],
    task: ['Drag the blue beam to one side and let go.', 'Arrastra la viga azul hacia un lado y suéltala.'],
    hands: ['Take one of each kind and turn them with your fingers inside a beam. The loose ones are usually grey or tan.', 'Toma uno de cada tipo y gíralos con los dedos dentro de una viga. Los sueltos suelen ser grises o beige.'],
    oops: ['Is your machine hard to move? Look for tight pins in the parts that turn and swap them.', '¿Tu máquina se mueve con dificultad? Busca pasadores firmes en las partes que giran y cámbialos.'],
  },
  {
    id: 'axle', cat: 'piece', lab: 'axle', links: ['axle-size', 'bush', 'gear', 'corner'],
    name: ['Axle', 'Eje'],
    short: ['Carries the turning from one place to another.', 'Lleva el giro de un lugar a otro.'],
    what: ['A bar shaped like a cross. In a cross hole it grabs the piece and turns it. In a round hole it just spins.', 'Una barra con forma de cruz. En un agujero en cruz agarra la pieza y la hace girar. En uno redondo solo da vueltas.'],
    like: ['A key in a lock: the shape is what lets it turn the inside.', 'Una llave en su cerradura: la forma es lo que le permite girar lo de adentro.'],
    task: ['Switch between the round hole and the cross hole. Who turns and who does not?', 'Cambia entre el agujero redondo y el agujero en cruz. ¿Quién gira y quién no?'],
    hands: ['Put an axle through a beam (round hole) with a gear (cross hole) on it. Turn the gear: the axle turns, the beam does not.', 'Pasa un eje por una viga (agujero redondo) y ponle un engranaje (agujero en cruz). Gira el engranaje: el eje gira, la viga no.'],
    oops: ['Is the axle bending or shaking? Hold it with two beams, one on each side.', '¿El eje se dobla o tiembla? Sostenlo con dos vigas, una a cada lado.'],
  },
  {
    id: 'axle-size', cat: 'piece', lab: 'axleSize', links: ['axle', 'beam', 'bush'],
    name: ['How long is this axle?', '¿De cuánto es este eje?'],
    short: ['Measure it with the dots of a brick.', 'Mídelo con los puntos de un bloque.'],
    what: ['Axles are measured in dots, the round bumps on top of a brick. An axle as long as 5 dots in a row is a 5.', 'Los ejes se miden en puntos, los botoncitos redondos de los bloques. Un eje tan largo como 5 puntos en fila es de 5.'],
    like: ['Shoe sizes: you say one number and everybody knows which one you need.', 'La talla de los zapatos: dices un número y todos saben cuál necesitas.'],
    task: ['Move the axle size. Then measure it with a beam: the number does not change.', 'Cambia el tamaño del eje. Luego mídelo con una viga: el número no cambia.'],
    hands: ['Put one end of the axle level with the edge of a brick or beam. Count the dots or holes it covers. The life-size ruler here works too.', 'Pon una punta del eje a ras del borde de un bloque o una viga. Cuenta los puntos o agujeros que tapa. También sirve la regleta de tamaño real.'],
    oops: ['Between two numbers? Check that it starts exactly at the edge, not at the middle of the first dot.', '¿Queda entre dos números? Revisa que empiece justo en el borde, no en el centro del primer punto.'],
  },
  {
    id: 'bush', cat: 'piece', lab: 'bush', links: ['axle', 'gear'],
    name: ['Bush', 'Buje'],
    short: ['The stopper that keeps things in place.', 'El tope que mantiene todo en su sitio.'],
    what: ['A small ring that slides on the axle and grips it. It stops gears and wheels from wandering off.', 'Un anillo pequeño que entra en el eje y lo aprieta. Evita que los engranajes y las ruedas se paseen.'],
    like: ['The clip that keeps weights from sliding off a gym bar.', 'El seguro que evita que las pesas se salgan de la barra del gimnasio.'],
    task: ['Watch the gear without bushes, then add them.', 'Mira el engranaje sin bujes y luego agrégalos.'],
    hands: ['Build an axle with a gear in the middle and shake it. Add a bush on each side and shake it again.', 'Arma un eje con un engranaje en medio y sacúdelo. Agrega un buje a cada lado y sacúdelo otra vez.'],
    oops: ['Does it stop turning when you add the bush? It is pressed against the beam. Pull it back just a hair.', '¿Deja de girar al poner el buje? Está apretado contra la viga. Sepáralo apenas un pelito.'],
  },
  {
    id: 'connector', cat: 'piece', lab: 'connector', links: ['beam', 'pin'],
    name: ['Corner connector', 'Conector de esquina'],
    short: ['Turns a flat build into a 3D one.', 'Convierte algo plano en algo 3D.'],
    what: ['Pins can only stack beams like pancakes. This piece has holes facing two ways, so a beam can go off in a new direction.', 'Los pasadores solo apilan vigas como panqueques. Esta pieza tiene agujeros hacia dos lados, y así una viga puede salir en otra dirección.'],
    like: ['The corner of a box, where the bottom becomes a wall.', 'La esquina de una caja, donde el fondo se convierte en pared.'],
    task: ['Join the new beam and notice which way the holes of each beam face.', 'Une la viga nueva y fíjate hacia dónde miran los agujeros de cada una.'],
    hands: ['Look for the pieces with holes on more than one side. Use two of them to make a beam stand up.', 'Busca las piezas que tienen agujeros en más de un lado. Usa dos para poner una viga de pie.'],
    oops: ['Stuck while building? Ask yourself: which way do I need this hole to face?', '¿Te atascaste construyendo? Pregúntate: ¿hacia dónde necesito que mire este agujero?'],
  },
  {
    id: 'gear', cat: 'piece', lab: 'gear', links: ['axle', 'gears', 'direction', 'worm', 'rack'],
    name: ['Gear', 'Engranaje'],
    short: ['A wheel with teeth that pushes other wheels.', 'Una rueda con dientes que empuja a otras ruedas.'],
    what: ['The teeth lock with the teeth of the next gear, so it cannot slip. The number of teeth tells you its size.', 'Los dientes se meten entre los del vecino, así que no puede resbalar. El número de dientes te dice su tamaño.'],
    like: ['The fingers of your two hands woven together: move one hand and the other must follow.', 'Los dedos de tus dos manos entrelazados: mueves una y la otra tiene que seguirla.'],
    task: ['Choose a size and drag the gear to turn it.', 'Elige un tamaño y arrastra el engranaje para girarlo.'],
    hands: ['Sort your gears from small to large and count the teeth. Common ones have 8, 12, 16, 20, 24 or 40.', 'Ordena tus engranajes de menor a mayor y cuenta los dientes. Los comunes tienen 8, 12, 16, 20, 24 o 40.'],
    oops: ['Does it click and jump? The gears are too far apart, or the axles are not held firmly.', '¿Hace clic y salta? Los engranajes están muy separados, o los ejes no están bien sujetos.'],
  },
  {
    id: 'triangle', cat: 'move', lab: 'triangle', links: ['beam', 'pin', 'bridge', 'crane'],
    name: ['Make it strong', 'Que no se tuerza'],
    short: ['The triangle trick.', 'El truco del triángulo.'],
    what: ['A rectangle folds when you push it. A triangle cannot. If something is weak, add one beam across it to make triangles.', 'Un rectángulo se dobla si lo empujas. Un triángulo no puede. Si algo está flojo, ponle una viga atravesada para formar triángulos.'],
    like: ['Look at cranes, bridges and bicycle frames: they are full of triangles.', 'Mira las grúas, los puentes y los cuadros de bicicleta: están llenos de triángulos.'],
    task: ['Push the rectangle all the way. Then add the diagonal and push again.', 'Empuja el rectángulo hasta el final. Luego agrega la diagonal y empuja otra vez.'],
    hands: ['Join two beams of 5 holes and two of 4 with one pin per corner. Push it. Now add a beam of 6 from corner to corner.', 'Une dos vigas de 5 agujeros y dos de 4 con un pasador en cada esquina. Empújala. Ahora agrega una viga de 6 de esquina a esquina.'],
    oops: ['The diagonal does not reach a hole? It only fits with some sizes. 4, 5 and 6 holes always works.', '¿La diagonal no llega a un agujero? Solo encaja con algunas medidas. 4, 5 y 6 agujeros siempre funciona.'],
  },
  {
    id: 'lever', cat: 'move', lab: 'lever', links: ['beam', 'free-pin', 'barrier', 'bird', 'air-arm'],
    name: ['Lift with less effort', 'Levantar con menos esfuerzo'],
    short: ['The seesaw trick, also called a lever.', 'El truco del sube y baja, también llamado palanca.'],
    what: ['A bar resting on one point. The farther you push from that point, the easier it is to lift, but you have to move your end more.', 'Una barra apoyada en un punto. Mientras más lejos de ese punto empujes, más fácil es levantar, pero tienes que mover más tu lado.'],
    like: ['A seesaw: a child can lift an adult if the adult sits close to the middle.', 'Un sube y baja: un niño puede levantar a un adulto si el adulto se sienta cerca del centro.'],
    task: ['Lift the 4 blocks using only 1. Where do you put the pivot point?', 'Levanta los 4 bloques usando solo 1. ¿Dónde pones el punto de apoyo?'],
    hands: ['Put a long beam on a loose pin and hang something at one end. Try pushing close to the pin, then far from it.', 'Pon una viga larga en un pasador suelto y cuelga algo en una punta. Prueba a empujar cerca del pasador y luego lejos.'],
    oops: ['Need it to move farther instead of stronger? Do the opposite: push close to the pivot.', '¿Necesitas que se mueva más lejos y no con más fuerza? Haz lo contrario: empuja cerca del apoyo.'],
  },
  {
    id: 'gears', cat: 'move', lab: 'gears', preset: { in: 8, out: 24, idler: 0 }, links: ['gear', 'direction', 'corner', 'worm', 'fan'],
    name: ['Fast or strong', 'Rápido o fuerte'],
    short: ['What big and small gears are for.', 'Para qué sirven los engranajes grandes y pequeños.'],
    what: ['Small moves big: slow and strong. Big moves small: fast and weak. You never get both for free.', 'Pequeño mueve a grande: lento y fuerte. Grande mueve a pequeño: rápido y débil. Nunca te dan las dos cosas gratis.'],
    like: ['Bicycle gears: an easy one to climb slowly, a hard one to go fast.', 'Los cambios de la bici: uno suave para subir despacio, uno duro para ir rápido.'],
    task: ['Try 8 → 40 and then 40 → 8. Watch which one goes faster.', 'Prueba 8 → 40 y luego 40 → 8. Mira cuál va más rápido.'],
    hands: ['Mesh an 8 and a 24 on a beam, 2 spaces apart. Turn the 8 and count: three turns for each turn of the 24.', 'Junta un 8 y un 24 en una viga, a 2 espacios. Gira el 8 y cuenta: tres vueltas por cada vuelta del 24.'],
    oops: ['Is your motor or hand struggling? Put a small gear on your side and a big one on the other.', '¿A tu motor o a tu mano le cuesta? Pon un engranaje pequeño de tu lado y uno grande del otro.'],
  },
  {
    id: 'direction', cat: 'move', lab: 'gears', preset: { in: 24, out: 24, idler: 24 }, links: ['gear', 'gears'],
    name: ['Change direction', 'Cambiar el sentido'],
    short: ['One more gear flips the turning.', 'Un engranaje más invierte el giro.'],
    what: ['Two gears side by side always turn opposite ways. Put a third one in between and the first and last turn the same way.', 'Dos engranajes juntos siempre giran al revés uno del otro. Pon un tercero en medio y el primero y el último giran igual.'],
    like: ['People passing a turn along a line: each one flips it.', 'Una fila de personas que se pasan el giro: cada una lo invierte.'],
    task: ['Take out the gear in between and watch the orange arrow.', 'Quita el engranaje de en medio y mira la flecha naranja.'],
    hands: ['Put three equal gears in a row and turn the first one. Guess which way the last one goes before you do it.', 'Pon tres engranajes iguales en fila y gira el primero. Adivina hacia dónde va el último antes de hacerlo.'],
    oops: ['Three gears in a triangle, all touching, lock up. Nothing can turn.', 'Tres engranajes en triángulo, todos tocándose, se traban. Nada puede girar.'],
  },
  {
    id: 'corner', cat: 'move', lab: 'corner', links: ['axle', 'gears', 'fan'],
    name: ['Turn a corner', 'Doblar la esquina'],
    short: ['From a lying axle to a standing one.', 'De un eje acostado a uno de pie.'],
    what: ['Some gears have slanted teeth, called bevel gears. Two of them meet in a corner, so the turning goes off in a new direction.', 'Algunos engranajes tienen los dientes inclinados; se llaman cónicos. Dos de ellos se juntan en una esquina y así el giro sale hacia otro lado.'],
    like: ['A hand whisk: you turn the handle upright and the beaters spin around below.', 'Un batidor de manivela: giras la manija parada y abajo las varillas dan vueltas.'],
    task: ['Mix 12 and 20 teeth. Besides turning the corner, it can go faster or stronger.', 'Combina 12 y 20 dientes. Además de doblar la esquina, puede ir más rápido o más fuerte.'],
    hands: ['Find two gears with slanted teeth. Hold one flat and one upright with your fingers so they touch, and turn one.', 'Busca dos engranajes con dientes inclinados. Sostén uno acostado y otro parado con los dedos para que se toquen, y gira uno.'],
    oops: ['They push each other apart when there is force. Hold each axle well and add bushes behind them.', 'Se empujan y se separan cuando hay fuerza. Sostén bien cada eje y pon bujes detrás.'],
  },
  {
    id: 'worm', cat: 'move', lab: 'worm', links: ['gear', 'gears', 'crane', 'barrier'],
    name: ['Super strong and self-locking', 'Superfuerte y con freno'],
    short: ['The worm gear: it looks like a screw.', 'El tornillo sin fin: parece un tornillo.'],
    what: ['One full turn of this screw moves the gear by a single tooth. It is slow, very strong, and the gear cannot push it back.', 'Una vuelta completa de este tornillo mueve el engranaje un solo diente. Es lento, muy fuerte, y el engranaje no puede moverlo de vuelta.'],
    like: ['A guitar tuning peg: you turn it easily, but the string cannot unwind it.', 'La clavija de una guitarra: tú la giras fácil, pero la cuerda no puede aflojarla.'],
    task: ['Choose “The gear” as the one that pushes. What happens?', 'Elige que empuje “El engranaje”. ¿Qué pasa?'],
    hands: ['Mount the worm on an axle touching a 24-tooth gear. Turn the worm. Then try to turn the gear.', 'Monta el tornillo en un eje tocando un engranaje de 24. Gira el tornillo. Luego intenta girar el engranaje.'],
    oops: ['Never force the gear by hand: you can damage the teeth. Only the worm drives.', 'Nunca fuerces el engranaje con la mano: puedes dañar los dientes. Solo manda el tornillo.'],
  },
  {
    id: 'rack', cat: 'move', lab: 'rack', links: ['gear', 'steering'],
    name: ['From turning to sliding', 'De girar a deslizar'],
    short: ['A gear on a straight strip of teeth.', 'Un engranaje sobre una tira recta de dientes.'],
    what: ['The strip is called a rack: a gear that was rolled out flat. The round gear turns and the strip slides.', 'La tira se llama cremallera: es un engranaje estirado. El engranaje redondo gira y la tira se desliza.'],
    like: ['Rolling a pencil under your hand: the pencil turns and your hand moves forward.', 'Rodar un lápiz bajo tu mano: el lápiz gira y tu mano avanza.'],
    task: ['Drag the gear left and right. Then change its size.', 'Arrastra el engranaje a un lado y al otro. Luego cambia su tamaño.'],
    hands: ['Put a rack on the table with its teeth up and roll a gear on it. Now hold the gear still and turn it: the rack moves.', 'Pon una cremallera en la mesa con los dientes hacia arriba y rueda un engranaje encima. Ahora deja el engranaje en su lugar y gíralo: se mueve la cremallera.'],
    oops: ['Does the rack lift off? It needs something above or below to guide it, like a rail.', '¿La cremallera se levanta? Necesita algo que la guíe por arriba o por abajo, como un riel.'],
  },
  {
    id: 'crank', cat: 'move', lab: 'crank', links: ['free-pin', 'bird', 'cylinder'],
    name: ['Back and forth', 'Ir y venir'],
    short: ['Turn in circles, get a push and a pull.', 'Das vueltas y sale un empujón y un jalón.'],
    what: ['Join a rod to a wheel, away from its center. When the wheel turns, the rod goes back and forth. It brings legs, beaks and saws to life.', 'Une una barra a una rueda, lejos del centro. Cuando la rueda gira, la barra va y viene. Así cobran vida patas, picos y sierras.'],
    like: ['Your leg on a bicycle pedal: the knee goes up and down, the pedal goes around.', 'Tu pierna en el pedal de la bici: la rodilla sube y baja, el pedal da vueltas.'],
    task: ['Compare a crank of 1 and 2 spaces. How far does the orange part go?', 'Compara la manivela de 1 y de 2 espacios. ¿Qué tan lejos llega la parte naranja?'],
    hands: ['Put a loose pin in an outer hole of a 40-tooth gear and hang a beam from it. Turn the gear and hold the other end in a straight line.', 'Pon un pasador suelto en un agujero exterior de un engranaje de 40 y cuélgale una viga. Gira el engranaje y guía la otra punta en línea recta.'],
    oops: ['Does it get stuck? Use loose pins at both ends of the rod.', '¿Se atasca? Usa pasadores sueltos en las dos puntas de la barra.'],
  },
  {
    id: 'push-rod', cat: 'move', lab: 'pushRod', links: ['worm', 'axle', 'dump', 'bent-axle'],
    name: ['The rod that pushes by turning', 'La varilla que empuja al girar'],
    short: ['Looks like a cylinder, but uses no air.', 'Parece un cilindro, pero no usa aire.'],
    what: ['It is called a linear actuator. There is a screw inside: turn the axle at its end and the rod slowly comes out. It is strong and stays where you leave it.', 'Se llama actuador lineal. Tiene un tornillo adentro: giras el eje de la punta y la varilla sale despacio. Es fuerte y se queda donde la dejas.'],
    like: ['A glue stick: you turn the bottom and the glue comes up.', 'Una barra de pegamento: giras abajo y el pegamento sube.'],
    task: ['Let go of the axle while the rod is out. Does it go back?', 'Suelta el eje cuando la varilla esté afuera. ¿Se regresa?'],
    hands: ['Look for a tube with no hose nozzles and a cross hole at one end. Put an axle in and turn it with your fingers.', 'Busca un tubo sin boquillas para manguera y con un agujero en cruz en una punta. Mete un eje y gíralo con los dedos.'],
    oops: ['Does it click? It reached the end. Turn the other way and never pull the rod by force.', '¿Suena clic? Llegó al final. Gira al otro lado y nunca jales la varilla a la fuerza.'],
  },
  {
    id: 'bent-axle', cat: 'move', lab: 'bent', links: ['axle', 'corner', 'push-rod'],
    name: ['An axle that bends', 'Un eje que se dobla'],
    short: ['The universal joint.', 'La unión universal.'],
    what: ['This joint connects two axles that do not point the same way. You turn one and the other turns too.', 'Esta unión conecta dos ejes que no apuntan al mismo lado. Giras uno y el otro también gira.'],
    like: ['Your wrist: your hand can point somewhere else and still turn with your arm.', 'Tu muñeca: la mano puede apuntar a otro lado y aun así girar con el brazo.'],
    task: ['Bend it more and more while it turns.', 'Dóblalo cada vez más mientras gira.'],
    hands: ['Put an axle in each side of the joint. Hold one loosely, bend it, and turn the other.', 'Pon un eje en cada lado de la unión. Sostén uno sin apretar, dóblalo y gira el otro.'],
    oops: ['Does it flop around? Hold both axles with beams, close to the joint.', '¿Se cae para los lados? Sostén los dos ejes con vigas, cerca de la unión.'],
  },
  {
    id: 'cylinder', cat: 'air', lab: 'airDirect', links: ['crank', 'valve'],
    name: ['1. Your first push', '1. Tu primer empujón'],
    short: ['Pump, one hose and a cylinder.', 'Bomba, una manguera y un cilindro.'],
    what: ['The pump pushes air through the hose. The air fills the cylinder, a tube with a sliding disc and a rod, and pushes the rod out. It has two nozzles: one side pushes out, the other pulls in.', 'La bomba empuja aire por la manguera. El aire llena el cilindro, un tubo con un disco que se desliza y una varilla, y empuja la varilla hacia afuera. Tiene dos boquillas: una empuja y la otra recoge.'],
    like: ['Blowing into a syringe: the air has nowhere to go, so it moves the plunger.', 'Soplar dentro de una jeringa: el aire no tiene a dónde ir, así que mueve el émbolo.'],
    task: ['Push the pump three times. Then move the hose to B and pump three more.', 'Empuja la bomba tres veces. Luego pasa la manguera a B y bombea tres veces más.'],
    hands: ['Find these in your set. The pump is the piece you push: usually a thin tube you push and pull, sometimes a wide one with a spring. The cylinder is a tube with a rod and two nozzles. Connect them with one hose and press the pump.', 'Búscalos en tu set. La bomba es la que se empuja: casi siempre un tubo delgado que empujas y jalas, a veces una ancha con resorte. El cilindro es un tubo con una varilla y dos boquillas. Conéctalos con una manguera y presiona la bomba.'],
    oops: ['Nothing moves? Push the hose on all the way, and leave the other nozzle open so the old air can leave.', '¿No se mueve nada? Mete la manguera hasta el fondo y deja libre la otra boquilla para que salga el aire viejo.'],
  },
  {
    id: 'valve', cat: 'air', lab: 'airValve', links: ['cylinder', 'tank', 'air-arm'],
    name: ['2. The switch', '2. La llave'],
    short: ['Out, stop and in, without moving hoses.', 'Afuera, alto y adentro, sin cambiar mangueras.'],
    what: ['The switch, also called a valve, decides where the air goes. One side: the rod comes out. The other side: it goes back. In the middle: closed. While one side fills, the switch lets the air out of the other.', 'La llave, también llamada válvula, decide a dónde va el aire. A un lado, la varilla sale. Al otro, regresa. En el medio, cerrada. Mientras un lado se llena, la llave deja salir el aire del otro.'],
    like: ['A railway switch, but for air.', 'Un cambio de vías de tren, pero para el aire.'],
    task: ['Pump three times with the switch closed. Nothing moves! Now open it.', 'Bombea tres veces con la llave cerrada. ¡No se mueve nada! Ahora ábrela.'],
    hands: ['The switch is the small box with a lever and three nozzles in a row. Middle nozzle: hose from the pump. The two outer ones: one hose to each nozzle of the cylinder.', 'La llave es la cajita con palanca y tres boquillas en fila. Boquilla del medio: manguera de la bomba. Las dos de afuera: una manguera a cada boquilla del cilindro.'],
    oops: ['Does it move the wrong way? Nothing is broken. Swap the two hoses on the cylinder. And that “psst” is normal: it is the old air leaving.', '¿Se mueve al revés? No hay nada roto. Intercambia las dos mangueras del cilindro. Y ese “psst” es normal: es el aire viejo saliendo.'],
  },
  {
    id: 'tank', cat: 'air', lab: 'airTank', links: ['valve', 'air-arm', 'air-claw'],
    name: ['3. Save air for later', '3. Guardar aire'],
    short: ['The tank works like a battery.', 'El tanque funciona como una batería.'],
    what: ['Without a tank, you pump for every move. With a tank, you pump first, store the air, and then make several moves in a row.', 'Sin tanque, bombeas para cada movimiento. Con tanque, primero bombeas, guardas el aire y luego haces varios movimientos seguidos.'],
    like: ['A water bottle filled before the walk, instead of looking for a tap each time.', 'Una botella de agua que llenas antes de caminar, en vez de buscar una llave cada vez.'],
    task: ['Fill the tank with 12 pushes. Watch the round gauge. How many moves can you make before it is empty?', 'Llena el tanque empujando 12 veces. Mira el medidor redondo. ¿Cuántos movimientos logras antes de que se vacíe?'],
    hands: ['The tank is the closed container with a nozzle at each end. Put it between the pump and the switch. If you have the round gauge, add it with a T: the needle shows how much air is left. No tank in your set? Skip this one: everything else works without it.', 'El tanque es el recipiente cerrado con una boquilla en cada punta. Ponlo entre la bomba y la llave. Si tienes el medidor redondo, agrégalo con una T: la aguja muestra cuánto aire queda. ¿Tu set no trae? Sáltate este: todo lo demás funciona sin él.'],
    oops: ['Does it empty by itself? Air escapes from a loose hose. Listen for it, and push the hoses in again.', '¿Se vacía solo? El aire se escapa por una manguera floja. Escucha dónde suena y vuelve a meter las mangueras.'],
  },
  {
    id: 'air-arm', cat: 'air', lab: 'airArm', links: ['lever', 'valve', 'tank', 'crane'],
    name: ['4. An arm that lifts', '4. Un brazo que levanta'],
    short: ['A small push becomes a big move.', 'Un empujón corto se vuelve un gran movimiento.'],
    what: ['The rod only moves a little. Push a beam close to its pivot, and the far end moves a lot. That is how a digger works.', 'La varilla se mueve poquito. Pero si empuja una viga cerca de su punto de apoyo, la otra punta se mueve muchísimo. Así funciona una excavadora.'],
    like: ['Your own arm: the muscle shortens a little and your hand goes all the way up.', 'Tu propio brazo: el músculo se encoge un poquito y tu mano sube hasta arriba.'],
    task: ['Pump, lift the load, close the switch half way and see if it holds.', 'Bombea, sube la carga, cierra la llave a la mitad y mira si se sostiene.'],
    hands: ['Hang a beam from a loose pin. Join the rod 2 holes away from it, and the bottom of the cylinder to the base with another loose pin.', 'Sostén una viga con un pasador suelto. Une la varilla a 2 agujeros de él, y la parte de abajo del cilindro a la base con otro pasador suelto.'],
    oops: ['Is it stuck? The cylinder has to tilt as the arm goes up. Fix it with one loose pin at each end, never two.', '¿Se traba? El cilindro tiene que inclinarse cuando el brazo sube. Sujétalo con un solo pasador suelto en cada punta, nunca dos.'],
  },
  {
    id: 'air-claw', cat: 'air', lab: 'airClaw', links: ['tank', 'lever', 'air-lab'],
    name: ['5. A claw that grabs', '5. Una garra que agarra'],
    short: ['One push moves two fingers.', 'Un empujón mueve dos dedos.'],
    what: ['One rod pushes two levers at the same time. Each lever is a finger. The rod goes out and they open; it goes in and they close.', 'Una varilla empuja dos palancas a la vez. Cada palanca es un dedo. La varilla sale y se abren; entra y se cierran.'],
    like: ['Kitchen tongs moved from the bottom.', 'Unas pinzas de cocina movidas desde abajo.'],
    task: ['Open the claw, close it, and leave the switch in the middle.', 'Abre la garra, ciérrala y deja la llave en el medio.'],
    hands: ['Use two bent beams as fingers, each on its own loose pin. Join their inner ends to the rod. Try to pick up a paper ball.', 'Usa dos vigas dobladas como dedos, cada una en su propio pasador suelto. Une las puntas de adentro a la varilla. Intenta levantar una bola de papel.'],
    oops: ['Does it drop things? Add something soft or rubbery to the fingertips: grip matters more than force.', '¿Se le caen las cosas? Pon algo blando o de goma en las puntas: el agarre importa más que la fuerza.'],
  },
  {
    id: 'air-sizes', cat: 'air', lab: 'airSizes', links: ['cylinder', 'air-lab', 'dump', 'push-rod'],
    name: ['6. Small, long or thick', '6. Pequeño, largo o grueso'],
    short: ['Which cylinder to choose.', 'Qué cilindro elegir.'],
    what: ['Thick means strong. Long means it reaches far. Small means quick. The bigger it is, the more air it needs.', 'Grueso es fuerte. Largo llega lejos. Pequeño es rápido. Mientras más grande, más aire necesita.'],
    like: ['Pushing a door with your whole hand or with one finger: more surface, more push.', 'Empujar una puerta con toda la mano o con un dedo: más superficie, más empuje.'],
    task: ['Pump each cylinder until its rod is all the way out. Count the pushes.', 'Bombea cada cilindro hasta que la varilla salga del todo. Cuenta los empujones.'],
    hands: ['Connect the pump to one cylinder, then another. Put the same book on each rod. Which one lifts it?', 'Conecta la bomba a un cilindro y luego a otro. Pon el mismo libro sobre cada varilla. ¿Cuál lo levanta?'],
    oops: ['Not strong enough? Do not just pump harder: change to the thick one, or push farther from the hinge.', '¿Le falta fuerza? No solo bombees más duro: cambia al grueso, o empuja más lejos de la bisagra.'],
  },
  {
    id: 'air-lab', cat: 'air', lab: 'airArm', links: ['air-claw', 'air-arm', 'barrier'],
    name: ['7. Your own air machine', '7. Tu propia máquina de aire'],
    short: ['Now you decide what moves.', 'Ahora tú decides qué se mueve.'],
    what: ['Mission: make something open, lift or jump using one cylinder and one switch. A door, a mouth, a dump truck, a trap for a toy.', 'Misión: haz que algo se abra, se levante o salte con un cilindro y una llave. Una puerta, una boca, un volquete, una trampa para un juguete.'],
    like: ['Bus doors: that “psst” when they open is a cylinder too.', 'Las puertas de los buses: ese “psst” al abrirse también es un cilindro.'],
    task: ['Watch where the rod pushes the arm. Your machine needs the same: a pivot, a place to push and something that moves.', 'Mira dónde empuja la varilla al brazo. Tu máquina necesita lo mismo: un apoyo, un lugar donde empujar y algo que se mueva.'],
    build: {
      need: ['1 pump, 1 switch, 1 cylinder, 3 hoses, some beams and loose pins', '1 bomba, 1 llave, 1 cilindro, 3 mangueras, algunas vigas y pasadores sueltos'],
      hints: [
        ['Build the moving part first and move it with your hand. No air yet.', 'Primero arma la parte que se mueve y muévela con la mano. Todavía sin aire.'],
        ['Hold the cylinder next to it, rod in. Then pull the rod out by hand. Does the part move as you want?', 'Acerca el cilindro con la varilla adentro. Luego sácala con la mano. ¿La parte se mueve como quieres?'],
        ['Fix both ends of the cylinder with loose pins and connect the hoses at the very end.', 'Sujeta las dos puntas del cilindro con pasadores sueltos y conecta las mangueras al final de todo.'],
      ],
      twists: [
        ['Join two cylinders with T-shaped hose connectors, so one switch moves both.', 'Une dos cilindros con conectores en T para que una sola llave mueva los dos.'],
        ['Use two switches and make a machine that lifts and then grabs.', 'Usa dos llaves y haz una máquina que levante y luego agarre.'],
      ],
    },
    oops: ['Only use the toy pump. Never connect a bicycle pump or a compressor, and keep your face away from the hoses.', 'Usa solo la bomba del juguete. Nunca conectes una bomba de bicicleta ni un compresor, y aleja la cara de las mangueras.'],
  },
  {
    id: 'dump', cat: 'build', lab: 'dump', links: ['air-sizes', 'push-rod', 'lever'],
    name: ['A dump truck', 'Un volquete'],
    short: ['Uses: a cylinder or a push rod.', 'Usa: un cilindro o una varilla que gira.'],
    what: ['Mission: make a box that tips over and empties itself.', 'Misión: haz una caja que se incline y se vacíe sola.'],
    like: ['Real dump trucks: the shiny tube under the bed is a cylinder.', 'Los volquetes de verdad: el tubo brillante debajo de la caja es un cilindro.'],
    task: ['Compare air with the push rod. Which one is faster? Which one stops better?', 'Compara el aire con la varilla que gira. ¿Cuál es más rápido? ¿Cuál se detiene mejor?'],
    build: {
      need: ['Beams, 4 or more loose pins, 1 cylinder (pump, switch, hoses) or 1 push rod, a small box', 'Vigas, 4 o más pasadores sueltos, 1 cilindro (bomba, llave, mangueras) o 1 varilla que gira, una cajita'],
      hints: [
        ['Join the box to the base with two loose pins at the back. That is the hinge.', 'Une la caja a la base con dos pasadores sueltos atrás. Esa es la bisagra.'],
        ['Lift the box with your finger and notice where it is easy. The rod goes there.', 'Levanta la caja con un dedo y fíjate dónde es fácil. Ahí va la varilla.'],
        ['Both ends of the cylinder need one loose pin each, because it tilts while it pushes.', 'Las dos puntas del cilindro necesitan un pasador suelto cada una, porque se inclina mientras empuja.'],
      ],
      twists: [['Add wheels and a back door that opens by itself.', 'Ponle ruedas y una puerta trasera que se abra sola.'], ['Turn the push rod with a motor.', 'Gira la varilla con un motor.']],
    },
  },
  {
    id: 'croc', cat: 'build', lab: 'croc', links: ['cylinder', 'valve', 'lever'],
    name: ['A crocodile that bites', 'Un cocodrilo que muerde'],
    short: ['Uses: one small cylinder and one switch.', 'Usa: un cilindro pequeño y una llave.'],
    what: ['Mission: make a mouth that snaps shut when you move the switch.', 'Misión: haz una boca que se cierre de golpe cuando mueves la llave.'],
    like: ['A stapler, with somebody pushing from behind.', 'Una engrapadora, con alguien empujando desde atrás.'],
    task: ['Open and bite. Watch how little the rod moves.', 'Abre y muerde. Mira qué poquito se mueve la varilla.'],
    build: {
      need: ['1 small cylinder, 1 pump, 1 switch, hoses, 2 long beams, loose pins', '1 cilindro pequeño, 1 bomba, 1 llave, mangueras, 2 vigas largas, pasadores sueltos'],
      hints: [
        ['Make two jaws with one loose pin as a hinge. Leave 2 holes behind the hinge.', 'Haz dos mandíbulas con un pasador suelto como bisagra. Deja 2 agujeros detrás de la bisagra.'],
        ['Push that short end with your finger: the mouth moves. The rod goes right there.', 'Empuja esa punta corta con el dedo: la boca se mueve. Justo ahí va la varilla.'],
        ['Fix the other end of the cylinder to the body. Then connect the hoses.', 'Sujeta la otra punta del cilindro al cuerpo. Después conecta las mangueras.'],
      ],
      twists: [['Add the tank, fill it, and it bites the moment you touch the switch.', 'Agrega el tanque, llénalo, y muerde apenas tocas la llave.'], ['Use a T and a second cylinder to move the tail too.', 'Usa una T y otro cilindro para mover también la cola.']],
    },
  },
  {
    id: 'robot', cat: 'build', lab: 'robot', links: ['air-arm', 'air-claw', 'tank'],
    name: ['A robot arm with two switches', 'Un brazo robot con dos llaves'],
    short: ['Uses: two cylinders, two switches and the tank.', 'Usa: dos cilindros, dos llaves y el tanque.'],
    what: ['Mission: pick up a small ball and put it somewhere else, using only the switches.', 'Misión: recoge una bolita y ponla en otro lado usando solo las llaves.'],
    like: ['The claw machine at the arcade.', 'La máquina de la garra en los juegos.'],
    task: ['Grab the ball and lift it. What happens if you lift first?', 'Agarra la bola y súbela. ¿Qué pasa si subes primero?'],
    build: {
      need: ['2 cylinders, 2 switches, 1 pump, the tank, 1 T connector for the hoses, beams, loose pins', '2 cilindros, 2 llaves, 1 bomba, el tanque, 1 conector en T para las mangueras, vigas, pasadores sueltos'],
      hints: [
        ['Build two separate things: an arm that lifts, and a hand that closes. Test each one alone.', 'Arma dos cosas separadas: un brazo que sube y una mano que se cierra. Prueba cada una sola.'],
        ['After the tank, put a T: one hose to the middle nozzle of each switch.', 'Después del tanque pon una T: una manguera a la boquilla del medio de cada llave.'],
        ['Use the small cylinder for the hand, so the arm has less weight to lift.', 'Usa el cilindro pequeño para la mano, así el brazo tiene menos peso que levantar.'],
      ],
      twists: [['Make it turn from side to side too.', 'Haz que también gire a los lados.'], ['Race: who moves five balls faster?', 'Carrera: ¿quién mueve cinco bolas más rápido?']],
    },
  },
  {
    id: 'bridge', cat: 'build', lab: 'bridge', links: ['triangle', 'beam'],
    name: ['A bridge that holds a book', 'Un puente que aguante un libro'],
    short: ['Uses: triangles.', 'Usa: triángulos.'],
    what: ['Mission: cross a gap about two hands wide between two tables, and hold a book on top.', 'Misión: cruza un hueco de dos palmos entre dos mesas y aguanta un libro encima.'],
    like: ['Old railway bridges, with all those crossed bars.', 'Los puentes de tren antiguos, con todas esas barras cruzadas.'],
    task: ['Add weight without triangles. Then with triangles.', 'Pon peso sin triángulos. Luego con triángulos.'],
    build: {
      need: ['Beams, lots of tight pins, a few corner connectors', 'Vigas, muchos pasadores firmes, algunos conectores de esquina'],
      hints: [
        ['Build one flat side first, lying on the table.', 'Arma primero un solo lado, acostado en la mesa.'],
        ['Press on it with a finger. Wherever it folds, there is a rectangle: add a diagonal.', 'Presiónalo con un dedo. Donde se doble hay un rectángulo: ponle una diagonal.'],
        ['Make a second equal side and join both with beams across.', 'Haz otro lado igual y une los dos con vigas atravesadas.'],
      ],
      twists: [['Remove pieces one by one. How few can it have and still hold?', 'Quita piezas una por una. ¿Con cuántas menos sigue aguantando?'], ['Make the middle open for boats.', 'Haz que el centro se abra para los barcos.']],
    },
  },
  {
    id: 'fan', cat: 'build', lab: 'fan', links: ['gears', 'corner', 'axle'],
    name: ['A fan with a crank', 'Un ventilador de manivela'],
    short: ['Uses: big gear moves small gear.', 'Usa: engranaje grande mueve a pequeño.'],
    what: ['Mission: turn a handle slowly and make the blades go so fast you feel the air.', 'Misión: gira una manija despacio y haz que las aspas vayan tan rápido que sientas el aire.'],
    like: ['A salad spinner: your hand goes slow, the basket flies.', 'El centrifugador de ensalada: tu mano va lento, la canasta vuela.'],
    task: ['Change the crank gear and compare the blades.', 'Cambia el engranaje de la manivela y compara las aspas.'],
    build: {
      need: ['1 big gear, 1 small gear, 2 axles, bushes, beams, something light for the blades (cardboard works)', '1 engranaje grande, 1 pequeño, 2 ejes, bujes, vigas, algo liviano para las aspas (sirve cartón)'],
      hints: [
        ['Your hand goes on the big gear. The blades go on the small one.', 'Tu mano va en el engranaje grande. Las aspas van en el pequeño.'],
        ['Hold each axle with two beams, one in front and one behind.', 'Sostén cada eje con dos vigas, una adelante y otra atrás.'],
        ['40 and 8 teeth need 3 spaces between axles.', 'Los de 40 y 8 dientes necesitan 3 espacios entre ejes.'],
      ],
      twists: [['Add a second pair of gears: 5 × 5 = 25 turns for each of yours. Will your hand be strong enough?', 'Agrega otro par de engranajes: 5 × 5 = 25 vueltas por cada una tuya. ¿Tendrá fuerza tu mano?'], ['Turn it into a launcher for a spinning top.', 'Conviértelo en un lanzador de trompos.']],
    },
  },
  {
    id: 'crane', cat: 'build', lab: 'crane', links: ['worm', 'triangle', 'air-arm'],
    name: ['A crane that never lets go', 'Una grúa que no suelta'],
    short: ['Uses: worm gear and triangles.', 'Usa: tornillo sin fin y triángulos.'],
    what: ['Mission: lift a full cup with a string. When you let go of the handle, the cup must stay up.', 'Misión: levanta una taza con una cuerda. Cuando sueltes la manija, la taza debe quedarse arriba.'],
    like: ['A real tower crane, or the winch on a tow truck.', 'Una grúa de obra, o el malacate de un remolque.'],
    task: ['Choose “Let go” while the load is in the air.', 'Elige “Suelta” cuando la carga esté en el aire.'],
    build: {
      need: ['1 worm gear, 1 gear of 24, 2 axles, string, beams, bushes', '1 tornillo sin fin, 1 engranaje de 24, 2 ejes, cuerda, vigas, bujes'],
      hints: [
        ['Start with the brake: worm plus gear. Check that the gear cannot turn it back.', 'Empieza por el freno: tornillo y engranaje. Comprueba que el engranaje no puede devolverlo.'],
        ['Tie the string to the axle of the gear, so it winds up as it turns.', 'Amarra la cuerda al eje del engranaje para que se enrolle al girar.'],
        ['Does it tip over? Make the base longer toward the load, or put weight at the back.', '¿Se voltea? Haz la base más larga hacia la carga, o pon peso atrás.'],
      ],
      twists: [['Let it turn left and right too.', 'Haz que también gire a los lados.'], ['Change the hook for something that grabs.', 'Cambia el gancho por algo que agarre.']],
    },
  },
  {
    id: 'barrier', cat: 'build', lab: 'barrier', links: ['lever', 'worm', 'air-lab'],
    name: ['A parking barrier', 'Una barrera de parqueadero'],
    short: ['Uses: lever and counterweight.', 'Usa: palanca y contrapeso.'],
    what: ['Mission: make a long arm go up and down with a single finger.', 'Misión: haz que un brazo largo suba y baje con un solo dedo.'],
    like: ['A seesaw with someone heavy on the short side.', 'Un sube y baja con alguien pesado en el lado corto.'],
    task: ['Look for the counterweight that needs almost no effort.', 'Busca el contrapeso que casi no necesita esfuerzo.'],
    build: {
      need: ['1 long beam, 1 loose pin, some heavy pieces for the weight', '1 viga larga, 1 pasador suelto, algunas piezas pesadas para el contrapeso'],
      hints: [
        ['Put the pivot near one end, not in the middle.', 'Pon el punto de apoyo cerca de una punta, no en el centro.'],
        ['Add weight to the short side until the arm almost floats.', 'Agrega peso al lado corto hasta que el brazo casi flote.'],
        ['Take off one piece of weight, so it comes down by itself.', 'Quita una pieza de peso, para que baje sola.'],
      ],
      twists: [['Open it from far away with a string, gears or air.', 'Ábrela desde lejos con una cuerda, con engranajes o con aire.'], ['Make two arms that open at the same time.', 'Haz dos brazos que se abran a la vez.']],
    },
  },
  {
    id: 'steering', cat: 'build', lab: 'steering', links: ['rack', 'gear'],
    name: ['A car you can steer', 'Un auto que se maneja'],
    short: ['Uses: gear and rack.', 'Usa: engranaje y cremallera.'],
    what: ['Mission: turn a steering wheel and make both front wheels point the same way.', 'Misión: gira un volante y haz que las dos ruedas de adelante apunten al mismo lado.'],
    like: ['Real cars: most of them steer exactly like this.', 'Los autos de verdad: la mayoría se maneja justo así.'],
    task: ['Drag the blue gear. Watch how one sliding bar moves both wheels.', 'Arrastra el engranaje azul. Mira cómo una sola barra mueve las dos ruedas.'],
    build: {
      need: ['1 rack, 1 small gear, 1 axle for the steering wheel, 4 wheels, loose pins, beams', '1 cremallera, 1 engranaje pequeño, 1 eje para el volante, 4 ruedas, pasadores sueltos, vigas'],
      hints: [
        ['Start with one wheel that can turn left and right on a loose pin.', 'Empieza con una rueda que pueda girar a los lados en un pasador suelto.'],
        ['Copy it on the other side and join both with a bar. Move the bar by hand.', 'Cópiala del otro lado y une las dos con una barra. Mueve la barra con la mano.'],
        ['Now put the rack on that bar and the gear on top.', 'Ahora pon la cremallera en esa barra y el engranaje encima.'],
      ],
      twists: [['Does it turn the wrong way? Move the gear to the other side of the rack.', '¿Gira al revés? Pasa el engranaje al otro lado de la cremallera.'], ['Make all four wheels steer.', 'Haz que giren las cuatro ruedas.']],
    },
  },
  {
    id: 'bird', cat: 'build', lab: 'bird', links: ['crank', 'lever'],
    name: ['A bird that pecks', 'Un pájaro que picotea'],
    short: ['Uses: back and forth, plus a lever.', 'Usa: ir y venir, más una palanca.'],
    what: ['Mission: make an animal that moves its head, wings or tail when you turn a handle.', 'Misión: haz un animal que mueva la cabeza, las alas o la cola cuando giras una manija.'],
    like: ['Those wooden toys that come alive when you turn a crank.', 'Esos juguetes de madera que cobran vida cuando giras una manivela.'],
    task: ['Drag slowly in circles and find the moment when the head changes direction.', 'Arrastra despacio en círculos y busca el momento en que la cabeza cambia de dirección.'],
    build: {
      need: ['Beams, loose pins, 1 axle with a crank', 'Vigas, pasadores sueltos, 1 eje con manivela'],
      hints: [
        ['Forget the animal at first. Make a beam that swings on a loose pin.', 'Olvida el animal al principio. Haz una viga que se balancee en un pasador suelto.'],
        ['Join the bottom of that beam to a crank with a longer beam.', 'Une la parte de abajo de esa viga a una manivela con otra viga más larga.'],
        ['Does it get stuck? Make the crank shorter.', '¿Se traba? Haz la manivela más corta.'],
      ],
      twists: [['Now decorate it. What animal is it?', 'Ahora decóralo. ¿Qué animal es?'], ['Move the wings and the head from the same handle.', 'Mueve las alas y la cabeza desde la misma manija.']],
    },
  },
];

export const byId = new Map(concepts.map((c) => [c.id, c]));

/** Connected concepts, in both directions. */
export const neighbors = (id: string): Concept[] => concepts.filter((c) => c.id !== id && (c.links.includes(id) || byId.get(id)?.links.includes(c.id)));

/** Parts of the idea machine: a goal, the concept that helps, and a rule that makes it fun. */
export const goals: [Both, string][] = [
  [['that waves hello', 'que salude con la mano'], 'crank'],
  [['that launches a spinning top', 'que lance un trompo'], 'gears'],
  [['that lifts a small cup', 'que levante una taza pequeña'], 'worm'],
  [['that opens a sliding door', 'que abra una puerta corrediza'], 'rack'],
  [['that draws lines on paper', 'que dibuje líneas en un papel'], 'crank'],
  [['that holds a book in the air', 'que sostenga un libro en el aire'], 'triangle'],
  [['that turns two things in opposite directions', 'que gire dos cosas en sentidos contrarios'], 'direction'],
  [['that tells you which of two toys is heavier', 'que diga cuál de dos juguetes pesa más'], 'lever'],
  [['that spins a merry-go-round from a standing handle', 'que mueva un carrusel con una manija parada'], 'corner'],
  [['that opens and closes its mouth', 'que abra y cierre la boca'], 'cylinder'],
];
export const rules: Both[] = [
  ['using fewer than 25 pieces', 'con menos de 25 piezas'],
  ['that fits in a shoebox', 'que quepa en una caja de zapatos'],
  ['that works with one finger', 'que funcione con un solo dedo'],
  ['with at least one triangle', 'con al menos un triángulo'],
  ['that looks like an animal', 'que parezca un animal'],
  ['that a friend understands without you explaining it', 'que alguien entienda sin que se lo expliques'],
];

/** What to look for in sets people already have. Plain references; nothing here is copied from their materials. */
export const sets: { name: string; what: Both; find: Both[]; start: string[]; guide?: string }[] = [
  {
    name: 'LEGO Education BricQ Motion Prime',
    what: ['No motors, no screens: your hands do the work. It has the air parts, so it is the one for the Air exercises.', 'Sin motores ni pantallas: el trabajo lo hacen tus manos. Trae las piezas de aire, así que es el indicado para los ejercicios de Aire.'],
    find: [
      ['Thin blue tube with a rod: the pump. Push and pull it with your hand.', 'Tubo azul delgado con varilla: la bomba. La empujas y la jalas con la mano.'],
      ['Big yellow tube with a rod: the cylinder.', 'Tubo amarillo grande con varilla: el cilindro.'],
      ['Grey box with a lever and three nozzles: the switch.', 'Cajita gris con palanca y tres boquillas: la llave.'],
      ['We found no air tank in its parts lists, so skip exercise 3 or just play it on screen.', 'No encontramos tanque de aire en sus listas de piezas: sáltate el ejercicio 3 o hazlo solo en pantalla.'],
    ],
    start: ['cylinder', 'valve', 'air-arm'],
  },
  {
    name: 'LEGO Education SPIKE Prime',
    what: ['The one with motors and sensors. Learn the movement by hand first, then let a motor do your part.', 'El que tiene motores y sensores. Primero aprende el movimiento con la mano y luego deja que un motor haga tu parte.'],
    find: [
      ['In every drawing here, blue is what you turn. That is where the motor goes.', 'En todos los dibujos de aquí, lo azul es lo que tú giras. Ahí va el motor.'],
      ['Does the motor strain? Read “Fast or strong”: small gear on the motor, big one on the other side.', '¿El motor sufre? Lee “Rápido o fuerte”: engranaje pequeño en el motor, grande del otro lado.'],
      ['Turn it by hand before you program. If it is stiff in your hand, it will be stiff for the motor.', 'Gíralo con la mano antes de programar. Si está duro para ti, estará duro para el motor.'],
    ],
    start: ['gears', 'axle', 'crank'],
  },
  {
    name: '33-piece pneumatic kit (Gobricks)',
    what: ['It has the parts that move, but no beams or pins: build the structure with another set. It has its own guide, one idea per screen.', 'Trae las partes que se mueven, pero no vigas ni pasadores: arma la estructura con otro set. Tiene su propia guía, con una idea por pantalla.'],
    find: [
      ['2 thin pumps, 2 switches, 1 tank, 1 round gauge, hoses and T connectors.', '2 bombas delgadas, 2 llaves, 1 tanque, 1 medidor redondo, mangueras y conectores en T.'],
      ['4 cylinders: 2 small, 1 long and 1 thick. They have two nozzles for hoses.', '4 cilindros: 2 pequeños, 1 largo y 1 grueso. Tienen dos boquillas para mangueras.'],
      ['4 “push rods”, with no nozzles. They do not use air: you turn them.', '4 “varillas de empuje”, sin boquillas. No usan aire: se giran.'],
      ['2 metal joints that let an axle bend.', '2 uniones de metal para que un eje se doble.'],
      ['2 blocks that hold the big push rods to a beam, and 5 small holders that join a hose to an axle.', '2 bloques que sujetan las varillas grandes a una viga, y 5 soportes pequeños que unen una manguera con un eje.'],
    ],
    start: ['croc', 'dump', 'robot'],
    guide: 'kit',
  },
  {
    name: 'ELECFREAKS (micro:bit)',
    what: ['There are many different kits, usually with beams, pins, gears and small motors. The ideas here are the same.', 'Hay muchos kits distintos, casi siempre con vigas, pasadores, engranajes y motores pequeños. Las ideas de aquí son las mismas.'],
    find: [
      ['Following one of their models and lost? First find what turns. Then follow the movement piece by piece.', '¿Sigues uno de sus modelos y te perdiste? Busca primero qué gira. Luego sigue el movimiento pieza por pieza.'],
      ['Stop at every step and ask: does this piece hold, turn or push?', 'Detente en cada paso y pregunta: ¿esta pieza sostiene, gira o empuja?'],
    ],
    start: ['beam', 'pin', 'gears'],
  },
];
