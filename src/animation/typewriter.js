import gsap from 'gsap';

/** El mensaje. La primera línea es el saludo. */
export const MESSAGE = [
  'Vale,',
  'te regalo esta flor que no muere.',
  'No pide agua ni sol:',
  'florece cada vez que vuelves.',
];

const START = 0.5; // s antes de la primera letra
const PACE = { greeting: 0.15, letter: 0.06 };
// Silencios al final de cada línea. El último deja que la flor termine de
// abrirse justo antes de que se escriba la línea final.
const PAUSES = [0.9, 0.75, 1.1, 0];

const jitter = (n) => {
  const s = Math.sin(n * 91.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Instante en que aparece cada carácter, con el pulso irregular de una mano. */
function schedule(lines) {
  const times = [];
  let t = START;
  lines.forEach((line, i) => {
    const pace = i === 0 ? PACE.greeting : PACE.letter;
    [...line].forEach((char) => {
      times.push(t);
      t += pace * (0.65 + 0.7 * jitter(times.length)) + (char === ' ' ? 0.025 : 0);
    });
    t += PAUSES[i];
  });
  return { times, duration: t };
}

/**
 * Máquina de escribir. Comparte reloj con la floración (GSAP), de modo que
 * ambas se detienen y continúan juntas si la pestaña queda en segundo plano.
 */
export function createTypewriter({ instant = false, onChange } = {}) {
  const { times, duration } = schedule(MESSAGE);
  const total = times.length;
  const state = { time: 0, count: 0 };
  let shown = -1;
  let tween = null;

  const show = (count) => {
    if (count === shown) return;
    shown = count;
    state.count = count;
    onChange?.({ count, done: count >= total });
  };

  return {
    play() {
      tween?.kill();
      if (instant) {
        show(total);
        return;
      }
      state.time = 0;
      show(0);
      tween = gsap.to(state, {
        time: duration,
        duration,
        ease: 'none',
        onUpdate() {
          let count = shown;
          while (count < total && times[count] <= state.time) count++;
          show(count);
        },
      });
    },

    /** Borra de atrás hacia delante, como quien mantiene pulsado retroceso. */
    erase() {
      tween?.kill();
      if (instant || shown <= 0) return;
      tween = gsap.to(state, {
        count: 0,
        duration: 0.4 + (1.2 * shown) / total,
        ease: 'power1.in',
        onUpdate: () => show(Math.round(state.count)),
      });
    },

    dispose() {
      tween?.kill();
    },
  };
}
