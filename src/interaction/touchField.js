import { Vector2, Vector3, Vector4 } from 'three';

export const RIPPLE_COUNT = 8;
export const FIREFLY_COUNT = 12;
export const RIPPLE_SPEED = 0.42; // alturas de pantalla por segundo

const RIPPLE_LIFE = 3.2;
const DRAG_STEP = 0.14; // distancia entre ondas al arrastrar el dedo

/**
 * Todo lo que responde al tacto: ondas de luz, luciérnagas y la brisa que
 * mueve los pétalos. Trabaja en las coordenadas del cielo (y de 0 a 1 de
 * abajo arriba, x de 0 al aspecto) y sus vectores se leen desde el shader.
 */
export function createTouchField({ still = false } = {}) {
  const ripples = Array.from({ length: RIPPLE_COUNT }, () => new Vector4(0, 0, 0, 0)); // w = 0: apagada
  const fireflies = Array.from({ length: FIREFLY_COUNT }, () => new Vector3(0.3, 0.5, 0));
  const velocity = fireflies.map(() => new Vector2());
  const touch = new Vector3(0.25, 0.5, 0);
  const flower = new Vector2(0.25, 0.5);
  const pointer = new Vector2(); // [-1, 1], vuelve al centro al soltar
  const breeze = { amount: 0, side: 0 };

  let aspect = 0.5;
  let target = 0; // intensidad buscada para el dedo o el cursor
  let pressed = false;
  let next = 0;
  let seeded = false;
  const lastRipple = new Vector2(-9, -9);

  const ripple = (x, y, strength = 1) => {
    if (still) return;
    ripples[next].set(x, y, 0, strength);
    next = (next + 1) % RIPPLE_COUNT;
  };

  const locate = (event, element) => {
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.height;
    const y = 1 - (event.clientY - box.top) / box.height;
    pointer.set((x / aspect) * 2 - 1, y * 2 - 1);
    return [x, y];
  };

  /** Escucha el tacto y el ratón sobre `element`. Devuelve la limpieza. */
  const bind = (element) => {
    if (still) return () => {};

    const down = (event) => {
      if (event.target.closest('button')) return;
      const [x, y] = locate(event, element);
      pressed = true;
      target = 1;
      touch.set(x, y, Math.max(touch.z, 0.4));
      lastRipple.set(x, y);
      ripple(x, y, 1);
    };
    const move = (event) => {
      const [x, y] = locate(event, element);
      if (event.pointerType !== 'mouse' && !pressed) return;
      if (!pressed) target = 0.55;
      touch.x = x;
      touch.y = y;
      if (pressed && Math.hypot(x - lastRipple.x, y - lastRipple.y) > DRAG_STEP) {
        lastRipple.set(x, y);
        ripple(x, y, 0.45);
      }
    };
    const up = (event) => {
      pressed = false;
      target = event.pointerType === 'mouse' && event.type === 'pointerup' ? 0.55 : 0;
      if (target === 0) pointer.set(0, 0);
    };

    const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: up };
    Object.entries(listeners).forEach(([type, fn]) => element.addEventListener(type, fn));
    return () => Object.entries(listeners).forEach(([type, fn]) => element.removeEventListener(type, fn));
  };

  const updateFireflies = (dt, time) => {
    fireflies.forEach((fly, i) => {
      const a = i * 2.399;
      // Vuelo libre: curvas lentas, siempre por debajo del mensaje.
      let tx = aspect * (0.5 + 0.46 * Math.sin(time * (0.11 + 0.013 * i) + a * 3.1));
      let ty = 0.4 + 0.34 * Math.sin(time * (0.09 + 0.011 * ((i * 5) % 7)) + a * 1.7);
      let pull = 0.5;

      if (target > 0) {
        // Acuden al dedo y lo rodean, cada una a su ritmo.
        const radius = 0.035 + 0.011 * (i % 6);
        const spin = time * (i % 2 ? 1.5 : -1.2) + a;
        tx = touch.x + Math.cos(spin) * radius;
        ty = touch.y + Math.sin(spin) * radius;
        pull = (2.2 + 0.7 * (i % 5)) * target;
      }

      if (!seeded) {
        fly.x = tx;
        fly.y = ty;
      }
      const v = velocity[i];
      const damping = Math.exp(-dt * 2.6);
      v.x = (v.x + (tx - fly.x) * pull * dt * 2.4) * damping;
      v.y = (v.y + (ty - fly.y) * pull * dt * 2.4) * damping;
      fly.x += v.x * dt * 2.4;
      fly.y += v.y * dt * 2.4;
      const blink = 0.5 + 0.5 * Math.sin(time * (0.9 + 0.12 * i) + a * 5);
      fly.z = 0.18 + 0.82 * blink * blink;
    });
    seeded = true;
  };

  const update = (delta, time) => {
    const dt = Math.min(delta, 1 / 20);
    touch.z += (target - touch.z) * (1 - Math.exp(-dt * 4));

    let amount = 0;
    let side = 0;
    for (const r of ripples) {
      if (r.w <= 0) continue;
      r.z += dt;
      if (r.z > RIPPLE_LIFE) {
        r.w = 0;
        continue;
      }
      // La onda llega a la flor según la distancia y entonces la mece.
      const dx = flower.x - r.x;
      const arrival = r.z - Math.max(0, Math.hypot(dx, flower.y - r.y) - 0.12) / RIPPLE_SPEED;
      if (arrival <= 0) continue;
      const gust = r.w * arrival * 3.2 * Math.exp(1 - arrival * 3.2) * Math.exp(-r.z * 0.4);
      amount += gust;
      side += gust * Math.sign(dx || 1);
    }
    breeze.amount = Math.min(amount, 1.4);
    breeze.side = Math.max(-1.4, Math.min(1.4, side));

    if (!still) updateFireflies(dt, time);
  };

  return {
    ripples,
    fireflies,
    touch,
    flower,
    pointer,
    breeze,
    bind,
    update,
    ripple,
    setAspect(value) {
      aspect = value;
    },
    /** Hay algo moviéndose deprisa: conviene dibujar a plena frecuencia. */
    get active() {
      return touch.z > 0.02 || ripples.some((r) => r.w > 0);
    },
  };
}
