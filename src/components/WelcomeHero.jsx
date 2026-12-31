import logo from '../assets/logo.png';
import Hero from './Hero.jsx';
import Icon from './Icon.jsx';
import { useInbox } from '../lib/inbox.js';

export default function WelcomeHero({ active, onInbox, compact }) {
  const { unread } = useInbox();
  const bell = onInbox && (
    <button className="hchip bell" aria-label={`الإشعارات، غير المقروء ${unread}`} onClick={onInbox}>
      <Icon name="bell" size={19} stroke={2.4} />
      {unread > 0 && <span className="nbx-badge">{unread > 9 ? '9+' : unread}</span>}
    </button>
  );
  return (
    <Hero extra={bell} title="علاماتي لايت" bar={1} showLogo active={active} sig="welcome">
      <div className={'hh hh-home' + (compact ? ' compact' : '')}>
        <div className="logo"><img src={logo} alt="" draggable="false" /></div>
        <div>
          <span className="lead">أهلاً بكم في تطبيق</span>
          <h1 data-bar="1">علاماتي لايت</h1>
          <p>اطّلع على علاماتك الجامعية</p>
        </div>
      </div>
    </Hero>
  );
}
