import { useEffect, useState } from 'react';
import Hero, { HeroText } from '../components/Hero.jsx';
import { loadInbox, read, remove, useInbox } from '../lib/inbox.js';
import { TYPES, typeName } from '../lib/notifTypes.js';
import { isSubscriptionNotice, openPushUrl } from '../lib/pushData.js';

const when = (at) => {
  const d = new Date(at);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('ar-u-nu-latn', { day: 'numeric', month: 'long' });
};

export default function Inbox({ active, onBack, onSettings, onOpenGrades, onOpenSubscription, onOpenSchedule }) {
  const { items, unread, failed } = useInbox();
  const [filter, setFilter] = useState('all');
  const [confirm, setConfirm] = useState(null);
  useEffect(() => {
    if (active) loadInbox();
  }, [active]);
  const list = items.filter((x) => filter === 'all' || x.type === filter);
  return (
    <main className="screen">
      <Hero onBack={onBack} title="الإشعارات" active={active} sig={'inbox' + unread}>
        <HeroText title="الإشعارات" sub={unread ? `غير المقروء: ${unread}` : 'لا جديد'} />
      </Hero>
      <div className="nbx-row">
        <button className="ghost" onClick={onSettings}>التحكم بالإشعارات</button>
        <button className="ghost" disabled={!unread} onClick={() => read(null)}>تعليم الكل كمقروء</button>
      </div>
      <div className="nbx-chips">
        {[{ id: 'all', name: 'الكل' }, ...TYPES.filter((t) => items.some((x) => x.type === t.id))].map((t) => (
          <button key={t.id} aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}>{t.name}</button>
        ))}
      </div>
      {failed && <p className="nbx-note">تعذّر التحديث. المعروض آخر نسخة محفوظة.</p>}
      {!list.length && <p className="nbx-note">لا توجد إشعارات.</p>}
      {list.map((x) => (
        <article
          key={x.id}
          className={'nbx-card' + (x.read ? '' : ' unread')}
          onClick={(e) => {
            if (e.target.closest('button') || !isSubscriptionNotice(x, x.title)) return;
            read(x.id);
            onOpenSubscription();
          }}
        >
          <small>{typeName(x.type)} · {when(x.at)} · {x.read ? 'مقروء' : 'جديد'}</small>
          <h3>{x.title}</h3>
          <p>{x.body}</p>
          <div className="nbx-row">
            {x.page === 'schedule' && onOpenSchedule && <button className="ghost" onClick={() => { read(x.id); onOpenSchedule(); }}>برنامج امتحانك</button>}
            {x.type === 'marks' && <button className="ghost" onClick={() => { read(x.id); onOpenGrades(); }}>علاماتي</button>}
            {x.url?.startsWith('https://') && <button className="ghost" onClick={() => { read(x.id); openPushUrl(x.url); }}>فتح الرابط</button>}
            {!x.read && <button className="ghost" onClick={() => read(x.id)}>مقروء</button>}
            <button className="ghost" onClick={() => (confirm === x.id ? remove(x.id) : setConfirm(x.id))}>{confirm === x.id ? 'تأكيد الحذف' : 'حذف'}</button>
          </div>
        </article>
      ))}
    </main>
  );
}
