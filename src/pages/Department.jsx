import TopBar from '../components/TopBar.jsx';
import OptionList from '../components/OptionList.jsx';

export default function Department({ faculty, onPick, onBack }) {
  return (
    <main className="screen">
      <TopBar title={faculty.name} onBack={onBack} />
      <h2 className="ask">اختر القسم</h2>
      <OptionList items={faculty.departments} onPick={onPick} />
    </main>
  );
}
