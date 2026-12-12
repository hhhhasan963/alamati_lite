import { useEffect, useState } from 'react';
import logo from '../assets/logo.png';

// شاشة البداية: الشعار على كامل الصفحة ثم تنتقل إلى الرئيسية.
// duration = مدة العرض بالميلي ثانية (3000 = 3 ثوانٍ).
export default function Splash({ onDone, duration = 3000 }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const fade = setTimeout(() => setLeaving(true), duration - 250); // تلاشٍ سريع قبل الانتهاء
    const done = setTimeout(onDone, duration);
    return () => {
      clearTimeout(fade);
      clearTimeout(done);
    };
  }, [duration, onDone]);

  return (
    <div className={'splash' + (leaving ? ' leaving' : '')} role="img" aria-label="علاماتي لايت">
      <img src={logo} alt="" draggable="false" />
    </div>
  );
}
