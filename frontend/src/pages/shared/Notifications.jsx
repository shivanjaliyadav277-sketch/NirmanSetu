import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api, { errMsg } from '../../api/client';
import useFetch from '../../utils/useFetch';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Empty, ErrorBox, Loader, PageHead } from '../../components/UI';
import { dateTimeFmt } from '../../utils/format';

export default function Notifications() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch('/notifications');

  // Where should a notification take the user? (page names exist for every role)
  const target = (n) => {
    const r = user.role;
    const map = {
      proposal: r === 'client' ? 'projects' : 'proposals',
      progress: 'projects',
      inspection: 'projects',
      project: 'projects',
      message: 'messages',
      complaint: r === 'admin' ? 'complaints' : 'notifications',
      verification: r === 'admin' ? 'users' : 'profile',
    };
    return `/${r}/${map[n.type] || 'notifications'}`;
  };

  const open = async (n) => {
    try {
      if (!n.is_read) await api.patch(`/notifications/${n.id}/read`);
    } catch (e) { /* ignore */ }
    navigate(target(n));
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      toast.success('All notifications marked as read');
      reload();
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <>
      <PageHead title="Notifications" subtitle="Updates about your projects, proposals and messages.">
        {data?.unread > 0 && <button className="btn btn-outline btn-sm" onClick={markAll}><CheckCheck size={16} /> Mark all as read</button>}
      </PageHead>
      <ErrorBox text={error} />
      {loading && !data && <Loader />}
      {data && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {data.notifications.length === 0 && <Empty icon={Bell} title="You're all caught up" text="New notifications will appear here." />}
          {data.notifications.map((n) => (
            <div key={n.id} className={`notif ${n.is_read ? 'read' : 'unread'}`} onClick={() => open(n)}>
              <span className="notif-dot" />
              <div style={{ flex: 1 }}>
                <b>{n.title}</b>
                <p>{n.message}</p>
              </div>
              <span className="muted small">{dateTimeFmt(n.created_at)}</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
