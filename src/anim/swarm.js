// شاشة البداية «سرب» (المعتمدة): أرقام العلامات تطير من أطراف الشاشة وتدخل مركز الدرع،
// ثم يظهر الدرع والقبعة والخلفية والحروف. المدة 2.2 ثانية.
// root = عنصر LogoMark. تعيد دالة إيقاف/تنظيف.
import { stage, NUM, R } from './kit.js';

export function playSwarm(root) {
  const k = stage(root);
  if (!k) return () => {};
  const { A, txt, emb, base, word, stop } = k;
  NUM.forEach((s, i) => {
    const a = R(i) * 6.28;
    const x = 250 + Math.cos(a) * (380 + R(i + 9) * 60);
    const y = 250 + Math.sin(a) * (520 + R(i + 5) * 80);
    A(
      txt(s, i),
      [
        { opacity: 0, transform: `translate(${x}px,${y}px) scale(.6)` },
        { opacity: 1, transform: `translate(${x * 0.85 + 37}px,${y * 0.85 + 37}px) scale(1)`, offset: 0.2 },
        { opacity: 0.9, transform: 'translate(250px,245px) scale(.45)', offset: 0.9, easing: 'ease-in' },
        { opacity: 0, transform: 'translate(250px,245px) scale(.15)' },
      ],
      { delay: i * 45, duration: 1000, easing: 'ease-in-out' }
    );
  });
  emb(1250);
  base(1400);
  word(1700);
  return stop;
}
