import { pingDevice } from './api.js';
import { APP_VERSION } from '../version.js';

const KEY = 'alamati-lite.ping.v1';
const EVERY = 6 * 3600 * 1000;

export function maybePing() {
  try {
    // مرة كل 6 ساعات، لكن بعد تحديث التطبيق نرسل فوراً ليظهر الإصدار الجديد في اللوحة
    const [ver, at] = String(localStorage.getItem(KEY) || '').split('|');
    if (ver === APP_VERSION && Date.now() - Number(at) < EVERY) return;
    localStorage.setItem(KEY, `${APP_VERSION}|${Date.now()}`); // قبل الإرسال حتى لا يتكرر عند الفشل
    pingDevice().catch(() => {}); // إحصاء ثانوي: بلا رسائل ولا إعادة محاولة
  } catch {}
}
