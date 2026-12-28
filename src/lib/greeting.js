// تحية حسب ساعة الجهاز (0 إلى 23). تُحسب عند كل رسم، والصفحة تعيد الرسم كل دقيقة.
export function greeting(hour) {
  if (hour < 5) return 'مساء النور';
  if (hour < 12) return 'صباح الخير';
  if (hour < 17) return 'مرحباً';
  if (hour < 21) return 'مساء الخير';
  return 'مساء النور';
}

// الاسم الأول فقط (أول كلمة). قد يكون الاسم المركّب ناقصاً (مثل «محمد نور»)، لذلك يمكن تعطيله
export const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || '';
