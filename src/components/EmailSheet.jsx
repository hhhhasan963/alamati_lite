import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import { startEmailLink, verifyEmailLink, startEmailLogin, verifyEmailLogin } from '../lib/auth.js';
import { errCode } from '../lib/errors.js';

const ERR = {
  rate_limited: 'تم إرسال رموز كثيرة، حاول بعد قليل.',
  email_exists: 'هذا البريد مسجّل مسبقاً. اختر «لدي حساب بريد» لتسجيل الدخول به.',
  no_account: 'لا يوجد حساب بهذا البريد.',
  otp_expired: 'الرمز غير صحيح أو منتهي. أعد الإدخال أو اطلب رمزاً جديداً.',
  invalid_email: 'البريد غير صالح.',
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COOLDOWN = 60;

// نافذة حساب البريد الاختياري. mode: link = ربط بريد بحسابك الحالي، login = دخول بحساب موجود (جهاز جديد).
// خطوتان: البريد ← الرمز المكوَّن من أرقام. لا يُحفظ البريد ولا يُسجَّل في أي سجل.
export default function EmailSheet({ open, mode, onClose, onLinked, onLoggedIn }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (open) {
      setStep('email');
      setEmail('');
      setCode('');
      setErr('');
      setBusy(false);
      setWait(0);
    }
  }, [open]);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const link = mode === 'link';
  const clean = email.trim().toLowerCase();
  const fail = (e) => {
    if (e?.name === 'OfflineError') return setErr('لا يوجد اتصال بالإنترنت.');
    const c = errCode(e);
    setErr(ERR[e?.code] || `تعذّر إكمال الطلب، حاول لاحقاً${c ? ` (${c})` : ''}.`);
  };

  const send = async () => {
    if (!EMAIL.test(clean) || busy) return;
    setBusy(true);
    setErr('');
    try {
      await (link ? startEmailLink(clean) : startEmailLogin(clean));
      setStep('code');
      setCode('');
      setWait(COOLDOWN);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (code.length < 6 || busy) return;
    setBusy(true);
    setErr('');
    try {
      await (link ? verifyEmailLink(clean, code) : verifyEmailLogin(clean, code));
      (link ? onLinked : onLoggedIn)();
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };

  const title = link ? 'ربط بريدك' : 'تسجيل الدخول ببريدك';
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {step === 'email' ? (
        <>
          <p className="sheet-msg">
            {link
              ? 'اربط بريدك لتستعيد علاماتك على أي جهاز جديد بتسجيل الدخول. هذا اختياري، والتطبيق يعمل كاملاً بدونه.'
              : 'أدخل البريد الذي ربطته سابقاً، وسنرسل إليه رمز تحقق لاسترجاع طالبك على هذا الجهاز.'}
          </p>
          <label className="sr" htmlFor="mail">البريد الإلكتروني</label>
          <input
            id="mail"
            className="mailinput"
            type="email"
            dir="ltr"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setErr('');
            }}
            onKeyDown={(e) => e.key === 'Enter' && send()}
            aria-invalid={!!err}
            aria-describedby={err ? 'mail-err' : undefined}
          />
          {err && <p className="lic-err" id="mail-err" role="alert">{err}</p>}
          <div className="sheet-actions">
            <button className="primary" onClick={send} disabled={busy || !EMAIL.test(clean)}>{busy ? 'جاري الإرسال...' : 'إرسال الرمز'}</button>
          </div>
        </>
      ) : (
        <>
          <p className="sheet-msg">أرسلنا رمز التحقق إلى <bdi dir="ltr">{clean}</bdi>. أدخله هنا.</p>
          <label className="sr" htmlFor="otp">رمز التحقق</label>
          <input
            id="otp"
            className="mailinput code"
            dir="ltr"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            placeholder="000000"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ''));
              setErr('');
            }}
            onKeyDown={(e) => e.key === 'Enter' && verify()}
            aria-invalid={!!err}
            aria-describedby={err ? 'otp-err' : undefined}
            autoFocus
          />
          {err && <p className="lic-err" id="otp-err" role="alert">{err}</p>}
          <div className="sheet-actions">
            <button className="primary" onClick={verify} disabled={busy || code.length < 6}>{busy ? 'جاري التحقق...' : 'تأكيد'}</button>
            <button className="ghost" onClick={send} disabled={busy || wait > 0}>{wait > 0 ? `إعادة إرسال الرمز بعد ${wait} ثانية` : 'إعادة إرسال الرمز'}</button>
            <button className="linkbtn" onClick={() => { setStep('email'); setErr(''); }}>تغيير البريد</button>
          </div>
        </>
      )}
    </Sheet>
  );
}
