import Hero, { HeroText } from './Hero.jsx';

// صفحة «لا يوجد طالب مسجَّل» المشتركة بين برنامجي وعلاماتي وملفي
export default function NoStudent({ title, note, active, onBack }) {
  return (
    <main className="screen">
      <Hero onBack={onBack} title={title} active={active} sig="nostudent">
        <HeroText title={title} sub="لا يوجد طالب مسجَّل" />
      </Hero>
      <p className="nostudent-note">{note}</p>
      <button className="primary" onClick={onBack}>إلى الرئيسية</button>
    </main>
  );
}
