export default function ProgressBar({ value = 0, size = 'md', showLabel = true }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  const tone = v >= 100 ? 'done' : v >= 50 ? 'mid' : 'low';
  return (
    <div className={`progress-wrap progress-${size}`}>
      <div className="progress" role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
        <div className={`progress-bar ${tone}`} style={{ width: `${v}%` }} />
      </div>
      {showLabel && <span className="progress-label">{v}%</span>}
    </div>
  );
}
