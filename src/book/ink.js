import { DataTexture, FloatType, LinearFilter, LinearMipmapLinearFilter, NearestFilter, RGBAFormat, RedFormat } from 'three';
import { PAGE } from './paperCurve';

export const HAND = "'La Belle Aurore'";
const WIDTH = 1024;
const ROW_COUNT = 512;
const INNER = 0.125; // margen junto al lomo
const OUTER = 0.055;
const SQUEEZE = 0.84; // cuánto se aprieta la letra antes de saltar de renglón

/** Azar repetible: la misma página sale siempre con la misma letra. */
function dice(seed) {
  let a = seed * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

/** Tamaños en fracciones del ancho de la página. */
const STYLES = {
  title: { size: 0.088, pitch: 0.108, accent: true, pace: 0.05 },
  about: { size: 0.047, pitch: 0.058, pace: 0.016 },
  line: { size: 0.0565, pitch: 0.0735, pace: 0.028 },
  big: { size: 0.07, pitch: 0.094, pace: 0.04 },
  row: { size: 0.0555, pitch: 0.079, pace: 0.007 },
};

/** Parte un renglón que no cabe; lo que sigue va con sangría. */
function wrap(text, limit) {
  if (ctx.measureText(text).width * SQUEEZE <= limit) return [text];
  const rows = [];
  let row = '';
  for (const word of text.split(' ')) {
    const next = row ? `${row} ${word}` : word;
    if (row && ctx.measureText(next).width > limit - (rows.length ? 0.06 * WIDTH : 0)) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  return [...rows, row];
}

/**
 * Escribe una página. Devuelve la tinta (cuánta hay en cada punto) y una tabla
 * que dice, para cada altura, qué renglón pasa por ahí y en qué segundo se
 * escribe: con eso el material la va descubriendo como si saliera de la pluma.
 *
 * `blocks`: { kind: title | about | line | big | row, text } · { gap } · { doodle }
 */
export function writePage({ blocks, align = 'left', seed = 1, top }) {
  const height = Math.round(WIDTH * PAGE.height);
  canvas.width = WIDTH;
  canvas.height = height;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const random = dice(seed);
  const jitter = (amount) => (random() - 0.5) * 2 * amount;
  const left = INNER * WIDTH;
  const room = (1 - INNER - OUTER) * WIDTH;

  // Primero se reparte el alto, para centrar la página.
  const items = [];
  for (const block of blocks) {
    if (block.gap) {
      items.push({ height: block.gap * WIDTH });
      continue;
    }
    if (block.doodle) {
      const size = (block.size ?? 0.34) * WIDTH;
      items.push({ ...block, size, height: size * 0.6 + 0.02 * WIDTH });
      continue;
    }
    const style = STYLES[block.kind];
    ctx.font = `${style.size * WIDTH}px ${HAND}`;
    const limit = block.number ? room - 0.08 * WIDTH : room;
    wrap(block.text, limit).forEach((text, i) =>
      items.push({ ...block, ...style, text, number: i ? null : block.number, indent: i && align === 'left' ? 0.06 * WIDTH : 0, height: style.pitch * WIDTH }),
    );
  }
  // Si no cabe, se junta un poco todo, como cuando se acaba la hoja.
  const wish = items.reduce((sum, item) => sum + item.height, 0);
  const tight = Math.min(1, (height - 0.15 * WIDTH) / wish);
  for (const item of items) item.height *= tight;
  const total = wish * tight;
  let y = top === undefined ? Math.max(0.075 * WIDTH, (height - total) * 0.44) : top * WIDTH;

  const table = new Float32Array(ROW_COUNT * 4);
  const strokes = [];
  const areas = [];
  let clock = 0.35;
  const band = (from, to, x0, x1, start, end, accent) => {
    const a = Math.max(0, Math.floor((from / height) * ROW_COUNT));
    const b = Math.min(ROW_COUNT, Math.ceil((to / height) * ROW_COUNT));
    for (let i = a; i < b; i++) table.set([x0 / WIDTH, x1 / WIDTH, start, accent ? -end : end], i * 4);
  };

  for (const item of items) {
    if (item.doodle) {
      const x = align === 'center' ? left + (room - item.size) / 2 : left + room - item.size;
      const time = 1.5;
      ctx.save();
      ctx.translate(x, y + 0.01 * WIDTH);
      ctx.scale(item.size / 100, item.size / 100);
      ctx.lineWidth = 0.0052 * WIDTH * (100 / item.size);
      for (const path of item.doodle) {
        if (path[0] !== '@') ctx.stroke(new Path2D(path));
        else {
          ctx.font = `44px ${HAND}`;
          ctx.textAlign = 'center';
          ctx.fillText(path.slice(1), 50, 36);
          ctx.textAlign = 'left';
        }
      }
      ctx.restore();
      band(y, y + item.height, x, x + item.size, clock, clock + time, true);
      strokes.push({ start: clock, end: clock + time, x0: x / WIDTH, x1: (x + item.size) / WIDTH, y: (y + item.height * 0.55) / WIDTH, swing: 0.07 });
      clock += time;
    } else if (item.text) {
      const size = item.size * WIDTH;
      const base = y + item.height * 0.7;
      ctx.font = `${size}px ${HAND}`;
      const natural = ctx.measureText(item.text).width;
      const narrow = Math.min(1, (room - item.indent - (item.number ? 0.08 * WIDTH : 0)) / natural);
      const width = natural * narrow;
      const from = align === 'center' ? left + (room - width) / 2 : left + item.indent + jitter(0.004 * WIDTH);
      const tilt = jitter(0.0045); // nadie escribe del todo derecho
      let x = from;
      item.text.split(' ').forEach((word) => {
        ctx.save();
        ctx.translate(x, base + (x - from) * tilt + jitter(size * 0.025));
        ctx.rotate(tilt + jitter(0.012));
        const scale = 1 + jitter(0.025);
        ctx.scale(scale * narrow, scale);
        ctx.globalAlpha = 0.86 + 0.14 * random(); // unas palabras salen con más tinta
        ctx.lineWidth = size * (0.016 + 0.01 * random());
        // Los dos puntos de esta letra flotan: se hacen con dos puntos normales.
        const colon = word.endsWith(':');
        const text = colon ? `${word.slice(0, -1)}.` : word;
        ctx.fillText(text, 0, 0);
        ctx.strokeText(text, 0, 0);
        if (colon) ctx.fillText('.', ctx.measureText(word.slice(0, -1)).width, -size * 0.17);
        ctx.restore();
        x += ctx.measureText(`${word} `).width * narrow + jitter(size * 0.03);
      });
      if (item.number) {
        ctx.textAlign = 'right';
        ctx.fillText(item.number, left + room, base);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([1, 13]);
        ctx.beginPath();
        ctx.moveTo(x + size * 0.1, base);
        ctx.lineTo(left + room - size * 0.75, base);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      const edge = item.number ? left + room : from + width + size * 0.2;
      const time = Math.max(0.25, item.text.length * item.pace);
      band(y - size * 0.06, y + item.height, from - size * 0.2, edge, clock, clock + time, item.accent);
      strokes.push({ start: clock, end: clock + time, x0: from / WIDTH, x1: edge / WIDTH, y: base / WIDTH, swing: item.size * 0.28 });
      if (item.pick !== undefined) areas.push({ from: y / WIDTH, to: (y + item.height) / WIDTH, pick: item.pick });
      clock += time + (item.pace > 0.01 ? 0.13 : 0.03);
    }
    y += item.height;
  }

  // Los espacios entre renglones son del de arriba: ahí cuelgan sus colas.
  const first = table.findIndex((_, i) => i % 4 === 3 && table[i] !== 0) - 3;
  for (let i = 0; i < table.length; i += 4) {
    if (table[i + 3] === 0) table.copyWithin(i, i < first ? first : i - 4, i < first ? first + 4 : i);
  }

  const { data } = ctx.getImageData(0, 0, WIDTH, height);
  const ink = new Uint8Array(WIDTH * height);
  for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4];
  return { ...toTextures(ink, WIDTH, height, table), strokes, areas, duration: clock };
}

function toTextures(ink, width, height, table) {
  const map = new DataTexture(ink, width, height, RedFormat);
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 8;
  map.needsUpdate = true;
  const rows = new DataTexture(table, 1, table.length / 4, RGBAFormat, FloatType);
  rows.minFilter = NearestFilter;
  rows.magFilter = NearestFilter;
  rows.needsUpdate = true;
  return { map, rows };
}

/**
 * El dorso de cada hoja lleva el mismo lirio, un poco más abierto que en la
 * anterior: al pasar las páginas, florece. `open` va de 0 (botón) a 1.
 */
export function drawLily(open, seed) {
  const width = 640;
  const height = Math.round((width * PAGE.height) / 4) * 4;
  canvas.width = width;
  canvas.height = height;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const random = dice(seed);
  const wobble = () => (random() - 0.5) * width * 0.0035;
  const trazo = (points, line, alpha = 1, fill = false) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x + wobble(), y + wobble()) : ctx.moveTo(x, y)));
    if (fill) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#000';
      ctx.fill();
    }
    ctx.globalAlpha = alpha;
    ctx.lineWidth = line;
    ctx.stroke();
    ctx.globalAlpha = 1;
  };

  /** Hoja o pétalo que nace en (x, y) y se va doblando de `a` a `b`. */
  const blade = (x, y, a, b, length, wide, veins, tint = 0.85) => {
    const spine = [];
    let px = x;
    let py = y;
    for (let i = 0; i <= 26; i++) {
      const s = i / 26;
      const angle = a + (b - a) * s ** 1.5;
      const half = wide * Math.sin(Math.PI * s ** 0.85) ** 0.8 * (1 - 0.15 * s);
      spine.push([px, py, Math.cos(angle) * half, Math.sin(angle) * half]);
      px += (Math.sin(angle) * length) / 26;
      py -= (Math.cos(angle) * length) / 26;
    }
    const side = (k) => spine.map(([sx, sy, nx, ny]) => [sx + nx * k, sy + ny * k]);
    trazo([...side(1), ...side(-1).reverse()], 2.3, tint, true);
    for (const k of veins) trazo(side(k).slice(2, k ? 21 : 24), 1.3, 0.42);
    return spine.at(-1);
  };

  const cx = width * 0.47;
  const cy = height * 0.47;
  const stem = Array.from({ length: 20 }, (_, i) => {
    const s = i / 19;
    return [cx + width * (0.05 * Math.sin(s * 2.6) - 0.02 * s), cy + s * height * 0.42];
  });
  trazo(stem.map(([x, y]) => [x - 3, y]), 2.2, 0.85);
  trazo(stem.map(([x, y]) => [x + 3.5, y]), 1.6, 0.6);
  const grow = 0.6 + 0.4 * open;
  blade(stem[13][0], stem[13][1], -0.5, -1.35, height * 0.24 * grow, width * 0.032, [0]);
  blade(stem[9][0], stem[9][1], 0.45, 1.3, height * 0.22 * grow, width * 0.03, [0]);
  blade(stem[5][0], stem[5][1], -0.4, -1.1, height * 0.13 * grow, width * 0.022, [0]);

  // Seis tépalos: los de atrás primero, y los de delante los tapan.
  const spread = 0.1 + 1.02 * open ** 0.85;
  const curl = open * 0.95;
  const long = height * (0.27 + 0.03 * open);
  const petals = [
    [0.1, 0.9],
    [-0.62, 0.95],
    [0.7, 0.95],
    [-1.05, 1],
    [1.05, 1],
    [-0.12, 0.86],
  ];
  petals.forEach(([turn, size], i) => {
    if (i === 5 && open > 0.3) {
      // Los estambres asoman antes del último pétalo.
      const out = (open - 0.3) / 0.7;
      for (const k of [-0.42, -0.2, 0.02, 0.24, 0.46]) {
        const reach = long * (0.35 + 0.45 * out);
        const tip = [cx + Math.sin(k * spread) * reach, cy - Math.cos(k * spread) * reach];
        trazo([[cx, cy], [cx + (tip[0] - cx) * 0.55, cy + (tip[1] - cy) * 0.6], tip], 1.8, 0.8);
        trazo([[tip[0] - 7, tip[1] + 3], [tip[0] + 7, tip[1] - 3]], 5, 0.95);
      }
    }
    const angle = turn * spread;
    const front = i === 5 ? 1 - 0.55 * open : 1;
    blade(cx, cy, angle * 0.45, angle * (1 + curl * 0.75), long * size * front, width * (0.05 + 0.028 * open), [0, 0.42, -0.42]);
  });

  const { data } = ctx.getImageData(0, 0, width, height);
  const ink = new Uint8Array(width * height);
  for (let i = 0; i < ink.length; i++) ink[i] = data[i * 4];
  const table = new Float32Array(ROW_COUNT * 4);
  for (let i = 0; i < ROW_COUNT; i++) table.set([0, 1, 0, -0.001], i * 4);
  return toTextures(ink, width, height, table);
}
