import { clamp, clouds, fract, hash, hypot, noise, segment, sprite, star, step, wrap } from './sceneTools';

const { sin, cos, abs, floor, min, max, exp, atan2, PI } = Math;

/** Azar ya tirado para las escenas con varias cosas sueltas: `DICE[cuál][dado]`. */
const DICE = Array.from({ length: 16 }, (_, i) => Array.from({ length: 22 }, (_, k) => hash(i, k)));

/** Puntos de la flor que dibuja la constelación. */
const FLOWER = [
  [0, -0.8],
  [0.26, -0.3],
  [0.82, -0.36],
  [0.42, 0.12],
  [0.54, 0.7],
  [0, 0.38],
  [-0.54, 0.7],
  [-0.42, 0.12],
  [-0.82, -0.36],
  [-0.26, -0.3],
];

const PLANE = [
  '##_               ',
  ' ####__           ',
  '  #######__       ',
  '   ##########__   ',
  '    =============>',
  '    ==####        ',
  '    =##           ',
];

const BIRD = [
  '     ####  ',
  '    ##o###>',
  '    #####  ',
  '  #######  ',
  '#########  ',
  '##   | |   ',
];

/** Un latido, como lo pinta el monitor: `u` va de 0 a 1. */
const beat = (u) =>
  0.1 * exp(-(((u - 0.32) / 0.035) ** 2)) +
  0.75 * exp(-(((u - 0.47) / 0.018) ** 2)) -
  0.28 * exp(-(((u - 0.53) / 0.02) ** 2)) +
  0.16 * exp(-(((u - 0.72) / 0.05) ** 2));

/**
 * Los fondos que solo tiene la canción completa, uno por verso. Se escriben
 * igual que los de `songScenes.js`.
 */
export const FULL_SCENES = {
  // Si es que yo te cuento (1): una carta que se va escribiendo.
  letter: {
    sky: ['#17110a', '#2e2214'],
    inks: ['#57462c', '#87703f', '#f0dfb8'],
    cell(out, { p, col, row, cols, rows }) {
      if (col < 2 || col > cols - 3) return 0;
      const line = floor(row / 3);
      if (row % 3 === 2) {
        out.char = '_';
        return 0.3;
      }
      const pen = p * 1.1 * (rows / 3);
      const tip = 2 + fract(pen) * (cols - 4);
      if (row % 3 === 0 || line > floor(pen) || (line === floor(pen) && col > tip)) return 0;
      if (line === floor(pen) && col > tip - 1.5) {
        out.ink = 2;
        out.char = '/';
        return 1;
      }
      if (noise(col * 0.31 + line * 17, line) < 0.3) return 0; // espacio entre palabras
      out.ink = 1;
      out.char = 'nmuecaoilrsvt'[floor(hash(col, line) * 13)];
      return 0.7;
    },
  },

  // Te cuento (2): mensajes que van llegando, y alguien escribiendo.
  chat: {
    sky: ['#0b1116', '#152630'],
    inks: ['#24404e', '#7fa9b8', '#5c3a66', '#eef4f5'],
    cell(out, { x, y, s, p, w, h, col, row }) {
      for (let i = 0; i < 6; i++) {
        if (p < i * 0.13) break;
        const side = DICE[i][21] > 0.45 ? 1 : -1;
        const half = w * (0.26 + 0.2 * DICE[i][5]);
        const cx = side * (w * 0.9 - half);
        const cy = h * (-0.72 + i * 0.27);
        const dx = abs(x - cx);
        const dy = abs(y - cy);
        if (dx > half || dy > 0.115 || (dx > half - 0.05 && dy > 0.07)) continue;
        out.back = side > 0 ? 2 : 0;
        out.solid = 0.9;
        out.ink = side > 0 ? 3 : 1;
        const typing = p < (i + 1) * 0.13;
        if (typing) {
          const dot = Math.round((x - cx) / 0.14);
          if (abs(dot) > 1 || abs(x - cx - dot * 0.14) > 0.022 || dy > 0.037) return 0;
          out.char = sin(s * 9 - dot) > 0 ? 'O' : 'o';
          return 1;
        }
        if (dx > half - 0.09 || dy > 0.075 || noise(col * 0.4, i * 9 + floor(y * 14)) < 0.32) return 0;
        out.char = '-=~'[floor(hash(col, i) * 3)];
        return 0.6;
      }
      return (col + row) % 9 ? 0 : 0.12;
    },
  },

  // Te cuento (3): un avión de papel.
  plane: {
    sky: ['#0c2736', '#4f8c9e'],
    inks: ['#5b97a8', '#bfe3ea', '#ffffff'],
    cell(out, { x, y, t, p, w, h, col }) {
      const flight = (k) => h * (0.12 - 0.6 * k) + 0.24 * sin(k * 9.5);
      const px = w * (-1 + 2.1 * p);
      const char = sprite(PLANE, x, y, px, flight(p), 0.042, 0.072);
      if (char !== ' ') {
        out.ink = char === '=' ? 1 : 2;
        out.char = char;
        return 1;
      }
      if (x < px - 0.4 && abs(y - flight((x / w + 1) / 2.1)) < 0.05) {
        out.ink = 1;
        out.char = '-';
        return col % 3 ? 0.8 : 0;
      }
      return step(0.5, 0.95, clouds(x * 1.1 + t * 0.1, y * 2.6 + 4)) * 0.6;
    },
  },

  // Te cuento (4): el disco que da vueltas.
  vinyl: {
    sky: ['#0c0c0e', '#2b2029'],
    inks: ['#4a4a54', '#a9a3b6', '#d9964a', '#f7ecd8'],
    cell(out, { x, y, t }) {
      const arm = min(segment(x, y, 0.92, -1.05, 0.84, -0.35), segment(x, y, 0.84, -0.35, 0.5, -0.12));
      if (arm < 0.035) {
        out.ink = 3;
        return 0.95;
      }
      const r = hypot(x, y);
      if (r > 0.96) return 0;
      const a = atan2(y, x);
      if (r < 0.32) {
        if (r < 0.05) return 0;
        out.back = 2;
        out.solid = 0.85;
        out.ink = 3;
        return abs(wrap(a - t * 3.5)) < 0.5 && r > 0.13 ? 0.9 : 0;
      }
      const shine = abs(cos(a - 0.7)) ** 10;
      out.ink = shine > 0.35 ? 1 : 0;
      const scratch = abs(wrap(a - t * 3.5)) < 0.08 ? 0.35 : 0;
      return (fract(r * 7.5) < 0.6 ? 0.42 : 0.14) + 0.45 * shine + scratch;
    },
  },

  // Te cuento (5): estrellas fugaces.
  meteors: {
    sky: ['#040714', '#1d1648'],
    inks: ['#4a5796', '#aebcf5', '#ffffff'],
    cell(out, { x, y, t, w, h, col, row }) {
      for (let i = 0; i < 14; i++) {
        const go = t * (0.55 + 0.25 * DICE[i][3]) + DICE[i][1];
        const life = fract(go);
        const from = (hash(i, floor(go)) * 2.6 - 0.6) * w;
        const far = life * (h * 2.6);
        // Todas caen hacia la izquierda: `along` mide la cola y `off`, el grosor.
        const dx = x - (from - far * 0.6);
        const dy = y - (-h * 1.1 + far * 0.8);
        const along = dx * 0.6 - dy * 0.8;
        const off = abs(dx * 0.8 + dy * 0.6);
        if (along < 0 || along > 1 || off > 0.045) continue;
        out.ink = along < 0.09 ? 2 : along < 0.4 ? 1 : 0;
        out.char = along < 0.09 ? '*' : '/';
        return 1;
      }
      return star(out, col, row, t, 0.05);
    },
  },

  // El momento en que te vi (1): una galaxia que gira despacio.
  galaxy: {
    sky: ['#0b0a18', '#2c1c40'],
    inks: ['#6a5f95', '#b3a3d8', '#ffe9c8'],
    cell(out, { x, y, t, col, row }) {
      const v = y * 1.35; // un poco acostada
      const r = hypot(x, v);
      if (r < 0.11 + 0.012 * sin(t * 3)) {
        out.ink = 2;
        return 1;
      }
      const arm = sin(atan2(v, x) * 2 + Math.log(r) * 4.6 - t * 0.8);
      const dust = step(0.1, 1, arm) * exp(-r * 0.95) * (0.55 + 0.75 * hash(col, row));
      if (dust > 0.09) {
        out.ink = r < 0.34 ? 2 : dust > 0.34 ? 1 : 0;
        return dust * 1.15;
      }
      out.ink = 1;
      return star(out, col, row, t, 0.04);
    },
  },

  // El momento en que te vi (2): un ojo que se abre.
  eye: {
    sky: ['#110c08', '#2f2010'],
    inks: ['#7a5628', '#c98b3a', '#ffe0a0', '#e9e2d4'],
    cell(out, { x, y: down, t, p, h }) {
      const y = down + h * 0.3;
      const open = step(0, 0.3, p) * (1 - exp(-(((p - 0.72) / 0.05) ** 2)));
      const lid = 0.56 * open * (1 - (x / 0.97) ** 2);
      if (abs(x) < 0.97 && abs(abs(y) - lid) < 0.042) {
        out.ink = 2;
        return 0.95;
      }
      if (abs(x) < 0.97 && abs(y) < lid) {
        const r = hypot(x, y);
        if (r < 0.16) {
          out.ink = 2;
          return hypot(x + 0.06, y + 0.07) < 0.05 ? 1 : 0;
        }
        if (r < 0.46) {
          const fiber = 0.5 + 0.5 * sin(atan2(y, x) * 18 + noise(r * 9, t) * 3);
          out.ink = r > 0.41 ? 0 : fiber > 0.6 ? 2 : 1;
          return 0.45 + 0.45 * fiber;
        }
        out.ink = 3;
        return 0.14;
      }
      // Pestañas, y la luz que entra.
      const above = -y - max(0, lid);
      if (abs(x) < 0.95 && above > 0 && above < 0.2 - 0.1 * abs(x)) {
        out.char = x < -0.25 ? '\\' : x > 0.25 ? '/' : '|';
        return fract(x * 6.4) < 0.34 ? 0.8 : 0;
      }
      return max(0, sin(hypot(x, y * 1.4) * 8 - t * 5)) ** 6 * 0.3 * open;
    },
  },

  // Imaginé que eras así (1): unir estrellas hasta que sale una flor.
  constellation: {
    sky: ['#050a17', '#17305a'],
    inks: ['#3d5a8a', '#8fb0e0', '#f4f0d8'],
    cell(out, { x, y, t, p, col, row }) {
      const drawn = p * 1.35 * FLOWER.length;
      for (let i = 0; i < FLOWER.length; i++) {
        const [ax, ay] = FLOWER[i];
        if (hypot(x - ax, y - ay) < 0.055) {
          out.ink = 2;
          out.char = drawn > i ? '@' : '*';
          return 0.7 + 0.3 * sin(t * 4 + i);
        }
        const [bx, by] = FLOWER[(i + 1) % FLOWER.length];
        const k = clamp(drawn - i);
        if (k && segment(x, y, ax, ay, ax + (bx - ax) * k, ay + (by - ay) * k) < 0.03) {
          out.ink = 1;
          return 0.55;
        }
      }
      out.ink = 0;
      return star(out, col, row, t, 0.07);
    },
  },

  // Imaginé que eras así (2): un caleidoscopio.
  kaleido: {
    sky: ['#0d0818', '#221440'],
    inks: ['#a8407a', '#38a3ad', '#f2c14e'],
    cell(out, { x, y, t }) {
      const r = hypot(x, y);
      const fold = abs(fract((atan2(y, x) / PI) * 3 + 3) - 0.5) * (PI / 3);
      const u = r * cos(fold);
      const v = r * sin(fold);
      const value = sin(u * 9 - t * 2.4) + sin(v * 15 + t * 1.8) + sin((u + v) * 7 - t);
      out.ink = value > 0.9 ? 2 : value > -0.6 ? 1 : 0;
      return clamp(abs(value) / 2.4) ** 1.4 * 0.95;
    },
  },

  // Ahora que te conocí (1): dos gotas cuyas ondas se encuentran.
  ripples: {
    sky: ['#04161a', '#0f4247'],
    inks: ['#1f6f74', '#5fb3b0', '#d6f5ea'],
    cell(out, { x, y, s }) {
      const ring = (d) => (d < s * 0.75 + 0.1 ? sin(d * 17 - s * 8) * exp(-d * 0.75) : 0);
      const one = ring(hypot(x + 0.5, (y + 0.62) * 1.5));
      const two = ring(hypot(x - 0.5, (y - 0.62) * 1.5));
      const level = max(0, one + two) ** 1.2;
      out.ink = level > 0.6 ? 2 : level > 0.25 ? 1 : 0;
      return level;
    },
  },

  // Ahora que te conocí (2): fuegos artificiales.
  fireworks: {
    sky: ['#04060d', '#1a1d38'],
    inks: ['#e0576b', '#6fb7e8', '#f6d36b', '#b98be0'],
    cell(out, { x, y, s, w, h }) {
      let best = 0;
      for (let i = 0; i < 6; i++) {
        const go = s * 0.62 + i * 0.37;
        const life = fract(go);
        const seed = floor(go) * 7 + i;
        const dx = x - (hash(seed, 1) * 1.5 - 0.75) * w;
        const dy = y + h * (0.72 - 0.95 * hash(seed, 2)) - 0.16 * life * life;
        const r = hypot(dx, dy);
        const reach = 0.72 * (1 - (1 - life) ** 3);
        if (r > reach) continue;
        const spoke = abs(fract((atan2(dy, dx) / (2 * PI)) * 14 + hash(seed, 3)) - 0.5) * r;
        if (spoke > 0.028 + 0.01 * r && r > 0.07) continue;
        const level = (1 - life) * (0.35 + 0.75 * (r / (reach + 0.01)));
        if (level < best) continue;
        best = level;
        out.ink = seed % 4;
        out.char = r > reach - 0.08 ? '*' : level > 0.45 ? '+' : '.';
      }
      return best;
    },
  },

  // Siento que me muero por ti (1): el monitor de los latidos.
  pulse: {
    sky: ['#07060c', '#170b16'],
    inks: ['#3d2b44', '#ff5f86', '#ffdbe3'],
    cell(out, { x, y, s, w, h, col, row }) {
      const middle = h * 0.34;
      const head = fract(s * 0.6 + 0.35) * 2 * w - w;
      const age = fract((head - x) / (2 * w));
      const at = (u) => middle - beat(fract(u * 0.95 + 0.5));
      const a = at(x - 0.022);
      const b = at(x + 0.022);
      if (y > min(a, b) - 0.036 && y < max(a, b) + 0.036) {
        const level = 1 - age * 1.15;
        if (level > 0.06) {
          out.ink = age < 0.05 ? 2 : 1;
          return level;
        }
      }
      if (col % 6 && row % 4) return 0;
      out.char = col % 6 ? '-' : row % 4 ? '|' : '+';
      return 0.3;
    },
  },

  // Siento que me muero por ti (2): fuego.
  fire: {
    sky: ['#0e0402', '#4a1206'],
    inks: ['#8a2a10', '#e0661c', '#ffc94a'],
    cell(out, { x, y, t, p, h }) {
      const flame = noise(x * 3.4, y * 2.2 + t * 2.8) * 0.65 + noise(x * 8, y * 4.4 + t * 4.6) * 0.35;
      const level = clamp((flame * 1.35 - ((h - y) / (2 * h)) * (1.5 - 0.5 * p)) * 1.9);
      out.ink = level > 0.72 ? 2 : level > 0.34 ? 1 : 0;
      return level;
    },
  },

  // Todo lo que siento (1): una marea que sube.
  tide: {
    sky: ['#081420', '#1a4560'],
    inks: ['#2a6c90', '#5fb0d0', '#e8fbff'],
    cell(out, { x, y, t, p, h, col, row }) {
      const top = h * (0.72 - 0.95 * p) + 0.1 * sin(x * 3.1 + t * 2.2) + 0.05 * sin(x * 7 - t * 3.1);
      const depth = y - top;
      if (depth < 0) return star(out, col, row, t, 0.03);
      if (depth < 0.09) {
        out.ink = 2;
        out.char = depth < 0.05 ? '~' : '*';
        return 1;
      }
      const swell = sin(x * 5 + y * 15 + t * 2.4 + 2 * sin(x * 2 - t));
      out.ink = swell > 0.55 ? 1 : 0;
      out.char = '~';
      return swell > -0.1 ? 0.6 : 0;
    },
  },

  // Todo lo que siento (2): un campo que florece.
  field: {
    sky: ['#0d2a2c', '#2f6242'],
    inks: ['#58a85a', '#ffd75e', '#ff9a6c', '#fff4d6'],
    cell(out, { x, y, t, p, h }) {
      const grow = step(0, 0.75, p);
      for (let near = 0; near < 2; near++) {
        const lane = floor(x / 0.36 + near * 0.5);
        const sway = 0.03 * sin(t * 2 + lane * 1.7) * grow;
        const dx = x - (lane + 0.5 - near * 0.5) * 0.36 - sway;
        const top = h * (1 - (0.35 + 0.95 * hash(lane, 2 + near)) * grow);
        const dy = y - top;
        const r = hypot(dx, dy);
        const size = 0.17 * grow;
        if (r < size * 0.36) {
          out.ink = 3;
          return 1;
        }
        if (r < size * (0.8 + 0.3 * cos(atan2(dy, dx) * 5 + lane))) {
          out.ink = 1 + (abs(lane) % 2);
          return 0.75;
        }
        if (dy > 0 && abs(dx) < 0.021) {
          out.char = '|';
          return 0.8;
        }
      }
      return y > h * (0.9 - 0.08 * noise(x * 9, 2)) ? 0.35 : 0;
    },
  },

  // Todo lo que siento (3): burbujas.
  bubbles: {
    sky: ['#0a2230', '#1f6274'],
    inks: ['#3f8ea0', '#9fdfe0', '#ffffff'],
    cell(out, { x, y, t, w, h }) {
      for (let i = 0; i < 13; i++) {
        const size = 0.09 + 0.2 * DICE[i][4] ** 1.5;
        const dx = x - (DICE[i][1] * 2 - 1) * w - 0.06 * sin(t * 1.6 + i);
        if (abs(dx) > size + 0.04) continue;
        const dy = y - h * 1.25 + fract(t * (0.13 + 0.14 * DICE[i][2]) + DICE[i][3]) * h * 2.5;
        const r = hypot(dx, dy);
        if (r > size + 0.03) continue;
        if (abs(r - size) < 0.034) {
          out.ink = 1;
          out.char = 'o';
          return 0.9;
        }
        if (hypot(dx + size * 0.4, dy + size * 0.4) < 0.045) {
          out.ink = 2;
          return 1;
        }
        return 0.13;
      }
      return 0;
    },
  },

  // Todo lo que siento (4): una flor que se abre, vista desde arriba.
  bloom: {
    sky: ['#0a1813', '#234a3b'],
    inks: ['#4c8f70', '#f2b6c6', '#fff1f4', '#ffd87a'],
    cell(out, { x, y, t, p }) {
      const grow = 0.25 + 0.75 * step(0, 0.7, p);
      const r = hypot(x, y);
      const a = atan2(y, x) + t * 0.12;
      if (r < 0.13 * grow) {
        out.ink = 3;
        return 1;
      }
      const inner = 0.62 * grow * abs(cos(a * 3)) ** 0.55;
      const outer = 0.98 * grow * abs(sin(a * 3)) ** 0.55;
      const petal = r < inner ? inner : outer;
      if (r < petal) {
        const edge = petal - r < 0.06;
        out.ink = edge ? 2 : 1;
        return edge ? 0.9 : 0.25 + 0.35 * (r / petal) + 0.12 * sin(r * 30);
      }
      return max(0, sin(r * 10 - t * 3)) ** 5 * 0.35;
    },
  },

  // Seguro que pierdo (1): lluvia, y los charcos donde cae.
  rain: {
    sky: ['#0a0c11', '#202733'],
    inks: ['#465266', '#7b8aa0', '#b9c6d8'],
    cell(out, { x, y, t, h, col, row }) {
      const ground = h * 0.7;
      if (y > ground) {
        const lane = floor((x + 20) * 2.2 + floor(y * 6) * 0.5);
        const at = (lane + 0.5 - floor(y * 6) * 0.5) / 2.2 - 20;
        const age = fract(t * 0.9 + hash(lane, floor(y * 6)));
        const ring = abs(abs(x - at) - age * 0.2);
        out.ink = ring < 0.035 ? 2 : 0;
        out.char = ring < 0.035 ? '~' : '-';
        return ring < 0.035 ? 1 - age * 0.6 : 0.3 * floor(hash(col, row) + 0.45);
      }
      const lane = col + floor(row * 0.3); // cae un poco de lado
      const seed = hash(lane, 12);
      if (seed > 0.55) return 0;
      const drop = fract(t * (0.9 + seed) + hash(lane, 4)) * 1.25;
      const behind = drop - (y + h) / (ground + h);
      if (behind < 0 || behind > 0.13) return 0;
      out.ink = behind < 0.035 ? 2 : seed > 0.25 ? 0 : 1;
      out.char = behind < 0.035 ? '|' : behind < 0.08 ? ':' : '.';
      return 0.8;
    },
  },

  // Seguro que pierdo (2): un muro que se desmorona.
  crumble: {
    sky: ['#101012', '#2c2c33'],
    inks: ['#4c4c55', '#83838e', '#cfcfd8'],
    cell(out, { p, s, col, row, rows }) {
      const brick = floor(row / 3);
      const across = floor((col + (brick % 2) * 4) / 8);
      const falls = 0.05 + 0.85 * hash(across, brick);
      if (p < falls) {
        const loose = p > falls - 0.1 && hash(col, floor(s * 16)) > 0.6;
        if (row % 3 === 2 || (col + (brick % 2) * 4) % 8 === 7 || loose) return 0;
        const tone = hash(across * 3, brick + 5);
        out.ink = tone > 0.75 ? 1 : 0;
        return 0.5 + 0.35 * tone;
      }
      // El polvo de los que ya cayeron.
      const drop = fract(s * (0.5 + hash(col, 7)) + hash(col, 8)) * rows;
      if (hash(col, 9) > p * 0.6 || abs(row - drop) > 1) return 0;
      out.ink = 2;
      out.char = row > drop ? '#' : "'";
      return 1;
    },
  },

  // Seguro que pierdo (3): perderse en un laberinto.
  maze: {
    sky: ['#0a110f', '#12261f'],
    inks: ['#2f5c4a', '#6fae8e', '#ffe08a'],
    cell(out, { x, y, t, w, h, col, row }) {
      const d = hypot(x - w * 0.75 * sin(t * 0.9), y - h * 0.7 * sin(t * 1.27 + 1));
      if (d < 0.055) {
        out.ink = 2;
        out.char = '@';
        return 1;
      }
      out.ink = d < 0.22 ? 2 : d < 0.6 ? 1 : 0;
      out.char = hash(hash(col, 3) * 57, row) > 0.5 ? '/' : '\\';
      return 0.7;
    },
  },

  // Seguro te pierdo, el final: una vela que se apaga.
  candle: {
    sky: ['#080605', '#1e140c'],
    inks: ['#6b5138', '#f0a040', '#fff0b0', '#8a8078'],
    cell(out, { x, y, t, p, h }) {
      const top = h * (0.3 + 0.14 * p);
      const life = 1 - step(0.66, 0.84, p);
      if (y > top) {
        if (abs(x) > 0.17) return y > h * 0.88 && abs(x) < 0.5 ? 0.5 : 0;
        out.ink = 0;
        out.back = 0;
        out.solid = 0.75;
        out.char = x < -0.06 ? '|' : ' ';
        return y < top + 0.05 ? 0 : 0.5;
      }
      const up = top - y;
      if (up < 0.07 && abs(x) < 0.02) {
        out.ink = 3;
        out.char = '|';
        return 1;
      }
      if (life > 0.02) {
        const lean = 0.05 * sin(t * 3.1) * up + 0.02 * sin(t * 11) * up;
        const tall = (up - 0.05) / (0.42 * life);
        const wide = 0.15 * life * max(0, tall) ** 0.5 * (1 - tall) ** 0.8 * 1.9;
        if (tall > 0 && tall < 1 && abs(x - lean) < wide) {
          out.ink = abs(x - lean) < wide * 0.5 && tall < 0.65 ? 2 : 1;
          return 0.95;
        }
        const halo = hypot(x, up - 0.2);
        out.ink = 1;
        return life * (0.42 + 0.05 * sin(t * 9)) * exp(-halo * 1.7);
      }
      const drift = 0.13 * sin(up * 5 - t * 1.6) * min(1, up * 1.6);
      if (abs(x - drift) > 0.03 + 0.05 * up || up > (p - 0.8) * 9 * h) return 0;
      out.ink = 3;
      out.char = noise(up * 6 - t * 2, 1) > 0.5 ? '(' : ')';
      return 0.8 - 0.3 * up;
    },
  },

  // Te lo quiero confesar… me lo tuve que callar: una voz que se queda sin sonido.
  mute: {
    sky: ['#0d0d0f', '#211519'],
    inks: ['#5c5c62', '#a04a5e', '#d0788a'],
    cell(out, { x, y, t, p, w, h, col }) {
      const bar = floor(col / 2);
      const voice = noise(bar * 0.9, t * 5) * (0.35 + 0.65 * cos((x / w) * PI * 0.5));
      const tall = h * 0.95 * voice * (1 - step(0.1, 0.92, p)) + 0.03;
      if (col % 2 || abs(y) > tall) return 0;
      const edge = abs(y) / tall;
      out.ink = tall < 0.08 ? 0 : edge > 0.7 ? 2 : 1;
      out.char = '|';
      return 0.9;
    },
  },

  // Por miedo a que me vayas a dejar: un túnel que traga.
  tunnel: {
    sky: ['#040605', '#0d1712'],
    inks: ['#2c4638', '#5d8a70', '#d4f2dc'],
    cell(out, { x, y, t }) {
      const r = hypot(x, y) + 0.02;
      const v = sin(Math.log(r) * 7 + atan2(y, x) * 3 + t * 7);
      const level = clamp(v * 1.6) * clamp(r * 1.5);
      out.ink = r > 1.1 ? 0 : level > 0.8 ? 2 : 1;
      return level;
    },
  },

  // Me conformo con tu amistad: dos pájaros en un cable.
  wires: {
    sky: ['#16303f', '#5f8a86'],
    inks: ['#070c10', '#dcece6', '#8fb5ad'],
    cell(out, { x, y, t, w, h }) {
      const wire = (k) => h * (-0.36 + 0.17 * k) + 0.12 * (1 - (x / w) ** 2);
      for (const side of [-1, 1]) {
        const hop = side > 0 && sin(t * 2.6) > 0.8 ? 0.07 : 0;
        // Se miran: el de la derecha va en espejo.
        const char = sprite(BIRD, x * -side, y, -0.29, h * -0.36 - 0.07 - hop, 0.042, 0.072);
        if (char === ' ') continue;
        out.ink = char === 'o' ? 1 : 0;
        out.back = 0;
        out.solid = char === '#' || char === 'o' ? 1 : 0;
        out.char = char === '>' && side > 0 ? '<' : char;
        return 1;
      }
      if (abs(x + w * 0.82) < 0.035 && y > h * -0.6) {
        out.back = 0;
        out.solid = 1;
        return 0;
      }
      for (let k = 0; k < 3; k++) {
        if (abs(y - wire(k)) < 0.036) {
          out.char = '-';
          return 1;
        }
      }
      out.ink = 2;
      return step(0.5, 0.95, clouds(x * 0.9 + t * 0.06, y * 2.8 + 9)) * 0.5;
    },
  },

  // Aunque me sienta mal: frío, nieve que se acumula.
  snow: {
    sky: ['#131b26', '#43566d'],
    inks: ['#7288a0', '#b5c6d8', '#ffffff'],
    cell(out, { x, t, p, y, h, col, row, rows }) {
      const ground = h * (0.86 - 0.28 * p) + 0.12 * noise(x * 2.2, 3);
      if (y > ground) {
        out.ink = y < ground + 0.06 ? 2 : 1;
        return y < ground + 0.06 ? 0.9 : 0.45 + 0.3 * hash(col, row);
      }
      for (let k = 0; k < 2; k++) {
        const lane = col + floor(1.8 * sin(row * 0.16 + t * (0.8 + k * 0.5) + k * 2));
        const drop = fract(t * (0.1 + 0.1 * k + 0.08 * hash(lane, k)) + hash(lane, 5 + k)) * rows;
        if (hash(lane, 8 + k) > 0.42 || abs(row - drop) > 0.6) continue;
        out.ink = k + 1;
        out.char = k ? '*' : '.';
        return 1;
      }
      return 0;
    },
  },

  // Nosotros nunca vamos a estar: dos rieles que jamás se tocan.
  rails: {
    sky: ['#0f0d12', '#43302b'],
    inks: ['#6e574c', '#b59a8c', '#f3e2d0'],
    cell(out, { x, y, t, h, col, row }) {
      const horizon = h * -0.12;
      if (y < horizon) {
        out.ink = 1;
        return star(out, col, row, t, 0.03);
      }
      const near = (y - horizon) / (h - horizon) + 0.02;
      const rail = 0.05 + 0.75 * near;
      const thick = 0.022 + 0.05 * near;
      if (abs(abs(x) - rail) < thick) {
        out.ink = 2;
        return 1;
      }
      if (abs(x) < rail * 1.35 && fract(0.9 / near + t * 1.6) < 0.36) {
        out.char = '=';
        return 0.8;
      }
      return hash(col, row) < 0.16 * near + 0.04 ? 0.25 : 0;
    },
  },

  // Contigo la paso bien (1): luciérnagas sobre el pasto.
  fireflies: {
    sky: ['#06110c', '#1f3f26'],
    inks: ['#3a7446', '#8fbf5e', '#fbf59c'],
    cell(out, { x, y, t, w, h, col }) {
      if (y > h * (0.92 - 0.34 * hash(col, 3))) {
        out.char = sin(t * 1.5 + col * 0.4) > 0.3 ? '/' : '|';
        return 0.8;
      }
      for (let i = 0; i < 16; i++) {
        const dx = x - w * 0.95 * sin(t * (0.2 + 0.25 * DICE[i][1]) + i * 2.4);
        if (abs(dx) > 0.12) continue;
        const dy = y - h * (0.1 + 0.85 * sin(t * (0.15 + 0.3 * DICE[i][2]) + i * 1.7));
        const d = hypot(dx, dy);
        const glow = 0.5 + 0.5 * sin(t * 2.6 + i * 2);
        if (d < 0.034) {
          out.ink = 2;
          out.char = '*';
          return 0.3 + glow * 0.7;
        }
        if (d < 0.12 && glow > 0.35) {
          out.ink = 1;
          out.char = '.';
          return glow;
        }
      }
      return 0;
    },
  },

  // Contigo la paso bien (2): globos que se sueltan.
  balloons: {
    sky: ['#17395c', '#6f9fb8'],
    inks: ['#d9e8ee', '#e8697a', '#f3b95c', '#ffffff'],
    cell(out, { x, y, s, w, h }) {
      for (let i = 0; i < 9; i++) {
        const size = 0.13 + 0.07 * DICE[i][4];
        const sway = 0.05 * sin(s * 1.8 + i * 2);
        const dx = x - (((i * 0.382) % 1) * 2 - 1) * w * 0.92 - sway;
        if (abs(dx) > size) continue;
        const dy = y - h * (1.15 - s * (0.34 + 0.3 * DICE[i][6]) - 0.5 * DICE[i][2]);
        if (hypot(dx / size, dy / (size * 1.2)) < 1) {
          out.back = 1 + (i % 2);
          out.solid = 0.92;
          out.ink = 3;
          return hypot(dx + size * 0.35, dy + size * 0.45) < 0.045 ? 1 : 0;
        }
        const down = dy - size * 1.2;
        if (down > 0 && down < 0.5 && abs(dx - 0.03 * sin(down * 14 + s * 3)) < 0.021) {
          out.char = '|';
          return 0.7;
        }
      }
      return step(0.55, 0.95, clouds(x * 1.1 + s * 0.08, y * 2.4 + 2)) * 0.5;
    },
  },

  // Contigo la paso bien (3): confeti.
  confetti: {
    sky: ['#0d2136', '#23587c'],
    inks: ['#ff7b7b', '#ffd166', '#3fd9ac', '#f4f1ff'],
    cell(out, { t, col, row, rows }) {
      const lane = col + floor(1.5 * sin(t * 2 + row * 0.3));
      for (let k = 0; k < 2; k++) {
        if (hash(lane, 31 + k) > 0.8) continue;
        const drop = fract(t * (0.2 + 0.2 * hash(lane, 32 + k)) + hash(lane, 33 + k)) * (rows + 4);
        if (abs(row - drop) > 0.6) continue;
        out.ink = floor(hash(lane, 34 + k) * 4);
        out.char = '/-\\|'[floor(t * 7 + lane) & 3];
        return 1;
      }
      return 0;
    },
  },

  // Contigo la paso bien (4): farolitos que suben.
  lanterns: {
    sky: ['#080a1e', '#3a2442'],
    inks: ['#7a4a2a', '#f0913f', '#ffe2a6', '#54507a'],
    cell(out, { x, y, t, w, h, col, row }) {
      for (let i = 0; i < 12; i++) {
        const size = 0.055 + 0.06 * DICE[i][4];
        const dx = x - (((i * 0.382) % 1) * 2 - 1) * w * 0.95 - 0.04 * sin(t + i);
        if (abs(dx) > size * 2.4) continue;
        const dy = y - h * 1.2 + fract(t * 0.05 * (0.6 + size * 9) + DICE[i][6]) * h * 2.4;
        if (abs(dy) < size * 1.35 && abs(dx) < size * (1 - 0.25 * (dy / size > 0.7))) {
          out.back = dy > size * 0.4 ? 2 : 1;
          out.solid = 0.9;
          return 0;
        }
        const d = hypot(dx, dy);
        if (d < size * 2.4) {
          out.char = '.';
          return 0.6;
        }
      }
      out.ink = 3;
      return star(out, col, row, t, 0.05);
    },
  },

  // Me hiciste ver (1): una aurora sobre los pinos.
  aurora: {
    sky: ['#040818', '#0f2c3c'],
    inks: ['#2f9c82', '#8aebb8', '#9a72cf', '#07121a'],
    cell(out, { x, y, t, h, col, row }) {
      const tree = floor(x * 4 + 0.2);
      const pine = 1 - abs(fract(x * 4 + 0.2) - 0.5) * 2;
      if (y > h * 0.95 - (0.2 + 0.4 * hash(tree, 3)) * pine) {
        out.back = 3;
        out.solid = 1;
        return 0;
      }
      const fold = h * (0.22 + 0.32 * sin(x * 2.1 + t * 0.7) * sin(x * 0.9 - t * 0.4));
      const up = (fold - y) / h;
      if (up > 0) {
        const ray = 0.35 + 0.9 * noise(x * 9 + 2 * sin(t * 0.5), t * 0.9);
        const level = min(1, up * 14) * exp(-up * 1.9) * ray;
        out.ink = up < 0.16 ? 1 : up > 0.62 ? 2 : 0;
        out.char = level > 0.62 ? '#' : level > 0.36 ? '|' : level > 0.16 ? ':' : '.';
        if (level > 0.1) return level;
        out.char = '';
      }
      out.ink = 1;
      return star(out, col, row, t, 0.03);
    },
  },

  // Me hiciste ver (2): un faro.
  lighthouse: {
    sky: ['#060a14', '#1a2a4a'],
    inks: ['#3a5480', '#9fb2d4', '#ffe9a8', '#b8485a'],
    cell(out, { x, y, t, w, h, col, row }) {
      const dx = x - w * 0.5;
      const dy = y - h * 0.02;
      const sea = h * 0.62;
      if (y > sea + 0.05 * sin(x * 4) && hypot(dx, (y - sea) * 2.2) > 0.42) {
        const wave = sin(x * 7 + y * 26 + t * 2.2);
        out.char = wave > 0.4 ? '~' : '-';
        out.ink = wave > 0.75 ? 1 : 0;
        return wave > -0.2 ? 0.6 : 0;
      }
      if (hypot(dx, (y - sea) * 2.2) < 0.42 && y > sea - 0.1) return 0.75;
      const half = 0.07 + 0.07 * dy;
      if (dy > 0.08 && abs(dx) < half) {
        out.back = floor((dy - 0.08) / 0.2) % 2 ? 1 : 3;
        out.solid = 1;
        return 0;
      }
      if (dy > -0.1 && dy <= 0.08 && abs(dx) < 0.09) {
        out.ink = 2;
        return 1;
      }
      if (abs(dx) < 0.09 + dy + 0.1 && dy <= -0.1 && dy > -0.2) {
        out.back = 3;
        out.solid = 1;
        return 0;
      }
      const r = hypot(dx, dy);
      const beam = abs(wrap(atan2(dy, dx) - PI - 0.62 * sin(t * 1.1)));
      if (beam < 0.17) {
        out.ink = 2;
        return (0.75 * (1 - beam / 0.17) + 0.12) * exp(-r * 0.3);
      }
      out.ink = 1;
      return star(out, col, row, t, 0.04);
    },
  },

  // Me hiciste ver (3): sale el sol, con todos sus rayos.
  rays: {
    sky: ['#47200c', '#a8541a'],
    inks: ['#d17a2c', '#f5b04c', '#fff0b8'],
    cell(out, { x, y, t, p, h }) {
      const dy = y - h * (0.95 - 0.3 * step(0, 0.8, p));
      const r = hypot(x, dy);
      if (r < 0.42) {
        out.ink = 2;
        out.back = 1;
        out.solid = 0.9;
        return r > 0.34 ? 0.9 : 0.5;
      }
      const ray = sin(atan2(dy, x) * 14 + t * 1.5);
      if (ray < 0.1) return 0;
      out.ink = r < 0.8 ? 1 : 0;
      return (0.35 + 0.5 * ray) * exp(-(r - 0.42) * 0.3) * clamp((p * 7 - r + 0.6) * 2);
    },
  },

  // Me hiciste ver (4): una persiana que se abre.
  blinds: {
    sky: ['#0c0d10', '#191b20'],
    inks: ['#4a4f59', '#96794a', '#ffe9b0', '#d6b878'],
    cell(out, { x, y, p, w, h, t, row }) {
      if (abs(x) > w * 0.9 || abs(y) > h * 0.86) {
        const lit = abs(y) > h * 0.86 ? 0 : step(0, 0.7, p);
        out.ink = 3;
        return row % 5 < 2 ? 0.22 * lit : 0;
      }
      const slat = row % 5;
      const open = step(0.02, 0.7, p) * 4;
      if (slat >= open) {
        out.char = '=';
        return slat === 4 ? 0.9 : 0.55;
      }
      out.back = 1;
      out.solid = 0.4 + 0.35 * exp(-hypot(x - w * 0.35, y + h * 0.45) * 1.3);
      if (hash(floor(x * 26), row) > 0.93) {
        out.ink = 2;
        out.char = '.';
        return 0.5 + 0.5 * sin(t * 3 + x * 40);
      }
      return 0;
    },
  },

  // No sé si fuiste tú o si soy yo: dos cuerpos que se dan vueltas.
  orbits: {
    sky: ['#120a1c', '#123048'],
    inks: ['#3c4a78', '#ff9d8a', '#8fd0ff'],
    cell(out, { x, y, t, w, h, col, row }) {
      const rx = min(w * 0.78, 1.1);
      const ry = h * 0.62;
      const spin = t * 1.7;
      for (const side of [0, 1]) {
        const a = spin + side * PI;
        const d = hypot(x - rx * cos(a), y - ry * sin(a));
        if (d < 0.17) {
          out.ink = 1 + side;
          return 1 - d * 2.2;
        }
        if (d < 0.27) {
          out.ink = 1 + side;
          out.char = '.';
          return 0.6;
        }
        const behind = fract((a - atan2(y / ry, x / rx)) / (2 * PI));
        if (behind < 0.42 && abs(hypot(x / rx, y / ry) - 1) < 0.045) {
          out.ink = 1 + side;
          return 0.75 * (1 - behind / 0.42);
        }
      }
      return star(out, col, row, t, 0.05);
    },
  },

  // Pero ahora dime, ¿qué pasó?: preguntas que suben.
  marks: {
    sky: ['#1c1606', '#54420f'],
    inks: ['#8a7230', '#d1ad4a', '#fff0b8'],
    cell(out, { t, col, row, rows }) {
      const lane = col + floor(1.4 * sin(t * 1.5 + row * 0.2));
      for (let k = 0; k < 3; k++) {
        if (hash(lane, 41 + k) > 0.8) continue;
        const rise = rows - fract(t * (0.16 + 0.24 * hash(lane, 42 + k)) + hash(lane, 43 + k)) * (rows + 3);
        if (abs(row - rise) > 0.6) continue;
        out.ink = k;
        out.char = hash(lane, 44 + k) > 0.3 ? '?' : '\u00bf';
        return 1;
      }
      return 0;
    },
  },
};
