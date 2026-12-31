import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { startEmailLink, verifyEmailLink, startEmailLogin, verifyEmailLogin } from '../lib/auth.js';
import { pushBack } from '../lib/backStack.js';
import { useModal } from '../hooks/useModal.js';
import { errCode } from '../lib/errors.js';
import logo from '../assets/logo.png';

const ERR = {
  rate_limited: 'تم إرسال رموز كثيرة، حاول بعد قليل.',
  otp_expired: 'الرمز غير صحيح أو منتهي. أعد الإدخال أو اطلب رمزاً جديداً.',
  invalid_email: 'البريد غير صالح.',
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// «المتابعة بالبريد»: زر واحد للدخول وإنشاء الحساب، ثم رمز. intro = أول فتح (تخطي بدل رجوع)
export default function AuthScreen({ open, intro, onClose, onLinked, onLoggedIn }) {
  const box = useRef(null);
  const [step, setStep] = useState('email');
  const [mode, setMode] = useState('link');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);
  const [typing, setTyping] = useState(false);
  useModal(open, box);

  useEffect(() => {
    if (!open) return;
    setStep('email');
    setEmail('');
    setCode('');
    setErr('');
    setBusy(false);
    setWait(0);
    setTyping(false);
  }, [open]);
  useEffect(() => (open ? pushBack(() => (step === 'code' ? setStep('email') : onClose())) : undefined), [open, step]);
  useEffect(() => {
    if (wait <= 0) return undefined;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  // لوحة المفاتيح: نرفع الحقل الذي يُكتب فيه ليبقى ظاهراً
  const lift = () => document.activeElement?.tagName === 'INPUT' && document.activeElement.scrollIntoView({ block: 'center' });
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return undefined;
    const fit = () => {
      if (box.current) box.current.style.height = vv.height + 'px';
      lift();
    };
    fit();
    vv.addEventListener('resize', fit);
    return () => vv.removeEventListener('resize', fit);
  }, [open]);

  if (!open) return null;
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
      let next = 'link';
      try {
        await startEmailLink(clean);
      } catch (e) {
        if (e?.code !== 'email_exists') throw e;
        await startEmailLogin(clean);
        next = 'login';
      }
      setMode(next);
      setStep('code');
      setCode('');
      setWait(60);
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  const verify = async () => {
    if (code.length < 8 || busy) return;
    setBusy(true);
    setErr('');
    try {
      await (mode === 'link' ? verifyEmailLink(clean, code) : verifyEmailLogin(clean, code));
      (mode === 'link' ? onLinked : onLoggedIn)();
    } catch (e) {
      fail(e);
      setBusy(false);
    }
  };
  const field = {
    onFocus: () => {
      setTyping(true);
      setTimeout(lift, 300);
    },
    onBlur: () => setTyping(false),
  };

  return createPortal(
    <div className={'auth' + (typing ? ' typing' : '')} ref={box} role="dialog" onMouseDown={(e) => e.target.closest('button') && e.preventDefault()} aria-modal="true" aria-label="المتابعة بالبريد">
      {!intro && <button className="linkbtn auth-back" onClick={onClose}>رجوع</button>}
      {step === 'email' ? (
        <>
          <img className="auth-logo" src={logo} alt="" />
          <h2 tabIndex={-1} data-autofocus>علاماتي لايت</h2>
          <p>لا تفقد حسابك عند تغيير الجوال</p>
          <div className="auth-space" />
          <input className="mailinput" type="email" dir="ltr" inputMode="email" autoComplete="email" autoCapitalize="off" spellCheck={false} aria-label="بريدك الإلكتروني" placeholder="name@example.com" value={email} {...field}
            onChange={(e) => { setEmail(e.target.value); setErr(''); }} onKeyDown={(e) => e.key === 'Enter' && send()} />
          {err && <p className="lic-err" role="alert">{err}</p>}
          <button className="primary" onClick={send} disabled={busy || !EMAIL.test(clean)}>{busy ? 'جاري الإرسال...' : 'المتابعة بالبريد'}</button>
          {intro && <button className="ghost auth-skip" onClick={onClose}>التخطي والمتابعة بدون بريد</button>}
        </>
      ) : (
        <>
          <h2>أدخل رمز التأكيد</h2>
          <p>أرسلنا رمزاً إلى <bdi dir="ltr">{clean}</bdi></p>
          <input className="mailinput code" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={8} aria-label="رمز التأكيد" placeholder="00000000" value={code} autoFocus {...field}
            onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr(''); }} onKeyDown={(e) => e.key === 'Enter' && verify()} />
          {err && <p className="lic-err" role="alert">{err}</p>}
          <button className="primary" onClick={verify} disabled={busy || code.length < 8}>{busy ? 'جاري التحقق...' : 'تأكيد'}</button>
          <button className="linkbtn" onClick={send} disabled={busy || wait > 0}>{wait > 0 ? `إعادة إرسال الرمز بعد ${wait} ثانية` : 'إعادة إرسال الرمز'}</button>
          <div className="auth-note">
            <b>لم يصلك الرمز؟</b>
            <span>تفقّد البريد غير المرغوب (Spam). وإن لم تجده، شغّل <bdi>VPN</bdi> ثم اطلب رمزاً جديداً.</span>
          </div>
          <button className="linkbtn" onClick={() => { setStep('email'); setErr(''); }}>تغيير البريد</button>
        </>
      )}
    </div>,
    document.body
  );
}
