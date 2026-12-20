import { SUPABASE_URL } from '../data/config.js';

// بصمة التغيير: ملف JSON عام صغير لكل قسم {"v": رقم}. تُزاد v عند اكتمال تحميل ملف علامات للقسم.
// الشبكة (CDN) قد تحتفظ بنسخة قديمة من الرابط العادي 20 إلى 50 ثانية، فنضيف معاملاً يتغيّر كل 10 ثوانٍ:
// كل نافذة 10 ثوانٍ لها رابط جديد لا نسخة قديمة له، فأقصى تأخير نحو 10 ثوانٍ بعد رفع الملف.
const WINDOW_MS = 10000;

// يرجع الرقم، أو null عند أي فشل (انقطاع، مهلة، 404 لقسم لا ملف له...)
export async function checkStamp(departmentId) {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 4000);
  try {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/public/stamps/stamp-${departmentId}.json?t=${Math.floor(Date.now() / WINDOW_MS)}`, { cache: 'no-store', signal: abort.signal });
    if (!res.ok) return null;
    const j = await res.json();
    return Number.isFinite(j?.v) ? j.v : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
