import Hero, { HeroText } from '../components/Hero.jsx';

export default function Searching({ onBack, active, faculty, department }) {
  return (
    <main className="screen">
      <Hero title="جاري البحث" onBack={onBack} active={active} sig="search">
        <HeroText badge={faculty ? `${faculty.name} · ${department}` : undefined} title="جاري البحث" sub="نبحث عن علاماتك" />
      </Hero>
      <div className="center-msg">
        <div className="spinner" aria-hidden="true" />
        <p>جاري البحث...</p>
      </div>
    </main>
  );
}
