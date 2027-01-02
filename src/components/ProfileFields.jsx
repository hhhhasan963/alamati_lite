import { useState } from 'react';
import Sheet from './Sheet.jsx';
import { useProfile, yearOptions } from '../lib/profile.js';
import { yearName } from '../lib/api.js';
import { sessionInfo } from '../lib/auth.js';
import { savePhone } from '../lib/phone.js';

export default function ProfileFields({ student, selection }) {
  const p = useProfile(student);
  const years = yearOptions(student, selection.faculty.name);
  const year = years.includes(p.year) ? p.year : years[0]; // لا سنة أقدم من الحالية
  const [form, setForm] = useState(null);
  const { email } = sessionInfo();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const row = (label, value, ltr) => (
    <>
      <dt>{label}</dt>
      <dd>{ltr ? <bdi dir="ltr">{value}</bdi> : value}</dd>
    </>
  );
  const digits = form?.phone.replace(/\D/g, '').length || 0;
  const badPhone = !!form?.phone && (digits < 8 || digits > 15);
  const save = () => {
    if (form.phone !== (p.phone || '')) savePhone(form.phone);
    p.update({ first: form.first.trim(), last: form.last.trim(), year: Number(form.year), phone: form.phone });
    setForm(null);
  };
  return (
    <section className="pfields">
      <div className="nbx-card">
        <dl className="pinfo">
          {row('الاسم', `${p.first} ${p.last}`.trim() || student.name)}
          {row('الكلية', selection.faculty.name)}
          {row('القسم', selection.department)}
          {row('الرقم الجامعي', selection.studentId, true)}
          {row('السنة', yearName(year))}
          {row('واتساب', p.phone || 'لم يُضف', !!p.phone)}
          {email && row('البريد', email, true)}
        </dl>
      </div>
      <button className="ghost" onClick={() => setForm({ first: p.first, last: p.last, year, phone: p.phone || '' })}>تعديل</button>
      <Sheet open={!!form} onClose={() => setForm(null)} title="تعديل بياناتك">
        {form && (
          <div className="pfields">
            <label><span>الاسم الأول</span><input value={form.first} maxLength={30} onChange={set('first')} /></label>
            <label><span>الكنية</span><input value={form.last} maxLength={60} onChange={set('last')} /></label>
            <label>
              <span>السنة</span>
              <select value={form.year} onChange={set('year')}>
                {years.map((y) => <option key={y} value={y}>{yearName(y)}</option>)}
              </select>
            </label>
            <label>
              <span>رقم الواتساب</span>
              <input type="tel" dir="ltr" inputMode="tel" maxLength={16} placeholder="+9639xxxxxxxx" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/[^\d+]/g, '') })} />
            </label>
            <p className="nbx-note">رقم الواتساب اختياري، ويُرسل إلى إدارة التطبيق للتواصل معك. امسحه لحذفه.</p>
            {badPhone && <p className="lic-err" role="alert">الرقم غير مكتمل.</p>}
            <button className="primary" disabled={badPhone} onClick={save}>حفظ</button>
          </div>
        )}
      </Sheet>
    </section>
  );
}
