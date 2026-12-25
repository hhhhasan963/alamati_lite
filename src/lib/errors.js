// أخطاء مشتركة بين طبقات الشبكة والجلسة، ودوال رسائل الأخطاء الظاهرة للمستخدم.
export class OfflineError extends Error {
  constructor() {
    super('offline');
    this.name = 'OfflineError';
  }
}

// خطأ في الجلسة أو حساب البريد. code: rate_limited | anonymous_disabled | email_exists | otp_expired | no_account | invalid_email | failed
export class AuthError extends Error {
  constructor(code, status = 0) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
    this.status = status;
  }
}

// فشل شبكة أو مهلة (يتصرف المتصفح هكذا دون اتصال)
export const isNetworkFailure = (e) => e instanceof TypeError || e?.name === 'AbortError';

// رمز قصير للتشخيص: server 500 ← «500»، وخطأ الجلسة ← رمزه، وغير ذلك ← فارغ
export function errCode(e) {
  if (!e) return '';
  if (e.name === 'AuthError') return e.code;
  const m = /^server (\d{3})/.exec(e.message || '');
  return m ? m[1] : '';
}

// رسالة تعذّر ظاهرة: أخطاء الجلسة لها رسائل عربية خاصة، وغيرها «النص (الرمز)»
export function failText(e, base) {
  if (e?.name === 'AuthError') {
    if (e.code === 'rate_limited') return 'الشبكة مزدحمة، حاول بعد قليل';
    if (e.code === 'anonymous_disabled' || e.code === 'failed') return 'الخدمة غير متاحة مؤقتاً، حاول لاحقاً';
  }
  const c = errCode(e);
  return c ? `${base} (${c})` : base;
}
