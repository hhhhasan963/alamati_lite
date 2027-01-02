import { useEffect, useRef, useState } from 'react';
import LogoMark from './LogoMark.jsx';
import { playSwarm as playSplash } from '../anim/swarm.js';

// شاشة البداية: الشعار يُبنى بحركة «سرب» (2.2 ثانية) ثم ينتقل إلى الرئيسية.
// duration = مدة العرض بالميلي ثانية (3000 = 3 ثوانٍ). لا تجعلها أقل من 3000 كي تكتمل الحركة.
export default function Splash({ onDone, duration = 3150 }) {
  const [leaving, setLeaving] = useState('');
  const box = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('splashing');
    // شاشة #boot لا تحمل صورة الآن: نُزيلها عند أول رسم
    const raf = requestAnimationFrame(() => document.getElementById('boot')?.remove());
    const stop = playSplash(box.current);
    const start = Math.max(200, duration - 800);
    const move = setTimeout(() => {
      const el = box.current;
      const to = [...document.querySelectorAll('.hero2 .hl, .brand img')].map((x) => x.getBoundingClientRect()).find((r) => r.width > 0 && r.height > 0);
      if (!el || !to) {
        setLeaving(' leaving');
        return;
      }
      const from = el.getBoundingClientRect();
      const x = to.left + to.width / 2 - (from.left + from.width / 2);
      const y = to.top + to.height / 2 - (from.top + from.height / 2);
      el.style.transform = `translate(${x}px, ${y}px) scale(${to.height / from.height})`;
      setLeaving(' moving');
    }, start);
    const done = setTimeout(onDone, start + 800);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(move);
      clearTimeout(done);
      stop();
      root.classList.remove('splashing');
    };
  }, [duration, onDone]);

  return (
    <div className={'splash' + leaving} role="img" aria-label="علاماتي لايت">
      <LogoMark ref={box} />
    </div>
  );
}
