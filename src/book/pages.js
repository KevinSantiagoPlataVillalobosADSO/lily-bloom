import { BOOK_DOODLES, FLOURISH } from '../content/doodles';
import { BOOK, SECTIONS } from '../content/poems';

/** Todos los poemas en una sola lista, para numerarlos y saltar a ellos. */
export const POEMS = SECTIONS.flatMap((section) => section.poems);

const PARTS = ['primera parte', 'segunda parte', 'tercera parte'];

/** Un texto con estrofas, convertido en renglones y espacios. */
const lines = (text, kind) =>
  text.split('\n').map((line) => (line ? { kind, text: line } : { gap: kind === 'big' ? 0.055 : 0.042 }));

const contents = () => {
  let n = 0;
  return SECTIONS.flatMap((section) => [
    { kind: 'about', text: section.name },
    { gap: 0.012 },
    ...section.poems.map((poem) => ({ kind: 'row', text: poem.title, number: String(n + 1), pick: n++ })),
    { gap: 0.035 },
  ]);
};

/**
 * Lo que va escrito en la cara derecha de cada hoja, en orden. `say` es el
 * mismo contenido como texto corriente, para lectores de pantalla.
 */
export function buildPages() {
  const pages = [
    {
      align: 'center',
      blocks: [...lines(BOOK.dedication, 'line'), { gap: 0.05 }, { doodle: FLOURISH, size: 0.3 }, { gap: 0.02 }, { kind: 'title', text: BOOK.signature }],
      say: `${BOOK.dedication} ${BOOK.signature}`,
    },
    { blocks: [{ kind: 'title', text: 'Índice' }, { gap: 0.03 }, ...contents()], say: 'Índice' },
  ];
  let k = 0;
  SECTIONS.forEach((section, i) => {
    pages.push({
      align: 'center',
      blocks: [
        { kind: 'about', text: PARTS[i] },
        { gap: 0.02 },
        { kind: 'title', text: section.name },
        { doodle: FLOURISH, size: 0.34 },
        { gap: 0.03 },
        ...lines(section.note, 'line'),
      ],
      say: `${section.name}. ${section.note}`,
    });
    for (const poem of section.poems) {
      pages.push({
        poem: k++,
        blocks: [
          { kind: 'title', text: poem.title },
          { kind: 'about', text: poem.about },
          { gap: 0.045 },
          ...lines(poem.text, 'line'),
          { gap: 0.012 },
          { doodle: BOOK_DOODLES[poem.title] ?? FLOURISH, size: 0.3 },
        ],
        say: `${poem.title}. ${poem.text}`,
      });
    }
  });
  pages.push({
    align: 'center',
    blocks: [...lines(BOOK.closing, 'big'), { gap: 0.05 }, { doodle: FLOURISH, size: 0.34 }],
    say: BOOK.closing,
  });
  return pages;
}
