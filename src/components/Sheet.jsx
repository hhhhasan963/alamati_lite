import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { pushBack } from '../lib/backStack.js';
import Icon from './Icon.jsx';

// نافذة سفلية (على الشاشات الكبيرة تظهر في الوسط). زر الرجوع في أندرويد وEsc يغلقانها.
export default function Sheet({ open, onClose, title, children }) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const off = pushBack(() => close.current());
    const key = (e) => e.key === 'Escape' && close.current();
    window.addEventListener('keydown', key);
    return () => {
      off();
      window.removeEventListener('keydown', key);
    };
  }, [open]);

  if (!open) return null;
  // نرسمها في body كي لا تحبسها طبقات الصفحة (الشريط السفلي يظهر فوقها لولا ذلك)
  return createPortal(
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className="sheet-head">
          <h3>{title}</h3>
          <button className="iconbtn sm" onClick={onClose} aria-label="إغلاق"><Icon name="x" size={18} /></button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

// نافذة تأكيد
export function ConfirmSheet({ open, title, message, confirmLabel, onConfirm, onClose }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="sheet-msg">{message}</p>
      <div className="sheet-actions">
        <button className="primary danger" onClick={onConfirm}>{confirmLabel}</button>
        <button className="ghost" onClick={onClose}>إلغاء</button>
      </div>
    </Sheet>
  );
}
