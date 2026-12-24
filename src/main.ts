import './theme.css';
import './app.css';
import { byId, categories, concepts, goals, neighbors, rules, say, sets, type Both, type Category, type Concept } from './content';
import { gear } from './draw';
import { lang, setLang, t, type Lang } from './i18n';
import { labs, type State } from './labs';
import { kitLessons, lessons as firstLessons } from './lessons';
import { createMap } from './map';
import { clamp, meshAngle } from './mech';
import { createStage, defaultView } from './stage';

export const APP_NAME = 'GearMynd';

/* ------------------------------------------------------------ Preferences */

const remember = (key: string, value: string) => {
  try { localStorage.setItem(`gearmynd-${key}`, value); } catch { /* private mode: just don't remember */ }
};
const recall = (key: string) => {
  try { return localStorage.getItem(`gearmynd-${key}`); } catch { return null; }
};

const root = document.documentElement;
const themes = ['system', 'light', 'dark'] as const;
let theme = themes.find((m) => m === recall('theme')) ?? 'system';
function applyTheme() {
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
}
if (theme !== 'system') applyTheme();
setLang(recall('lang') === 'es' ? 'es' : 'en');

/* ------------------------------------------------------------------ Parts */

const paths = {
  play: 'M7 4.5v15l12-7.5z', pause: 'M8 5v14M16 5v14', back: 'M14.5 6l-6 6 6 6', next: 'M9.5 6l6 6-6 6',
  sun: 'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z', system: 'M4 5h16v11H4zM9 20h6M12 16v4',
  info: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 7.8v.1', map: 'M7 16l4-7M13.500 9l3.500 5M12 4a2.500 2.500 0 100 5 2.500 2.500 0 000-5zM6 16a2 2 0 100 4 2 2 0 000-4zM18 14a2 2 0 100 4 2 2 0 000-4z',
  hand: 'M9 11V5.5a1.5 1.5 0 013 0V11m0-1V4.5a1.5 1.5 0 013 0V11m0-3.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1c-2 0-3.300-1-4.300-2.500L4.200 14.500a1.500 1.500 0 012.500-1.700L9 15',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', reset: 'M5 5v5h5M5.500 10a7.500 7.500 0 111 6.500',
  dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01',
};
const icon = (name: keyof typeof paths, size = 18) =>
  `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

const logo = (size: number, angle = 0) =>
  `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 132 132" aria-hidden="true"><g class="scene">${gear(50, 52, 16, angle, 'in')}${gear(92.5, 94.5, 8, meshAngle(angle, 16, 8, Math.PI / 4), 'out')}</g></svg>`;

/** One 3D stage, moved to whichever page needs it. Null when the device has no WebGL. */
const stage = createStage();
/** Draws the still pictures of the cards, one by one, and keeps them. */
const camera = createStage();
const pictures = new Map<string, string>();
const no3d = () => `<p class="no3d">${t('This browser cannot show 3D drawings. Try another browser or device.', 'Este navegador no puede mostrar dibujos en 3D. Prueba con otro navegador o dispositivo.')}</p>`;
const freshState = (c: Concept): State => ({ ...labs[c.lab].state, ...c.preset });
/** A nicer pose than the starting one, for cards. */
const cardPose: Record<string, State> = { triangle: { shape: 1 }, barrier: { tilt: -0.5 }, airDirect: { pos: 0.6 }, airValve: { pos: 0.5, valve: 1 }, airTank: { air: 9 }, airArm: { pos: 0.6, valve: 1, air: 7 }, airClaw: { pos: 0.7, valve: 1, air: 6 }, airSizes: { size: 2, pos: 0.5 }, pushRod: { a: 40 }, dump: { a: 0.6 }, croc: { a: 1 }, bush: { on: 1 }, connector: { on: 1 }, lever: { push: 2 } };

const card = (c: Concept) =>
  `<a class="card cat-${c.cat}" href="#${c.id}"><img data-pic="${c.id}" alt="" width="480" height="300"><strong>${say(c.name)}</strong><span>${say(c.short)}</span></a>`;

function fillPictures() {
  const waiting = [...main.querySelectorAll<HTMLImageElement>('img[data-pic]:not([src])')];
  const next = () => {
    const img = waiting.shift();
    if (!img?.isConnected || !camera) return;
    const c = byId.get(img.dataset.pic!)!;
    const lab = labs[c.lab];
    let url = pictures.get(c.id);
    if (!url) pictures.set(c.id, (url = camera.picture(lab.parts({ ...freshState(c), ...cardPose[c.lab] }).filter((p) => p.shape !== 'label'), lab.view)));
    img.src = url;
    setTimeout(next);
  };
  next();
}

const block = (title: string, text: Both, cls = '') => `<section class="block ${cls}"><h2>${title}</h2><p>${say(text)}</p></section>`;

/* ------------------------------------------------------------------ Frame */

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = '<header class="topbar"></header><main></main><dialog class="about"></dialog>';
const topbar = app.querySelector<HTMLElement>('.topbar')!;
const main = app.querySelector<HTMLElement>('main')!;
const about = app.querySelector<HTMLDialogElement>('dialog')!;

let route = '';
let view: 'try' | 'map' = 'try';

/** Drawings that move are redrawn here, one frame at a time. */
let tick: ((dt: number) => void) | null = null;
let last = 0;
requestAnimationFrame(function loop(now) {
  tick?.(Math.min(0.05, (now - last) / 1000));
  last = now;
  requestAnimationFrame(loop);
});
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function renderTopbar() {
  const concept = byId.get(route);
  const start = `<a href="#start" ${route.startsWith('start') ? 'aria-current="page"' : ''}>${t('Start here', 'Empieza aquí')}</a>`;
  const tabs = start + (Object.keys(categories) as Category[]).map((key) => {
    const { name, route: to } = categories[key];
    return `<a href="#${to}" ${route === to || concept?.cat === key || (route === 'ruler' && key === 'piece') ? 'aria-current="page"' : ''}>${say(name)}</a>`;
  }).join('');
  const themeText = { system: t('Theme: system', 'Tema: sistema'), light: t('Theme: light', 'Tema: claro'), dark: t('Theme: dark', 'Tema: oscuro') }[theme];
  topbar.innerHTML = `<a class="brand" href="#">${logo(28)}<span>${APP_NAME}</span></a><nav>${tabs}<a href="#sets" ${route === 'sets' || route.startsWith('kit') ? 'aria-current="page"' : ''}>${t('Your set', 'Tu set')}</a></nav>
    <div class="tools"><button class="btn ghost" data-act="lang" lang="${lang() === 'en' ? 'es' : 'en'}">${lang() === 'en' ? 'Español' : 'English'}</button>
    <button class="icon-btn" data-act="theme" aria-label="${themeText}" title="${themeText}">${icon(theme === 'light' ? 'sun' : theme === 'dark' ? 'moon' : 'system')}</button>
    <button class="icon-btn" data-act="about" aria-label="${t('About', 'Acerca de')}" title="${t('About', 'Acerca de')}">${icon('info')}</button></div>`;
}

topbar.addEventListener('click', (event) => {
  const act = (event.target as Element).closest<HTMLElement>('[data-act]')?.dataset.act;
  if (act === 'lang') {
    const next: Lang = lang() === 'en' ? 'es' : 'en';
    setLang(next);
    remember('lang', next);
    render();
    topbar.querySelector<HTMLElement>('[data-act=lang]')?.focus();
  } else if (act === 'theme') {
    theme = themes[(themes.indexOf(theme) + 1) % 3];
    applyTheme();
    remember('theme', theme);
    renderTopbar();
    topbar.querySelector<HTMLElement>('[data-act=theme]')?.focus();
  } else if (act === 'about') about.showModal();
});
about.addEventListener('click', (event) => {
  if (event.target === about || (event.target as Element).closest('button')) about.close();
});

/* ------------------------------------------------------------------ Pages */

function welcome() {
  main.className = 'page-welcome';
  main.innerHTML = `<div class="hero"><div class="hero-gears"></div><h1>${APP_NAME}</h1>
    <p class="lead">${t('Learn what each piece really does. Then build what you imagine, not what the booklet says.', 'Aprende lo que hace de verdad cada pieza. Luego construye lo que imaginas, no lo que dice el manual.')}</p>
    <div class="actions"><a class="btn primary large" href="#start">${icon('play')}${t('Start from zero', 'Empezar de cero')}</a>
    <a class="btn large" href="#air">${t('Learn to use air', 'Aprender a usar aire')}</a>
    <a class="btn large" href="#builds">${icon('dice')}${t('Give me a mission', 'Dame una misión')}</a></div>
    <p class="note">${t('You do not need to know anything. No account, no ads, nothing is sent anywhere.', 'No necesitas saber nada. Sin cuenta, sin anuncios, y nada sale de tu navegador.')}</p></div>`;
  const spot = main.querySelector<HTMLElement>('.hero-gears')!;
  let a = 0;
  const paint = () => { spot.innerHTML = logo(132, a); };
  paint();
  if (!calm) tick = (dt) => { a += dt * 0.7; paint(); };
}

function ideaMachine() {
  let last = -1;
  const box = document.createElement('section');
  box.className = 'idea';
  const roll = () => {
    let i;
    do i = Math.floor(Math.random() * goals.length); while (i === last);
    last = i;
    const [goal, id] = goals[i];
    const rule = rules[Math.floor(Math.random() * rules.length)];
    box.innerHTML = `<div aria-live="polite"><h2>${t('Build something', 'Construye algo')} <b>${say(goal)}</b>, <i>${say(rule)}</i>.</h2>
      <p>${t('Not sure how? This may help:', '¿No sabes cómo? Esto te puede ayudar:')} <a href="#${id}">${say(byId.get(id)!.name)}</a></p></div>
      <button class="btn primary large">${icon('dice')}${t('Another idea', 'Otra idea')}</button>`;
  };
  box.addEventListener('click', (e) => {
    if ((e.target as Element).closest('button')) {
      roll();
      box.querySelector('button')?.focus();
    }
  });
  roll();
  return box;
}

function index(cat: Category) {
  const { name, lead } = categories[cat];
  main.className = 'page';
  main.innerHTML = `<div class="wrap"><h1>${say(name)}</h1><p class="lead">${say(lead)}</p>
    ${cat === 'air' ? `<p class="callout">${t('Do you have a set and no idea what each part is?', '¿Tienes un set y no sabes qué es cada parte?')} <a href="#sets">${t('Find it here', 'Búscalo aquí')}</a>. ${t('Use only the toy pump, never a bicycle pump or a compressor.', 'Usa solo la bomba del juguete, nunca una de bicicleta ni un compresor.')}</p>` : ''}
    ${cat === 'piece' ? `<p class="callout">${t('Not sure how long an axle is?', '¿No sabes de cuánto es un eje?')} <a href="#ruler">${t('Measure it on the screen', 'Mídelo en la pantalla')}</a>.</p>` : ''}
    <div class="cards">${concepts.filter((c) => c.cat === cat).map(card).join('')}</div></div>`;
  if (cat === 'build') main.querySelector('.lead')!.after(ideaMachine());
  fillPictures();
}

function setsPage() {
  main.className = 'page';
  main.innerHTML = `<div class="wrap"><h1>${t('What set do you have?', '¿Qué set tienes?')}</h1>
    <p class="lead">${t('The ideas are the same in all of them. Here is what to look for and where to start.', 'Las ideas son las mismas en todos. Aquí está qué buscar y por dónde empezar.')}</p>
    <div class="sets">${sets.map((s) => `<section><h2>${s.name}</h2><p>${say(s.what)}</p><ul>${s.find.map((f) => `<li>${say(f)}</li>`).join('')}</ul>
      ${s.guide ? `<p><a class="btn primary" href="#${s.guide}">${icon('play')}${t('Open the guide', 'Abrir la guía')}</a></p>` : ''}
      <p class="chips">${s.start.map((id) => chip(byId.get(id)!)).join('')}</p></section>`).join('')}</div></div>`;
}

/** A life-size ruler. Screens don't know their real size, so you match a bank card once. */
function rulerPage() {
  const narrow = innerWidth < 720;
  const longest = 16;
  let mm = Number(recall('mm')) || (narrow ? 5.9 : 96 / 25.4);
  let size = 5;
  main.className = 'page';
  main.innerHTML = `<div class="wrap ruler-page"><h1>${t('Life-size ruler', 'Regleta de tamaño real')}</h1>
    <p class="lead">${t('Lay your axle on the screen, with one end on the line marked 0. The last dot it covers is its number.', 'Pon tu eje sobre la pantalla, con una punta en la línea del 0. El último punto que tapa es su número.')}</p>
    <details class="callout" ${recall('mm') ? '' : 'open'}><summary>${t('First time? Set the real size', '¿Primera vez? Ajusta el tamaño real')}</summary>
      <p>${t('Put any bank card on the drawing. Move the bar until both are the same size.', 'Pon cualquier tarjeta de banco sobre el dibujo. Mueve la barra hasta que midan lo mismo.')}</p>
      <label class="range"><span>${t('Size', 'Tamaño')}</span><input type="range" min="2.5" max="9" step="0.01" value="${mm}"></label>
      <div class="bank-card">${t('Card', 'Tarjeta')}</div></details>
    <div class="ruler"></div><p class="ruler-say" aria-live="polite"></p>
    <p><a class="btn" href="#axle-size">${icon('back')}${t('How axles are measured', 'Cómo se miden los ejes')}</a></p></div>`;
  const box = main.querySelector<HTMLElement>('.ruler')!;
  const plastic = main.querySelector<HTMLElement>('.bank-card')!;
  const paint = () => {
    // Bank cards are 85.6 × 53.98 mm everywhere.
    const [w, h] = narrow ? [53.98, 85.6] : [85.6, 53.98];
    Object.assign(plastic.style, { width: `${w * mm}px`, height: `${h * mm}px`, borderRadius: `${3.18 * mm}px` });
    // Drawn in millimeters. On a phone it stands up, so more dots fit.
    const place = (along: number, across: number) => (narrow ? [across, along + 5] : [along + 5, across]);
    const rect = (a: number, c: number, long: number, wide: number, rest: string) => { const [x, y] = place(a, c); return `<rect x="${x}" y="${y}" width="${narrow ? wide : long}" height="${narrow ? long : wide}" ${rest}/>`; };
    const dots = Array.from({ length: longest }, (_, i) => {
      const [x, y] = place(i * 8 + 4, 14);
      const [tx, ty] = place(i * 8 + 4, 5);
      return `<g data-n="${i + 1}" class="${i < size ? 'on' : ''}">${rect(i * 8, 0, 8, 30, 'fill="transparent"')}<circle cx="${x}" cy="${y}" r="2.4"/><text x="${tx}" y="${ty + 1.2}">${i + 1}</text></g>`;
    }).join('');
    const [zx, zy] = place(0, 0);
    const zero = narrow ? `<path class="zero" d="M0 ${zy}H34"/><text x="33" y="${zy - 1}">0</text>` : `<path class="zero" d="M${zx} 0V34"/><text x="${zx - 2}" y="33">0</text>`;
    const [w2, h2] = narrow ? [36, longest * 8 + 10] : [longest * 8 + 10, 36];
    box.innerHTML = `<svg width="${w2 * mm}" height="${h2 * mm}" viewBox="0 0 ${w2} ${h2}" role="img" aria-label="${t('Ruler with dots', 'Regleta de puntos')}">${rect(0, 10, longest * 8, 8, 'class="brick" rx="0.6"')}
      ${rect(0, 22, size * 8, 4.7, 'class="axle-shape" rx="0.4"')}${rect(0, 23.45, size * 8, 1.8, 'class="axle-rib"')}${dots}${zero}</svg>`;
    main.querySelector('.ruler-say')!.textContent = t(`This drawing is an axle ${size}: ${size * 8} mm. Tap another number to change it.`, `Este dibujo es un eje de ${size}: ${size * 8} mm. Toca otro número para cambiarlo.`);
  };
  main.querySelector('input')!.addEventListener('input', (event) => {
    mm = Number((event.target as HTMLInputElement).value);
    remember('mm', String(mm));
    paint();
  });
  box.addEventListener('click', (event) => {
    const n = (event.target as Element).closest<SVGElement>('[data-n]')?.dataset.n;
    if (!n) return;
    size = Number(n);
    paint();
  });
  paint();
}

const chip = (c: Concept) => `<a class="chip cat-${c.cat}" href="#${c.id}">${say(c.name)}</a>`;

/** Puts the 3D stage in a page, with its buttons. */
function mountStage(holder: HTMLElement, view = defaultView, name = '') {
  if (!stage) {
    holder.innerHTML = no3d();
    return;
  }
  stage.onTurn = null;
  stage.el.setAttribute('role', 'img');
  stage.el.setAttribute('aria-label', name);
  const button = (act: string, label: string, mark: string) => `<button class="icon-btn" data-look="${act}" aria-label="${label}" title="${label}">${mark}</button>`;
  const buttons = document.createElement('div');
  buttons.className = 'look';
  buttons.innerHTML = button('left', t('Turn left', 'Girar a la izquierda'), icon('back')) + button('right', t('Turn right', 'Girar a la derecha'), icon('next')) +
    button('in', t('Closer', 'Acercar'), icon('plus')) + button('out', t('Farther', 'Alejar'), icon('minus')) + button('reset', t('Reset view', 'Vista inicial'), icon('reset'));
  let side = 0;
  buttons.addEventListener('click', (event) => {
    const act = (event.target as Element).closest<HTMLElement>('[data-look]')?.dataset.look;
    if (act === 'in' || act === 'out') stage.zoom(act === 'in' ? 1.25 : 0.8);
    else if (act) {
      side = act === 'reset' ? 0 : side + (act === 'left' ? 0.5 : -0.5);
      stage.view({ yaw: view.yaw + side, pitch: view.pitch });
    }
  });
  holder.replaceChildren(stage.el, buttons);
  stage.view(view);
}

/** The basics: one idea per screen. The address keeps the place: #start-2-3. */
function lessonPage() {
  const [course, x1, x2] = route.split('-');
  const lessons = course === 'kit' ? kitLessons : firstLessons;
  const [a, b] = [Number(x1), Number(x2)];
  const l = clamp((a || 1) - 1, 0, lessons.length - 1);
  const lesson = lessons[l];
  const i = clamp((b || 1) - 1, 0, lesson.steps.length - 1);
  const step = lesson.steps[i];
  const link = (x: number, y: number) => `#${course}-${x + 1}-${y + 1}`;
  const back = i > 0 ? link(l, i - 1) : l > 0 ? link(l - 1, lessons[l - 1].steps.length - 1) : '';
  const next = i < lesson.steps.length - 1 ? link(l, i + 1) : l < lessons.length - 1 ? link(l + 1, 0) : '';
  main.className = 'page-lesson';
  main.innerHTML = `<nav class="lessons" aria-label="${t('Lessons', 'Lecciones')}">${lessons.map((x, n) => `<a href="${link(n, 0)}" ${n === l ? 'aria-current="step"' : ''}><span>${n + 1}</span>${say(x.name)}</a>`).join('')}</nav>
    <div class="canvas"></div>
    <div class="lesson">
      <div class="dots" role="img" aria-label="${t(`Screen ${i + 1} of ${lesson.steps.length}`, `Pantalla ${i + 1} de ${lesson.steps.length}`)}">${lesson.steps.map((_, n) => `<i ${n <= i ? 'class="on"' : ''}></i>`).join('')}</div>
      <p class="one ${step.yours ? 'yours' : ''}">${step.yours ? icon('hand', 28) : ''}<span>${say(step.text)}</span></p>
      <div class="go">${back ? `<a class="btn large" href="${back}">${t('Back', 'Atrás')}</a>` : ''}
      ${next ? `<a class="btn primary large" href="${next}">${step.yours ? t('Done, next', 'Listo, sigamos') : t('Next', 'Siguiente')}${icon('next')}</a>`
        : course === 'kit' ? `<a class="btn primary large" href="#croc">${t('Build the crocodile', 'Construir el cocodrilo')}</a><a class="btn large" href="#air">${t('More about air', 'Más sobre el aire')}</a>`
        : `<a class="btn primary large" href="#movement">${t('Make things move', 'Hacer que las cosas se muevan')}</a><a class="btn large" href="#air">${t('Use air', 'Usar aire')}</a>`}</div>
    </div>`;
  main.querySelector('.lessons [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  mountStage(main.querySelector<HTMLElement>('.canvas')!, step.view, say(step.text));
  let time = 0;
  // Without motion, show the end of the move.
  stage?.draw(step.parts(calm ? 4 : 0), true);
  if (!calm) tick = (dt) => {
    time += dt;
    stage?.draw(step.parts(time));
  };
}

/** Keeps what you changed in a drawing when the language or the view changes. */
let kept: { id: string; state: State; playing: boolean } | null = null;

function concept(c: Concept) {
  const lab = labs[c.lab];
  if (kept?.id !== c.id) kept = { id: c.id, state: freshState(c), playing: !calm };
  const session = kept;
  const state = session.state;
  const path = concepts.filter((x) => x.cat === c.cat).map((x) => x.id);
  const at = path.indexOf(c.id);
  const next = path[at + 1];
  const loops = 'a' in state && !('v' in state);

  main.className = 'page-concept';
  main.innerHTML = `<div class="stage"><div class="views" role="group" aria-label="${t('View', 'Vista')}">
      <button data-view="try" aria-pressed="${view === 'try'}">${icon('hand')}${t('Try it', 'Probar')}</button><button data-view="map" aria-pressed="${view === 'map'}">${icon('map')}${t('Connections', 'Conexiones')}</button></div>
      ${view === 'try' ? `<div class="canvas"></div><div class="live"><p class="say"></p><dl></dl></div><div class="controls"></div>` : ''}</div>
    <aside class="details cat-${c.cat}">
      <p class="crumb">${say(categories[c.cat].name)}</p>
      <h1>${say(c.name)}</h1><p class="what">${say(c.what)}</p>
      ${block(t('Try it here', 'Pruébalo aquí'), c.task, 'task')}
      ${c.hands ? block(t('Now with your pieces', 'Ahora con tus piezas'), c.hands, 'hands') : ''}
      ${c.id === 'axle-size' ? `<p><a class="btn" href="#ruler">${t('Open the life-size ruler', 'Abrir la regleta de tamaño real')}</a></p>` : ''}
      ${c.build ? `<section class="block"><h2>${t('You need', 'Necesitas')}</h2><p>${say(c.build.need)}</p></section>
        <section class="block"><h2>${t('Hints, only if you want', 'Pistas, solo si quieres')}</h2>${c.build.hints.map((hint, i) => `<details><summary>${t('Hint', 'Pista')} ${i + 1}</summary><p>${say(hint)}</p></details>`).join('')}</section>
        <section class="block"><h2>${t('Take it further', 'Llévalo más allá')}</h2><ul>${c.build.twists.map((x) => `<li>${say(x)}</li>`).join('')}</ul></section>` : ''}
      <section><details><summary>${t('You already know it from…', 'Ya lo conoces de…')}</summary><p>${say(c.like)}</p></details>
        ${c.oops ? `<details><summary>${t('It does not work!', '¡No me funciona!')}</summary><p>${say(c.oops)}</p></details>` : ''}</section>
      <section class="block"><h2>${t('Goes with', 'Va con')}</h2><p class="chips">${neighbors(c.id).map(chip).join('')}</p></section>
      <div class="steps">${at > 0 ? `<a class="btn" href="#${path[at - 1]}" aria-label="${t('Previous', 'Anterior')}">${icon('back')}</a>` : ''}
        ${next ? `<a class="btn primary" href="#${next}">${t('Next', 'Siguiente')}: ${say(byId.get(next)!.name)}${icon('next')}</a>` : `<a class="btn primary" href="#builds">${t('Choose a mission', 'Elegir una misión')}${icon('next')}</a>`}</div>
    </aside>`;

  main.querySelector('.views')!.addEventListener('click', (event) => {
    const to = (event.target as Element).closest<HTMLElement>('[data-view]')?.dataset.view;
    if (!to || to === view) return;
    view = to as typeof view;
    render();
    main.querySelector<HTMLElement>(`[data-view=${view}]`)?.focus();
  });

  if (view === 'map') {
    main.querySelector('.stage')!.append(map.el);
    map.show(c.id);
    return;
  }

  const canvas = main.querySelector<HTMLElement>('.canvas')!;
  const sayEl = main.querySelector<HTMLElement>('.say')!;
  const factsEl = main.querySelector<HTMLElement>('.live dl')!;
  const controls = main.querySelector<HTMLElement>('.controls')!;
  mountStage(canvas, lab.view, say(c.name));
  let words = '';
  let refit = true;
  const paint = () => {
    stage?.draw(lab.parts(state), refit);
    refit = false;
    const html = lab.facts(state).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    const text = lab.say(state);
    if (words === text + html) return;
    words = text + html;
    sayEl.textContent = text;
    factsEl.innerHTML = html;
  };

  const list = lab.controls();
  controls.innerHTML = list.map((control, i) => {
    if (control.type === 'button') return `<button class="btn action" data-i="${i}">${control.label}</button>`;
    if (control.type === 'range') return `<label class="range"><span>${control.label}</span><input id="c-${control.key}" type="range" data-i="${i}" min="${control.min}" max="${control.max}" step="${Number.isInteger(control.max) ? 1 : 0.05}" value="${state[control.key]}"></label>`;
    return `<fieldset data-i="${i}"><legend>${control.label}</legend><div class="seg">${control.options.map(([value, label]) => `<label><input type="radio" name="${control.key}" value="${value}" ${state[control.key] === value ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>`;
  }).join('') + (loops ? '<button class="icon-btn play"></button>' : '');
  const play = controls.querySelector<HTMLButtonElement>('.play');
  const setPlaying = (on: boolean) => {
    session.playing = on;
    if (!play) return;
    play.innerHTML = icon(on ? 'pause' : 'play');
    play.setAttribute('aria-label', on ? t('Pause', 'Pausar') : t('Play', 'Mover'));
  };
  setPlaying(session.playing);
  play?.addEventListener('click', () => setPlaying(!session.playing));
  controls.addEventListener('click', (event) => {
    const control = list[Number((event.target as Element).closest<HTMLElement>('.action')?.dataset.i ?? -1)];
    if (control?.type === 'button') control.act(state);
  });
  controls.addEventListener('input', (event) => {
    const input = event.target as HTMLInputElement;
    const control = list[Number(input.closest<HTMLElement>('[data-i]')!.dataset.i)];
    if (control.type === 'button') return;
    state[control.key] = Number(input.value);
    refit = control.key !== 'a' && control.key !== 'valve';
    if (control.key === 'a') setPlaying(false);
    if (lab.limit) state.a = clamp(state.a, -lab.limit(state), lab.limit(state));
    paint();
  });

  // Turn the blue part with a finger or the mouse.
  let held = false;
  const slider = controls.querySelector<HTMLInputElement>('#c-a');
  if (stage && lab.pivot) {
    stage.onTurn = {
      pivot: () => lab.pivot!(state),
      start() {
        held = true;
        setPlaying(false);
      },
      end() { held = false; },
      turn(delta) {
        // The hanging beam measures its angle the other way around.
        state.a += 'v' in state ? -delta : delta;
        if ('v' in state) state.v = 0;
        if (lab.limit) state.a = clamp(state.a, -lab.limit(state), lab.limit(state));
        if (slider) slider.value = String(state.a);
        paint();
      },
    };
  }

  paint();
  tick = lab.step ? (dt) => {
    if (held || (loops && !session.playing)) return;
    lab.step!(state, dt);
    if (slider) slider.value = String(state.a);
    paint();
  } : null;
}

const map = createMap((id) => {
  if (id === route) {
    view = 'try';
    render();
  } else location.hash = id;
});

/* ----------------------------------------------------------------- Router */

function render() {
  tick = null;
  root.lang = lang();
  renderTopbar();
  about.innerHTML = `<h2>${APP_NAME}</h2><p>${t('A free place to understand how building pieces work, so you can go beyond the instructions.', 'Un lugar gratis para entender cómo funcionan las piezas y poder ir más allá de las instrucciones.')}</p>
    <p>${t('The drawings are simplified. Real pieces have some play and friction, so test everything with your hands.', 'Los dibujos están simplificados. Las piezas reales tienen holgura y roce, así que prueba todo con tus manos.')}</p>
    <p>${t('All drawings and texts were made for this app. It is an independent project.', 'Todos los dibujos y textos se hicieron para esta app. Es un proyecto independiente.')} ${t('LEGO® is a trademark of the LEGO Group, which does not sponsor, authorize or endorse this site. Other names belong to their owners.', 'LEGO® es una marca del Grupo LEGO, que no patrocina, autoriza ni respalda este sitio. Los demás nombres son de sus dueños.')}</p>
    <button class="btn primary">${t('Close', 'Cerrar')}</button>`;
  const found = byId.get(route);
  const cat = (Object.keys(categories) as Category[]).find((key) => categories[key].route === route);
  if (found) concept(found);
  else if (cat) index(cat);
  else if (route === 'sets') setsPage();
  else if (route === 'ruler') rulerPage();
  else if (/^(start|kit)(-|$)/.test(route)) lessonPage();
  else welcome();
  document.title = found ? `${say(found.name)} · ${APP_NAME}` : APP_NAME;
}

function navigate() {
  const to = location.hash.slice(1);
  if (!byId.has(to)) view = 'try';
  if (to !== kept?.id) kept = null;
  route = to;
  render();
  main.scrollTop = 0;
  scrollTo(0, 0);
}
addEventListener('hashchange', navigate);
navigate();
