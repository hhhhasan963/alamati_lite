import { useEffect, useState } from 'react';

// صباح الخير من 05:00 حتى 11:59، ومساء الخير بقية الوقت (ساعة الجهاز)
const now = () => {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'صباح الخير' : 'مساء الخير';
};

// الاسم الأول، مع إبقاء «عبد ...» و«أبو ...» كاملاً
const firstName = (name = '') => {
  const w = name.trim().split(/\s+/);
  return (['عبد', 'أبو', 'ابو'].includes(w[0]) ? w.slice(0, 2) : w.slice(0, 1)).join(' ');
};

export default function Greeting({ name }) {
  const [hi, setHi] = useState(now);
  useEffect(() => {
    const tick = () => setHi(now());
    const timer = setInterval(tick, 60000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);
  return (
    <div className="greeting">
      <h2>{hi}، {firstName(name)}</h2>
      <p>نتمنى لك يوماً موفقاً</p>
    </div>
  );
}
