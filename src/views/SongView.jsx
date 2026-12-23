import { useCallback, useEffect, useRef, useState } from 'react';
import { KineticLine } from '../components/KineticLine';
import { SongBackdrop } from '../components/SongBackdrop';
import { buildLines, buildScenes } from '../content/lyrics';
import { SONG } from '../content/song';

const lines = buildLines(SONG.lyrics, SONG.looks);
const scenes = buildScenes(lines);
const fullText = lines.map((line) => line.text).join('. ');

/** La canción: letra que se mueve, fondos que la cuentan y la foto. */
export default function SongView() {
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(lines.at(-1).start + 5);
  const [status, setStatus] = useState('idle'); // idle | loading | playing | paused | ended | error
  const [started, setStarted] = useState(false);
  const audio = useRef(null);

  const playing = status === 'playing' || status === 'loading';
  const index = Math.max(0, lines.findLastIndex((line) => line.start <= time));
  const line = lines[index];

  // El reloj es el propio audio: si se atasca o se adelanta, la letra también.
  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    const tick = () => {
      const now = audio.current.currentTime;
      setTime((before) => (Math.abs(now - before) < 0.03 ? before : now));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  const clock = useCallback(() => (started && audio.current ? audio.current.currentTime : null), [started]);

  // Un <audio> fuera de la página sigue sonando: hay que callarlo al salir.
  useEffect(() => {
    const el = audio.current;
    new Image().src = SONG.photo; // lista para cuando le toque aparecer
    return () => el.pause();
  }, []);

  const play = () => {
    setStarted(true);
    setStatus('loading');
    if (audio.current.error) audio.current.load();
    // Salir o pausar mientras carga también rechaza la promesa: no es un fallo.
    audio.current.play().catch((error) => error.name !== 'AbortError' && setStatus('error'));
  };

  const seek = (event) => {
    const next = Number(event.target.value);
    audio.current.currentTime = next;
    setTime(next);
    if (status === 'ended') setStatus('paused');
  };

  const label = { loading: 'Pausar', playing: 'Pausar', ended: 'Otra vez', error: 'Reintentar' }[status] ?? 'Seguir';

  return (
    <div className="song" data-started={started || undefined} data-paused={status === 'paused' || undefined}>
      <SongBackdrop runs={scenes} clock={clock} />
      <h1 className="visually-hidden">{SONG.title}</h1>
      <audio
        ref={audio}
        src={SONG.audio}
        preload="auto"
        onLoadedMetadata={(event) => setDuration(event.target.duration)}
        onPlaying={() => setStatus('playing')}
        onWaiting={() => setStatus('loading')}
        onPause={(event) => !event.target.ended && setStatus((now) => (now === 'error' ? now : 'paused'))}
        onEnded={() => setStatus('ended')}
        onError={() => playing && setStatus('error')}
      />

      {!started && (
        <button type="button" className="song__start" onClick={play}>
          {SONG.button}
        </button>
      )}

      {started && (
        <>
          <p className="visually-hidden">{fullText}</p>
          <div key={index} className="song__show" data-photo={line.look.photo}>
            {line.look.photo && (
              <figure className="print">
                <div className="print__window">
                  <img src={SONG.photo} alt={SONG.photoAlt} draggable="false" />
                </div>
              </figure>
            )}
            <KineticLine line={line} time={time} />
          </div>
          <div className="song__controls">
            <button type="button" className="tool song__play" onClick={() => (playing ? audio.current.pause() : play())}>
              {label}
            </button>
            <input
              type="range"
              min="0"
              max={duration}
              step="0.1"
              value={time}
              aria-label="Posición en la canción"
              aria-valuetext={`${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`}
              style={{ '--done': `${(100 * time) / duration}%` }}
              onChange={seek}
            />
          </div>
          {status === 'error' && (
            <p className="song__error" role="alert">
              No se pudo cargar la canción. Revisa la conexión.
            </p>
          )}
        </>
      )}
    </div>
  );
}
