import sealed from '../../assets/full.bin?url';

const KEY = 'clave-cancion';
let known = null;
let opening = null;
let wrong = null; // una clave del enlace que no abrió nada

/** Lo guardado en el navegador; en privado o sin permiso no se recuerda, y ya. */
export const storage = (action) => {
  try {
    return action(window.localStorage);
  } catch {
    return null;
  }
};

/** La clave: llega en el enlace (`#flor-CLAVE`) y se recuerda para otro día. */
export function readKey() {
  const [, linked] = window.location.hash.match(/^#[a-z]+-([\w-]{22})$/) ?? [];
  if (linked && linked !== known && linked !== wrong) {
    known = linked;
    opening = null;
    storage((s) => s.setItem(KEY, linked));
  }
  known ??= storage((s) => s.getItem(KEY));
  return known;
}

async function unseal(key) {
  const response = await fetch(sealed);
  if (!response.ok) throw new Error(`full.bin: ${response.status}`);
  const box = new Uint8Array(await response.arrayBuffer());
  const raw = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));
  let plain;
  try {
    const secret = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
    plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.subarray(0, 12) }, secret, box.subarray(12));
  } catch (error) {
    // No es la clave: se olvida, y la página queda como si no hubiera secreto.
    wrong = key;
    known = null;
    storage((s) => s.removeItem(KEY));
    throw error;
  }
  const size = new DataView(plain).getUint32(0);
  return {
    lyrics: new TextDecoder().decode(new Uint8Array(plain, 4, size)),
    audio: URL.createObjectURL(new Blob([new Uint8Array(plain, 4 + size)], { type: 'audio/mpeg' })),
  };
}

/** Descarga y abre la canción completa, una sola vez por visita. */
export function openSecret() {
  opening ??= unseal(readKey()).catch((error) => {
    opening = null;
    throw error;
  });
  return opening;
}
