// احتياط 1: «دوّامة». نفس واجهة playSwarm. لتفعيلها غيّر الاستيراد في Splash.jsx:
//   import { playSwirl as playSplash } from '../anim/backup/swirl.js';
import { stage, NUM, R } from '../kit.js';

export function playSwirl(root) {
  const k = stage(root);
  if (!k) return () => {};
  const { A, q, txt, base, word, stop } = k;
  NUM.forEach((s, i) => {
    const a = (i / NUM.length) * 720;
    const r = 330 + R(i) * 70;
    A(
      txt(s, i, { x: 250, y: 250 }),
      [
        { opacity: 0, transform: `rotate(${a}deg) translateX(${r}px) scale(1.1)` },
        { opacity: 1, offset: 0.18 },
        { opacity: 0.9, offset: 0.9 },
        { opacity: 0, transform: `rotate(${a + 300}deg) translateX(0px) scale(.25)` },
      ],
      { delay: i * 45, duration: 1150, easing: 'cubic-bezier(.5,0,.8,.6)', box: 'view-box', org: '250px 250px' }
    );
  });
  A(q('p-body'), [{ opacity: 0, transform: 'rotate(-40deg) scale(.4)' }, { opacity: 1, transform: 'rotate(6deg) scale(1.08)', offset: 0.65 }, { opacity: 1, transform: 'none' }], { delay: 1350, duration: 650, org: '50% 70%' });
  A(q('p-cap'), [{ opacity: 0, transform: 'translateY(-80px)' }, { opacity: 1, transform: 'translateY(6px)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { delay: 1650, duration: 500 });
  base(1500);
  word(1800);
  return stop;
}
