// أدوات مشتركة لحركات شاشة البداية (WAAPI على عناصر SVG الشعار). لا مكتبات.
const NS = 'http://www.w3.org/2000/svg';
export const T = 2200; // مدة البناء (ملّي ثانية)؛ يجب أن تكون ≤ مدة Splash - 800
export const NUM = ['100', '95', 'A+', '88', '90', '75', '97', '85', '92', '80', '100', '98', '60', '70', 'A', 'B+'];
export const R = (i) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// يعيد null إن لم تُدعم الحركة أو فعّل المستخدم «تقليل الحركة»؛ عندها يبقى الشعار ثابتاً كاملاً.
export function stage(root) {
  const svg = root?.querySelector('svg');
  if (!svg || typeof svg.animate !== 'function' || reduced()) return null;
  const anims = [];
  const made = [];
  const dark = document.documentElement.dataset.theme === 'dark';
  const q = (c) => svg.querySelector('.' + c);
  const qa = (c) => [...svg.querySelectorAll('.' + c)];
  const A = (el, kf, o = {}) => {
    el.style.transformBox = o.box || 'fill-box';
    el.style.transformOrigin = o.org || 'center';
    const a = el.animate(kf, { fill: 'both', easing: 'ease-out', ...o });
    anims.push(a);
    return a;
  };
  const mk = (tag, at = {}) => {
    const e = document.createElementNS(NS, tag);
    for (const k in at) e.setAttribute(k, at[k]);
    svg.appendChild(e);
    made.push(e);
    return e;
  };
  const txt = (s, i, at = {}) => {
    const e = mk('text', {
      x: 0, y: 0, 'text-anchor': 'middle', 'font-size': 26 + (i % 3) * 7, 'font-weight': 800,
      fill: i % 2 ? (dark ? '#7DD3FC' : '#02A8E4') : (dark ? '#E6F3FF' : '#093A73'), ...at,
    });
    e.textContent = s;
    return e;
  };
  // الخلفية (البطاقة والإطار والموجات والتوهج)
  const base = (t0) => {
    [q('p-panel'), q('p-border'), ...qa('w')].forEach((e, i) => A(e, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { delay: t0 + i * 40, duration: 500 }));
    A(q('p-glow'), [{ opacity: 0 }, { opacity: 0.39 }], { delay: t0 + 200, duration: 600 });
  };
  // الحروف والنقاط
  const word = (t0) => [q('p-t1'), q('p-t2'), ...qa('p-dot')].forEach((e, i) => A(e, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { delay: t0 + i * 30, duration: 420 }));
  // الدرع ثم القبعة
  const emb = (t0, dur = 550) => {
    A(q('p-body'), [{ opacity: 0, transform: 'scale(.45)' }, { opacity: 1, transform: 'scale(1.08)', offset: 0.65 }, { opacity: 1, transform: 'scale(1)' }], { delay: t0, duration: dur, org: '50% 100%' });
    A(q('p-cap'), [{ opacity: 0, transform: 'translateY(-80px)' }, { opacity: 1, transform: 'translateY(6px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { delay: t0 + 250, duration: dur });
  };
  const stop = () => {
    anims.forEach((a) => a.cancel());
    made.forEach((e) => e.remove());
  };
  return { svg, q, qa, A, mk, txt, base, word, emb, stop };
}
