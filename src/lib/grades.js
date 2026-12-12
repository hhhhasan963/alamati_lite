// قواعد العلامات (قابلة للتعديل): العلامة من 100.
// حدّ النجاح يختلف حسب الكلية: 50 في الآداب و60 في بقية الكليات.
export const DEFAULT_PASS = 60;
export const PASS_MARKS = { 'الآداب': 50 };

export const passMarkFor = (faculty) => PASS_MARKS[faculty] ?? DEFAULT_PASS;

// tone تُستعمل لتلوين الشارات والحلقات في CSS (.t-ex .t-vg .t-gd .t-ok .t-fail)
export function gradeOf(total, pass = DEFAULT_PASS) {
  if (total >= 90) return { label: 'ممتاز', tone: 'ex' };
  if (total >= 80) return { label: 'جيد جداً', tone: 'vg' };
  if (total >= 70) return { label: 'جيد', tone: 'gd' };
  if (total >= pass) return { label: 'مقبول', tone: 'ok' };
  return { label: 'راسب', tone: 'fail' };
}

// المعدل موزون بعدد الساعات. يرجع null إذا لا مواد.
export function stats(courses, pass = DEFAULT_PASS) {
  const credits = courses.reduce((s, c) => s + c.credits, 0);
  if (!credits) return { avg: null, credits: 0, passedCredits: 0, passed: 0, failed: 0 };
  const avg = courses.reduce((s, c) => s + c.total * c.credits, 0) / credits;
  const ok = courses.filter((c) => c.total >= pass);
  return {
    avg,
    credits,
    passedCredits: ok.reduce((s, c) => s + c.credits, 0),
    passed: ok.length,
    failed: courses.length - ok.length,
  };
}

export const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);
