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
    <div className="auth" role="alertdialog" aria-modal="true" aria-label="البريد مرتبط بطالب آخر">
      <div className="auth-space" />
      <h2>{sure ? 'تأكيد ربط البريد' : 'البريد مرتبط بطالب آخر'}</h2>
      <p>{sure ? 'سيُربط بريدك بطالب هذا الجهاز، ولن يعود الطالب السابق مرتبطاً بهذا البريد.' : 'على هذا الجهاز طالب غير الطالب المرتبط ببريدك. ماذا تريد؟'}</p>
      {sure ? (
        <>
          <button className="primary" disabled={busy} onClick={onReplace}>نعم، اربطه بطالب هذا الجهاز</button>
          <button className="ghost" disabled={busy} onClick={() => setSure(false)}>رجوع</button>
        </>
      ) : (
        <>
          <button className="primary" onClick={onCancel}>إلغاء الدخول</button>
          <button className="ghost" onClick={() => setSure(true)}>ربط البريد بطالب هذا الجهاز</button>
        </>
      )}
      <div className="auth-space" />
    </div>,
    document.body
  );
}
