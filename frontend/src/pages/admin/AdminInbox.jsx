import { Mail } from 'lucide-react';
import useFetch from '../../utils/useFetch';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';
import { dateTimeFmt } from '../../utils/format';

export default function AdminInbox() {
  const { data, loading, error } = useFetch('/admin/contact-messages');
  return (
    <>
      <PageHead title="Contact Inbox" subtitle="Messages sent through the website's Contact Us page." />
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data?.messages.length === 0 && <div className="card"><Empty icon={Mail} title="No messages yet" /></div>}
      <div className="stack">
        {data?.messages.map((m) => (
          <div className="card" key={m.id}>
            <div className="row-between"><b>{m.subject}</b><span className="muted small">{dateTimeFmt(m.created_at)}</span></div>
            <div className="muted small">{m.name} · <a href={`mailto:${m.email}`} style={{ color: 'var(--blue)' }}>{m.email}</a></div>
            <p style={{ marginTop: 8, marginBottom: 0 }}>{m.message}</p>
          </div>
        ))}
      </div>
    </>
  );
}
