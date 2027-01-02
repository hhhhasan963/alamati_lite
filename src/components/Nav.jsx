import Icon from './Icon.jsx';

export const TABS = [
  { id: 'home', label: 'الرئيسية', icon: 'home' },
  { id: 'schedule', label: 'برنامجي', icon: 'calendar' },
  { id: 'grades', label: 'علاماتي', icon: 'chart' },
  { id: 'profile', label: 'ملفي', icon: 'user' },
  { id: 'settings', label: 'الإعدادات', icon: 'gear' },
];

// شريط التنقل السفلي (جوال وتابلت)
export function TabBar({ tab, onTab, examDays, newMark }) {
  return (
    <nav className="tabbar" aria-label="التنقل الرئيسي">
      {TABS.map((t) => (
        <button key={t.id} className={`t-${t.id}${tab === t.id ? ' on' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => {
            if (t.id === 'grades') navigator.vibrate?.(15);
            onTab(t.id);
          }}>
          {t.id === 'schedule' && examDays != null && <b className="t-badge" aria-label={`باقي ${examDays} يوم`}>{examDays}</b>}
          {t.id === 'grades' && newMark && <i className="t-dot" role="img" aria-label="علامة جديدة" />}
          {t.id === 'grades' ? <span className="t-ico"><Icon name={t.icon} size={28} /></span> : <Icon name={t.icon} size={24} />}
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

// قائمة التنقل في اللوحة الجانبية (شاشات كبيرة)
export function SideNav({ tab, onTab }) {
  return (
    <nav className="sidenav" aria-label="التنقل الرئيسي">
      {TABS.map((t) => (
        <button key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => onTab(t.id)}>
          <Icon name={t.icon} size={20} />
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
