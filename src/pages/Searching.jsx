import TopBar from '../components/TopBar.jsx';

export default function Searching({ onBack }) {
  return (
    <main className="screen">
      <TopBar title="البحث" onBack={onBack} />
      <div className="center-msg">
        <div className="spinner" aria-hidden="true" />
        <p>جاري البحث...</p>
      </div>
    </main>
  );
}
