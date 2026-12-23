import audio from '../../assets/clip.mp3';
import lyrics from '../../assets/clip.lrc?raw';
import photo from '../../assets/photo.jpg';

/** `clip.*` es el pedazo de `multi.*` que recorta `npm run clip`. */
export const SONG = {
  title: 'Una canción para ti',
  button: 'Súbele al volumen y escucha',
  photoAlt: 'Selfie guiñando un ojo, con la mano en la mejilla',
  audio,
  photo,
  lyrics,

  /**
   * Cómo se ve cada verso. `match` es una palabra que lo distingue.
   *   big:    lo que se escribe enorme
   *   move:   shake · stretch · serif · beat · rise · drain · wave · lights · walk
   *   scene:  uno de los fondos de `src/effects/songScenes.js`
   *   place:  top · center · bottom      align: left · center · right
   *   photo:  si aparece la foto
   */
  looks: [
    { match: 'desespero', big: 'desespero', move: 'shake', scene: 'storm' },
    { match: 'demora', big: 'espero', move: 'stretch', scene: 'clock', align: 'center' },
    { match: 'recién', big: 'recién', move: 'serif', scene: 'clock', align: 'right' },
    { match: 'te quiero', big: 'te quiero', move: 'beat', scene: 'heart', align: 'center' },
    { match: 'salir', big: 'salir', move: 'rise', scene: 'night', place: 'bottom' },
    { match: 'dinero', big: 'dinero', move: 'drain', scene: 'coins', align: 'right' },
    { match: 'canciones', big: 'canciones', move: 'wave', scene: 'waves', place: 'top' },
    { match: 'contigo', big: 'contigo', move: 'beat', scene: 'waves', align: 'center', photo: true },
    { match: 'manhattan', big: 'manhattan', move: 'lights', scene: 'bridge', place: 'top' },
    { match: 'paisajes', big: 'paisajes', move: 'serif', scene: 'sunset', place: 'top' },
    { match: 'desfilas', big: 'desfilas', move: 'walk', scene: 'petals', align: 'center', photo: true },
    { match: 'lila', big: 'lila', move: 'rise', scene: 'lilac', align: 'center' },
    { match: 'y qué pasó', big: 'qué pasó', move: 'stretch', scene: 'lilac' },
    { match: 'enamoró', big: 'enamoró', move: 'beat', scene: 'lilac', align: 'center', photo: true },
  ],
};
