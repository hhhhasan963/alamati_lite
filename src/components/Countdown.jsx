import { useEffect, useState } from 'react';

// الوقت الباقي: أيام وساعات ودقائق وثوانٍ، يتحدث كل ثانية
export default function Countdown({ to }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.floor((to - now) / 1000));
  const parts = [
    ['أيام', Math.floor(s / 86400)],
    ['ساعات', Math.floor(s / 3600) % 24],
    ['دقائق', Math.floor(s / 60) % 60],
    ['ثواني', s % 60],
  ];
  return (
    <div className="countdown">
      {parts.map(([label, n]) => (
        <div key={label}>
          <b>{String(n).padStart(2, '0')}</b>
          <small>{label}</small>
        </div>
      ))}
    </div>
  );
}
