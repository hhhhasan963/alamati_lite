import { pingDevice } from './api.js';

const KEY = 'alamati-lite.ping.v1';
const EVERY = 6 * 3600 * 1000;

export function maybePing() {
  try {
    if (Date.now() - Number(localStorage.getItem(KEY) || 0) < EVERY) return;
    localStorage.setItem(KEY, String(Date.now())); // قبل الإرسال حتى لا يتكرر عند الفشل
    pingDevice().catch(() => {}); // إحصاء ثانوي: بلا رسائل ولا إعادة محاولة
  } catch {}
}
