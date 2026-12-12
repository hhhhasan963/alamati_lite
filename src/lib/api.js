// طبقة الوصول إلى العلامات. حالياً البيانات تجريبية ومحلية، لكن نحاكي مصدراً بعيداً
// (تأخير + فشل عند انقطاع الإنترنت) ليعمل منطق الحفظ والتحديث كما سيعمل مع السيرفر الحقيقي.
// عند ربط المصدر الحقيقي: غيّر جسم fetchStudent فقط، وأوقف SIMULATE_NETWORK.
import { findStudent } from '../data/students.js';

export const SIMULATE_NETWORK = true;

export class OfflineError extends Error {}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function fetchStudent(id, facultyName, department, { delay = 0 } = {}) {
  if (SIMULATE_NETWORK) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new OfflineError('offline');
    if (delay) await sleep(delay);
  }
  return findStudent(id, facultyName, department);
}
