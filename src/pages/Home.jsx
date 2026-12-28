import WelcomeHero from '../components/WelcomeHero.jsx';
import { useNow } from '../hooks/useNow.js';
import { current, fmt, passMarkFor, stats } from '../lib/grades.js';
import { firstName, greeting } from '../lib/greeting.js';
import { ago } from '../lib/time.js';

// الصفحة الرئيسية بعد تسجيل الطالب: تحية حسب الوقت، بطاقة الطالب، ملخص سريع، وزر العلامات
export default function Home({ student, fetchedAt, onOpenGrades, active }) {
  const now = useNow(60000);
  const hi = greeting(new Date(now).getHours());
  const name = firstName(student.name);
  const pass = passMarkFor(student.faculty);
  const total = stats(current(student), pass);
  const sub = fetchedAt ? `آخر تحديث لعلاماتك: ${ago(fetchedAt, now)}` : 'اطّلع على علاماتك الجامعية';
  return (
    <main className="screen">
      <WelcomeHero active={active} lead={name ? `${hi} يا ${name}` : hi} sub={sub} />
      <section className="student big">
        <div className="avatar" aria-hidden="true">{student.name.trim()[0]}</div>
        <div>
          <h2>{student.name}</h2>
          <p>{student.faculty} · {student.department}</p>
        </div>
      </section>
      <div className="hstats" aria-label="ملخص علاماتك">
        <div className="hstat">
          <b>{total.avg == null ? '—' : fmt(total.avg)}</b>
          <span>المعدل العام</span>
        </div>
        <div className="hstat">
          <b>{total.passed}</b>
          <span>مواد ناجحة</span>
        </div>
        <div className={'hstat' + (total.failed ? ' bad' : '')}>
          <b>{total.failed}</b>
          <span>غير ناجحة</span>
        </div>
      </div>
      <button className="primary" onClick={onOpenGrades}>عرض علاماتي</button>
    </main>
  );
}
