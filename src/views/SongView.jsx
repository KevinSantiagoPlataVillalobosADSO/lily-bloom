import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { KineticLine } from '../components/KineticLine';
import { SecretDialog } from '../components/SecretDialog';
import { SlideButton } from '../components/SlideButton';
import { SongBackdrop } from '../components/SongBackdrop';
import { buildLines, buildScenes } from '../content/lyrics';
import { openSecret, readKey, storage } from '../content/secretSong';
import { SONG } from '../content/song';

const prepare = ({ audio, lyrics }) => {
  const lines = buildLines(lyrics, SONG.looks);
  return { audio, lines, scenes: buildScenes(lines), text: lines.map((line) => line.text).join('. ') };
};
const CLIP = prepare(SONG.clip);
const lengthOf = (track) => track.lines.at(-1).start + 5; // mientras llega la de verdad

// Lo que ya se descubrió sigue descubierto en la próxima visita.
const FOUND = 'cancion-completa';
const DARK = 3000; // ms en negro al acabar (cae en 2,6 s, en song.css)

/** La canción: letra que se mueve, fondos que la cuentan y la foto. */
export default function SongView() {
  const [track, setTrack] = useState(CLIP);
  const [full, setFull] = useState(null); // la canción completa, ya descifrada
  // null (sin clave) | sealed | opening | open | failed
  const [seal, setSeal] = useState(() => {
    if (!readKey()) return null;
    return storage((s) => s.getItem(FOUND)) ? 'opening' : 'sealed';
  });
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(() => lengthOf(CLIP));
  const [status, setStatus] = useState('idle'); // idle | loading | playing | paused | ended | error
  const [started, setStarted] = useState(false);
  const [heard, setHeard] = useState(false); // ya la oyó hasta el final
  const [asking, setAsking] = useState(false); // la pantallita del secreto
  const audio = useRef(null);
  const found = useRef(seal === 'opening'); // ya la había descubierto: empieza con ella

  const playing = status === 'playing' || status === 'loading';
  const ended = status === 'ended';
  const { lines } = track;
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

  const unseal = useCallback(
    () =>
      openSecret().then(
        (song) => {
          const next = prepare(song);
          setFull(next);
          setSeal('open');
          if (!found.current) return;
          setTrack(next);
          setDuration(lengthOf(next));
        },
        () => {
          found.current = false; // se empieza con el pedazo, sin hacer esperar
          setSeal(readKey() ? 'failed' : null);
        },
      ),
    [],
  );
  useEffect(() => {
    if (found.current) unseal();
  }, [unseal]);
  // Con todo en negro se vuelve a la pantalla del principio, y el negro se levanta.
  useEffect(() => {
    if (!ended || asking) return undefined;
    const timer = setTimeout(() => {
      audio.current.currentTime = 0;
      setTime(0);
      setStatus('idle');
      setStarted(false);
    }, DARK);
    return () => clearTimeout(timer);
  }, [ended, asking]);

  const retry = () => {
    setSeal('opening');
    unseal();
  };

  const play = () => {
    setStarted(true);
    found.current = false;
    if (seal === 'sealed') retry(); // se va abriendo mientras suena el pedazo
    setStatus('loading');
    if (audio.current.error) audio.current.load();
    // Salir o pausar mientras carga también rechaza la promesa: no es un fallo.
    audio.current.play().catch((error) => error.name !== 'AbortError' && setStatus('error'));
  };

  const seek = (event) => {
    const next = Number(event.target.value);
    audio.current.currentTime = next;
    setTime(next);
  };

  const swap = () => {
    const next = track === full ? CLIP : full;
    storage((s) => (next === full ? s.setItem(FOUND, '1') : s.removeItem(FOUND)));
    // iOS solo deja sonar dentro del toque: el cambio tiene que estar hecho ya.
    flushSync(() => {
      setAsking(false);
      setTrack(next);
      setTime(0);
      setDuration(lengthOf(next));
    });
    play();
  };

  const label = { loading: 'Pausar', playing: 'Pausar', ended: 'Pausar', error: 'Reintentar' }[status] ?? 'Seguir';

  return (
    <div className="song" data-started={started || undefined} data-paused={status === 'paused' || undefined}>
      <SongBackdrop runs={track.scenes} clock={clock} />
      <h1 className="visually-hidden">{SONG.title}</h1>
      <audio
        ref={audio}
        src={track.audio}
        preload="auto"
        onLoadedMetadata={(event) => setDuration(event.target.duration)}
        onPlaying={() => setStatus('playing')}
        onWaiting={() => setStatus('loading')}
        onPause={(event) => !event.target.ended && setStatus((now) => (now === 'error' ? now : 'paused'))}
        onEnded={() => {
          setStatus('ended');
          setHeard(true);
        }}
        onError={() => playing && setStatus('error')}
      />

      {(started || heard) && <div className="song__curtain" data-down={ended || undefined} />}
      {!started && (
        <button type="button" className="song__start" data-again={heard || undefined} disabled={seal === 'opening'} onClick={play}>
          {seal === 'opening' ? SONG.secret.opening : SONG.button}
        </button>
      )}

      {started && (
        <>
          <p className="visually-hidden">{track.text}</p>
          <div key={`${track.audio} ${index}`} className="song__show" data-photo={line.look.photo} inert={ended}>
            {line.look.photo && (
              <figure className="print">
                <div className="print__window">
                  <img src={SONG.photo} alt={SONG.photoAlt} draggable="false" />
                </div>
              </figure>
            )}
            <KineticLine line={line} time={time} />
          </div>
          <div className="song__controls" inert={ended}>
            <SlideButton
              label={label}
              playing={playing}
              hint={heard && !ended && track === CLIP}
              onPress={() => (playing ? audio.current.pause() : play())}
              onSecret={seal && (() => setAsking(true))}
            />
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
          <SecretDialog
            open={asking}
            copy={track === full ? SONG.secret.unlocked : SONG.secret.locked}
            seal={seal}
            onAccept={seal === 'failed' ? retry : swap}
            onClose={() => setAsking(false)}
          />
        </>
      )}
    </div>
  );
}
