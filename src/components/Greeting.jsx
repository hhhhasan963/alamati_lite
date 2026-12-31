import { useEffect, useState } from 'react';
import { useProfile } from '../lib/profile.js';

// صباح الخير من 05:00 حتى 11:59، ومساء الخير بقية الوقت (ساعة الجهاز)
const now = () => {
  const h = new Date().getHours();
  return h >= 5 && h < 12 ? 'صباح الخير' : 'مساء الخير';
};

export default function Greeting({ student }) {
  const { greetName } = useProfile(student);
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
      <h2>{hi}، {greetName}</h2>
      <p>نتمنى لك يوماً موفقاً</p>
    </div>
  );
}
