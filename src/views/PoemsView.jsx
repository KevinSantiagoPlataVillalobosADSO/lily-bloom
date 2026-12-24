import { useEffect, useRef, useState } from 'react';
import '@fontsource/la-belle-aurore/latin-400.css';
import { Book, isTap } from '../book/Book';
import { dismiss, release } from '../book/letterfall';
import { buildPages } from '../book/pages';
import { SECTIONS } from '../content/poems';
import '../styles/poems.css';

const PAGES = buildPages();
const pageOf = (poem) => PAGES.findIndex((page) => page.poem === poem);

/** El librito: un libro de verdad sobre una mesa, que se abre y se hojea. */
export default function PoemsView() {
  const stage = useRef(null);
  const canvas = useRef(null);
  const sheet = useRef(null);
  const book = useRef(null);
  const touch = useRef(null);
  const [at, setAt] = useState(-1); // -1: cerrado
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const made = new Book(canvas.current, {
      pages: PAGES,
      still: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onMove: setAt,
      onReady: () => {
        setReady(true);
        release(); // si venía de la flor, sus letras dejan ver el libro
      },
    });
    book.current = made;
    const onKey = (event) => {
      if (sheet.current.open) return;
      if (event.key === 'ArrowRight') made.goTo(made.at + 1);
      if (event.key === 'ArrowLeft') made.goTo(made.at - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      made.dispose();
      dismiss();
    };
  }, []);

  const pick = (poem) => {
    sheet.current.close();
    book.current.goTo(pageOf(poem));
  };

  // ── La hoja sigue al dedo; un toque termina de escribir o pasa la hoja ──
  const down = (event) => {
    if (!ready || !event.isPrimary || event.button > 0) return;
    const { x, y } = book.current.locate(event.clientX, event.clientY);
    touch.current = { x: event.clientX, y: event.clientY, time: event.timeStamp, from: x, high: y, held: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const drag = (event) => {
    const t = touch.current;
    if (!t || !event.isPrimary) return;
    const dx = event.clientX - t.x;
    if (!t.held) {
      if (t.scrolling || (Math.abs(event.clientY - t.y) > 9 && Math.abs(event.clientY - t.y) > Math.abs(dx))) {
        book.current.scroll(event.clientY - (t.scrolling ?? t.y));
        t.scrolling = event.clientY;
        return;
      }
      if (Math.abs(dx) < 9) return;
      t.forward = dx < 0;
      if (!book.current.grab(t.forward, t.high)) return;
      t.held = true;
      t.from = book.current.locate(event.clientX, event.clientY).x;
    }
    const { x } = book.current.locate(event.clientX, event.clientY);
    book.current.pull(t.forward ? t.from - x : x - t.from);
  };

  const up = (event) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const end = { x: event.clientX, y: event.clientY };
    const cancelled = event.type === 'pointercancel';
    if (t.held) {
      const speed = (t.forward ? t.x - end.x : end.x - t.x) / Math.max(event.timeStamp - t.time, 1);
      book.current.release(speed > 0.35, cancelled);
      return;
    }
    if (cancelled || !isTap(t, end)) return;
    const point = book.current.locate(end.x, end.y);
    const poem = book.current.pickAt(point);
    if (at < 0) book.current.goTo(0);
    else if (poem !== undefined) pick(poem);
    else if (book.current.finish()) return;
    else if (point.x > 0.72) book.current.goTo(at + 1);
    else if (point.x < 0.2) book.current.goTo(at - 1);
  };

  const closed = at < 0;
  let n = 0;

  return (
    <div ref={stage} className="poems" data-ready={ready || undefined}>
      <canvas
        ref={canvas}
        className="poems__book"
        aria-hidden="true"
        onPointerDown={down}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={up}
      />
      <h1 className="visually-hidden">Librito de poemas</h1>
      <p className="visually-hidden" aria-live="polite">
        {PAGES[at]?.say}
      </p>

      <div className="tools">
        <button type="button" className="tool" aria-label="Página anterior" disabled={closed} onClick={() => book.current.goTo(at - 1)}>
          ‹
        </button>
        <button type="button" className="tool tool--wide" disabled={!ready} onClick={() => (closed ? book.current.goTo(0) : sheet.current.showModal())}>
          {closed ? 'Ábreme' : '¿Cómo amaneciste?'}
        </button>
        <button
          type="button"
          className="tool"
          aria-label="Página siguiente"
          disabled={!ready || at === PAGES.length - 1}
          onClick={() => book.current.goTo(at + 1)}
        >
          ›
        </button>
      </div>

      <dialog
        ref={sheet}
        className="sheet"
        aria-label="Elegir un poema"
        onClick={(event) => event.target === sheet.current && sheet.current.close()}
      >
        <div className="sheet__body">
          <button type="button" className="sheet__close" onClick={() => sheet.current.close()}>
            Cerrar
          </button>
          {SECTIONS.map((section) => (
            <section key={section.name}>
              <h2>{section.name}</h2>
              {section.poems.map((poem) => {
                const k = n++;
                return (
                  <button key={poem.title} type="button" aria-current={k === PAGES[at]?.poem || undefined} onClick={() => pick(k)}>
                    {poem.title}
                    <small>{poem.about}</small>
                  </button>
                );
              })}
            </section>
          ))}
        </div>
      </dialog>
    </div>
  );
}
