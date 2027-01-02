import { useEffect, useRef, useState } from 'react';

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// عدّاد من 0 إلى القيمة. لا يبدأ إلا حين تكون run = true (مثلاً حين تُعرض صفحة العلامات فعلاً).
// format: تنسيق الأرقام أثناء العدّ؛ final: نص يُعرض عند الانتهاء (إن اختلف عن format).
export default function CountUp({ value, run = true, ms = 900, delay = 0, format = (n) => String(Math.round(n)), final }) {
  const to = Number(value);
  const [shown, setShown] = useState(null);
  const done = useRef(false);

  useEffect(() => {
    if (!run || done.current || !Number.isFinite(to)) return undefined;
    if (reduced()) {
      done.current = true;
      setShown(to);
      return undefined;
    }
    let raf;
    let t0;
    const step = (t) => {
      if (t0 === undefined) t0 = t;
      const p = Math.min(1, Math.max(0, (t - t0 - delay) / ms));
      setShown(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(step);
      else done.current = true;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [run, to, ms, delay]);

  if (!Number.isFinite(to)) return <>{String(value ?? '')}</>;
  if (done.current || !run) return <>{final ?? format(to)}</>;
  return <>{format(shown ?? 0)}</>;
}
