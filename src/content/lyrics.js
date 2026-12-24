const ROW = 17; // letras por renglón pequeño
const PACE = 0.07; // s por letra, si el verso no va más rápido
const PLAIN = { move: 'rise', scene: 'waves' };

const bare = (text) => text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '');

/** Lee un LRC: `[mm:ss.cc]texto`, un verso por línea. */
function parse(lrc) {
  return lrc
    .split(/\r?\n/)
    .map((row) => row.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)$/))
    .filter(Boolean)
    .map(([, min, sec, text]) => ({ start: min * 60 + Number(sec), text: text.trim() }))
    .filter((line) => line.text)
    .sort((a, b) => a.start - b.start);
}

/** Renglones de un verso: lo enorme va solo y el resto se reparte parejo. */
function buildRows(text, big) {
  const words = text.split(/\s+/);
  const target = big ? bare(big).split(' ') : [];
  const from = words.findIndex((_, i) => target.length && target.every((word, k) => bare(words[i + k] ?? '') === word));
  const small = (list) => {
    if (!list.length) return [];
    const length = list.join(' ').length;
    const fair = length / Math.ceil(length / ROW);
    const rows = [list[0]];
    for (const word of list.slice(1)) {
      const joined = `${rows.at(-1)} ${word}`;
      if (joined.length <= ROW + 2 && Math.abs(joined.length - fair) <= Math.abs(rows.at(-1).length - fair)) rows[rows.length - 1] = joined;
      else rows.push(word);
    }
    return rows.map((row) => ({ text: row, big: false }));
  };
  if (from < 0) return small(words);
  const to = from + target.length;
  return [...small(words.slice(0, from)), { text: words.slice(from, to).join(' '), big: true }, ...small(words.slice(to))];
}

/** Versos listos para dibujar, con el instante de cada letra y su aspecto. */
export function buildLines(lrc, looks) {
  const lines = parse(lrc);
  const times = new Map(); // cuántas veces ha salido ya cada aspecto
  return lines.map((line, i) => {
    const gap = (lines[i + 1]?.start ?? line.start + 5) - line.start;
    const pace = Math.min(PACE, (gap * 0.75) / line.text.length);
    const { takes, ...found } = looks.find((l) => bare(line.text).includes(bare(l.match))) ?? {};
    const turn = times.get(found.match) ?? 0;
    times.set(found.match, turn + 1);
    const look = { ...PLAIN, ...found, ...takes?.[turn % takes.length] };
    let at = line.start;
    const rows = buildRows(line.text, look.big).map((row) => {
      const timed = { ...row, start: at };
      at += (row.text.length + 1) * pace;
      return timed;
    });
    return { ...line, pace, look, rows };
  });
}

/** Tramos de fondo: versos seguidos con la misma escena forman uno solo. */
export function buildScenes(lines) {
  const runs = [];
  lines.forEach((line, i) => {
    const end = lines[i + 1]?.start ?? line.start + 5;
    if (runs.at(-1)?.scene === line.look.scene) runs.at(-1).end = end;
    else runs.push({ scene: line.look.scene, start: i ? line.start : 0, end });
  });
  return runs;
}
