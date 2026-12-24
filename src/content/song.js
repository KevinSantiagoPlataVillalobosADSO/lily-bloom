import audio from '../../assets/clip.mp3';
import lyrics from '../../assets/clip.lrc?raw';
import photo from '../../assets/photo.jpg';

/** `clip.*` es el pedazo de `multi.*` que recorta `npm run clip`. */
export const SONG = {
  title: 'Una canción para ti',
  button: 'Súbele al volumen y escucha',
  photoAlt: 'Selfie guiñando un ojo, con la mano en la mejilla',
  photo,
  clip: { audio, lyrics },

  /**
   * Lo que sale al deslizar el botón hacia la izquierda y tocar el «+». Solo
   * existe para quien llega con la clave en el enlace (`secretSong.js`).
   */
  secret: {
    locked: {
      title: 'Encontraste el secreto',
      text: 'Lo que sonaba era solo un pedacito. Aquí está la canción completa.',
      button: 'Escucharla completa',
    },
    unlocked: {
      title: 'Ya es toda tuya',
      text: 'Estás escuchando la canción completa.',
      button: 'Volver al pedacito',
    },
    close: 'Ahora no',
    opening: 'Abriendo…',
    failed: 'No se pudo abrir. Revisa la conexión.',
    retry: 'Reintentar',
  },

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
    { match: 'sincero', big: 'contigo', move: 'beat', scene: 'waves', align: 'center', photo: true },
    { match: 'manhattan', big: 'manhattan', move: 'lights', scene: 'bridge', place: 'top' },
    { match: 'paisajes', big: 'paisajes', move: 'serif', scene: 'sunset', place: 'top' },
    { match: 'desfilas', big: 'desfilas', move: 'walk', scene: 'petals', align: 'center', photo: true },
    { match: 'lila', big: 'lila', move: 'rise', scene: 'lilac', align: 'center' },
    { match: 'y qué pasó', big: 'qué pasó', move: 'stretch', scene: 'lilac' },
    { match: 'enamoró', big: 'enamoró', move: 'beat', scene: 'lilac', align: 'center', photo: true },

    // Solo en la canción completa.
    { match: 'te cuento', big: 'cuento', move: 'wave', scene: 'waves', place: 'top' },
    { match: 'momento', big: 'te ví', move: 'lights', scene: 'galaxy', align: 'center' },
    { match: 'imaginé', big: 'así', move: 'serif', scene: 'galaxy', align: 'right' },
    { match: 'te conocí', big: 'te conocí', move: 'rise', scene: 'petals' },
    { match: 'muero', big: 'me muero', move: 'beat', scene: 'heart', align: 'center' },
    { match: 'lo que siento', big: 'siento', move: 'beat', scene: 'heart', align: 'center' },
    { match: 'pierdo', big: 'pierdo', move: 'drain', scene: 'rain', align: 'right' },
    { match: 'confesar', big: 'confesar', move: 'serif', scene: 'mute', align: 'center' },
    { match: 'muchas veces', big: 'muchas veces', move: 'shake', scene: 'mute' },
    { match: 'callar', big: 'callar', move: 'drain', scene: 'mute', align: 'center' },
    { match: 'miedo', big: 'miedo', move: 'shake', scene: 'storm' },
    { match: 'amistad', big: 'amistad', move: 'stretch', scene: 'night', place: 'bottom' },
    { match: 'sienta mal', big: 'mal', move: 'drain', scene: 'rain', align: 'right' },
    { match: 'nunca', big: 'nunca', move: 'stretch', scene: 'rain' },
    { match: 'paso bien', big: 'contigo', move: 'beat', scene: 'petals', align: 'center', photo: true },
    { match: 'digo por qué', big: 'por qué', move: 'rise', scene: 'sunset', place: 'top' },
    { match: 'hiciste ver', big: 'ver', move: 'lights', scene: 'sunset', place: 'top', align: 'center' },
    { match: 'fuiste tú', big: 'fuiste tú', move: 'serif', scene: 'galaxy', align: 'center' },
    { match: 'ahora dime', big: 'pasó-oh-oh', move: 'wave', scene: 'galaxy' },
  ],
};
