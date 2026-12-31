import { call, direct, renewSession } from './rpc.js';

export { LimitError, OfflineError } from './rpc.js';

const SESSIONS = { 1: 'الفصل الأول', 2: 'الفصل الثاني', 3: 'الدورة التكميلية' };
const YEARS = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'];
export const yearName = (y) => `السنة ${YEARS[y - 1] ?? y}`;

// كل مادة: محاولاتها مرتبة من الأقدم إلى الأحدث (آخرها هي المعروضة)
export function toStudent(row, { id, faculty, department }) {
  const subjects = new Map();
  let maxYear = 0;
  for (const m of row.marks) {
    maxYear = Math.max(maxYear, m.study_year || 0);
    if (!subjects.has(m.subject_id)) subjects.set(m.subject_id, { id: m.subject_id, name: m.subject, year: m.study_year, attempts: [] });
    subjects.get(m.subject_id).attempts.push({
      order: `${m.academic_year}-${m.semester}`,
      label: `${SESSIONS[m.semester] ?? `الدورة ${m.semester}`} ${m.academic_year}`,
      theory: m.theory || null,
      practical: m.practical || null,
      total: m.total || m.status || (m.total_num ?? '—').toString(),
      score: m.total_num == null ? null : Number(m.total_num),
      status: m.status || null,
    });
  }
  const list = [...subjects.values()];
  for (const s of list) s.attempts.sort((x, y) => (x.order < y.order ? -1 : x.order > y.order ? 1 : 0));
  list.sort((x, y) => x.year - y.year || x.name.localeCompare(y.name, 'ar'));
  return { id, name: row.name, faculty, department, year: maxYear ? yearName(maxYear) : '', v: Number.isFinite(row.v) ? row.v : null, sig: typeof row.sig === 'string' ? row.sig : null, subjects: list };
}

export class BoundError extends Error {
  constructor(status) {
    super(status);
    this.name = 'BoundError';
    this.status = status;
  }
}

const ids = (departmentId, id) => ({ dept: departmentId, uid: Number(id) });

// بحث أولي: اسم الطالب فقط (بلا علامات). status: ok | not_found | bound_other
export const lookupStudent = (id, departmentId) => call('lookup', ids(departmentId, id));

// ربط الجهاز بالطالب (أو التأكد من الربط) وجلب العلامات. captcha: رمز التحقق عند الطلب
export async function claimStudent(id, facultyName, department, departmentId, captcha) {
  const r = await call('claim', { ...ids(departmentId, id), ...(captcha ? { captcha } : {}) });
  if (r.status === 'ok') return toStudent(r, { id, faculty: facultyName, department });
  if (r.status === 'not_found') return null;
  throw new BoundError(r.status);
}

// تحديث العلامات (يتطلب أن يكون الجهاز مرتبطاً بهذا الطالب). sig: توقيع آخر بيانات محفوظة للطالب.
// الرد: طالب جديد | { unchanged, v, sig } إن لم تتغير علاماته (رد صغير) | null إن لم يوجد
export async function fetchStudent(id, facultyName, department, departmentId, sig) {
  const r = await direct('app_marks_v2', { p_department_id: departmentId, p_university_id: Number(id), ...(sig ? { p_sig: sig } : {}) });
  if (r.status === 'ok') return toStudent(r, { id, faculty: facultyName, department });
  if (r.status === 'unchanged') return { unchanged: true, v: Number.isFinite(r.v) ? r.v : null, sig: typeof r.sig === 'string' ? r.sig : null };
  if (r.status === 'not_found') return null;
  throw new BoundError(r.status);
}

// الطالب المرتبط بهذا الجهاز على السيرفر: null إن لم يكن مرتبطاً
const OWN = 'alamati-lite.own.v1';
// طالب هذا الجهاز محفوظاً محلياً، ليعمل مسح طلاب الاشتراك دون إنترنت
export const ownStudent = () => {
  try {
    return JSON.parse(localStorage.getItem(OWN) || 'null');
  } catch {
    return null;
  }
};

export async function getBinding() {
  const r = await direct('app_binding');
  const b = r.status === 'ok' ? { departmentId: r.department_id, universityId: String(r.university_id), name: r.name } : null;
  try {
    if (b) localStorage.setItem(OWN, JSON.stringify(b));
  } catch {}
  return b;
}

// فك ربط هذا الجهاز (مؤقت: من الإعدادات)
export const releaseDevice = () => call('release');

// ---- حساب البريد الاختياري ----
// ربط حساب البريد بالطالب المربوط بهذا الجهاز. status: ok | anonymous | no_binding | account_other
export async function accountLink() {
  const r = await direct('app_account_link');
  if (r.status !== 'anonymous') return r;
  // مطالبة is_anonymous في التوكن قد لا تتحدّث فوراً بعد التوثيق: نجدّد الجلسة ونعيد المحاولة مرة واحدة
  await renewSession();
  return direct('app_account_link');
}
// جهاز جديد: ربطه بطالب الحساب. status: ok (department_id, university_id, name) | none | bound_other | anonymous
export const accountRestore = () => direct('app_account_restore');
// فك ارتباط الحساب بطالبه (لا يمس ربط الجهاز)
export const accountUnlink = () => direct('app_account_unlink', {}, { plain: true });

// نبضة الفتح: تسجّل إصدار هذا الجهاز على الخادم (للإحصاءات فقط)
export const pingDevice = () => direct('app_ping');

// حالة الاشتراك لحساب البريد (دالة بلا وسائط)
export const getSubscription = () => direct('app_subscription', {}, { plain: true });

// طلب حذف الحساب: لا يغيّر شيئاً على الجهاز
export const requestDeletion = () => direct('app_request_deletion', {}, { plain: true });
