import logo from '../assets/logo.png';
import Hero from './Hero.jsx';

// lead/sub اختياريان: للطالب المسجَّل تحية حسب الوقت وسطر عن آخر تحديث
export default function WelcomeHero({ active, lead = 'أهلاً بكم في تطبيق', sub = 'اطّلع على علاماتك الجامعية' }) {
  return (
    <Hero title="علاماتي لايت" bar={1} showLogo active={active} sig={`welcome|${lead}|${sub}`}>
      <div className="hh hh-home">
        <div className="logo"><img src={logo} alt="" draggable="false" /></div>
        <div>
          <span className="lead">{lead}</span>
          <h1 data-bar="1">علاماتي لايت</h1>
          <p>{sub}</p>
        </div>
      </div>
    </Hero>
  );
}
