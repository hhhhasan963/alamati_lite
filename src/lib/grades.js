// قواعد العلامات (قابلة للتعديل): العلامة من 100.
// حدّ النجاح يختلف حسب الكلية: 50 في الآداب و60 في بقية الكليات.
export const DEFAULT_PASS = 60;
export const PASS_MARKS = { 'الآداب': 50 };

export const passMarkFor = (faculty) => PASS_MARKS[faculty] ?? DEFAULT_PASS;

// tone تُستعمل لتلوين الشارات والحلقات في CSS (.t-ex .t-vg .t-gd .t-ok .t-fail)
export function gradeOf(score, pass = DEFAULT_PASS) {
  if (score == null) return { label: '—', tone: 'na' };
  if (score >= 90) return { label: 'ممتاز', tone: 'ex' };
  if (score >= 80) return { label: 'جيد جداً', tone: 'vg' };
  if (score >= 70) return { label: 'جيد', tone: 'gd' };
  if (score >= pass) return { label: 'مقبول', tone: 'ok' };
  return { label: 'راسب', tone: 'fail' };
}

// معدل بسيط للمواد التي لها علامة رقمية. يرجع null إذا لا علامات.
export function stats(courses, pass = DEFAULT_PASS) {
  const scored = courses.filter((c) => c.score != null);
  const passed = scored.filter((c) => c.score >= pass).length;
  return {
    avg: scored.length ? scored.reduce((s, c) => s + c.score, 0) / scored.length : null,
    count: courses.length,
    passed,
    failed: scored.length - passed,
  };
}

// أفضل محاولة لكل مادة عبر كل الدورات
export function bestAttempts(semesters) {
  const best = new Map();
  for (const c of semesters.flatMap((s) => s.courses)) {
    const old = best.get(c.id);
    if (!old || (c.score ?? -1) > (old.score ?? -1)) best.set(c.id, c);
  }
  return [...best.values()];
}

export const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);
