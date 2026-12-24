/**
 * Cifra la canción completa para poder subirla: `npm run lock`.
 * De `assets/multi.mp3` y `assets/multi.lrc` sale `assets/full.bin`, que sin
 * la clave no sirve. La clave se queda en `assets/multi.key` (fuera del
 * repositorio) y viaja en el enlace, detrás del `#`: nunca llega al servidor.
 */
import { createCipheriv, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = (name) => new URL(`../assets/${name}`, import.meta.url);

// Se reutiliza para que el enlace que ya se mandó siga sirviendo.
if (!existsSync(file('multi.key'))) writeFileSync(file('multi.key'), randomBytes(16).toString('base64url'));
const key = readFileSync(file('multi.key'), 'utf8').trim();

const lyrics = readFileSync(file('multi.lrc'));
const size = Buffer.alloc(4);
size.writeUInt32BE(lyrics.length);

// AES-GCM: 12 bytes de arranque, el contenido y 16 de sello.
const iv = randomBytes(12);
const cipher = createCipheriv('aes-128-gcm', Buffer.from(key, 'base64url'), iv);
const body = [size, lyrics, readFileSync(file('multi.mp3'))].map((part) => cipher.update(part));
writeFileSync(file('full.bin'), Buffer.concat([iv, ...body, cipher.final(), cipher.getAuthTag()]));

console.log(`full.bin listo. Al enlace de la página se le agrega: #flor-${key}`);
