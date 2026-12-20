import { Inbox, Loader2 } from 'lucide-react';

export const Loader = ({ text = 'Loading...' }) => (
  <div className="loader">
    <Loader2 className="spin" size={22} /> <span>{text}</span>
  </div>
);

export const Empty = ({ icon: Icon = Inbox, title = 'Nothing here yet', text, children }) => (
  <div className="empty">
    <Icon size={36} />
    <h4>{title}</h4>
    {text && <p>{text}</p>}
    {children}
  </div>
);

export const ErrorBox = ({ text }) => (text ? <div className="alert alert-error">{text}</div> : null);

export const Stat = ({ icon: Icon, label, value, tone = 'navy', sub }) => (
  <div className="stat">
    <div className={`stat-icon tone-${tone}`}>{Icon && <Icon size={22} />}</div>
    <div>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  </div>
);

export const PageHead = ({ title, subtitle, children }) => (
  <div className="page-head">
    <div>
      <h2>{title}</h2>
      {subtitle && <p>{subtitle}</p>}
    </div>
    {children && <div className="page-head-actions">{children}</div>}
  </div>
);

export const Field = ({ label, error, hint, children, required }) => (
  <label className="field">
    {label && (
      <span className="label">
        {label} {required && <b className="req">*</b>}
      </span>
    )}
    {children}
    {hint && !error && <span className="hint">{hint}</span>}
    {error && <span className="error-text">{error}</span>}
  </label>
);

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="tabs">
    {tabs.map((t) => (
      <button key={t.value} type="button" className={`tab ${value === t.value ? 'active' : ''}`} onClick={() => onChange(t.value)}>
        {t.label}
        {t.count !== undefined && <span className="tab-count">{t.count}</span>}
      </button>
    ))}
  </div>
);
