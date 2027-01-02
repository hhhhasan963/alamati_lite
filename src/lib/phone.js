// رقم الواتساب يُرسل إلى الخادم. إن تعذّر يبقى معلّقاً ويُعاد عند الفتح التالي.
// لا يُقرأ من الخادم: من يعرف رقماً جامعياً لا يجوز أن يرى هاتف صاحبه
import { direct } from './rpc.js';

const KEY = 'alamati-lite.phone-pending.v1';

export async function syncPhone() {
  const pending = localStorage.getItem(KEY);
  if (pending === null) return;
  try {
    const r = await direct('app_set_whatsapp', { p_phone: pending || null }); // null = حذف
    if (r.status === 'ok' && localStorage.getItem(KEY) === pending) localStorage.removeItem(KEY);
  } catch {}
}

export function savePhone(phone) {
  localStorage.setItem(KEY, phone);
  syncPhone();
}
