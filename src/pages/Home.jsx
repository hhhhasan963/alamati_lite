import WelcomeHero from '../components/WelcomeHero.jsx';
import LatestNotice from '../components/LatestNotice.jsx';
import Greeting from '../components/Greeting.jsx';

// الصفحة الرئيسية بعد تسجيل الطالب
export default function Home({ student, onOpenGrades, onInbox, onSchedule, onFriends, active }) {
  return (
    <main className="screen">
      <WelcomeHero active={active} onInbox={onInbox} />
      <Greeting student={student} />
      <section className="student big">
        <div className="avatar" aria-hidden="true">{student.name.trim()[0]}</div>
        <div>
          <h2>{student.name}</h2>
          <p>{student.faculty} · {student.department}</p>
        </div>
      </section>
      <button className="primary" onClick={onOpenGrades}>عرض علاماتي</button>
      {onSchedule && <button className="ghost" onClick={onSchedule}>برنامج الامتحان والدوام</button>}
      {onFriends && <button className="ghost" onClick={onFriends}>علامات أصدقائك</button>}
      {onInbox && <LatestNotice onOpen={onInbox} />}
    </main>
  );
}
