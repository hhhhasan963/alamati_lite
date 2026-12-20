// تهدئة التحديث اليدوي: أول تحديث لا يجد جديداً يبدأ منعاً 10 ث، ثم 30 ثم 60 ثم 120... (حدّ 3600 ث)
// بعد المنع نافذة تصفير 5 أضعاف مدته: إن مرّت بلا محاولة يُصفَّر العداد. الحالة مخزّنة بطوابع مطلقة فلا تزول بإغلاق التطبيق.
const KEY = 'alamati-lite.refresh.v1';

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
};
const write = (s) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
};

export const blockSeconds = (level) => (level <= 1 ? 10 : level === 2 ? 30 : Math.min(30 * 2 ** (level - 2), 3600));

// «الآن» لا يرجع للخلف حتى لو عبث المستخدم بساعة الجهاز
const clock = (s) => Math.max(Date.now(), s.seen || 0);

// هل التحديث اليدوي ممنوع الآن؟ { blocked, remaining, level }
export function check() {
  const s = read();
  const t = clock(s);
  write({ ...s, seen: t });
  if (s.lockUntil && t < s.lockUntil) return { blocked: true, remaining: Math.ceil((s.lockUntil - t) / 1000), level: s.level || 1 };
  return { blocked: false };
}

// تحديث نُفِّذ ولم يجد علامات جديدة: تصعيد المنع
export function fruitless() {
  const s = read();
  const t = clock(s);
  const level = !s.resetAt || t >= s.resetAt ? 1 : (s.level || 0) + 1;
  const ms = blockSeconds(level) * 1000;
  write({ level, lockUntil: t + ms, resetAt: t + ms + 5 * ms, seen: t });
}

// وُجدت علامات جديدة: تصفير
export function reset() {
  write({ seen: read().seen || 0 });
}
