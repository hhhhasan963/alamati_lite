import logo from '../assets/logo.png';
import OptionList from '../components/OptionList.jsx';
import FacultyIcon from '../components/FacultyIcon.jsx';
import { FACULTIES } from '../data/faculties.js';
import { APP_VERSION } from '../version.js';

// الشاشة الأولى: ترحيب + اختيار الكلية (الترحيب يظهر هنا على الجوال، وفي اللوحة الجانبية على الشاشات الكبيرة)
export default function Faculty({ onPick }) {
  const items = FACULTIES.map((f) => ({ label: f.name, icon: <FacultyIcon id={f.id} /> }));
  return (
    <main className="screen">
      <div className="hero">
        <img className="home-logo" src={logo} alt="شعار علاماتي لايت" draggable="false" />
        <h1>أهلاً بكم في تطبيق علاماتي لايت</h1>
      </div>
      <h2 className="ask">اختر الكلية</h2>
      <OptionList items={items} onPick={onPick} />
      <small className="ver">الإصدار <bdi dir="ltr">{APP_VERSION}</bdi></small>
    </main>
  );
}
