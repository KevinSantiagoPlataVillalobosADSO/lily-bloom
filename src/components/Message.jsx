import { MESSAGE } from '../animation/typewriter';

/**
 * El mensaje a medio escribir. El texto completo ocupa su sitio desde el
 * principio (lo pendiente es invisible), así que nada se desplaza al teclear.
 */
export function Message({ count, done }) {
  let start = 0;

  return (
    <div className="message">
      <p className="visually-hidden">{MESSAGE.join(' ')}</p>
      <div aria-hidden="true">
        {MESSAGE.map((line, i) => {
          const typed = Math.max(0, Math.min(line.length, count - start));
          const isCurrent = count >= start && (count < start + line.length || i === MESSAGE.length - 1);
          start += line.length;
          return (
            <p key={line} className={i === 0 ? 'message__line message__line--greeting' : 'message__line'}>
              {line.slice(0, typed)}
              {isCurrent && <span className="message__caret" data-resting={done || undefined} />}
              <span className="message__pending">{line.slice(typed)}</span>
            </p>
          );
        })}
      </div>
    </div>
  );
}
