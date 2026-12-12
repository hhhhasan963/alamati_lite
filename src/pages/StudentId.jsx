import { useState } from 'react';
import TopBar from '../components/TopBar.jsx';

// يحوّل الأرقام العربية (٠-٩ و۰-۹) إلى لاتينية ويحذف أي غير رقم
const clean = (s) =>
  s
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/\D/g, '');

export default function StudentId({ faculty, department, initial = '', onSubmit, onBack }) {
  const [id, setId] = useState(initial); // يحتفظ بالرقم عند الرجوع إليه
  const ok = id.length > 0;

  const submit = (e) => {
    e.preventDefault();
    if (ok) onSubmit(id);
  };

  return (
    <main className="screen">
      <TopBar title="الرقم الجامعي" onBack={onBack} />
      <p className="crumb">{faculty.name} · {department}</p>
      <form className="idform" onSubmit={submit}>
        <label htmlFor="sid">أدخل رقمك الجامعي</label>
        <input
          id="sid"
          value={id}
          onChange={(e) => setId(clean(e.target.value))}
          inputMode="numeric"
          maxLength={15}
          autoComplete="off"
          dir="ltr"
          placeholder="0000000"
          autoFocus
        />
        <button className="primary" type="submit" disabled={!ok}>
          بحث
        </button>
      </form>
    </main>
  );
}
