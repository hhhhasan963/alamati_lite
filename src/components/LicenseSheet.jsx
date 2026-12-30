import Sheet from './Sheet.jsx';
import { useSub } from '../lib/sub.js';
import { copyText } from '../lib/clipboard.js';

// شاشة الاشتراك: من الإعدادات أو عند بلوغ الحد
export default function LicenseSheet({ open, reason = 'settings', account, onLinkEmail, onClose, onToast }) {
  const sub = useSub();
  const guest = !account || account.anonymous;
  const msg =
    reason === 'sub_limit'
      ? `بلغت حد اشتراكك (${sub.max}). لتبديل طالب راسل الإدارة.`
      : reason === 'bound' || reason === 'limit'
        ? 'المجاني طالب واحد لهذا الجهاز. لمتابعة أكثر من طالب تحتاج اشتراكاً.'
        : 'الاشتراك مرتبط ببريدك.';
  const copy = async () => onToast((await copyText(account.email)) ? 'تم نسخ البريد' : 'تعذّر النسخ');
  return (
    <Sheet open={open} onClose={onClose} title="الاشتراك">
      <p className="sheet-msg">{msg}</p>
      {sub.status === 'active' ? (
        <p className="sheet-msg">اشتراكك فعّال حتى <bdi dir="ltr">{sub.expires?.slice(0, 10) || '—'}</bdi></p>
      ) : (
        <p className="sheet-msg">{guest ? 'سجّل بريدك أولاً، ثم أرسله لطلب الاشتراك.' : 'انسخ بريدك وأرسله لطلب الاشتراك.'}</p>
      )}
      <div className="sheet-actions">
        {guest ? (
          <button className="primary" onClick={() => { onClose(); onLinkEmail(); }}>تسجيل البريد</button>
        ) : (
          <button className="primary" onClick={copy}>نسخ البريد</button>
        )}
        <button className="ghost" onClick={onClose}>إغلاق</button>
      </div>
    </Sheet>
  );
}
