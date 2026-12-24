import gsap from 'gsap';
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Fog,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SpotLight,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HAND, drawLily, writePage } from './ink';
import { PAGE, ROWS, SEGMENTS, SHEET, restingPoint, shapeBlock, shapeLeaf } from './paperCurve';
import { makePen } from './pen';
import { makePetals } from './petals';
import { COVER, makeSurfaces, paperMaterial } from './surfaces';

const { PI, sin, cos, acos, min, max, abs, hypot, tan } = Math;
const clamp = (x) => min(1, max(0, x));
const mix = (a, b, k) => a + (b - a) * k;
const TABLE = -COVER.thick;
const FOV = 30;
const WRITTEN = 1e4; // reloj de una página que ya se terminó de escribir

function blockGeometry() {
  const geometry = new BufferGeometry();
  const count = 4 * (SEGMENTS + 1) + 4;
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  const index = [];
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < SEGMENTS; i++) {
      const a = (side * (SEGMENTS + 1) + i) * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const last = 4 * (SEGMENTS + 1);
  index.push(last, last + 2, last + 1, last + 1, last + 2, last + 3);
  geometry.setIndex(index);
  return geometry;
}

/**
 * El libro. `at` es la hoja que se está leyendo: -1 cerrado, 0 la primera…
 * Avisa por `onMove(at)` cada vez que cambia.
 */
export class Book {
  constructor(canvas, { pages, onMove, onReady, still }) {
    this.canvas = canvas;
    this.pages = pages;
    this.onMove = onMove;
    this.still = still;
    this.last = pages.length - 1;
    this.at = -1;
    this.cover = { t: 0 };
    this.leaves = pages.map(() => ({ t: 0, bend: 0, skew: 0, clock: 0, begun: false, ink: null, lily: null }));
    this.camera = new PerspectiveCamera(FOV, 1, 0.1, 30);
    this.view = null; // encuadre actual, que persigue al deseado
    this.frame = 0;
    this.time = 0;
    this.dirty = true;
    this.disposed = false;

    // Primero la letra: sin ella la tapa y las páginas saldrían con otra.
    document.fonts.load(`40px ${HAND}`, 'áñ¿').then(() => {
      if (this.disposed) return;
      this.build();
      this.resize();
      this.watcher = new ResizeObserver(() => this.resize());
      this.watcher.observe(canvas.parentElement);
      this.previous = performance.now();
      this.loop = this.loop.bind(this);
      this.frame = requestAnimationFrame(this.loop);
      onReady();
    });
  }

  // ── Montaje ─────────────────────────────────────────────────────────

  build() {
    const renderer = new WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.toneMapping = NeutralToneMapping;
    renderer.toneMappingExposure = 1.02;
    this.renderer = renderer;

    const scene = new Scene();
    scene.background = new Color('#120b0c');
    scene.fog = new Fog('#120b0c', 6, 13);
    const pmrem = new PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.24;
    pmrem.dispose();
    this.scene = scene;

    const surfaces = makeSurfaces();
    this.surfaces = surfaces;

    scene.add(new HemisphereLight('#fff1e2', '#6b4a44', 1.1));
    const sun = new SpotLight('#ffe9cf', 66, 0, 0.42, 0.75, 2);
    sun.position.set(-2.4, 2.7, 4.3);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 9;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.006;
    sun.shadow.radius = 5;
    sun.map = surfaces.window;
    scene.add(sun, sun.target);
    this.sun = sun;

    const table = new Mesh(new PlaneGeometry(14, 14), new MeshStandardMaterial({ map: surfaces.wood, roughness: 0.62, bumpMap: surfaces.wood, bumpScale: 0.6 }));
    table.position.z = TABLE;
    table.receiveShadow = true;
    scene.add(table);

    this.buildCovers();
    this.buildPaper();
    this.pen = makePen();
    this.pen.visible = false;
    this.petals = makePetals();
    scene.add(this.pen, this.petals.group);
  }

  buildCovers() {
    const { surfaces, scene } = this;
    const { width, height, thick } = COVER;
    const cloth = new MeshStandardMaterial({ color: '#58202e', roughness: 0.62, bumpMap: surfaces.leather, bumpScale: 1.2 });
    const face = new MeshStandardMaterial({
      map: surfaces.coverMaps.map,
      roughnessMap: surfaces.coverMaps.shine,
      metalnessMap: surfaces.coverMaps.shine,
      metalness: 1,
      roughness: 1,
      bumpMap: surfaces.leather,
      bumpScale: 1.2,
    });
    const lining = new MeshStandardMaterial({ map: surfaces.endpaper, roughness: 0.9 });
    const board = new BoxGeometry(width, height, thick);
    const solid = (material) => {
      const mesh = new Mesh(board, material);
      mesh.position.set(width / 2, 0, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };
    // Caras de una caja: +x -x +y -y +z -z.
    this.front = new Group();
    const front = solid([cloth, cloth, cloth, cloth, face, lining]);
    front.position.z = thick / 2;
    this.front.add(front);
    const back = solid([cloth, cloth, cloth, cloth, lining, cloth]);
    back.position.z = -thick / 2;
    this.spine = new Mesh(new BoxGeometry(1, height, 1), cloth);
    this.spine.castShadow = true;
    this.spine.receiveShadow = true;

    // La cinta: sale por debajo de las hojas y cae sobre la mesa.
    const ribbon = new PlaneGeometry(0.034, 1, 1, 24);
    const { position } = ribbon.attributes;
    for (let i = 0; i < position.count; i++) {
      const s = 0.5 - position.getY(i);
      const y = -PAGE.height / 2 + 0.1 - s * 0.36;
      const down = clamp((s - 0.42) / 0.3);
      const z = mix(0.003, TABLE + 0.004, down * down * (3 - 2 * down));
      position.setXYZ(i, 0.17 + position.getX(i) + 0.035 * sin(s * 5), y, z);
    }
    ribbon.computeVertexNormals();
    this.ribbon = new Mesh(ribbon, new MeshStandardMaterial({ color: '#8e3a4d', roughness: 0.45, side: 2 }));
    this.ribbon.castShadow = true;
    this.ribbon.receiveShadow = true;
    scene.add(this.front, back, this.spine, this.ribbon);
  }

  buildPaper() {
    const { surfaces, scene } = this;
    const edge = new MeshStandardMaterial({ map: surfaces.edges, roughness: 0.95, side: 2 });
    this.blocks = [1, -1].map((side) => {
      const mesh = new Mesh(blockGeometry(), edge);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return { mesh, side, height: -1 };
    });
    this.leaves.forEach((leaf) => {
      const geometry = new PlaneGeometry(PAGE.width, PAGE.height, SEGMENTS, ROWS);
      leaf.geometry = geometry;
      leaf.recto = new Mesh(geometry, paperMaterial(surfaces, false));
      leaf.verso = new Mesh(geometry, paperMaterial(surfaces, true));
      leaf.recto.castShadow = true;
      for (const mesh of [leaf.recto, leaf.verso]) {
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.visible = false;
        scene.add(mesh);
      }
    });
  }

  /** Prepara la tinta de una hoja, si aún no la tiene. */
  prepare(i) {
    const leaf = this.leaves[i];
    if (!leaf || leaf.ink) return false;
    leaf.ink = writePage({ ...this.pages[i], seed: i + 3 });
    leaf.lily = drawLily(i / this.last, i + 40);
    const recto = leaf.recto.material.userData.uniforms;
    const verso = leaf.verso.material.userData.uniforms;
    recto.uInk.value = leaf.ink.map;
    recto.uRows.value = leaf.ink.rows;
    recto.uBack.value = leaf.lily.map;
    recto.uHas.value = 1;
    recto.uBleed.value = 0.8;
    verso.uInk.value = leaf.lily.map;
    verso.uRows.value = leaf.lily.rows;
    verso.uBack.value = leaf.ink.map;
    verso.uHas.value = 1;
    recto.uClock.value = leaf.clock;
    return true;
  }

  // ── Encuadre ────────────────────────────────────────────────────────

  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.single = width / height < 1.05;
    const { paddingTop, paddingBottom } = getComputedStyle(this.canvas.parentElement);
    this.pad = [parseFloat(paddingTop), parseFloat(paddingBottom)]; // lo que tapan la barra y los botones
    this.view = null;
    this.pan = 0;
    this.dirty = true;
  }

  /** Dónde debería estar la cámara: cerrado, sobre la mesa; abierto, leyendo. */
  wanted() {
    const open = this.cover.t;
    const [top, bottom] = this.pad;
    const usable = (this.height - top - bottom) / this.height;
    const half = tan((FOV * PI) / 360);
    const reach = (w, h) => max(h / (2 * half * usable), w / (2 * half * this.camera.aspect));
    const closed = { x: 0.5, w: 1.34, h: 1.86, tilt: 0.3, side: -0.1 };
    const spread = this.single
      ? { x: 0.49, w: 1.1, h: 1.5, tilt: 0.1, side: 0 }
      : { x: 0, w: 2.3, h: 1.56, tilt: 0.17, side: 0 };
    const flying = this.leaves.reduce((most, leaf) => max(most, sin(PI * leaf.t)), 0);
    // Con el celular acostado la hoja saldría diminuta: se acerca y se recorre.
    const near = this.height / (2 * half * min(340, this.width / 2.3));
    const read = this.height < 520 && !this.single ? min(near, reach(spread.w, spread.h)) : reach(spread.w, spread.h);
    this.slack = max(0, 0.76 - read * half * usable) * open;
    this.pan = min(this.slack, max(-this.slack, this.pan));
    const far = mix(reach(closed.w, closed.h), read, open) * (1 + 0.05 * flying + 0.1 * sin(PI * open));
    const drift = this.still ? 0 : 0.006;
    return {
      x: mix(closed.x, spread.x, open),
      far,
      tilt: mix(closed.tilt, spread.tilt, open) + drift * sin(this.time * 0.5),
      side: mix(closed.side, spread.side, open) + drift * cos(this.time * 0.37),
      lift: ((top - bottom) / this.height) * far * half + this.pan,
    };
  }

  aim(dt) {
    const goal = this.wanted();
    const k = this.view ? 1 - 0.0012 ** dt : 1;
    this.view ??= { ...goal };
    for (const key of Object.keys(goal)) this.view[key] = mix(this.view[key], goal[key], k);
    const { x, far, tilt, side, lift } = this.view;
    this.camera.position.set(x + far * sin(side), lift - far * sin(tilt), far * cos(tilt) * cos(side));
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(x, lift, 0.04);
    this.camera.updateMatrixWorld();
  }

  // ── Fotograma ───────────────────────────────────────────────────────

  loop(now) {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.loop);
    // Leyendo, con 30 imágenes por segundo sobra; al pasar hojas, todas.
    const busy = this.dirty || this.grip || this.moving() || this.pen.visible;
    if (!busy && now - this.previous < 30) return;
    const dt = min(0.05, (now - this.previous) / 1000);
    this.previous = now;
    this.time += dt;

    this.layCovers();
    this.layLeaves();
    this.write(dt);
    this.aim(dt);
    if (!this.still) {
      this.sun.target.position.set(0.3 + 0.05 * sin(this.time * 0.43), 0.04 * sin(this.time * 0.31 + 1), 0);
      const half = this.view.far * tan((FOV * PI) / 360) * this.camera.aspect;
      this.petals.update(dt, { x: half, center: this.view.x });
    }
    this.renderer.render(this.scene, this.camera);
    this.dirty = false;

    // Las páginas vecinas se escriben por adelantado, una por fotograma libre.
    if (!busy) {
      const next = [0, 1, -1, 2, 3].map((d) => max(0, this.at) + d).find((i) => this.leaves[i] && !this.leaves[i].ink);
      const any = next ?? this.leaves.findIndex((leaf) => !leaf.ink);
      if (any >= 0) this.prepare(any);
    }
  }

  moving() {
    return (this.cover.t > 0 && this.cover.t < 1) || this.leaves.some((leaf) => leaf.t > 0 && leaf.t < 1);
  }

  layCovers() {
    const { t } = this.cover;
    const full = this.leaves.length * SHEET + 0.006;
    this.front.position.set(mix(0, -0.012, t), 0, mix(full, 0, clamp(t * 1.4)));
    this.front.rotation.y = -PI * t;
    this.spine.scale.set(mix(COVER.thick * 0.9, full + 0.03, t), 1, mix(full + COVER.thick * 2, COVER.thick * 0.8, t));
    this.spine.position.set(mix(-COVER.thick * 0.42, 0, t), 0, mix(full / 2, -COVER.thick * 0.6, t));
  }

  layLeaves() {
    const { leaves } = this;
    const done = leaves.filter((leaf) => leaf.t === 1).length;
    const waiting = leaves.filter((leaf) => leaf.t === 0).length;
    const bulge = 0.013 * this.cover.t;
    const [right, left] = this.blocks;
    const heights = [max(0, waiting - 1) * SHEET, max(0, done - 1) * SHEET];
    [right, left].forEach((block, k) => {
      block.mesh.visible = heights[k] > 0;
      if (block.height === heights[k] && block.open === this.cover.t) return;
      block.height = heights[k];
      block.open = this.cover.t;
      shapeBlock(block.mesh.geometry, heights[k], block.side, bulge);
    });
    leaves.forEach((leaf, i) => {
      const top = (leaf.t === 0 && i === done + (leaves.length - done - waiting)) || (leaf.t === 1 && i === done - 1);
      const visible = top || (leaf.t > 0 && leaf.t < 1);
      leaf.recto.visible = visible;
      leaf.verso.visible = visible;
      if (!visible) return;
      if (this.cover.t > 0.02) this.prepareSoon(i);
      const key = `${leaf.t} ${leaf.bend} ${leaf.skew} ${this.cover.t} ${heights}`;
      if (leaf.key === key) return;
      leaf.key = key;
      shapeLeaf(
        leaf.geometry,
        { right: (leaves.length - 1 - i) * SHEET, left: i * SHEET, t: leaf.t, bend: leaf.bend, skew: leaf.skew, bulge },
        0.0016,
      );
    });
  }

  /** Como `prepare`, pero solo una hoja por fotograma: al saltar pasan muchas. */
  prepareSoon(i) {
    if (this.preparedAt === this.time) return;
    if (this.prepare(i)) this.preparedAt = this.time;
  }

  /** Avanza la escritura de la página abierta y lleva la pluma. */
  write(dt) {
    const leaf = this.leaves[this.at];
    const settled = leaf && leaf.ink && !this.moving() && !this.grip;
    if (settled && leaf.clock < WRITTEN) {
      leaf.begun = true;
      leaf.clock = this.still ? WRITTEN : leaf.clock + dt;
      if (leaf.clock > leaf.ink.duration + 1.8) leaf.clock = WRITTEN;
      leaf.recto.material.userData.uniforms.uClock.value = leaf.clock;
    }
    const writing = settled && leaf.clock < leaf.ink.duration + 0.5;
    this.movePen(writing ? leaf : null, dt);
  }

  movePen(leaf, dt) {
    const { pen } = this;
    const away = (this.penAway ??= new Vector3(1.75, -1.25, 0.9));
    const goal = (this.penGoal ??= new Vector3());
    goal.copy(away);
    let speed = 3.2;
    if (leaf) {
      const { strokes } = leaf.ink;
      const now = strokes.find((stroke) => leaf.clock < stroke.end) ?? null;
      if (now) {
        const k = clamp((leaf.clock - now.start) / (now.end - now.start));
        const drawing = leaf.clock >= now.start;
        const u = mix(now.x0, now.x1, k);
        restingPoint(u, (this.leaves.length - 1 - this.at) * SHEET, goal);
        const sway = drawing ? sin(this.time * 34) * now.swing * 0.55 + sin(this.time * 21) * now.swing * 0.3 : 0;
        goal.y = PAGE.height / 2 - now.y + now.swing * 0.8 + sway;
        goal.z += drawing ? 0.004 : 0.05;
        if (this.led && this.slack) this.pan = goal.y + 0.1;
        speed = drawing ? 34 : 17;
      }
    }
    if (!pen.visible) {
      if (!leaf) return;
      pen.visible = true;
      pen.position.copy(away);
    }
    pen.position.lerp(goal, 1 - Math.exp(-speed * dt));
    pen.rotation.set(0.72, 0, -0.62 + 0.03 * sin(this.time * 9));
    if (!leaf && pen.position.distanceTo(away) < 0.25) pen.visible = false;
  }

  /** Termina de escribir de golpe. Devuelve si había algo a medias. */
  finish() {
    const leaf = this.leaves[this.at];
    if (!leaf?.ink || leaf.clock >= leaf.ink.duration) return false;
    leaf.clock = leaf.ink.duration;
    leaf.recto.material.userData.uniforms.uClock.value = leaf.clock;
    return true;
  }

  // ── Pasar hojas ─────────────────────────────────────────────────────

  item = (i) => (i < 0 ? this.cover : this.leaves[i]);

  /** Lleva una hoja (o la tapa, `i` = -1) hasta un lado. */
  settle(i, to, { delay = 0, quick = false } = {}) {
    const item = this.item(i);
    const distance = abs(to - item.t);
    const duration = this.still ? 0.01 : (i < 0 ? 0.5 + 1.1 * distance : 0.35 + 0.75 * distance) * (quick ? 0.75 : 1);
    gsap.killTweensOf(item);
    gsap.to(item, { t: to, duration, delay, ease: distance > 0.9 ? 'power2.inOut' : 'power2.out' });
    if (i < 0) return;
    // El borde va adelante mientras sube y se queda atrás al caer.
    gsap.to(item, { bend: to ? -0.32 : 0.32, duration: duration * 0.8, delay, ease: 'sine.inOut' });
    gsap.to(item, { skew: 0, duration: duration * 0.9, delay, ease: 'sine.out' });
  }

  goTo(target) {
    const to = min(this.last, max(-1, target));
    if (to === this.at || this.grip) return;
    this.finish();
    const forward = to > this.at;
    const steps = [];
    if (forward) for (let i = this.at; i < to; i++) steps.push(i);
    else for (let i = this.at - 1; i >= to; i--) steps.push(i);
    const pause = steps.length > 1 && !this.still ? min(0.13, 0.9 / steps.length) : 0;
    let delay = 0;
    for (const i of steps) {
      const item = this.item(i);
      if (i >= 0 && !gsap.isTweening(item)) {
        item.bend = forward ? 0.42 : -0.42;
        item.skew = -0.16;
      }
      // La tapa se abre antes que las hojas, y se cierra después.
      this.settle(i, forward ? 1 : 0, { delay: i < 0 && !forward ? delay + 0.25 : delay, quick: steps.length > 1 });
      delay += i < 0 && !this.still ? 0.75 : pause;
    }
    this.move(to);
  }

  /** Recorre la hoja de arriba abajo cuando no cabe entera. */
  scroll(pixels) {
    if (!this.slack) return;
    this.pan += (pixels / this.height) * 2 * this.view.far * tan((FOV * PI) / 360);
    this.led = false; // ya la lleva el dedo, no la pluma
  }

  move(to) {
    this.at = to;
    this.pan = this.slack ?? 0;
    this.led = true;
    this.dirty = true;
    this.onMove(to);
  }

  // ── El dedo ─────────────────────────────────────────────────────────

  /** Punto de la mesa bajo el dedo, en medidas del libro. */
  locate(x, y) {
    const box = this.canvas.getBoundingClientRect();
    this.ray ??= new Raycaster();
    this.ray.setFromCamera(new Vector2(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2), this.camera);
    const high = this.at < 0 ? this.leaves.length * SHEET + COVER.thick : 0.05;
    return this.ray.ray.intersectPlane(new Plane(new Vector3(0, 0, 1), -high), new Vector3()) ?? new Vector3();
  }

  /** Toma una hoja: `forward` la de la derecha, si no la de la izquierda. */
  grab(forward, y) {
    const i = forward ? this.at : this.at - 1;
    if (i < -1 || i >= this.last || this.grip) return false;
    const item = this.item(i);
    if (gsap.isTweening(item)) return false;
    this.finish();
    this.grip = { i, forward, skew: i < 0 ? 0 : -clamp(abs(y) / 0.7) * Math.sign(-y || 1) * 0.3 };
    if (i >= 0) this.prepare(i);
    if (i + 1 <= this.last) this.prepare(i + 1);
    return true;
  }

  /** `moved`: cuánto ha corrido el dedo, en anchos de página. */
  pull(moved) {
    const { i, forward, skew } = this.grip;
    const item = this.item(i);
    const reach = clamp((moved * (this.single ? 1.55 : 1)) / 2);
    const t = acos(1 - 2 * reach) / PI;
    item.t = min(0.995, max(0.005, forward ? t : 1 - t));
    if (i >= 0) {
      const lead = 1 - clamp(reach * 1.3);
      item.bend = (forward ? 0.5 : -0.5) * lead;
      item.skew = skew * lead * (forward ? 1 : -1);
    }
    this.dirty = true;
  }

  release(flick, cancelled) {
    const { i, forward } = this.grip;
    this.grip = null;
    const item = this.item(i);
    const passed = forward ? item.t : 1 - item.t;
    const go = !cancelled && (passed > 0.36 || flick);
    this.settle(i, go === forward ? 1 : 0);
    if (go) this.move(forward ? i + 1 : i);
  }

  /** Qué poema del índice hay bajo el dedo, si lo hay. */
  pickAt(point) {
    const leaf = this.leaves[this.at];
    if (!leaf?.ink || point.x < 0 || point.x > PAGE.width) return undefined;
    const y = PAGE.height / 2 - point.y;
    return leaf.ink.areas.find((area) => y >= area.from && y < area.to)?.pick;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.watcher?.disconnect();
    gsap.killTweensOf([this.cover, ...this.leaves]);
    if (!this.renderer) return;
    this.scene.traverse((node) => {
      node.geometry?.dispose();
      for (const material of [node.material ?? []].flat()) {
        for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
        material.dispose();
      }
    });
    for (const { ink, lily } of this.leaves) for (const set of [ink, lily]) if (set) [set.map, set.rows].forEach((t) => t.dispose());
    this.surfaces.window.dispose();
    this.scene.environment.dispose();
    this.renderer.dispose();
  }
}

export const isTap = (a, b) => hypot(a.x - b.x, a.y - b.y) < 9;
