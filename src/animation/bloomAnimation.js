import gsap from 'gsap';

/** Parámetros globales de la floración. `progress` refleja la línea de tiempo. */
export const bloom = {
  progress: 0,
  duration: 4.5,
  stagger: 0.22,
};

/** Estados de la floración, en orden. */
export const STAGES = ['closed', 'initial', 'intermediate', 'full', 'rest'];

// En el lirio se separan primero los tres sépalos (pares) y luego los pétalos.
const OPENING_ORDER = [0, 4, 2, 3, 1, 5];

const CLOSED_TEPAL = { open: 0, curl: 0, flatten: 0, expand: 0, ruffle: 0 };
const CLOSED_FLOWER = { nod: 0, stamens: 0, rest: 0, dawn: 0 };

const FLINCH = 0.24; // cuánto se encoge con solo tocarla

/**
 * Aceleración orgánica: el capullo cede despacio, se despliega y se asienta
 * con una cola larga. Velocidad nula en ambos extremos.
 */
const unfold = (t) => 1 - Math.pow(1 - Math.pow(t, 2.1), 2.4);

const stageFor = (progress) => {
  if (progress <= 0.02) return 'closed';
  if (progress < 0.38) return 'initial';
  if (progress < 0.8) return 'intermediate';
  return 'full';
};

/**
 * Controla la floración. Los componentes 3D leen `tepals` y `flower` en cada
 * fotograma; nada de esto pasa por el estado de React.
 */
export function createBloomController({ reducedMotion = false, onStage, onOpen, onClose } = {}) {
  const tepals = Array.from({ length: 6 }, () => ({ ...CLOSED_TEPAL }));
  const flower = { ...CLOSED_FLOWER };
  const view = { veil: 0 }; // 0 = negro, 1 = escena visible
  const fold = { k: 0, night: 0 }; // cuánto la ha cerrado el dedo
  let stage = null;
  let transition = null;

  const setStage = (next) => {
    if (next === stage) return;
    stage = next;
    onStage?.(next);
  };

  // ── Apertura ────────────────────────────────────────────────────────────
  const { duration, stagger } = bloom;
  const timeline = gsap.timeline({
    paused: true,
    onUpdate() {
      bloom.progress = timeline.progress();
      setStage(stageFor(bloom.progress));
    },
    onComplete: () => setStage('rest'),
  });

  const add = (target, from, to, length, at, ease = unfold) =>
    timeline.fromTo(target, from, { ...to, duration: length, ease, immediateRender: false }, at);

  OPENING_ORDER.forEach((tepalIndex, rank) => {
    const tepal = tepals[tepalIndex];
    const at = rank * stagger;
    // Primero cede la base, luego se aplana la lámina y al final se recurva
    // la punta: tres relojes distintos por tépalo, nunca una rotación rígida.
    add(tepal, { open: 0, expand: 0 }, { open: 1, expand: 1 }, duration, at);
    add(tepal, { flatten: 0 }, { flatten: 1 }, duration * 0.85, at + duration * 0.08);
    add(tepal, { curl: 0, ruffle: 0 }, { curl: 1, ruffle: 1 }, duration * 0.86, at + duration * 0.3);
  });
  add(flower, { nod: 0 }, { nod: 1 }, duration * 1.15, 0, 'sine.inOut');
  add(flower, { stamens: 0 }, { stamens: 1 }, duration * 0.85, duration * 0.36);
  add(flower, { dawn: 0 }, { dawn: 1 }, duration * 1.25, duration * 0.15, 'sine.inOut');
  add(flower, { rest: 0 }, { rest: 1 }, 1.6, '>-1', 'sine.inOut');

  const stop = () => {
    transition?.kill();
    transition = null;
    timeline.pause();
  };

  // ── Cierre ──────────────────────────────────────────────────────────────
  /** Vuelve al capullo desde cualquier punto, también a mitad de apertura. */
  const close = () => {
    stop();
    fold.k = 0;
    const amount = Math.max(...tepals.map((t) => t.open));
    const length = 0.5 + 1.7 * amount;
    const ease = 'power2.inOut';

    transition = gsap.timeline({
      onUpdate: () => {
        bloom.progress = Math.max(...tepals.map((t) => t.open));
        setStage(bloom.progress > 0.02 ? 'closing' : 'closed');
      },
      onComplete: () => {
        timeline.pause(0);
        bloom.progress = 0;
        setStage('closed');
      },
    });
    transition.to(flower, { ...CLOSED_FLOWER, duration: length, ease }, 0);
    // Cierran en orden inverso: los pétalos internos primero.
    [...OPENING_ORDER].reverse().forEach((tepalIndex, rank) => {
      const at = rank * 0.06 * amount;
      const tepal = tepals[tepalIndex];
      transition.to(tepal, { curl: 0, ruffle: 0, duration: length * 0.8, ease }, at);
      transition.to(tepal, { open: 0, flatten: 0, expand: 0, duration: length, ease }, at);
    });
    return transition;
  };

  const play = (delay = 0) => {
    stop();
    setStage('closed');
    onOpen?.();
    transition = gsap.delayedCall(delay, () => timeline.restart());
  };

  const seek = (progress) => {
    stop();
    timeline.progress(progress, false).pause();
    bloom.progress = progress;
    setStage(progress >= 1 ? 'rest' : stageFor(progress));
  };

  // ── El dedo que la cierra ───────────────────────────────────────────────
  /**
   * Mientras se mantiene el dedo la flor se recoge y cae la noche; al soltar
   * vuelve a abrirse. `k` va de 0 (abierta) a 1 (capullo).
   */
  const applyFold = () => {
    const { k, night } = fold;
    OPENING_ORDER.forEach((tepalIndex, rank) => {
      const e = Math.min(1, Math.max(0, 1.2 * k - 0.04 * (5 - rank)));
      const rest = 1 - e * e * (3 - 2 * e);
      const tip = Math.max(0, 1 - 1.35 * (1 - rest));
      Object.assign(tepals[tepalIndex], { open: rest, expand: rest, flatten: rest, curl: tip, ruffle: tip });
    });
    flower.nod = 1 - k * k * (3 - 2 * k);
    flower.stamens = Math.max(0, 1 - 1.5 * k);
    flower.rest = 1 - k;
    flower.dawn = Math.min(1 - night, 1 - k);
    bloom.progress = 1 - k;
  };
  const foldTo = (steps, onComplete) => {
    stop();
    setStage('folding');
    transition = gsap.timeline({ onUpdate: applyFold, onComplete });
    steps.forEach((step) => transition.to(fold, step));
  };
  const reopen = () =>
    foldTo(
      [
        // Un toque corto también se nota: esa es la pista.
        ...(fold.k < FLINCH ? [{ k: FLINCH, duration: 0.14, ease: 'sine.out' }] : []),
        { k: 0, duration: 0.7 + 0.9 * fold.k, ease: 'sine.inOut' },
      ],
      () => setStage('rest'),
    );

  // ── Movimiento reducido ─────────────────────────────────────────────────
  /** Cuenta la misma historia con cuatro imágenes fijas y fundidos. */
  const playStills = () => {
    stop();
    transition = gsap.timeline();
    [0, 0.34, 0.55, 1].forEach((progress, i) => {
      transition.to(view, { veil: 0, duration: i === 0 ? 0.3 : 0.6, ease: 'sine.in' });
      transition.call(() => {
        timeline.progress(progress, false).pause();
        bloom.progress = progress;
        setStage(progress >= 1 ? 'rest' : stageFor(progress));
      });
      transition.to(view, { veil: 1, duration: 0.8, ease: 'sine.out' });
      transition.to({}, { duration: 0.7 });
    });
  };

  return {
    tepals,
    flower,
    view,
    reducedMotion,
    get stage() {
      return stage;
    },
    get isAnimating() {
      return stage !== 'rest' || view.veil < 1;
    },

    /** Entrada: aparece el capullo y, tras una pausa, florece. */
    start() {
      if (reducedMotion) {
        seek(1);
        gsap.to(view, { veil: 1, duration: 1.2, ease: 'sine.out' });
        onOpen?.();
        return;
      }
      seek(0);
      gsap.to(view, { veil: 1, duration: 1.4, ease: 'sine.out' });
      play(1.3);
    },

    /** «Vuelve a florecer»: cierra la flor y repite la apertura. */
    replay() {
      if (reducedMotion) {
        playStills();
        return;
      }
      onClose?.();
      close().eventCallback('onComplete', () => {
        timeline.pause(0);
        bloom.progress = 0;
        play(0.45);
      });
    },

    close,
    seek,

    /** Empieza a cerrarse bajo el dedo. Falso si aún no está lista. */
    press(onClosed) {
      if (stage !== 'rest' && stage !== 'folding') return false;
      foldTo(
        [
          { k: Math.max(FLINCH, fold.k), duration: 0.3, ease: 'power2.out' },
          { k: 1, duration: 0.5 + 2.3 * (1 - fold.k), ease: 'sine.inOut' },
        ],
        onClosed,
      );
      return true;
    },
    letGo: reopen,

    /** Se vuelve a abrir, ya de noche, antes de soltar sus letras. */
    openAtNight(onComplete) {
      foldTo([{ night: 1, duration: 0.01 }, { k: 0, duration: 2.1, ease: 'power2.inOut' }], onComplete);
    },

    /** Se ha deshecho en letras: queda solo el cielo, que se apaga. */
    scatter() {
      this.scattered = true;
      gsap.to(view, { veil: 0, duration: 1.8, delay: 0.5, ease: 'sine.inOut' });
    },
    scattered: false,
    capture: null, // lo llama AsciiRenderer, una vez, con la imagen recién hecha

    dispose() {
      stop();
      timeline.kill();
      gsap.killTweensOf(view);
    },
  };
}
