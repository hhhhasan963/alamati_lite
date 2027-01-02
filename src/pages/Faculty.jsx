import LogoLoader from '../components/LogoLoader.jsx';
import Hero, { HeroText } from '../components/Hero.jsx';
import WelcomeHero from '../components/WelcomeHero.jsx';
import OptionList from '../components/OptionList.jsx';
import FacultyIcon from '../components/FacultyIcon.jsx';
import { loadCatalog, useCatalog } from '../data/faculties.js';
import { APP_VERSION } from '../version.js';

// الشاشة الأولى: هيرو الترحيب (الشعار ينتقل إلى الشريط عند التمرير) + اختيار الكلية
export default function Faculty({ onPick, onHaveAccount, onCancel, active }) {
  const { list, status, code } = useCatalog();
  const items = list.map((f) => ({ label: f.name, icon: <FacultyIcon id={f.id} /> }));
  return (
    <main className="screen">
      {onCancel ? (
        <Hero onBack={onCancel} title="إضافة صديق" active={active} sig="friend-faculty">
          <HeroText title="إضافة صديق" sub="اختر كلية صديقك" />
        </Hero>
      ) : (
        <WelcomeHero active={active} />
      )}
      <h2 className="ask">اختر الكلية</h2>
      <OptionList items={items} onPick={onPick} />
      {status === 'loading' && <LogoLoader label="جاري تحميل الكليات" size={96} />}
      {status === 'error' && (
        <div className="retry">
          <p className="crumb">تعذّر تحميل الكليات، تأكد من الاتصال{code ? ` (${code})` : ''}</p>
          <button className="primary" onClick={loadCatalog}>إعادة المحاولة</button>
        </div>
      )}
      {onHaveAccount && <button className="linkbtn" onClick={onHaveAccount}>لدي حساب بريد</button>}
      {!onCancel && <small className="ver">الإصدار <bdi dir="ltr">{APP_VERSION}</bdi></small>}
    </main>
  );
}
