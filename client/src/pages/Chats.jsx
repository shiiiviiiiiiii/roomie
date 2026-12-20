import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { timeAgo } from '../lib/format';
import { useTitle } from '../lib/useTitle';
import { useAuth } from '../context/AuthContext';
import ChatThread from '../components/ChatThread';
import { Avatar, EmptyState, Loading } from '../components/ui';

// /chats and /chats/:id share this page: list on the left, thread on the
// right. On small screens only one of the two is shown.
export default function Chats() {
  const { id } = useParams();
  const [convs, setConvs] = useState(null);
  const { user } = useAuth();
  useTitle('Chats');

  const load = useCallback(() => {
    api('/api/conversations').then((d) => setConvs(d.conversations)).catch(() => setConvs((xs) => xs || []));
  }, []);
  useEffect(() => { load(); }, [load]);

  if (convs && convs.length === 0 && !id) {
    return (
      <div className="container page">
        <h1>Chats</h1>
        <EmptyState title="No chats yet" bhk="2BHK" action={<Link to="/search" className="btn">Browse rooms</Link>}>
          Open a listing and choose “Chat with owner” to start one.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className={`chat ${id ? 'has-thread' : ''}`}>
      <div className="chat-list">
        <h1>Chats</h1>
        {!convs && <Loading />}
        {convs && convs.map((c) => {
          const other = c.user_a.id === user.id ? c.user_b : c.user_a;
          return (
            <Link key={c.id} to={`/chats/${c.id}`} className={`chat-item ${c.id === id ? 'active' : ''}`} aria-current={c.id === id ? 'page' : undefined}>
              <Avatar name={other.name} src={other.avatar_url} />
              <div>
                <div className="chat-item-top">
                  <strong>{other.name || 'Roomie user'}</strong>
                  {c.last_message && <time>{timeAgo(c.last_message.created_at)}</time>}
                </div>
                <p className="about">{c.listing_title || 'Deleted listing'}</p>
                <p>{c.last_message ? c.last_message.body : 'No messages yet'}</p>
              </div>
            </Link>
          );
        })}
      </div>
      <div className="chat-main">
        {id
          ? <ChatThread key={id} id={id} onSent={load} />
          : <div className="chat-placeholder"><EmptyState title="Choose a conversation" bhk="2BHK">Your messages with owners and flatmates open here.</EmptyState></div>}
      </div>
    </div>
  );
}
