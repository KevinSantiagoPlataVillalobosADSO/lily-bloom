import { useEffect, useState } from 'react';
import { createBloomController } from './animation/bloomAnimation';
import { loadGlyphFont } from './effects/glyphAtlas';
import { FlowerScene } from './scene/FlowerScene';

const params = new URLSearchParams(window.location.search);
const DENSITY = { min: 0.6, max: 1.8, step: 0.1 };
const clampDensity = (x) => Math.min(DENSITY.max, Math.max(DENSITY.min, x));

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const [controller, setController] = useState(null);
  const [stage, setStage] = useState('closed');
  const [density, setDensity] = useState(() => clampDensity(Number(params.get('density')) || 1));

  // El atlas necesita la fuente: la escena se monta cuando está lista.
  useEffect(() => {
    let active = true;
    let instance = null;
    loadGlyphFont().then(() => {
      if (!active) return;
      instance = createBloomController({ reducedMotion: prefersReducedMotion(), onStage: setStage });
      setController(instance);
      instance.start();
      if (import.meta.env.DEV) window.lily = instance;
    });
    return () => {
      active = false;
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
    <main className="lily" data-stage={stage}>
      <h1 className="visually-hidden">Lily Bloom</h1>
      <div className="lily__canvas" role="img" aria-label="A white lily made of ASCII characters, slowly opening">
        {controller && (
          <FlowerScene controller={controller} density={density} viewMesh={params.get('view') === 'mesh'} />
        )}
      </div>
      <footer className="lily__footer">
        <p>For something beautiful to bloom, it takes time.</p>
        <button type="button" onClick={() => controller?.replay()}>
          BLOOM AGAIN
        </button>
      </footer>
    </main>
  );
}
