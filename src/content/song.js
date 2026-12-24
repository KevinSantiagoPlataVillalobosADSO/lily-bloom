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
   *   scene:  un fondo de `songScenes.js` o `fullSongScenes.js` (`src/effects`)
   *   place:  top · center · bottom      align: left · center · right
   *   photo:  si aparece la foto
   *   takes:  lo que cambia cada vez que el verso vuelve a sonar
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

    // Solo en la canción completa. Un verso que vuelve cambia en cada `take`;
    // ningún fondo se repite, y los de arriba no salen aquí.
    {
      match: 'te cuento',
      big: 'cuento',
      takes: [
        { move: 'serif', scene: 'letter', place: 'center', align: 'center' },
        { move: 'stretch', scene: 'chat', place: 'bottom' },
        { move: 'rise', scene: 'plane', place: 'bottom', align: 'right' },
        { move: 'wave', scene: 'vinyl', align: 'center' },
        { move: 'lights', scene: 'meteors', place: 'bottom' },
      ],
    },
    {
      match: 'momento',
      big: 'te ví',
      align: 'center',
      takes: [
        { move: 'lights', scene: 'galaxy' },
        { move: 'stretch', scene: 'eye', place: 'bottom' },
      ],
    },
    {
      match: 'imaginé',
      big: 'así',
      takes: [
        { move: 'serif', scene: 'constellation', align: 'right' },
        { move: 'rise', scene: 'kaleido', align: 'center' },
      ],
    },
    {
      match: 'te conocí',
      big: 'te conocí',
      takes: [
        { move: 'rise', scene: 'ripples' },
        { move: 'lights', scene: 'fireworks', place: 'bottom', align: 'center' },
      ],
    },
    {
      match: 'muero',
      big: 'me muero',
      takes: [
        { move: 'beat', scene: 'pulse', place: 'top', align: 'center' },
        { move: 'shake', scene: 'fire', place: 'top' },
      ],
    },
    {
      match: 'lo que siento',
      big: 'siento',
      takes: [
        { move: 'wave', scene: 'tide', place: 'top' },
        { move: 'rise', scene: 'field', place: 'top', align: 'center' },
        { move: 'stretch', scene: 'bubbles', align: 'right' },
        { move: 'beat', scene: 'bloom', align: 'center' },
      ],
    },
    {
      match: 'pierdo',
      big: 'pierdo',
      move: 'drain',
      takes: [
        { scene: 'rain', align: 'right' },
        { scene: 'rain', align: 'left', place: 'bottom' },
        { scene: 'crumble', align: 'left' },
        { scene: 'crumble', align: 'right', move: 'shake' },
        { scene: 'maze', align: 'center' },
        { scene: 'maze', align: 'right', place: 'top' },
        { scene: 'candle', align: 'center', place: 'top' },
        { scene: 'candle', align: 'center', place: 'top' },
      ],
    },
    { match: 'confesar', big: 'confesar', move: 'serif', scene: 'mute', align: 'center' },
    { match: 'muchas veces', big: 'muchas veces', move: 'shake', scene: 'mute' },
    { match: 'callar', big: 'callar', move: 'drain', scene: 'mute', align: 'center' },
    { match: 'miedo', big: 'miedo', move: 'shake', scene: 'tunnel' },
    { match: 'amistad', big: 'amistad', move: 'stretch', scene: 'wires', place: 'bottom' },
    { match: 'sienta mal', big: 'mal', move: 'drain', scene: 'snow', align: 'right' },
    { match: 'nunca', big: 'nunca', move: 'stretch', scene: 'rails', place: 'top' },
    {
      match: 'paso bien',
      big: 'contigo',
      align: 'center',
      photo: true,
      takes: [
        { move: 'beat', scene: 'fireflies' },
        { move: 'rise', scene: 'balloons' },
        { move: 'walk', scene: 'confetti' },
        { move: 'serif', scene: 'lanterns' },
      ],
    },
    {
      match: 'digo por qué',
      big: 'por qué',
      takes: [
        { move: 'rise', scene: 'aurora', place: 'bottom' },
        { move: 'stretch', scene: 'lighthouse', place: 'top' },
        { move: 'wave', scene: 'rays', place: 'top', align: 'center' },
        { move: 'serif', scene: 'blinds', align: 'center' },
      ],
    },
    {
      match: 'hiciste ver',
      big: 'ver',
      takes: [
        { move: 'lights', scene: 'aurora', place: 'bottom', align: 'center' },
        { move: 'lights', scene: 'lighthouse', place: 'top' },
        { move: 'beat', scene: 'rays', place: 'top', align: 'center' },
        { move: 'rise', scene: 'blinds', align: 'center' },
      ],
    },
    { match: 'fuiste tú', big: 'fuiste tú', move: 'serif', scene: 'orbits', align: 'center' },
    { match: 'ahora dime', big: 'pasó-oh-oh', move: 'wave', scene: 'marks' },
  ],
};
