// احتياط 2: «مصفوفة خفيفة». أرقام تملأ شكل الشعار على 5 طبقات canvas تُرسم مرة واحدة وتتبدّل بالتتابع.
// لتفعيلها غيّر الاستيراد في Splash.jsx:
//   import { playMatrixLite as playSplash } from '../anim/backup/matrixLite.js';
import { stage, R, T } from '../kit.js';

const COV = [0.2, 0.4, 0.65, 0.85, 1];
const START = [300, 520, 740, 960, 1180];

export function playMatrixLite(root) {
  const k = stage(root);
  if (!k) return () => {};
  const { A, q, base, word, stop } = k;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(root.clientWidth * dpr);
  const h = Math.round((w * 448) / 379); // أبعاد viewBox الشعار 379×448 تبدأ من (57,29)
  const s = w / 379;
  const ds = ['p-cap', 'p-body'].map((c) => q(c).getAttribute('d'));
  const cvs = COV.map((cv, L) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';
    const x = c.getContext('2d');
    x.scale(s, s);
    x.translate(-57, -29);
    x.fillStyle = '#0A8FC8';
    x.font = '800 15px Cairo,Tahoma,sans-serif';
    x.textAlign = 'center';
    ds.forEach((d) => {
      x.save();
      x.clip(new Path2D(d));
      for (let r = 0; r < 17; r++) {
        for (let col = 0; col < 14; col++) {
          const i = r * 14 + col;
          if (R(i + L * 53) < cv) x.fillText(String(Math.floor(R(i * 3 + L * 7) * 10)), 158 + col * 13.6, 70 + r * 15.5);
        }
      }
      x.restore();
    });
    root.appendChild(c);
    return c;
  });
  const D = 2000;
  cvs.forEach((c, i) => {
    const s0 = START[i];
    const en = i < 4 ? START[i + 1] : 1550;
    const f = (v) => v / D;
    A(c, [{ opacity: 0 }, { opacity: 0, offset: f(s0) }, { opacity: 1, offset: f(s0 + 60) }, { opacity: 1, offset: f(en) }, { opacity: 0, offset: f(en + (i < 4 ? 60 : 400)) }, { opacity: 0 }], { duration: D, easing: 'linear' });
  });
  [q('p-body'), q('p-cap')].forEach((e) => A(e, [{ opacity: 0 }, { opacity: 0.2, offset: 0.1 }, { opacity: 0.2, offset: 0.72 }, { opacity: 1 }], { delay: 300, duration: 1650 }));
  base(0);
  word(1750);
  const t = setTimeout(() => cvs.forEach((c) => c.remove()), T);
  return () => {
    clearTimeout(t);
    cvs.forEach((c) => c.remove());
    stop();
  };
}
