/**
 * Los fondos de la canción. Cada escena es una función que dice, para una
 * celda, cuánta tinta lleva y de qué color; `SongBackdrop` la escribe con
 * caracteres. Coordenadas: el centro es (0, 0), el lado corto va de -1 a 1 y
 * `w`, `h` son las medias medidas del lienzo. `t` son segundos y `p` va de 0
 * a 1 a lo largo del verso. `out.char` fuerza un carácter concreto y
 * `out.solid` (0 a 1) rellena la celda con el color `out.back`. `from` es el cielo inicial, que
 * llega a `sky` cuando se cumple la fracción `turn` del verso.
 */
const { sin, cos, abs, hypot, floor, min, max, PI } = Math;
const fract = (x) => x - floor(x);
const clamp = (x) => min(1, max(0, x));
const step = (a, b, x) => {
  const k = clamp((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

export const hash = (x, y = 0) => fract(sin(x * 127.1 + y * 311.7) * 43758.5453);

function noise(x, y) {
  const i = floor(x);
  const j = floor(y);
  const u = step(0, 1, x - i);
  const v = step(0, 1, y - j);
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u;
  return top * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const clouds = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;

/** Distancia de un punto al segmento que sale del origen con ángulo `a`. */
function hand(x, y, a, length) {
  const dx = sin(a);
  const dy = -cos(a);
  const k = min(length, max(0, x * dx + y * dy));
  return hypot(x - dx * k, y - dy * k);
}

/** Estrellas fijas que titilan; devuelve 0 casi siempre. */
function star(out, col, row, t, amount) {
  const seed = hash(col, row);
  if (seed > amount) return 0;
  out.char = '.+*:'[floor(hash(row, col) * 4)];
  return 0.35 + 0.5 * sin(t * (1 + seed * 90) + seed * 900) ** 2;
}

/** Montañas del atardecer: [centro, cima], en fracciones del lienzo. */
const PEAKS = [
  [-0.3, 0.42],
  [0.34, 0.38],
  [-0.78, 0.13],
  [0.74, 0.05],
  [-1.3, 0.28],
  [1.3, 0.26],
];

export const SCENES = {
  // No saber de ti: remolinos que se aprietan cada vez más rápido.
  storm: {
    sky: ['#0b0b0c', '#1d0e13'],
    inks: ['#45454a', '#6d3341', '#a04a5e'],
    cell(out, { x, y, t, p, row }) {
      const jolt = p > 0.55 ? (hash(row, floor(t * 14)) - 0.5) * 0.5 * p : 0;
      const u = x + jolt;
      const v = sin(u * 5 + t * 7 + sin(y * 3 - t * 5) * 2.6) * sin(y * 4.5 - t * 6 + sin(u * 4 + t * 4) * 2);
      const level = abs(v) ** 1.6 * (0.3 + 0.7 * p);
      out.ink = level > 0.62 ? 2 : level > 0.3 ? 1 : 0;
      return level;
    },
  },

  // Demora y espero: un reloj que da vueltas.
  clock: {
    sky: ['#0d0d0f', '#1b1b1e'],
    inks: ['#4e4e54', '#85858b', '#b25468'],
    cell(out, { x, y, t, col, row }) {
      const r = hypot(x, y);
      if (hand(x, y, t * 2.6, 0.74) < 0.035) {
        out.ink = 2;
        return 0.95;
      }
      if (hand(x, y, t * 0.5 + 2, 0.46) < 0.05) {
        out.ink = 1;
        return 0.85;
      }
      if (abs(r - 0.92) < 0.035) {
        out.ink = 1;
        return 0.6;
      }
      const turn = (Math.atan2(y, x) / PI) * 6;
      if (r > 0.74 && r < 0.86 && abs(turn - Math.round(turn)) < 0.09) {
        out.ink = 1;
        return 0.8;
      }
      return r < 0.9 ? 0.1 : star(out, col, row, t, 0.03);
    },
  },

  // Siento que te quiero: un corazón que late y empuja ondas.
  heart: {
    sky: ['#16090d', '#3a1722'],
    inks: ['#6d3341', '#a04a5e', '#d0788a'],
    cell(out, { x, y, t }) {
      const beat = fract(t * 1.35);
      const size = 0.68 + 0.09 * Math.exp(-beat * 5) + 0.05 * Math.exp(-abs(beat - 0.28) * 14);
      const u = x / size;
      const v = -(y + 0.02) / size + 0.12;
      const f = (u * u + v * v - 1) ** 3 - u * u * v ** 3;
      if (f < 0) {
        out.ink = f < -0.25 ? 1 : 2;
        return f < -0.25 ? 0.45 + 0.2 * sin(u * 5 + v * 7 - t * 4) : 0.9;
      }
      out.ink = 0;
      return max(0, sin(hypot(x, y) * 9 - t * 8.5)) ** 3 * 0.55;
    },
  },

  // Invitarte a salir: la luna sobre una calle con faroles.
  night: {
    sky: ['#0a0c14', '#232838'],
    inks: ['#566078', '#a9b0c2', '#d9b98a'],
    cell(out, { x, y, t, p, w, h, col, row }) {
      const rise = h * (-0.3 - 0.16 * step(0, 1, p));
      const r = hypot(x - w * 0.3, y - rise) / 0.36;
      if (r < 1) {
        out.ink = 1;
        return 0.55 + 0.4 * noise(x * 7 + 3, y * 7) - 0.25 * r;
      }
      const ground = h * 0.62;
      if (y > ground) {
        out.ink = 0;
        return 0.25 + 0.2 * noise(x * 3, y * 18);
      }
      const lamp = ((((x + t * 0.12) % 0.8) + 0.8) % 0.8) - 0.4;
      if (y > ground - 0.62) {
        const glow = hypot(lamp, y - ground + 0.56);
        if (glow < 0.05) {
          out.ink = 2;
          return 1;
        }
        if (abs(lamp) < 0.014) {
          out.ink = 1;
          return 0.5;
        }
        if (glow < 0.2) {
          out.ink = 2;
          return 0.35 * (1 - glow / 0.2) + 0.12;
        }
      }
      out.ink = 1;
      return star(out, col, row, t, 0.045);
    },
  },

  // No tengo dinero: caen monedas y cada vez quedan menos.
  coins: {
    sky: ['#0d0d0e', '#1f1c18'],
    inks: ['#4d4a44', '#8a7a58', '#c9ab6b'],
    cell(out, { h, t, p, y, col }) {
      const speed = 0.9 + hash(col, 1) * 1.6;
      const length = h * 2.4;
      const head = fract((t * speed) / length + hash(col, 2)) * length - h * 1.2;
      const behind = head - y;
      if (hash(col, 3) > 0.5 * (1 - 0.85 * p) || behind < 0 || behind > 0.42) return 0;
      if (behind < 0.07) {
        out.ink = 2;
        out.char = '$';
        return 1;
      }
      out.ink = behind < 0.2 ? 1 : 0;
      return 0.5 * (1 - behind / 0.42);
    },
  },

  // Hacerte canciones: cuerdas que vibran.
  waves: {
    sky: ['#0e0b0d', '#2a1820'],
    inks: ['#54424a', '#8f5564', '#c9808e'],
    cell(out, { x, y, t, w, h }) {
      let level = 0;
      for (let i = 0; i < 5; i++) {
        const middle = h * (0.12 + i * 0.13);
        const swing = 0.17 * sin((x / w) * PI * 0.5 + PI / 2) * (0.6 + 0.4 * sin(t * (2 + i * 0.6)));
        const d = abs(y - middle - swing * sin(x * (4 + i * 1.3) + t * (5 - i) + i));
        const line = clamp(1 - d / 0.055);
        if (line > level) {
          level = line;
          out.ink = i % 3;
        }
      }
      return level * 0.9;
    },
  },

  // Ojos que iluminarían Manhattan: el puente, y la ciudad encendiéndose.
  bridge: {
    sky: ['#0a0c16', '#2c2438'],
    inks: ['#454a60', '#8d90a6', '#f0c987'],
    cell(out, { x, y, t, p, w, h, col, row }) {
      const water = h * 0.66;
      const deck = h * 0.46;
      const top = h * -0.08;
      const tower = w * 0.52;
      const lit = step(0, 0.75, p);
      if (y > water) {
        const wave = sin(x * 5 + y * 30 + t * 2.4) * 0.5 + 0.5;
        const glow = hash(floor(x * 9), 4) < lit * 0.55 ? 1 : 0;
        out.ink = glow && wave > 0.35 ? 2 : 0;
        out.char = wave > 0.5 ? '~' : '-';
        return wave > 0.25 ? 0.5 : 0;
      }
      const side = abs(abs(x) - tower);
      if (y > top && side < 0.085) {
        const arch = side < 0.035 && ((y > top + 0.1 && y < deck - 0.12) || y > deck + 0.1);
        if (!arch) {
          out.ink = 1;
          return 0.85;
        }
      }
      if (abs(y - deck) < 0.03) {
        out.ink = 1;
        out.char = '=';
        return 1;
      }
      const inside = abs(x) < tower;
      const cable = inside
        ? deck - 0.07 - (deck - 0.07 - top) * (x / tower) ** 2
        : top + ((deck - top) * (abs(x) - tower)) / max(w - tower, 0.01);
      if (abs(y - cable) < 0.03) {
        // Las luces del cable se prenden de una en una.
        out.ink = col % 2 && hash(col, 9) < lit ? 2 : 1;
        return out.ink === 2 ? 1 : 0.6;
      }
      if (y > cable && y < deck && col % 3 === 0) {
        out.ink = 0;
        out.char = '|';
        return 0.5;
      }
      const block = floor((x + 40) * 6.5);
      const roof = water - h * (0.24 + 0.42 * hash(block, 6) * (1 - 0.35 * abs(x / w)));
      if (y > roof) {
        const on = hash(col * 1.7, row * 2.3) < lit * 0.42;
        out.ink = on ? 2 : 0;
        if (on) out.char = hash(row, col) > 0.5 ? ':' : '.';
        return on ? 0.8 : 0.3;
      }
      out.ink = 1;
      return star(out, col, row, t, 0.035);
    },
  },

  // Mil paisajes: el sol se pone entre montañas, sobre un lago.
  sunset: {
    from: ['#33204a', '#f09a5c'],
    sky: ['#241638', '#c9604f'],
    inks: ['#ffe2a6', '#d9707c', '#43203f', '#f0a06c'],
    cell(out, { x, y, t, p, w, h, col, row }) {
      const shore = h * 0.64;
      if (y > shore) {
        // El agua oscura y, en medio, la luz del sol partida en destellos.
        const depth = (y - shore) / (h - shore);
        const ripple = sin(y * 42 + t * 2.6 + sin(x * 6 + t) * 1.4);
        const path = abs(x + 0.06 * sin(y * 23 + t * 3)) < 0.1 + 0.2 * depth && hash(row, floor(t * 3)) > 0.25;
        out.ink = path ? 0 : ripple > 0.8 ? 3 : 1;
        out.char = path ? '=' : ripple > 0.55 ? '~' : '-';
        out.back = 2;
        out.solid = 0.72;
        return path || ripple > 0.3 ? 0.6 : 0;
      }
      const rough = (noise(x * 10, 3) - 0.5) * 0.09;
      for (const [at, height] of PEAKS) {
        const dx = x - at * w;
        const top = h * height;
        if (y < top + abs(dx) * 1.3 + rough) continue;
        // La arista baja en zigzag y separa la ladera que mira al sol.
        const fall = y - top;
        const lit = dx * Math.sign(at) < fall * 0.22 * sin(fall * 13) - 0.02;
        const snow = fall < 0.17 + 0.1 * abs(sin(x * 21));
        out.back = snow && lit ? 1 : 2;
        out.solid = 0.92;
        out.ink = snow ? (lit ? 0 : 3) : 1;
        if (snow) return lit ? 0.85 : 0.45;
        return lit ? 0.5 + 0.35 * hash(col, row) : 0.1 + 0.14 * hash(col, row);
      }
      out.ink = 3;
      if (y > shore - h * 0.13 - 0.12 * noise(x * 3.4, 8)) {
        out.back = 1;
        out.solid = 0.6;
        return 0.3;
      }
      const r = hypot(x, y - h * (0.04 + 0.22 * p)) / 0.4;
      if (r < 1) {
        out.ink = 0;
        out.back = 3;
        out.solid = 0.85;
        return 0.95 - 0.3 * r;
      }
      if (r < 1.5) return 0.4 * (1.5 - r) + 0.08;
      const band = sin(y * 17 + noise(x * 1.4 + t * 0.15, y * 3) * 5);
      return max(0, band - 0.6) * 0.8 * step(-h * 0.7, h * 0.3, y);
    },
  },

  // Cuando caminas, desfilas: pétalos que caen a tu paso.
  petals: {
    sky: ['#2a1a3c', '#5d3f6e'],
    inks: ['#8a6a9c', '#c79ac4', '#f3d9e6'],
    cell(out, { t, col, row }) {
      const lane = hash(col, 8);
      if (lane < 0.5) return 0;
      const drift = floor(1.6 * sin(t * 1.3 + row * 0.25));
      const drop = fract(t * (0.12 + lane * 0.14) + hash(col + drift, 5)) * 64;
      if (abs(row - drop) > 0.7) return 0;
      out.ink = floor(lane * 30) % 3;
      out.char = '*,\'°'[floor(lane * 77) % 4];
      return 1;
    },
  },

  // Miremos el cielo hasta que se ponga lila: se va tiñendo, con nubes.
  lilac: {
    from: ['#2a1a3c', '#5d3f6e'],
    sky: ['#5a48a0', '#b495dc'],
    turn: 0.3,
    inks: ['#9f88d0', '#c4aee8', '#fbeefb'],
    cell(out, { x, y, t, p, col, row }) {
      const lane = hash(col, 8);
      if (lane > 0.88) {
        const drop = fract(t * (0.1 + lane * 0.08) + hash(col, 5)) * 60;
        if (abs(row - drop) < 0.5) {
          out.ink = 2;
          out.char = lane > 0.94 ? '*' : ',';
          return 1;
        }
      }
      const mass = clouds(x * 1.3 + t * 0.16, y * 2.2);
      out.ink = mass > 0.62 ? 1 : 0;
      return step(0.42, 0.85, mass) * 0.9 * step(0, 0.25, p);
    },
  },

  // El momento en que te vi: una galaxia que gira despacio.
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
      const arm = sin(Math.atan2(v, x) * 2 + Math.log(r) * 4.6 - t * 0.8);
      const dust = step(0.1, 1, arm) * Math.exp(-r * 0.95) * (0.55 + 0.75 * hash(col, row));
      if (dust > 0.09) {
        out.ink = r < 0.34 ? 2 : dust > 0.34 ? 1 : 0;
        return dust * 1.15;
      }
      out.ink = 1;
      return star(out, col, row, t, 0.04);
    },
  },

  // Me lo tuve que callar: una voz que se va quedando sin sonido.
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

  // Seguro que pierdo: lluvia, y los charcos donde cae.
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
};
