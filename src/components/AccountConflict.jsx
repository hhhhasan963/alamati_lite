import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

// البريد مرتبط بطالب غير طالب الجهاز: لا يُغلق دون اختيار
export default function AccountConflict({ open, busy, onCancel, onReplace }) {
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!open) setSure(false);
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="auth" role="alertdialog" aria-modal="true" aria-label="بريدك مرتبط برقم آخر">
      <div className="auth-space" />
      <h2>{sure ? 'تأكيد ربط البريد' : 'بريدك مرتبط برقم آخر'}</h2>
      <p>{sure ? 'سيُربط بريدك برقمك على هذا الجوال، ولن يعود الرقم السابق مرتبطاً به.' : 'بريدك مرتبط برقم جامعي غير رقمك على هذا الجوال. ماذا تريد؟'}</p>
      {sure ? (
        <>
          <button className="primary" disabled={busy} onClick={onReplace}>نعم، اربطه برقمي هذا</button>
          <button className="ghost" disabled={busy} onClick={() => setSure(false)}>رجوع</button>
        </>
      ) : (
        <>
          <button className="primary" onClick={onCancel}>إلغاء الدخول</button>
          <button className="ghost" onClick={() => setSure(true)}>ربط بريدي برقمي هذا</button>
        </>
      )}
      <div className="auth-space" />
    </div>,
    document.body
  );
}
