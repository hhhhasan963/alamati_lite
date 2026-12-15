import logo from '../assets/logo.png';
import Hero from '../components/Hero.jsx';
import OptionList from '../components/OptionList.jsx';
import FacultyIcon from '../components/FacultyIcon.jsx';
import { FACULTIES } from '../data/faculties.js';
import { APP_VERSION } from '../version.js';

// الشاشة الأولى: هيرو الترحيب (الشعار ينتقل إلى الشريط عند التمرير) + اختيار الكلية
export default function Faculty({ onPick, active }) {
  const items = FACULTIES.map((f) => ({ label: f.name, icon: <FacultyIcon id={f.id} /> }));
  return (
    <main className="screen">
      <Hero title="علاماتي لايت" showLogo variant="home" active={active} sig="faculty">
        <div className="hh">
          <div className="logo"><img src={logo} alt="" draggable="false" /></div>
          <div>
            <h1>أهلاً بكم في تطبيق علاماتي لايت</h1>
            <p>اطّلع على علاماتك الجامعية</p>
          </div>
        </div>
      </Hero>
      <h2 className="ask">اختر الكلية</h2>
      <OptionList items={items} onPick={onPick} />
      <small className="ver">الإصدار <bdi dir="ltr">{APP_VERSION}</bdi></small>
    </main>
  );
}
