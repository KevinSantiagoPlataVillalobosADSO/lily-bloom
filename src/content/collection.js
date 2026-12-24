import { storage } from './secretSong';

/** Las piezas de la colección, en el orden del menú. `id` es el #hash. */
const PIECES = [
  { id: 'flor', name: 'Una flor', note: 'Florece cada vez que vuelves' },
  { id: 'poemas', name: 'Librito de poemas', note: 'Según cómo amanezcas', hidden: true },
  { id: 'cancion', name: 'Una canción', note: 'Súbele un poquito' },
];

// El librito no sale en el menú hasta que ella lo encuentra: hay que dejar el
// dedo sobre la flor hasta que se cierre. Después se queda.
const FOUND = 'librito-encontrado';
let found = Boolean(storage((s) => s.getItem(FOUND)));

export function findBook() {
  found = true;
  storage((s) => s.setItem(FOUND, '1'));
}

/** Las piezas que se ven ahora mismo. */
export const visiblePieces = () => PIECES.filter((piece) => found || !piece.hidden);
