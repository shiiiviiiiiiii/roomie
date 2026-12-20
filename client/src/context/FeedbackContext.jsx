import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconAlert, IconBell, IconCheck, IconClose } from '../components/Icons';

// App-wide toasts and confirmation dialogs (instead of alert() / confirm()).
const FeedbackCtx = createContext(null);
export const useFeedback = () => useContext(FeedbackCtx);

function ConfirmDialog({ title, body, confirmLabel, danger, onClose }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return (
    <dialog
      ref={ref}
      className="dialog dialog-sm"
      aria-labelledby="confirm-title"
      onCancel={(e) => { e.preventDefault(); onClose(false); }}
      onClick={(e) => { if (e.target === ref.current) onClose(false); }}
    >
      <div className="dialog-body">
        <h2 id="confirm-title">{title}</h2>
        {body && <p className="muted">{body}</p>}
        <div className="dialog-actions">
          <button className="btn btn-outline" onClick={() => onClose(false)} autoFocus>Cancel</button>
          <button className={`btn ${danger ? 'btn-danger' : ''}`} onClick={() => onClose(true)}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  );
}

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((ts) => ts.filter((t) => t.id !== id)), []);
  const push = useCallback((t, ms) => {
    const id = ++nextId.current;
    setToasts((ts) => [...ts.slice(-2), { ...t, id }]);
    setTimeout(() => dismiss(id), ms);
  }, [dismiss]);
  const toast = useCallback((message, kind = 'ok') => push({ message, kind }, kind === 'error' ? 6000 : 3500), [push]);
  // Pops up an incoming alert ({ title, body, link }).
  const notify = useCallback(({ title, body, link }) => push({ message: title, body, link: link || '/notifications', kind: 'incoming' }, 8000), [push]);

  // Resolves to true / false once the user answers.
  const confirm = useCallback((options) => new Promise((resolve) => {
    setDialog({ ...options, resolve });
  }), []);

  const [value] = useState({ toast, notify, confirm });

  return (
    <FeedbackCtx.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.kind === 'error' ? <IconAlert /> : t.link ? <IconBell /> : <IconCheck />}
            {t.link
              ? <Link to={t.link} onClick={() => dismiss(t.id)}><strong>{t.message}</strong>{t.body && <span>{t.body}</span>}</Link>
              : <span>{t.message}</span>}
            {t.link && <button type="button" className="icon-btn" aria-label="Dismiss" onClick={() => dismiss(t.id)}><IconClose size={17} /></button>}
          </div>
        ))}
      </div>
      {dialog && (
        <ConfirmDialog
          title={dialog.title}
          body={dialog.body}
          confirmLabel={dialog.confirmLabel || 'Confirm'}
          danger={dialog.danger}
          onClose={(answer) => { dialog.resolve(answer); setDialog(null); }}
        />
      )}
    </FeedbackCtx.Provider>
  );
}
