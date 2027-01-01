import { useEffect } from 'react';
import Hero, { HeroText } from '../components/Hero.jsx';
import { refreshSub, useSub } from '../lib/sub.js';
import { friendsOf } from '../lib/friends.js';
import { copyText } from '../lib/clipboard.js';

const days = (n) => (n <= 0 ? 'اليوم' : n === 1 ? 'غداً' : n === 2 ? 'بعد يومين' : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يوماً`);
const until = (at) => Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5);

export default function Subscription({ active, account, onBack, onLinkEmail, onToast }) {
  const s = useSub();
  const guest = account.anonymous;
  useEffect(() => {
    if (active) refreshSub();
  }, [active]);
  const on = s.status === 'active';
  const title = guest ? 'لا يوجد اشتراك' : on ? 'اشتراكك فعّال' : s.status === 'expired' ? 'انتهى اشتراكك' : s.status === 'revoked' ? 'أُلغي اشتراكك' : 'لا يوجد اشتراك';
  const copy = async () => onToast((await copyText(account.email)) ? 'تم نسخ البريد' : 'تعذّر النسخ');
  return (
    <main className="screen">
      <Hero onBack={onBack} title="الاشتراك" active={active} sig={'sub' + title}>
        <HeroText title="الاشتراك" sub={title} />
      </Hero>
      {on && s.expires && (
        <section className="nbx-card unread">
          <h3>ينتهي {days(until(s.expires))}</h3>
          <p><bdi dir="ltr">{s.expires.slice(0, 10)}</bdi></p>
        </section>
      )}
      {on && (
        <section className="nbx-card">
          <h3>أصدقاؤك: {friendsOf(s.list).length} من {s.max - 1}</h3>
          {friendsOf(s.list).map((x) => (
            <p key={x.departmentId + ':' + x.id}>{x.name}</p>
          ))}
        </section>
      )}
      <p className="nbx-note">
        {guest ? 'سجّل بريدك أولاً، فالاشتراك مرتبط به.' : on ? 'للتجديد أو تبديل صديق أرسل بريدك إلى الإدارة.' : 'للاشتراك ومتابعة أصدقائك أرسل بريدك إلى الإدارة.'}
      </p>
      {guest ? (
        <button className="primary" onClick={onLinkEmail}>المتابعة بالبريد</button>
      ) : (
        <button className="primary" onClick={copy}>نسخ البريد</button>
      )}
    </main>
  );
}
