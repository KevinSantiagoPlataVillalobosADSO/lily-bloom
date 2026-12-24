import { CanvasTexture, Color, DataTexture, MeshStandardMaterial, RedFormat, RepeatWrapping, SRGBColorSpace } from 'three';
import { BOOK } from '../content/poems';
import { HAND } from './ink';
import { PAGE } from './paperCurve';

const GOLD = '#e6bd7c';
export const COVER = { width: PAGE.width + 0.05, height: PAGE.height + 0.08, thick: 0.034 };

function paint(width, height, draw, { color = true, repeat } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  if (color) texture.colorSpace = SRGBColorSpace;
  if (repeat) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  texture.anisotropy = 8;
  return texture;
}

/** Ruido suave que se repite sin costura, de 0 a 1. */
function grain(size, cells, seed = 1) {
  const random = (x, y) => {
    const v = Math.sin((x * 127.1 + y * 311.7) * (1 + seed * 0.013)) * 43758.5453;
    return v - Math.floor(v);
  };
  const out = new Float32Array(size * size);
  let weight = 0;
  for (let octave = 0, n = cells, a = 1; octave < 4; octave++, n *= 2, a *= 0.55) {
    weight += a;
    for (let j = 0; j < size; j++) {
      const y = (j / size) * n;
      const y0 = Math.floor(y);
      const v = (y - y0) ** 2 * (3 - 2 * (y - y0));
      for (let i = 0; i < size; i++) {
        const x = (i / size) * n;
        const x0 = Math.floor(x);
        const u = (x - x0) ** 2 * (3 - 2 * (x - x0));
        const x1 = (x0 + 1) % n;
        const y1 = (y0 + 1) % n;
        const top = random(x0, y0) * (1 - u) + random(x1, y0) * u;
        const low = random(x0, y1) * (1 - u) + random(x1, y1) * u;
        out[j * size + i] += (top * (1 - v) + low * v) * a;
      }
    }
  }
  return out.map((v) => v / weight);
}

function toRepeating(values, size, repeat) {
  const texture = new DataTexture(Uint8Array.from(values, (v) => v * 255), size, size, RedFormat);
  // El relieve solo mira el canal rojo.
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.generateMipmaps = true;
  texture.minFilter = 1008;
  texture.magFilter = 1006;
  texture.needsUpdate = true;
  return texture;
}

/** Lirio de seis pétalos a línea, para la tapa y las guardas. */
function lily(ctx, x, y, radius, turn = 0) {
  for (let i = 0; i < 6; i++) {
    const w = i % 2 ? 0.27 : 0.18;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn + (i * Math.PI) / 3);
    ctx.scale(radius, radius);
    ctx.lineWidth /= radius;
    ctx.stroke(new Path2D(`M0 -.1C${-w} -.35 ${-w} -.68 0 -1C${w} -.68 ${w} -.35 0 -.1M0 -.2Q.03 -.5 0 -.8`));
    ctx.stroke(new Path2D('M.03 -.05L.2 -.36M.15 -.38L.25 -.33'));
    ctx.restore();
  }
}

/** Lo dorado de la tapa: marco, título y flor. */
function stamp(ctx, w, h) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeRect(w * 0.075, w * 0.075, w * 0.85, h - w * 0.15);
  ctx.lineWidth = 2;
  ctx.strokeRect(w * 0.095, w * 0.095, w * 0.81, h - w * 0.19);
  for (const [x, y] of [
    [0.095, 0.095],
    [0.905, 0.095],
    [0.095, h / w - 0.095],
    [0.905, h / w - 0.095],
  ]) {
    ctx.lineWidth = 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(w * 0.095, w * 0.095, w * 0.81, h - w * 0.19);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(x * w, y * w, w * 0.06, 0, 7);
    ctx.moveTo(x * w + w * 0.045, y * w);
    ctx.arc(x * w, y * w, w * 0.045, 0, 7);
    ctx.stroke();
    ctx.restore();
  }
  ctx.textAlign = 'center';
  ctx.font = `${w * 0.126}px ${HAND}`;
  const lines = [];
  for (const word of BOOK.title.split(' ')) {
    const next = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && ctx.measureText(next).width < w * 0.72) lines[lines.length - 1] = next;
    else lines.push(word);
  }
  ctx.lineWidth = 3;
  lines.forEach((line, i) => {
    const y = h * 0.25 + i * w * 0.155;
    ctx.fillText(line, w / 2, y);
    ctx.strokeText(line, w / 2, y);
  });
  ctx.lineWidth = 4;
  lily(ctx, w / 2, h * 0.7, w * 0.17);
  ctx.font = `${w * 0.056}px ${HAND}`;
  ctx.fillText(BOOK.subtitle, w / 2, h * 0.885);
}

/** La tapa a grandes rasgos, para hacerla con letras: cuánto oro hay en (u, v). */
export function sketchCover(cols, rows) {
  const w = 420; // pequeña a propósito: así los trazos salen algo gruesos
  const h = Math.round((w * COVER.height) / COVER.width);
  const { image } = paint(w, h, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    stamp(ctx, w, h);
  });
  const small = document.createElement('canvas');
  small.width = cols;
  small.height = rows;
  const ctx = small.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, cols, rows);
  const { data } = ctx.getImageData(0, 0, cols, rows);
  return { at: (u, v) => data[(Math.floor(v * rows) * cols + Math.floor(u * cols)) * 4 + 3] / 255 };
}

export function makeSurfaces() {
  const fibers = grain(256, 16, 3);
  const pores = grain(256, 24, 7);
  const w = 1024;
  const h = Math.round((w * COVER.height) / COVER.width);

  const leather = toRepeating(pores, 256, [5, 7]);
  const coverMaps = {
    map: paint(w, h, (ctx) => {
      ctx.fillStyle = '#5b2230';
      ctx.fillRect(0, 0, w, h);
      // Gastado: más claro en los bordes y en el centro, donde se agarra.
      for (let i = 0; i < 900; i++) {
        const x = Math.random() * w;
        const y = Math.random() * h;
        ctx.fillStyle = Math.random() > 0.5 ? 'rgb(120 52 68 / 0.05)' : 'rgb(30 6 14 / 0.06)';
        ctx.beginPath();
        ctx.arc(x, y, 20 + Math.random() * 90, 0, 7);
        ctx.fill();
      }
      const crease = ctx.createLinearGradient(0, 0, w * 0.075, 0);
      crease.addColorStop(0, 'rgb(20 4 10 / 0.35)');
      crease.addColorStop(0.55, 'rgb(20 4 10 / 0)');
      crease.addColorStop(0.75, 'rgb(20 4 10 / 0.6)');
      crease.addColorStop(1, 'rgb(20 4 10 / 0)');
      ctx.fillStyle = crease;
      ctx.fillRect(0, 0, w * 0.075, h);
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = GOLD;
      stamp(ctx, w, h);
    }),
    // Verde: aspereza. Azul: metal.
    shine: paint(
      w,
      h,
      (ctx) => {
        ctx.fillStyle = 'rgb(0 150 0)';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = 'rgb(0 82 255)';
        ctx.strokeStyle = 'rgb(0 82 255)';
        stamp(ctx, w, h);
      },
      { color: false },
    ),
  };

  const edges = paint(
    16,
    256,
    (ctx) => {
      ctx.fillStyle = '#e9dcc2';
      ctx.fillRect(0, 0, 16, 256);
      for (let y = 0; y < 256; y += 2) {
        ctx.fillStyle = `rgb(110 82 52 / ${0.08 + Math.random() * 0.34})`;
        ctx.fillRect(0, y, 16, 1);
      }
    },
    { repeat: [1, 1] },
  );

  const endpaper = paint(1024, 1440, (ctx) => {
    ctx.fillStyle = '#4a1c28';
    ctx.fillRect(0, 0, 1024, 1440);
    ctx.strokeStyle = 'rgb(222 170 170 / 0.4)';
    for (let j = 0; j < 8; j++) {
      for (let i = 0; i < 6; i++) {
        ctx.lineWidth = 2.4;
        lily(ctx, (i + (j % 2 ? 0.5 : 0)) * 205, 100 + j * 180, 66, (i * 7 + j * 3) * 0.5);
      }
    }
  });

  const streaks = grain(512, 8, 11);
  const wood = paint(
    1024,
    1024,
    (ctx) => {
      const image = ctx.createImageData(1024, 1024);
      for (let y = 0; y < 1024; y++) {
        const plank = Math.floor(y / 256);
        for (let x = 0; x < 1024; x++) {
          const at = (((y * 3 + plank * 97) & 511) * 512 + (((x >> 3) + plank * 151) & 511)) | 0;
          const fine = streaks[(((y * 7) & 511) * 512 + ((x >> 1) & 511)) | 0];
          const ring = 0.5 + 0.5 * Math.sin(streaks[at] * 42);
          const joint = y % 256 < 3 ? 0.35 : 1;
          const tone = (0.55 + 0.25 * ring + 0.35 * fine + 0.06 * (plank % 2)) * joint;
          image.data.set([74 * tone, 47 * tone, 36 * tone, 255], (y * 1024 + x) * 4);
        }
      }
      ctx.putImageData(image, 0, 0);
    },
    { repeat: [2.6, 2.6] },
  );

  // Lo que deja pasar la ventana: luz, y la sombra borrosa de una planta.
  const window_ = paint(512, 512, (ctx) => {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgb(40 26 30 / 0.62)';
    const frond = (x, y, angle, length, leaves) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillRect(0, -2, length, 4);
      for (let i = 1; i <= leaves; i++) {
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate((i / leaves) * length, 0);
          ctx.rotate(side * (0.95 - 0.3 * (i / leaves)));
          ctx.beginPath();
          ctx.ellipse(34, 0, 40, 9, 0, 0, 7);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    };
    frond(-10, 70, 0.32, 230, 7);
    frond(30, -10, 1.05, 200, 6);
    frond(530, 420, 3.6, 210, 6);
    // Se desenfoca encogiéndola y estirándola: Safari no tiene `ctx.filter`.
    const small = document.createElement('canvas');
    small.width = small.height = 48;
    const tiny = small.getContext('2d');
    tiny.imageSmoothingQuality = 'high';
    tiny.drawImage(ctx.canvas, 0, 0, 48, 48);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, 512, 512);
  });

  return {
    fibers: toRepeating(fibers, 256, [4, 6]),
    leather,
    coverMaps,
    edges,
    endpaper,
    wood,
    window: window_,
  };
}

const INK = new Color('#1b2140');
const WINE = new Color('#7a2f41');

/** Papel con tinta: descubre lo escrito según `uClock`, y deja ver el reverso. */
export function paperMaterial(surfaces, verso) {
  const material = new MeshStandardMaterial({
    color: '#fbf3e2',
    roughness: 0.93,
    metalness: 0,
    bumpMap: surfaces.fibers,
    bumpScale: 0.35,
    side: verso ? 1 : 0,
    shadowSide: 2,
  });
  const uniforms = {
    uInk: { value: null },
    uRows: { value: null },
    uBack: { value: null },
    uClock: { value: 1e4 },
    uHas: { value: 0 },
    uBleed: { value: 0 },
    uInkColor: { value: INK },
    uAccent: { value: WINE },
  };
  material.userData.uniforms = uniforms;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPage;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\nvPage = vec2(${verso ? '1.0 - uv.x' : 'uv.x'}, 1.0 - uv.y);`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vPage;
        uniform sampler2D uInk;
        uniform sampler2D uBack;
        uniform highp sampler2D uRows;
        uniform float uClock, uHas, uBleed;
        uniform vec3 uInkColor, uAccent;
        float wet = 0.0;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float spine = ${verso ? '1.0 - vPage.x' : 'vPage.x'};
        vec2 rim = min(vPage, 1.0 - vPage);
        float old = exp(-min(rim.x, rim.y * 1.42) * 16.0);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.9, 0.8, 0.64), old * 0.75);
        diffuseColor.rgb *= 1.0 - 0.42 * exp(-spine * 17.0);
        float ghost = texture2D(uBack, vec2(1.0 - vPage.x, vPage.y), 1.0).r * uBleed;
        diffuseColor.rgb *= 1.0 - 0.1 * ghost;
        if (uHas > 0.5) {
          vec4 row = texture2D(uRows, vec2(0.5, vPage.y));
          float written = mix(row.z, abs(row.w), clamp((vPage.x - row.x) / max(row.y - row.x, 0.001), 0.0, 1.0));
          float shown = texture2D(uInk, vPage).r * smoothstep(written, written + 0.035, uClock);
          wet = shown * (1.0 - smoothstep(0.0, 1.6, uClock - written));
          vec3 ink = mix(row.w < 0.0 ? uAccent : uInkColor, vec3(0.03, 0.03, 0.09), wet * 0.6);
          diffuseColor.rgb = mix(diffuseColor.rgb, ink, min(1.0, shown * 1.12) * 0.95);
        }`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.25, wet);');
  };
  material.customProgramCacheKey = () => (verso ? 'verso' : 'recto');
  return material;
}
