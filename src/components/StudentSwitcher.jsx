import { useSub } from '../lib/sub.js';

export default function StudentSwitcher({ current, onSwitch, onAdd }) {
  const { status, list, max, count } = useSub();
  if (status !== 'active') return null;
  return (
    <section className="nbx-card">
      <small>طلاب الاشتراك</small>
      <div className="nbx-chips">
        {list.map((s) => (
          <button key={s.departmentId + ':' + s.id} aria-pressed={String(s.id) === String(current)} onClick={() => onSwitch(s)}>{s.name}</button>
        ))}
        {Math.max(count, list.length) < max && <button onClick={onAdd}>+ إضافة طالب</button>}
      </div>
    </section>
  );
}
