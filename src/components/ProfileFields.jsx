import { useProfile, yearOptions } from '../lib/profile.js';
import { yearName } from '../lib/api.js';

export default function ProfileFields({ student, selection }) {
  const p = useProfile(student);
  const years = yearOptions(student, selection.faculty.name);
  const year = years.includes(p.year) ? p.year : years[0]; // لا سنة أقدم من الحالية
  return (
    <section className="pfields">
      <dl className="nbx-card pfixed">
        <dt>الكلية</dt><dd>{selection.faculty.name}</dd>
        <dt>القسم</dt><dd>{selection.department}</dd>
        <dt>الرقم الجامعي</dt><dd><bdi dir="ltr">{selection.studentId}</bdi></dd>
      </dl>
      <label>
        <span>الاسم الأول</span>
        <input value={p.first} maxLength={30} onChange={(e) => p.update({ first: e.target.value })} />
      </label>
      <label>
        <span>الكنية</span>
        <input value={p.last} maxLength={60} onChange={(e) => p.update({ last: e.target.value })} />
      </label>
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
