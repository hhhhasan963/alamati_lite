import LogoLoader from '../components/LogoLoader.jsx';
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
      <WelcomeHero active={active} />
      <h2 className="ask">اختر الكلية</h2>
      <OptionList items={items} onPick={onPick} />
      {status === 'loading' && <LogoLoader label="جاري تحميل الكليات" size={96} />}
      {status === 'error' && (
        <div className="retry">
          <p className="crumb">تعذّر تحميل الكليات، تأكد من الاتصال{code ? ` (${code})` : ''}</p>
          <button className="primary" onClick={loadCatalog}>إعادة المحاولة</button>
        </div>
      )}
      {onCancel && <button className="linkbtn" onClick={onCancel}>إلغاء إضافة صديق</button>}
      {onHaveAccount && <button className="linkbtn" onClick={onHaveAccount}>لدي حساب بريد</button>}
      <small className="ver">الإصدار <bdi dir="ltr">{APP_VERSION}</bdi></small>
    </main>
  );
}
