import { useEffect, useRef } from 'react';
import { hash } from '../effects/sceneTools';
import { SCENES } from '../effects/songScenes';

const RAMP = ' .,:-=+*#%@';
const FRAME = 1000 / 25; // 24 imágenes por segundo bastan y cuidan la batería
const DISSOLVE = 0.55; // s que tarda un fondo en deshacerse en el siguiente
const IDLE = { scene: 'waves', start: 0, end: 1 };

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixed = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const css = (color) => `rgb(${color.map(Math.round)})`;
const INKS = 4; // colores por escena, como mucho

/** Color del cielo de una escena, arriba (0) o abajo (1). */
const skyAt = ({ from, sky, turn = 1 }, end, p) =>
  from ? mixed(rgb(from[end]), rgb(sky[end]), Math.min(1, p / turn)) : rgb(sky[end]);

/**
 * Fondo de caracteres que cambia con la canción. `clock()` da el segundo que
 * suena, o null si aún no empieza; en pausa el dibujo se queda quieto.
 */
export function SongBackdrop({ runs, clock }) {
  const canvas = useRef(null);
  const clockRef = useRef(clock);
  useEffect(() => {
    clockRef.current = clock;
  });

  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext('2d', { alpha: false });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cell = {};
    const out = {};
    let grid = null;
    let painted = null;
    let last = 0;
    let frame = 0;

    const measure = () => {
      const { clientWidth: width, clientHeight: height } = el;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const size = Math.min(17, Math.max(12, width / 30));
      el.width = Math.round(width * dpr);
      el.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `600 ${size}px 'Lily Mono', monospace`;
      ctx.textBaseline = 'middle';
      const advance = ctx.measureText('0'.repeat(20)).width / 20;
      const leading = size * 1.08;
      const unit = Math.min(width, height) / 2;
      grid = {
        width,
        height,
        advance,
        leading,
        unit,
        cols: Math.ceil(width / advance),
        rows: Math.ceil(height / leading),
      };
      painted = null;
    };

    const draw = (time, idle) => {
      const { width, height, advance, leading, unit, cols, rows } = grid;
      const at = idle ? 0 : Math.max(0, runs.findLastIndex((run) => run.start <= time));
      const run = idle ? IDLE : runs[at];
      const before = (!idle && runs[at - 1]) || run;
      const mix = still.matches || before === run ? 1 : Math.min(1, (time - run.start) / DISSOLVE);
      const next = SCENES[run.scene];
      const prev = SCENES[before.scene];
      // Con movimiento reducido cada escena es una lámina fija.
      const t = still.matches ? run.start + (run.end - run.start) * 0.7 : time;
      const progress = (r) => Math.min(1, Math.max(0, (t - r.start) / (r.end - r.start)));
      const now = idle ? 0.5 : progress(run);
      const then = progress(before);

      const sky = ctx.createLinearGradient(0, 0, 0, height);
      sky.addColorStop(0, css(mixed(skyAt(prev, 0, then), skyAt(next, 0, now), mix)));
      sky.addColorStop(1, css(mixed(skyAt(prev, 1, then), skyAt(next, 1, now), mix)));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      const inks = [];
      next.inks.forEach((ink, i) => (inks[i] = ink));
      prev.inks.forEach((ink, i) => (inks[i + INKS] = ink));
      cell.w = width / 2 / unit;
      cell.h = height / 2 / unit;
      cell.t = t;
      cell.cols = cols;
      cell.rows = rows;
      for (let row = 0; row < rows; row++) {
        // Un texto por color y renglón: mucho más barato que letra por letra.
        const texts = Array(INKS * 2).fill('');
        const top = row * leading;
        let from = 0; // tramo de celdas rellenas del mismo color
        let fill = '';
        let solid = 0;
        const flush = (col, color, alpha) => {
          if (color === fill && alpha === solid) return;
          if (solid) {
            ctx.globalAlpha = solid;
            ctx.fillStyle = fill;
            ctx.fillRect(from * advance, top, (col - from) * advance, leading + 0.5);
            ctx.globalAlpha = 1;
          }
          from = col;
          fill = color;
          solid = alpha;
        };
        cell.row = row;
        cell.y = ((row + 0.5) * leading - height / 2) / unit;
        for (let col = 0; col < cols; col++) {
          const old = mix < 1 && hash(col + 0.5, row + 0.5) > mix;
          cell.col = col;
          cell.x = ((col + 0.5) * advance - width / 2) / unit;
          cell.p = old ? then : now;
          cell.s = idle ? t : t - (old ? before : run).start;
          out.ink = 0;
          out.char = '';
          out.back = 0;
          out.solid = 0;
          const level = (old ? prev : next).cell(out, cell);
          const slot = out.ink + (old ? INKS : 0);
          flush(col, inks[out.back + (old ? INKS : 0)], out.solid);
          if (level < 0.06) continue;
          const char = out.char || RAMP[Math.min(RAMP.length - 1, Math.round(level * (RAMP.length - 1)))];
          texts[slot] = texts[slot].padEnd(col) + char;
        }
        flush(cols, '', 0);
        for (let slot = 0; slot < texts.length; slot++) {
          if (!texts[slot]) continue;
          ctx.fillStyle = inks[slot];
          ctx.fillText(texts[slot], 0, (row + 0.5) * leading);
        }
      }
    };

    const loop = (stamp) => {
      frame = requestAnimationFrame(loop);
      if (stamp - last < FRAME) return;
      last = stamp;
      const time = clockRef.current();
      const idle = time === null;
      const moment = idle ? (still.matches ? 1 : stamp / 1600) : time;
      if (moment === painted) return;
      draw(moment, idle);
      painted = moment;
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    document.fonts.load("600 14px 'Lily Mono'").then(measure);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [runs]);

  return <canvas ref={canvas} className="song__backdrop" aria-hidden="true" />;
}
