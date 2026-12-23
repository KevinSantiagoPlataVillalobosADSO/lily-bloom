import { useEffect, useRef, useState } from 'react';
import { createBloomController } from '../animation/bloomAnimation';
import { createTypewriter } from '../animation/typewriter';
import { Message } from '../components/Message';
import { loadGlyphFont } from '../effects/glyphAtlas';
import { createTouchField } from '../interaction/touchField';
import { FlowerScene } from '../scene/FlowerScene';

const params = new URLSearchParams(window.location.search);
const DENSITY = { min: 0.6, max: 1.8, step: 0.1 };
const clampDensity = (x) => Math.min(DENSITY.max, Math.max(DENSITY.min, x));

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Une floración, mensaje y tacto. Vive fuera del estado de React. */
function createExperience({ onStage, onType }) {
  const still = prefersReducedMotion();
  const field = createTouchField({ still });
  const typewriter = createTypewriter({ instant: still, onChange: onType });
  const controller = createBloomController({
    reducedMotion: still,
    onStage(stage) {
      onStage(stage);
      // Al abrirse del todo, la flor emite su propia onda de luz.
      if (stage === 'full') field.ripple(field.flower.x, field.flower.y, 0.9);
    },
    onOpen: typewriter.play,
    onClose: typewriter.erase,
  });
  return {
    field,
    controller,
    dispose() {
      typewriter.dispose();
      controller.dispose();
    },
  };
}

export default function BloomView() {
  const root = useRef(null);
  const message = useRef(null);
  const [experience, setExperience] = useState(null);
  const [stage, setStage] = useState('closed');
  const [typing, setTyping] = useState({ count: 0, done: false });
  const [revealed, setRevealed] = useState(false);
  const [density, setDensity] = useState(() => clampDensity(Number(params.get('density')) || 1));

  // El atlas necesita la fuente: la escena se monta cuando está lista.
  useEffect(() => {
    let active = true;
    let instance = null;
    let unbind = null;
    loadGlyphFont().then(() => {
      if (!active) return;
      instance = createExperience({
        onStage: setStage,
        onType(next) {
          setTyping(next);
          if (next.done) setRevealed(true);
        },
      });
      unbind = instance.field.bind(root.current);
      setExperience(instance);
      instance.controller.start();
      if (import.meta.env.DEV) window.lily = instance.controller;
    });
    return () => {
      active = false;
      unbind?.();
      instance?.dispose();
    };
  }, []);

  // Densidad de caracteres: teclas + y −, o ?density=1.3 en la URL.
  useEffect(() => {
    const onKey = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = { '+': 1, '=': 1, '-': -1 }[event.key];
      if (direction) setDensity((d) => clampDensity(d + direction * DENSITY.step));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div ref={root} className="lily" data-stage={stage} data-revealed={revealed || undefined}>
      <h1 className="visually-hidden">Una flor para Vale</h1>
      <div
        className="lily__canvas"
        role="img"
        aria-label="Un lirio blanco hecho de caracteres que se abre despacio mientras amanece"
      >
        {experience && (
          <FlowerScene
            controller={experience.controller}
            field={experience.field}
            reservedRef={message}
            density={density}
            viewMesh={params.get('view') === 'mesh'}
          />
        )}
      </div>
      <div className="lily__card">
        <div ref={message}>
          <Message {...typing} />
        </div>
        <button type="button" className="lily__again" onClick={() => experience?.controller.replay()}>
          Vuelve a florecer
        </button>
      </div>
    </div>
  );
}
