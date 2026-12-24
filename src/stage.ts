/** Shows a list of parts in 3D: builds them, moves them and lets people look around. */
import * as THREE from 'three';
import { EDGE_ANGLE, geometry, type Part, type Tone } from './parts';
import { clamp, type Point, U } from './mech';

const colors: Record<Tone, number> = { base: 0xc3c7d0, solid: 0xdcdee4, in: 0x4f6bf2, out: 0xf27a32, dark: 0x3a3c45, tan: 0xd0b283, green: 0x3fae5e, air: 0x2fb9d0, clear: 0xbfd3e6 };
const materials = Object.fromEntries(Object.entries(colors).map(([tone, color]) => [tone, new THREE.MeshStandardMaterial({
  color, roughness: 0.42, metalness: 0, side: tone === 'clear' ? THREE.DoubleSide : THREE.FrontSide,
  ...(tone === 'clear' ? { transparent: true, opacity: 0.3, depthWrite: false } : {}),
})])) as Record<Tone, THREE.MeshStandardMaterial>;
const edgeMaterial = new THREE.LineBasicMaterial({ color: 0x15161a, transparent: true, opacity: 0.38 });
const edgeCache = new WeakMap<THREE.BufferGeometry, THREE.EdgesGeometry>();
const faces = {
  x: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2),
  y: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2),
  z: new THREE.Quaternion(),
};
const Z = new THREE.Vector3(0, 0, 1);

export interface View { yaw: number; pitch: number; }
export const defaultView: View = { yaw: 0.5, pitch: 0.32 };

export interface Stage {
  el: HTMLElement;
  /** Draws these parts. `refit` centers them again. */
  draw(parts: Part[], refit?: boolean): void;
  view(v: View): void;
  zoom(factor: number): void;
  /** Lets people turn the blue parts around this point of the sheet. */
  onTurn: { pivot(): Point; turn(delta: number): void; start(): void; end(): void } | null;
  /** A still picture of some parts. */
  picture(parts: Part[], v?: View): string;
}

export function createStage(): Stage | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 400);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9aa0b5, 2.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-4, 8, 9);
  camera.add(sun);
  scene.add(camera);

  const el = document.createElement('div');
  el.className = 'stage3d';
  const labels = document.createElement('div');
  labels.className = 'labels';
  el.append(renderer.domElement, labels);

  let shown: { shape: string; path: string; object: THREE.Group; own: THREE.BufferGeometry[] }[] = [];
  let labelList: { part: Part; el: HTMLElement }[] = [];
  const box = new THREE.Box3();
  const center = new THREE.Vector3();
  let size = new THREE.Vector3(1, 1, 1);
  let look: View = { ...defaultView };
  let zoomed = 1;
  const q = new THREE.Quaternion();

  function make(p: Part) {
    const object = new THREE.Group();
    const own: THREE.BufferGeometry[] = [];
    for (const g of geometry(p)) {
      object.add(new THREE.Mesh(g, materials[p.tone]));
      if (p.path) own.push(g);
      else {
        let edges = edgeCache.get(g);
        if (!edges) edgeCache.set(g, (edges = new THREE.EdgesGeometry(g, EDGE_ANGLE)));
        object.add(new THREE.LineSegments(edges, edgeMaterial));
      }
    }
    scene.add(object);
    return { shape: p.shape, path: p.path?.join() ?? '', object, own };
  }
  const drop = (item: (typeof shown)[number]) => {
    scene.remove(item.object);
    item.own.forEach((g) => g.dispose());
  };

  function place(parts: Part[]) {
    const solid = parts.filter((p) => p.shape !== 'label');
    solid.forEach((p, i) => {
      let item = shown[i];
      if (!item || item.shape !== p.shape || item.path !== (p.path?.join() ?? '')) {
        if (item) drop(item);
        item = shown[i] = make(p);
      }
      const { object } = item;
      object.position.set(...p.at);
      object.quaternion.setFromAxisAngle(Z, p.roll).multiply(faces[p.face]).multiply(q.setFromAxisAngle(Z, p.spin));
      object.scale.set(...p.scale);
      object.userData.tone = p.tone;
      for (const child of object.children) if (child instanceof THREE.Mesh) child.material = materials[p.tone];
      object.updateMatrixWorld(true);
    });
    shown.splice(solid.length).forEach(drop);
  }

  function measure() {
    const one = new THREE.Box3();
    for (const { object } of shown) for (const child of object.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      child.geometry.boundingBox ?? child.geometry.computeBoundingBox();
      box.union(one.copy(child.geometry.boundingBox!).applyMatrix4(child.matrixWorld));
    }
    box.getCenter(center);
    size = box.getSize(new THREE.Vector3());
  }

  function aim(width: number, height: number, v: View, zoomBy = 1) {
    camera.aspect = width / height;
    // Size of the box as seen from this side.
    const w = size.x * Math.abs(Math.cos(v.yaw)) + size.z * Math.abs(Math.sin(v.yaw)) + 0.8;
    const h = size.y * Math.cos(v.pitch) + (size.x * Math.abs(Math.sin(v.yaw)) + size.z * Math.abs(Math.cos(v.yaw))) * Math.abs(Math.sin(v.pitch)) + 0.8;
    const fit = Math.max(h, w / camera.aspect, 2.4);
    const distance = (fit / 2 / Math.tan((camera.fov * Math.PI) / 360) + size.z / 2) / zoomBy;
    camera.position.set(Math.sin(v.yaw) * Math.cos(v.pitch), Math.sin(v.pitch), Math.cos(v.yaw) * Math.cos(v.pitch)).multiplyScalar(distance).add(center);
    camera.lookAt(center);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function paint() {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aim(w, h, look, zoomed);
    renderer.render(scene, camera);
    const v = new THREE.Vector3();
    for (const { part, el: tag } of labelList) {
      v.set(...part.at).project(camera);
      const half = tag.offsetWidth / 2 + 4;
      tag.style.transform = `translate(${clamp(((v.x + 1) / 2) * w, half, Math.max(half, w - half))}px, ${((1 - v.y) / 2) * h}px) translate(-50%, -50%)`;
    }
  }

  const stage: Stage = {
    el,
    onTurn: null,
    draw(parts, refit = false) {
      place(parts);
      const words = parts.filter((p) => p.shape === 'label');
      while (labelList.length > words.length) labelList.pop()!.el.remove();
      words.forEach((p, i) => {
        if (!labelList[i]) {
          const tag = document.createElement('span');
          labels.append(tag);
          labelList.push({ part: p, el: tag });
        }
        labelList[i].part = p;
        if (labelList[i].el.textContent !== p.text) labelList[i].el.textContent = p.text!;
        labelList[i].el.className = `tone-${p.tone}`;
      });
      if (refit) box.makeEmpty();
      measure();
      paint();
    },
    view(v) {
      look = { ...v };
      zoomed = 1;
      paint();
    },
    zoom(factor) {
      zoomed = clamp(zoomed * factor, 0.5, 4);
      paint();
    },
    picture(parts, v = defaultView) {
      place(parts);
      box.makeEmpty();
      measure();
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(480, 300, false);
      aim(480, 300, v);
      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL();
      renderer.setPixelRatio(ratio);
      return url;
    },
  };
  new ResizeObserver(paint).observe(el);

  /* Drag a blue part to turn it; drag anywhere else to look around. Two fingers or the wheel zoom. */
  const canvas = renderer.domElement;
  const ray = new THREE.Raycaster();
  const pointers = new Map<number, { x: number; y: number }>();
  let grip: number | null = null;
  const aimRay = (event: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((event.clientX - r.left) / r.width) * 2 - 1, 1 - ((event.clientY - r.top) / r.height) * 2), camera);
  };
  const isBlue = () => {
    const hit = ray.intersectObjects(shown.map((s) => s.object), true).find((h) => h.object instanceof THREE.Mesh);
    return hit?.object.parent?.userData.tone === 'in';
  };
  const angle = () => {
    const p = ray.ray.intersectPlane(new THREE.Plane(Z, -1), new THREE.Vector3());
    if (!p) return null;
    const o = stage.onTurn!.pivot();
    return Math.atan2(200 - p.y * U - o.y, p.x * U + 320 - o.x);
  };
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    aimRay(event);
    if (stage.onTurn && pointers.size === 1 && isBlue()) {
      grip = angle();
      stage.onTurn.start();
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    aimRay(event);
    const before = pointers.get(event.pointerId);
    if (!before) {
      canvas.style.cursor = stage.onTurn && isBlue() ? 'pointer' : '';
      return;
    }
    const spread = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    if (pointers.size === 2) {
      const was = spread();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      stage.zoom(spread() / Math.max(1, was));
      return;
    }
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (grip !== null && stage.onTurn) {
      const now = angle();
      if (now === null) return;
      stage.onTurn.turn(Math.atan2(Math.sin(now - grip), Math.cos(now - grip)));
      grip = now;
    } else {
      look.yaw -= (event.clientX - before.x) * 0.009;
      look.pitch = clamp(look.pitch + (event.clientY - before.y) * 0.009, -1.45, 1.45);
      paint();
    }
  });
  const release = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (grip !== null) {
      grip = null;
      stage.onTurn?.end();
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (event) => {
    if (!event.ctrlKey && !event.metaKey) return; // plain scrolling still scrolls the page
    event.preventDefault();
    stage.zoom(Math.exp(-event.deltaY * 0.01));
  }, { passive: false });
  return stage;
}
