import { useProfile, yearOptions } from '../lib/profile.js';
import { yearName } from '../lib/api.js';

export default function ProfileFields({ student, selection }) {
  const p = useProfile(student);
  const years = yearOptions(student, selection.faculty.name);
  const year = years.includes(p.year) ? p.year : years[0]; // لا سنة أقدم من الحالية
  const fixed = (label, value) => (
    <label>
      <span>{label}</span>
      <input value={value} readOnly disabled />
    </label>
  );
  return (
    <section className="pfields">
      <label>
        <span>الاسم الأول</span>
        <input value={p.first} maxLength={30} onChange={(e) => p.update({ first: e.target.value })} />
      </label>
      <label>
        <span>الكنية</span>
        <input value={p.last} maxLength={60} onChange={(e) => p.update({ last: e.target.value })} />
      </label>
      {fixed('الكلية', selection.faculty.name)}
      {fixed('القسم', selection.department)}
      {fixed('الرقم الجامعي', selection.studentId)}
      <label>
        <span>السنة</span>
        <select value={year} onChange={(e) => p.update({ year: Number(e.target.value) })}>
          {years.map((y) => (
            <option key={y} value={y}>{yearName(y)}</option>
          ))}
        </select>
      </label>
    </section>
  );
}
