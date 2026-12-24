import './theme.css';
import './app.css';
import { byId, categories, concepts, course, goals, neighbors, rules, say, sets, type Both, type Category, type Concept } from './content';
import { gear } from './draw';
import { lang, setLang, t, type Lang } from './i18n';
import { labs, type Lab, type State } from './labs';
import { createMap } from './map';
import { clamp, meshAngle } from './mech';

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
  dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01',
};
const icon = (name: keyof typeof paths, size = 18) =>
  `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;

const logo = (size: number, angle = 0) =>
  `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 132 132" aria-hidden="true"><g class="scene">${gear(50, 52, 16, angle, 'in')}${gear(92.5, 94.5, 8, meshAngle(angle, 16, 8, Math.PI / 4), 'out')}</g></svg>`;

const scene = (lab: Lab, state: State, label = '') =>
  `<svg class="scene" viewBox="0 0 640 400" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${lab.draw(state)}</svg>`;

const freshState = (c: Concept): State => ({ ...labs[c.lab].state, ...c.preset });
/** A nicer pose than the starting one, for cards. */
const cardPose: Record<string, State> = { triangle: { shape: 1 }, barrier: { tilt: -0.5 }, airDirect: { pos: 0.6 }, airValve: { pos: 0.5, valve: 1 }, airTank: { air: 9 }, airArm: { pos: 0.6, valve: 1, air: 7 }, airClaw: { pos: 0.7, valve: 1, air: 6 }, bush: { on: 1 }, connector: { on: 1 }, lever: { push: 2 } };

const card = (c: Concept) =>
  `<a class="card cat-${c.cat}" href="#${c.id}">${scene(labs[c.lab], { ...freshState(c), ...cardPose[c.lab] })}<strong>${say(c.name)}</strong><span>${say(c.short)}</span></a>`;

const block = (title: string, text: Both, cls = '') => `<section class="block ${cls}"><h2>${title}</h2><p>${say(text)}</p></section>`;

/* ------------------------------------------------------------------ Frame */

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = '<header class="topbar"></header><main></main><dialog class="about"></dialog>';
const topbar = app.querySelector<HTMLElement>('.topbar')!;
const main = app.querySelector<HTMLElement>('main')!;
const about = app.querySelector<HTMLDialogElement>('dialog')!;

let route = '';
/** True while walking the beginner path, so Next follows it. */
let onCourse = false;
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
  const tabs = (Object.keys(categories) as Category[]).map((key) => {
    const { name, route: to } = categories[key];
    return `<a href="#${to}" ${route === to || concept?.cat === key ? 'aria-current="page"' : ''}>${say(name)}</a>`;
  }).join('');
  const themeText = { system: t('Theme: system', 'Tema: sistema'), light: t('Theme: light', 'Tema: claro'), dark: t('Theme: dark', 'Tema: oscuro') }[theme];
  topbar.innerHTML = `<a class="brand" href="#">${logo(28)}<span>${APP_NAME}</span></a><nav>${tabs}<a href="#sets" ${route === 'sets' ? 'aria-current="page"' : ''}>${t('Your set', 'Tu set')}</a></nav>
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
    <div class="actions"><a class="btn primary large" data-course href="#${course[0]}">${icon('play')}${t('Start from zero', 'Empezar de cero')}</a>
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
    <div class="cards">${concepts.filter((c) => c.cat === cat).map(card).join('')}</div></div>`;
  if (cat === 'build') main.querySelector('.lead')!.after(ideaMachine());
}

function setsPage() {
  main.className = 'page';
  main.innerHTML = `<div class="wrap"><h1>${t('What set do you have?', '¿Qué set tienes?')}</h1>
    <p class="lead">${t('The ideas are the same in all of them. Here is what to look for and where to start.', 'Las ideas son las mismas en todos. Aquí está qué buscar y por dónde empezar.')}</p>
    <div class="sets">${sets.map((s) => `<section><h2>${s.name}</h2><p>${say(s.what)}</p><ul>${s.find.map((f) => `<li>${say(f)}</li>`).join('')}</ul>
      <p class="chips">${s.start.map((id) => chip(byId.get(id)!)).join('')}</p></section>`).join('')}</div></div>`;
}

const chip = (c: Concept) => `<a class="chip cat-${c.cat}" href="#${c.id}">${say(c.name)}</a>`;

/** Keeps what you changed in a drawing when the language or the view changes. */
let kept: { id: string; state: State; playing: boolean } | null = null;

function concept(c: Concept) {
  const lab = labs[c.lab];
  if (kept?.id !== c.id) kept = { id: c.id, state: freshState(c), playing: !calm };
  const session = kept;
  const state = session.state;
  const path = onCourse && course.includes(c.id) ? course : concepts.filter((x) => x.cat === c.cat).map((x) => x.id);
  const at = path.indexOf(c.id);
  const next = path[at + 1];
  const loops = 'a' in state && !('v' in state);

  main.className = 'page-concept';
  main.innerHTML = `<div class="stage"><div class="views" role="group" aria-label="${t('View', 'Vista')}">
      <button data-view="try" aria-pressed="${view === 'try'}">${icon('hand')}${t('Try it', 'Probar')}</button><button data-view="map" aria-pressed="${view === 'map'}">${icon('map')}${t('Connections', 'Conexiones')}</button></div>
      ${view === 'try' ? `<div class="canvas ${lab.pivot ? 'drag' : ''}"></div><div class="live"><p class="say"></p><dl></dl></div><div class="controls"></div>` : ''}</div>
    <aside class="details cat-${c.cat}">
      <p class="crumb">${path === course ? t(`First steps: ${at + 1} of ${path.length}`, `Primeros pasos: ${at + 1} de ${path.length}`) : say(categories[c.cat].name)}</p>
      <h1>${say(c.name)}</h1><p class="what">${say(c.what)}</p>
      ${block(t('Try it here', 'Pruébalo aquí'), c.task, 'task')}
      ${block(t('You already know it from', 'Ya lo conoces de'), c.like)}
      ${c.hands ? block(t('Now with your pieces', 'Ahora con tus piezas'), c.hands, 'hands') : ''}
      ${c.build ? `<section class="block"><h2>${t('You need', 'Necesitas')}</h2><p>${say(c.build.need)}</p></section>
        <section class="block"><h2>${t('Hints, only if you want', 'Pistas, solo si quieres')}</h2>${c.build.hints.map((hint, i) => `<details><summary>${t('Hint', 'Pista')} ${i + 1}</summary><p>${say(hint)}</p></details>`).join('')}</section>
        <section class="block"><h2>${t('Take it further', 'Llévalo más allá')}</h2><ul>${c.build.twists.map((x) => `<li>${say(x)}</li>`).join('')}</ul></section>` : ''}
      ${c.oops ? block(t('If it does not work', 'Si no funciona'), c.oops, 'oops') : ''}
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
  canvas.innerHTML = scene(lab, state, say(c.name));
  const svg = canvas.querySelector('svg')!;
  let words = '';
  const paint = () => {
    svg.innerHTML = lab.draw(state);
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
    if (control.key === 'a') setPlaying(false);
    if (lab.limit) state.a = clamp(state.a, -lab.limit(state), lab.limit(state));
    paint();
  });

  // Turn the blue part with a finger or the mouse.
  let grip: number | null = null;
  const angleAt = (event: PointerEvent) => {
    const m = svg.getScreenCTM()!.inverse();
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(m);
    const o = lab.pivot!(state);
    return Math.atan2(p.y - o.y, p.x - o.x);
  };
  const slider = controls.querySelector<HTMLInputElement>('#c-a');
  if (lab.pivot) {
    canvas.addEventListener('pointerdown', (event) => {
      canvas.setPointerCapture(event.pointerId);
      grip = angleAt(event);
      setPlaying(false);
    });
    canvas.addEventListener('pointermove', (event) => {
      if (grip === null) return;
      const now = angleAt(event);
      const delta = Math.atan2(Math.sin(now - grip), Math.cos(now - grip));
      grip = now;
      // The hanging beam measures its angle the other way around.
      state.a += 'v' in state ? -delta : delta;
      if ('v' in state) state.v = 0;
      if (lab.limit) state.a = clamp(state.a, -lab.limit(state), lab.limit(state));
      paint();
    });
    const release = () => { grip = null; };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }

  paint();
  tick = lab.step ? (dt) => {
    if (grip !== null || (loops && !session.playing)) return;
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
  else welcome();
  document.title = found ? `${say(found.name)} · ${APP_NAME}` : APP_NAME;
}

main.addEventListener('click', (event) => {
  const link = (event.target as Element).closest('a');
  if (!link) return;
  if (link.hasAttribute('data-course')) onCourse = true;
  else if (!link.closest('.steps')) onCourse = false;
});
topbar.addEventListener('click', (event) => {
  if ((event.target as Element).closest('a')) onCourse = false;
});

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
