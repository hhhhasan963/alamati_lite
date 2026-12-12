import { useEffect, useState } from 'react';
import Sheet from './Sheet.jsx';
import Icon from './Icon.jsx';
import { Segmented } from './Controls.jsx';
import { canvasToBlob, renderResultCanvas } from '../lib/render.js';
import { canvasToPdf } from '../lib/pdf.js';
import { shareBlob } from '../lib/share.js';

// نافذة المشاركة: اختيار الفصل المعروض أو كل الفصول، ثم صورة PNG أو ملف PDF
export default function ShareSheet({ open, onClose, student, semIndex, fetchedAt, onToast }) {
  const [scope, setScope] = useState('current');
  const [busy, setBusy] = useState(null);

  // في كل مرة تُفتح النافذة نبدأ من «الفصل المعروض»
  useEffect(() => {
    if (open) setScope('current');
  }, [open]);

  const go = async (kind) => {
    setBusy(kind);
    try {
      const sems = scope === 'all' ? student.semesters : [student.semesters[semIndex]];
      const cv = await renderResultCanvas({ student, semesters: sems, fetchedAt });
      const tag = scope === 'all' ? 'all' : `sem${semIndex + 1}`;
      const blob = kind === 'png' ? await canvasToBlob(cv, 'image/png') : await canvasToPdf(cv);
      const r = await shareBlob(blob, `alamati-${student.id}-${tag}.${kind}`, 'علاماتي لايت');
      if (r === 'downloaded') onToast('تم تنزيل الملف');
      if (r !== 'cancelled') onClose();
    } catch {
      onToast('تعذّر تجهيز الملف');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet open={open} onClose={busy ? () => {} : onClose} title="مشاركة النتيجة">
      <Segmented
        label="المحتوى"
        value={scope}
        onChange={setScope}
        options={[{ value: 'current', label: 'الفصل المعروض' }, { value: 'all', label: 'كل الفصول' }]}
      />
      <div className="share-opts">
        <button className="share-opt" onClick={() => go('png')} disabled={!!busy}>
          <Icon name="image" size={26} />
          <b>صورة</b>
          <small>{busy === 'png' ? 'جاري التجهيز...' : 'PNG'}</small>
        </button>
        <button className="share-opt" onClick={() => go('pdf')} disabled={!!busy}>
          <Icon name="file" size={26} />
          <b>ملف PDF</b>
          <small>{busy === 'pdf' ? 'جاري التجهيز...' : 'صفحة واحدة'}</small>
        </button>
      </div>
    </Sheet>
  );
}
