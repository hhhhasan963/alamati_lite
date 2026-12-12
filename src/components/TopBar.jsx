import Icon from './Icon.jsx';

// شريط علوي: زر رجوع اختياري (سهم نحو اليمين في واجهة RTL) + عنوان + أزرار إجراءات
export default function TopBar({ title, onBack, children }) {
  return (
    <header className="topbar">
      {onBack && (
        <button className="back" onClick={onBack} aria-label="رجوع">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      )}
      <h2>{title}</h2>
      {children && <div className="topbar-actions">{children}</div>}
    </header>
  );
}

export function IconButton({ icon, label, onClick, disabled, spin }) {
  return (
    <button className={'iconbtn' + (spin ? ' spin' : '')} onClick={onClick} disabled={disabled} aria-label={label} title={label}>
      <Icon name={icon} size={21} />
    </button>
  );
}
