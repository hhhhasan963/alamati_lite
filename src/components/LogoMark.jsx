import { forwardRef, useId, useMemo } from 'react';
import raw from '../assets/logo-anim.svg?raw';

// نجعل معرّفات SVG فريدة لكل نسخة: لو تكرر الشعار في الصفحة (مثلاً أثناء شاشة البداية)
// لا يجوز أن تعتمد نسخة على تدرّجات نسخة أخرى قد تُزال لاحقاً.
const uniq = (s, k) =>
  s
    .replace(/id="([^"]+)"/g, `id="$1_${k}"`)
    .replace(/url\(#([^)]+)\)/g, `url(#$1_${k})`)
    .replace(/xlink:href="#([^"]+)"/g, `xlink:href="#$1_${k}"`);

// الشعار الكامل كـ SVG مضمّن. أجزاؤه لها أصناف: p-cap القبعة، p-body الدرع،
// p-t1 p-t2 الحروف، p-dot d1..d4 النقاط (من اليمين لليسار)، p-panel p-border w p-glow الخلفية.
// الحجم يُحدَّد بـ CSS على العنصر نفسه (width).
const LogoMark = forwardRef(function LogoMark({ className = '' }, ref) {
  const k = useId().replace(/\W/g, '');
  const html = useMemo(() => uniq(raw, k), [k]);
  return <span ref={ref} className={'lmark ' + className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: html }} />;
});

export default LogoMark;
