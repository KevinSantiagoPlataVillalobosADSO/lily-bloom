import { useLayoutEffect, useRef } from 'react';

const clamp = (low, x, high) => Math.min(high, Math.max(low, x));

/**
 * Un verso a pantalla completa: la palabra fuerte ocupa todo el ancho, el
 * resto acompaña, y cada letra entra cuando se canta. El movimiento de cada
 * verso (`look.move`) está en `song.css`.
 */
export function KineticLine({ line, time }) {
  const stage = useRef(null);
  const text = useRef(null);

  // Ajusta cada renglón al hueco. Se mide con la letra en su forma más ancha.
  useLayoutEffect(() => {
    const fit = () => {
      const el = text.current;
      if (!el) return;
      const { clientWidth: width, clientHeight: height } = stage.current;
      const base = clamp(20, width * 0.072, 46);
      const rows = [...el.children];
      el.dataset.measure = '';
      const sizes = rows.map((row, i) => {
        row.style.fontSize = '100px';
        const full = (96 * width) / row.offsetWidth;
        return row.dataset.big ? Math.min(full, height * 0.55, 260) : Math.min(full, base * (i % 2 ? 1.35 : 1));
      });
      rows.forEach((row, i) => (row.style.fontSize = `${sizes[i]}px`));
      const shrink = Math.min(1, height / el.offsetHeight);
      if (shrink < 1) rows.forEach((row, i) => (row.style.fontSize = `${sizes[i] * shrink * 0.98}px`));
      delete el.dataset.measure;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(stage.current);
    document.fonts.ready.then(fit);
    return () => observer.disconnect();
  }, [line]);

  const { move, place, align } = line.look;
  const on = (row, offset) => time >= row.start + offset * line.pace || undefined;

  return (
    <div ref={stage} className="lyric" data-place={place} aria-hidden="true">
      <div ref={text} className="lyric__text" data-move={move} data-align={align}>
        {line.rows.map((row) => {
          if (row.big) {
            return (
              <p key={row.start} data-big>
                {[...row.text].map((char, i) => (
                  <span key={i} data-on={on(row, i)} style={{ '--i': i }}>
                    {char === ' ' ? '\u00a0' : char}
                  </span>
                ))}
              </p>
            );
          }
          let offset = 0;
          return (
            <p key={row.start}>
              {row.text.split(' ').map((word, i) => {
                const from = offset;
                offset += word.length + 1;
                return (
                  <span key={i} data-on={on(row, from)}>
                    {i ? `\u00a0${word}` : word}
                  </span>
                );
              })}
            </p>
          );
        })}
      </div>
    </div>
  );
}
