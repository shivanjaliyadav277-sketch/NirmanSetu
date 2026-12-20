import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, MessageSquare, Send } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Empty, Loader, PageHead } from '../../components/UI';
import { ROLE_LABEL, dateTimeFmt } from '../../utils/format';

export default function Messages() {
  const { user } = useAuth();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const convs = useFetch('/messages/conversations');
  const [active, setActive] = useState(params.get('to') ? Number(params.get('to')) : null);
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bodyRef = useRef(null);

  const loadThread = useCallback(
    async (id, silent) => {
      try {
        const { data } = await api.get(`/messages/${id}`);
        setThread(data);
      } catch (e) {
        if (!silent) {
          toast.error(errMsg(e));
          setActive(null);
        }
      }
    },
    [toast]
  );

  useEffect(() => {
    if (!active) return undefined;
    setThread(null);
    loadThread(active);
    const t = setInterval(() => loadThread(active, true), 8000);
    return () => clearInterval(t);
  }, [active, loadThread]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [thread?.messages.length]);

  const open = (id) => {
    setActive(id);
    if (params.get('to')) setParams({}, { replace: true });
  };

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      await api.post('/messages', { receiver_id: active, content: text.trim() });
      setText('');
      await loadThread(active, true);
      convs.reload();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setSending(false);
    }
  };

  const list = convs.data?.conversations || [];

  return (
    <>
      <PageHead title="Messages" subtitle="Chat with clients, contractors and other professionals." />
      <div className={`chat ${active ? 'has-active' : ''}`}>
        <div className="chat-list">
          {convs.loading && !convs.data && <Loader />}
          {convs.data && list.length === 0 && <Empty icon={MessageSquare} title="No conversations" text="Use “Message” on a professional's card or proposal to start one." />}
          {list.map((c) => (
            <div key={c.user_id} className={`chat-item ${active === c.user_id ? 'active' : ''}`} onClick={() => open(c.user_id)}>
              <span className="avatar">{c.name.charAt(0).toUpperCase()}</span>
              <div className="meta"><b>{c.name}</b><small>{c.last_message}</small></div>
              {c.unread > 0 && <span className="count">{c.unread}</span>}
            </div>
          ))}
        </div>
        <div className="chat-pane">
          {!active && <Empty icon={MessageSquare} title="Select a conversation" />}
          {active && !thread && <Loader />}
          {active && thread && (
            <>
              <div className="chat-head">
                <button className="icon-btn chat-back" onClick={() => setActive(null)} aria-label="Back"><ArrowLeft size={20} /></button>
                <span className="avatar">{thread.user.name.charAt(0).toUpperCase()}</span>
                <div><b>{thread.user.name}</b><div className="muted small">{ROLE_LABEL[thread.user.role]}</div></div>
              </div>
              <div className="chat-body" ref={bodyRef}>
                {thread.messages.length === 0 && <p className="muted center">No messages yet. Say hello!</p>}
                {thread.messages.map((m) => (
                  <div key={m.id} className={`bubble ${m.sender_id === user.id ? 'me' : 'them'}`}>
                    {m.content}
                    <small>{dateTimeFmt(m.created_at)}</small>
                  </div>
                ))}
              </div>
              <form className="chat-form" onSubmit={send}>
                <input className="input" placeholder="Type a message..." value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
                <button className="btn btn-primary" disabled={sending || !text.trim()}><Send size={16} /> Send</button>
              </form>
            </>
          )}
        </div>
      </div>
    </>
  );
}
