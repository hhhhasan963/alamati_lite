import logo from '../assets/logo.png';

// دائرة السحب للتحديث: الشعار داخل حلقة تكبر مع السحب، وتدور أثناء التحديث
export default function PullIndicator({ pull, refreshing }) {
  if (!pull && !refreshing) return null;
  const y = refreshing ? 14 : Math.max(0, pull - 26);
  const arc = refreshing ? 60 : Math.min(125, pull * 1.5);
  return (
    <div
      className={'ptr' + (refreshing ? ' spin' : '')}
      style={{ transform: `translateY(${y}px) scale(${0.8 + Math.min(0.2, pull / 240)})`, opacity: refreshing ? 1 : Math.min(1, pull / 40) }}
      aria-hidden="true"
    >
      <svg className="ptr-ring" viewBox="0 0 46 46">
        <circle cx="23" cy="23" r="20" fill="none" stroke="var(--line2)" strokeWidth="3" />
        <circle cx="23" cy="23" r="20" fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray={`${arc} 126`} transform="rotate(-90 23 23)" />
      </svg>
      <img className="ptr-logo" src={logo} alt="" draggable="false" />
    </div>
  );
}
