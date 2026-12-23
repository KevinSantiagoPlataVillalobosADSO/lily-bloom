/**
 * Saca de `assets/multi.*` el pedazo que suena en la página: `npm run clip`.
 * Corta el MP3 por tramas, sin recomprimirlo, y graba el desvanecido en la
 * ganancia de cada una: en iPhone una página no puede bajar el volumen.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const START = 1 * 60 + 34;
const FADE = 2 * 60 + 1; // empieza a desvanecerse
const END = 2 * 60 + 5;
const FADE_IN = 0.15; // s, para que el corte no suene a golpe

const file = (name) => new URL(`../assets/${name}`, import.meta.url);
const BITRATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
const RATES = [44100, 48000, 32000];

/** Baja `global_gain` (8 bits, pasos de 1,5 dB) en todos los canales. */
function attenuate(frame, channels, volume) {
  const steps = Math.min(255, Math.round((-20 * Math.log10(Math.max(volume, 1e-6))) / 1.505));
  if (!steps) return;
  const side = 32; // bits de cabecera
  const first = side + 9 + (channels === 1 ? 5 : 3) + 4 * channels;
  for (let i = 0; i < 2 * channels; i++) {
    const bit = first + i * 59 + 21;
    const byte = bit >> 3;
    const shift = 8 - (bit & 7);
    const pair = (frame[byte] << 8) | frame[byte + 1];
    const gain = Math.max(0, ((pair >> shift) & 255) - steps);
    const next = (pair & ~(255 << shift)) | (gain << shift);
    frame[byte] = next >> 8;
    frame[byte + 1] = next & 255;
  }
}

const mp3 = readFileSync(file('multi.mp3'));
let at = 0;
if (mp3.toString('latin1', 0, 3) === 'ID3') {
  at = 10 + ((mp3[6] << 21) | (mp3[7] << 14) | (mp3[8] << 7) | mp3[9]);
}

const frames = [];
const bitrates = new Set();
let time = 0;
let first = true;
while (at + 4 <= mp3.length && time < END) {
  if (mp3[at] !== 0xff || (mp3[at + 1] & 0xe0) !== 0xe0) {
    at += 1;
    continue;
  }
  // MPEG-1, capa III y sin CRC: lo que este script sabe tocar.
  if (mp3[at + 1] !== 0xfb) throw new Error(`Formato de MP3 no soportado en el byte ${at}`);
  const kbps = BITRATES[mp3[at + 2] >> 4];
  const rate = RATES[(mp3[at + 2] >> 2) & 3];
  const size = Math.floor((144000 * kbps) / rate) + ((mp3[at + 2] >> 1) & 1);
  const channels = mp3[at + 3] >> 6 === 3 ? 1 : 2;
  const tag = mp3.toString('latin1', at, at + 60);
  const isInfo = first && (tag.includes('Xing') || tag.includes('Info')); // trama sin sonido
  if (!isInfo) {
    if (time >= START) {
      const frame = Buffer.from(mp3.subarray(at, at + size));
      attenuate(frame, channels, Math.min(1, (time - START) / FADE_IN, (END - time) / (END - FADE)));
      frames.push(frame);
      bitrates.add(kbps);
    }
    time += 1152 / rate;
  }
  first = false;
  at += size;
}
writeFileSync(file('clip.mp3'), Buffer.concat(frames));

// La letra, con los tiempos contados desde el corte.
const lines = readFileSync(file('multi.lrc'), 'utf8')
  .split(/\r?\n/)
  .map((row) => row.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/))
  .filter(Boolean)
  .map(([, min, sec, text]) => ({ time: min * 60 + Number(sec), text }))
  .filter((line) => line.time >= START && line.time < (FADE + END) / 2) // después ya casi no se oye
  .map((line) => `[00:${(line.time - START).toFixed(2).padStart(5, '0')}]${line.text}`);
writeFileSync(file('clip.lrc'), `${lines.join('\n')}\n`);

console.log(`clip.mp3: ${frames.length} tramas a ${[...bitrates].join('/')} kbps; clip.lrc: ${lines.length} versos`);
