import Icon from '../components/Icon.jsx';
import WelcomeHero from '../components/WelcomeHero.jsx';
import LatestNotice from '../components/LatestNotice.jsx';
import Greeting from '../components/Greeting.jsx';

// الصفحة الرئيسية بعد تسجيل الطالب
export default function Home({ student, onOpenGrades, onInbox, onSchedule, onFriends, active }) {
  return (
    <main className="screen">
      <WelcomeHero active={active} onInbox={onInbox} />
      <Greeting student={student} />
      <button type="button" className="student big" onClick={onOpenGrades}>
        <span className="avatar" aria-hidden="true">{student.name.trim()[0]}</span>
        <span className="s-text">
          <span className="s-name">{student.name}</span>
          <span className="s-sub">{student.faculty} · {student.department}</span>
          <span className="s-go">عرض علاماتي <span className="chev go" aria-hidden="true"><Icon name="back" size={16} /></span></span>
        </span>
      </button>
      {onSchedule && <button className="ghost" onClick={onSchedule}>برنامج امتحانك</button>}
      {onFriends && <button className="ghost" onClick={onFriends}>علامات أصدقائك</button>}
      {onInbox && <LatestNotice onOpen={onInbox} />}
    </main>
  );
}
