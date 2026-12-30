import WelcomeHero from '../components/WelcomeHero.jsx';
import LatestNotice from '../components/LatestNotice.jsx';
import Greeting from '../components/Greeting.jsx';

// الصفحة الرئيسية بعد تسجيل الطالب
export default function Home({ student, onOpenGrades, onInbox, switcher, active }) {
  return (
    <main className="screen">
      <WelcomeHero active={active} onInbox={onInbox} />
      <Greeting name={student.name} />
      <section className="student big">
        <div className="avatar" aria-hidden="true">{student.name.trim()[0]}</div>
        <div>
          <h2>{student.name}</h2>
          <p>{student.faculty} · {student.department}</p>
        </div>
      </section>
      <button className="primary" onClick={onOpenGrades}>عرض علاماتي</button>
      {switcher}
      {onInbox && <LatestNotice onOpen={onInbox} />}
    </main>
  );
}
