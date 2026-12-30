import Hero, { HeroText } from '../components/Hero.jsx';
import { Switch } from '../components/Controls.jsx';
import { setTypeMuted, useInbox } from '../lib/inbox.js';
import { TYPES } from '../lib/notifTypes.js';

export default function NotifSettings({ active, onBack, hideMark, onHideMark }) {
  const { muted, muteKinds = ['mark', 'changed', 'announce'] } = useInbox();
  return (
    <main className="screen">
      <Hero onBack={onBack} title="التحكم بالإشعارات" active={active} sig="notifset">
        <HeroText title="التحكم بالإشعارات" sub="اختر ما يصلك" />
      </Hero>
      {TYPES.filter((t) => t.kinds.every((k) => muteKinds.includes(k))).map((t) => (
        <div className="nbx-card nbx-opt" key={t.id}>
          <div><h3>{t.name}</h3><small>{t.desc}</small></div>
          <Switch label={t.name} checked={!t.kinds.some((k) => muted.includes(k))} onChange={(on) => setTypeMuted(t.kinds, !on)} />
        </div>
      ))}
      {onHideMark && (
        <div className="nbx-card nbx-opt">
          <div><h3>إخفاء العلامة في إشعار الهاتف</h3><small>تبقى ظاهرة داخل التطبيق</small></div>
          <Switch label="إخفاء العلامة" checked={hideMark} onChange={onHideMark} />
        </div>
      )}
      <p className="nbx-note">النوع المتوقف يُخفى من الصندوق ولا يُحتسب، ويعود عند تشغيله.</p>
    </main>
  );
}
