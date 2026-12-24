import { useEffect, useRef } from 'react';
import { SONG } from '../content/song';

const { opening, failed, retry, close } = SONG.secret;

/** La pantallita que ofrece la canción completa, o volver al pedazo. */
export function SecretDialog({ open, copy, seal, onAccept, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    if (open) dialog.current.showModal();
    else dialog.current.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      className="secret"
      aria-labelledby="secret-title"
      onClose={onClose}
      // El velo es parte del <dialog>: un toque fuera de la tarjeta la cierra.
      onClick={(event) => event.target === dialog.current && onClose()}
    >
      <div className="secret__card">
        <h2 id="secret-title">{copy.title}</h2>
        <p role="status">{seal === 'failed' ? failed : copy.text}</p>
        <button type="button" className="secret__accept" disabled={seal === 'opening'} onClick={onAccept}>
          {{ opening, failed: retry }[seal] ?? copy.button}
        </button>
        <button type="button" className="secret__close" onClick={onClose}>
          {close}
        </button>
      </div>
    </dialog>
  );
}
