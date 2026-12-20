import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';
import { poll } from '../lib/poll';
import { useAuth } from '../context/AuthContext';
import { useFeedback } from '../context/FeedbackContext';
import { IconBack, IconSend } from './Icons';
import { Avatar, EmptyState, Loading } from './ui';

export default function ChatThread({ id, onSent }) {
  const [conv, setConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [about, setAbout] = useState({});
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const { toast } = useFeedback();
  const listRef = useRef(null);
  const loaded = useRef(false);

  useEffect(() => {
    const load = () => api(`/api/conversations/${id}/messages`, { noCache: true }).then((d) => {
      loaded.current = true;
      setError(''); setConv(d.conversation); setMessages(d.messages);
    }).catch((e) => { if (!loaded.current) setError(e.message); }); // a failed poll keeps the open thread
    load();
    return poll(load, 8000); // light polling for new messages
  }, [id]);

  const other = conv && (conv.user_a.id === user.id ? conv.user_b : conv.user_a);
  const otherId = other && other.id;
  useEffect(() => {
    if (otherId) api(`/api/users/${otherId}`).then((d) => setAbout(d.user)).catch(() => {});
  }, [otherId]);

  // Jump to the newest message when one arrives, not on every poll.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages.length, about]);

  const send = async (e) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setDraft(''); setSending(true);
    try {
      const { message } = await api(`/api/conversations/${id}/messages`, { method: 'POST', body: { body } });
      setMessages((ms) => (ms.some((m) => m.id === message.id) ? ms : [...ms, message]));
      onSent();
    } catch (err) { setDraft((d) => d || body); toast(err.message, 'error'); }
    finally { setSending(false); }
  };

  if (error) return <EmptyState title="Chat not found" action={<Link to="/chats" className="btn">Back to chats</Link>}>{error}</EmptyState>;
  if (!conv) return <Loading />;

  const name = other.name || 'Roomie user';
  return (
    <>
      <div className="chat-head">
        <Link to="/chats" className="icon-btn chat-back" aria-label="Back to chats"><IconBack /></Link>
        <Avatar name={name} src={other.avatar_url} />
        <div>
          <h2>{name}</h2>
          <Link to={`/listing/${conv.listing_id}`}>{conv.listing_title || 'Deleted listing'}</Link>
        </div>
      </div>
      <div className="chat-messages" ref={listRef} role="log" aria-label="Messages" tabIndex={0}>
        <div className="chat-intro">
          <Avatar name={name} src={other.avatar_url} size="lg" />
          <h3>{name}</h3>
          {about.occupation && <p>{about.occupation}</p>}
          {about.bio && <p className="bio">{about.bio}</p>}
          <Link to={`/u/${other.id}`} className="text-link">View profile</Link>
          <p className="muted">Keep the conversation here until you have met, and never pay before a visit.</p>
        </div>
        {messages.length === 0 && <p className="chat-start">Say hello. Where do you work, and when would you like to move in?</p>}
        {messages.map((m, i) => {
          const side = m.sender_id === user.id ? 'mine' : 'theirs';
          const after = messages[i + 1];
          const last = !after || after.sender_id !== m.sender_id;
          return [
            <div key={m.id} className={`msg ${side} ${last ? 'last' : ''}`}>{m.body}</div>,
            last && <time key={`${m.id}-t`} className={`msg-time ${side}`}>{timeAgo(m.created_at)}</time>,
          ];
        })}
      </div>
      <form className="chat-input" onSubmit={send}>
        <input className="input" aria-label="Message" placeholder="Write a message" maxLength={2000} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn" type="submit" disabled={!draft.trim() || sending}><IconSend /> Send</button>
      </form>
    </>
  );
}
