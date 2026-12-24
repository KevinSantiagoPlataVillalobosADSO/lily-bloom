import {
  BufferAttribute,
  BufferGeometry,
  Camera,
  CanvasTexture,
  GLSL3,
  NearestFilter,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { FONT_FAMILY, GLYPHS } from '../effects/glyphAtlas';
import { buildPages } from './pages';
import { SHEET } from './paperCurve';
import { CLOSED, FOV, liftFor, placeCamera, reach, readPads } from './pose';
import { COVER, sketchCover } from './surfaces';

/**
 * Las letras de la flor caen y se acomodan hasta formar la tapa del librito,
 * en el mismo sitio donde después aparece el de verdad.
 */

const { min, max, floor, round, hypot, random } = Math;
const clamp = (x) => min(1, max(0, x));
const SPREAD = 1.1; // s entre la primera letra que se suelta y la última
const DROP = 0.45; // s que cae libre antes de buscar su sitio
const SETTLE = 1.35; // s que tarda en llegar
const TINTS = 72;
const LEATHER = ['#8a3b4d', '#a44b5f', '#bd5f73'];
const GOLD = ['#d9ae69', '#f3cf90'];
const PATIENCE = 12000; // ms: si el libro no llega, no se queda tapando

let current = null;

// Todo el vuelo se calcula en la GPU: son miles de letras.
const vertexShader = /* glsl */ `
  in vec2 aTo;
  in vec4 aLook;   // glifo y color en la flor; glifo y color en la tapa
  in vec4 aFlight; // espera, vaivén, fase y momento del cambio
  in float aSpare; // sobra: cae y se pierde
  uniform float uTime;
  uniform vec2 uSize;
  uniform vec2 uCell;
  flat out vec2 vLook;

  void main() {
    float s = max(0.0, uTime - aFlight.x);
    vec2 at = position.xy;
    vLook = aLook.xy;
    if (s > 0.0) {
      at.x += aFlight.y * (sin(min(s, 1.5) * 2.4 + aFlight.z) - sin(aFlight.z));
      at.y += 0.475 * uSize.y * s * s;
      if (aSpare < 0.5) {
        float k = clamp((s - DROP * 0.4) / (DROP * 0.6 + SETTLE), 0.0, 1.0);
        at.y = min(at.y, uSize.y * 1.05);
        at = mix(at, aTo, smoothstep(0.0, 1.0, k));
        if (k > aFlight.w) vLook = aLook.zw;
        // Ya en su sitio, de vez en cuando una brilla.
        if (k == 1.0 && sin(uTime * 2.2 + aFlight.z * 9.0) > 0.985) vLook.x = min(vLook.x + 2.0, LAST);
      }
    }
    vec2 center = floor(at + 0.5) + vec2(uCell.x, uCell.y) * 0.5;
    gl_Position = vec4(center / uSize * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
    gl_PointSize = uCell.y;
  }
`;
const fragmentShader = /* glsl */ `
  uniform sampler2D tStamps;
  uniform vec2 uCell;
  flat in vec2 vLook;
  out vec4 color;

  void main() {
    vec2 local = floor(gl_PointCoord * uCell.y);
    local.x -= floor((uCell.y - uCell.x) * 0.5);
    if (local.x < 0.0 || local.x >= uCell.x) discard;
    vec4 ink = texelFetch(tStamps, ivec2(vLook * uCell + local), 0);
    if (ink.a < 0.02) discard;
    color = vec4(ink.rgb * ink.a, ink.a);
  }
`;

/** Tira de glifos de colores: se copian, que es mucho más barato que escribir. */
function createStamps(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width * GLYPHS.length;
  canvas.height = height * TINTS;
  const ctx = canvas.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 ${(width / 0.6).toFixed(2)}px "${FONT_FAMILY}", monospace`;
  const box = ctx.measureText('#');
  const baseline = (height + box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2;
  const rows = new Map();
  return {
    canvas,
    tint(color) {
      if (!rows.has(color) && rows.size < TINTS) {
        const row = rows.size;
        rows.set(color, row);
        ctx.fillStyle = color;
        [...GLYPHS].forEach((glyph, i) => ctx.fillText(glyph, (i + 0.5) * width, row * height + baseline));
      }
      return rows.get(color) ?? 0;
    },
  };
}

/** Lee las letras encendidas de la flor directamente de lo que se ve. */
function readFlower(source, grid, flower, stamps) {
  const { cols, rows, cell, offset } = grid;
  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows;
  const ctx = small.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  const { width, height } = source;
  ctx.drawImage(source, offset.x / cell.x, rows - (height + offset.y) / cell.y, width / cell.x, height / cell.y);
  const { data } = ctx.getImageData(0, 0, cols, rows);
  const letters = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 4;
      const peak = max(data[i], data[i + 1], data[i + 2]);
      if (peak < 26) continue;
      const { x, y } = grid.place(c, r);
      if (hypot(x + cell.x / 2 - flower.x * height, (y + cell.y / 2 - (1 - flower.y) * height) * 0.8) > flower.radius * height) continue;
      const level = clamp(peak / 150);
      const shade = [0.4, 0.54, 0.7, 0.86][min(3, floor(level * 4))];
      const color = [0, 1, 2].map((k) => round((0.5 + round((data[i + k] / peak) * 5) / 10) * 255 * shade));
      letters.push({ x, y, glyph: min(GLYPHS.length - 1, 1 + floor(level * 10)), tint: stamps.tint(`rgb(${color})`) });
    }
  }
  return letters;
}

/** Los sitios de la tapa, vistos desde la cámara del libro cerrado. */
function readCover(grid, box, stamps) {
  const probe = document.createElement('div');
  probe.className = 'poems';
  probe.style.visibility = 'hidden';
  document.body.append(probe);
  const frame = { width: box.width, height: box.height, ...readPads(probe) };
  probe.remove();

  const camera = new PerspectiveCamera(FOV, box.width / box.height, 0.1, 30);
  const far = reach(frame, CLOSED.w, CLOSED.h);
  placeCamera(camera, { ...CLOSED, far, lift: liftFor(frame, far) });
  const top = buildPages().length * SHEET + 0.006 + COVER.thick;

  const { cols, rows, cell } = grid;
  const across = max(24, round((cols * COVER.width) / (2 * far * Math.tan((FOV * Math.PI) / 360) * camera.aspect)));
  const picture = sketchCover(across, round((across * COVER.height * cell.x) / (COVER.width * cell.y)));
  const ray = new Vector3();
  const spots = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const { x, y } = grid.place(c, r);
      ray.set(((x + cell.x / 2) / grid.width) * 2 - 1, 1 - ((y + cell.y / 2) / grid.height) * 2, 0.5);
      ray.unproject(camera).sub(camera.position);
      const k = (top - camera.position.z) / ray.z;
      const u = (camera.position.x + ray.x * k) / COVER.width;
      const v = 0.5 - (camera.position.y + ray.y * k) / COVER.height;
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      const gold = picture.at(u, v);
      const grain = random();
      const spot =
        gold > 0.2
          ? { glyph: 5 + floor(gold * 7), color: GOLD[gold > 0.5 ? 1 : 0] }
          : { glyph: 3 + floor(grain * 4), color: LEATHER[floor(grain * 7.3) % 3] };
      spots.push({ x, y, glyph: min(GLYPHS.length - 1, spot.glyph), tint: stamps.tint(spot.color) });
    }
  }
  return spots;
}

function createPoints(flakes, { width, height, cell, stamps }) {
  const geometry = new BufferGeometry();
  const add = (name, size, read) => {
    const array = new Float32Array(flakes.length * size);
    flakes.forEach((flake, i) => array.set(read(flake), i * size));
    geometry.setAttribute(name, new BufferAttribute(array, size));
  };
  add('position', 3, ({ from }) => [from.x, from.y, 0]);
  add('aTo', 2, ({ to }) => [to.x, to.y]);
  add('aLook', 4, ({ from, to }) => [from.glyph, from.tint, to.glyph, to.tint]);
  add('aFlight', 4, ({ wait, sway, phase, turn }) => [wait, sway, phase, turn]);
  add('aSpare', 1, ({ spare }) => [spare ? 1 : 0]);

  const texture = new CanvasTexture(stamps.canvas);
  texture.flipY = false;
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;

  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader,
    fragmentShader,
    defines: { DROP: DROP.toFixed(3), SETTLE: SETTLE.toFixed(3), LAST: (GLYPHS.length - 1).toFixed(1) },
    uniforms: {
      tStamps: { value: texture },
      uTime: { value: 0 },
      uSize: { value: new Vector2(width, height) },
      uCell: { value: new Vector2(cell.x, cell.y) },
    },
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return points;
}

/**
 * `source` es el lienzo de la flor recién dibujado; `cell` y `offset`, su
 * rejilla en píxeles. La promesa se cumple cuando la tapa está completa.
 */
export async function gather({ source, cell, offset, flower }) {
  dismiss();
  const { width, height } = source;
  const cols = Math.ceil(width / cell.x);
  const rows = Math.ceil(height / cell.y);
  const grid = {
    cols,
    rows,
    cell,
    offset,
    width,
    height,
    place: (c, r) => ({ x: c * cell.x - offset.x, y: height + offset.y - (rows - r) * cell.y }),
  };
  const stamps = createStamps(cell.x, cell.y);
  const letters = readFlower(source, grid, flower, stamps);
  const spots = readCover(grid, source.getBoundingClientRect(), stamps);

  // Se arma de abajo arriba, como si se fuera llenando; lo que sobra cae.
  letters.sort((a, b) => b.y - a.y + (random() - 0.5) * height * 0.2);
  spots.sort((a, b) => b.y - a.y + (random() - 0.5) * height * 0.16);
  const total = max(letters.length, spots.length);
  const flakes = Array.from({ length: letters.length ? total : 0 }, (_, i) => ({
    from: letters[spots.length > letters.length ? floor((i * letters.length) / total) : i],
    to: spots.length > letters.length ? spots[i] : spots[floor((i * spots.length) / total)],
    spare: spots.length < letters.length && random() > spots.length / letters.length,
    wait: SPREAD * clamp(0.8 * (i / total) + 0.2 * random()),
    sway: (random() - 0.5) * height * 0.07,
    phase: random() * 6.3,
    turn: 0.35 + 0.4 * random(), // en qué momento del viaje cambia de color
  }));

  const canvas = document.createElement('canvas');
  canvas.className = 'letterfall';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = width;
  canvas.height = height;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, depth: false });
  renderer.setSize(width, height, false);
  const points = createPoints(flakes, { width, height, cell, stamps });
  const scene = new Scene();
  scene.add(points);
  const camera = new Camera();
  document.body.append(canvas);

  const run = { canvas, renderer, points, frame: 0, timer: setTimeout(dismiss, PATIENCE) };
  current = run;

  const draw = (t) => {
    points.material.uniforms.uTime.value = t;
    renderer.render(scene, camera);
  };

  return new Promise((resolve) => {
    const start = performance.now();
    let formed = false;
    const loop = (now) => {
      if (current !== run) return;
      run.frame = requestAnimationFrame(loop);
      const t = max(0, now - start) / 1000;
      draw(t);
      if (!formed && t > SPREAD + DROP + SETTLE + 0.25) {
        formed = true;
        resolve();
      }
    };
    draw(0);
    run.frame = requestAnimationFrame(loop);
  });
}

/** El libro ya está debajo: las letras se deshacen y lo dejan ver. */
export function release() {
  const run = current;
  if (!run || run.leaving) return;
  run.leaving = true;
  run.canvas.dataset.leaving = '';
  clearTimeout(run.timer);
  run.timer = setTimeout(() => current === run && dismiss(), 1700);
}

export function dismiss() {
  if (!current) return;
  cancelAnimationFrame(current.frame);
  clearTimeout(current.timer);
  current.canvas.remove();
  current.points.geometry.dispose();
  current.points.material.uniforms.tStamps.value.dispose();
  current.points.material.dispose();
  current.renderer.dispose();
  current.renderer.forceContextLoss(); // los móviles permiten pocos lienzos 3D a la vez
  current = null;
}
