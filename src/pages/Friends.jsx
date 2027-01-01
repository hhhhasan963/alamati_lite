import { useEffect, useState } from 'react';
import Hero, { HeroText } from '../components/Hero.jsx';
import Result from './Result.jsx';
import { claimStudent, fetchStudent, lookupStudent } from '../lib/api.js';
import { findDepartment, useCatalog, FACULTIES } from '../data/faculties.js';
import { friendCache, friendKey, friendsOf, saveFriend } from '../lib/friends.js';
import { refreshSub, useSub } from '../lib/sub.js';

export default function Friends({ online, onBack, onToast }) {
  const sub = useSub();
  useCatalog();
  const friends = friendsOf(sub.list);
  const max = Math.max(0, sub.max - 1);
  const [view, setView] = useState(null); // { friend, student, at }
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ fac: '', dep: '', id: '' });
  const [found, setFound] = useState(null);
  useEffect(() => {
    refreshSub();
  }, []);

  const open = async (f) => {
    const saved = friendCache()[friendKey(f)];
    if (saved) setView({ friend: f, student: saved, at: null });
    setBusy(true);
    try {
      const d = await findDepartment(f.departmentId);
      const student = d && (await fetchStudent(f.id, d.faculty.name, d.department, f.departmentId));
      if (!student) throw new Error('none');
      saveFriend(f, student);
      setView({ friend: f, student, at: Date.now() });
    } catch {
      onToast(saved ? 'تعذّر التحديث، المعروض آخر نسخة' : 'تعذّر عرض العلامات');
    }
    setBusy(false);
  };

  const faculty = FACULTIES.find((x) => x.id === form.fac);
  const deptId = faculty?.deptIds[form.dep];
  const search = async () => {
    setBusy(true);
    try {
      const r = await lookupStudent(form.id, deptId);
      if (r.status === 'ok' && r.sub) setFound({ ...form, name: r.name, deptId, facName: faculty.name });
      else onToast(r.status === 'sub_limit' ? 'وصلت إلى عدد أصدقائك المسموح' : r.status === 'not_found' ? 'لم نجد هذا الرقم' : 'لا يمكن إضافة هذا الرقم');
    } catch {
      onToast('تعذّر البحث، حاول لاحقاً');
    }
    setBusy(false);
  };
  const add = async () => {
    setBusy(true);
    try {
      await claimStudent(found.id, found.facName, found.dep, found.deptId);
      await refreshSub();
      setFound(null);
      setForm({ fac: '', dep: '', id: '' });
      onToast('أُضيف صديقك');
    } catch {
      onToast('تعذّرت الإضافة، حاول لاحقاً');
    }
    setBusy(false);
  };

  if (view)
    return (
      <Result heading="علامات صديقك" student={view.student} fetchedAt={view.at} refreshing={busy} online={online} active onRefresh={() => open(view.friend)} onBack={() => setView(null)} onToast={onToast} />
    );
  return (
    <main className="screen">
      <Hero onBack={onBack} title="أصدقاؤك" active sig={'friends' + friends.length}>
        <HeroText title="أصدقاؤك" sub={`${friends.length} من ${max}`} />
      </Hero>
      {friends.map((f) => (
        <button className="ghost" key={friendKey(f)} disabled={busy} onClick={() => open(f)}>{f.name}</button>
      ))}
      {!friends.length && <p className="nbx-note">لم تضف أصدقاء بعد.</p>}
      {sub.status === 'active' && friends.length < max && (
        <section className="pfields">
          <label>
            <span>كلية صديقك</span>
            <select value={form.fac} onChange={(e) => { setForm({ fac: e.target.value, dep: '', id: form.id }); setFound(null); }}>
              <option value="">اختر</option>
              {FACULTIES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
          <label>
            <span>قسمه</span>
            <select value={form.dep} onChange={(e) => { setForm({ ...form, dep: e.target.value }); setFound(null); }}>
              <option value="">اختر</option>
              {faculty?.departments.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </label>
          <label>
            <span>رقمه الجامعي</span>
            <input inputMode="numeric" value={form.id} onChange={(e) => { setForm({ ...form, id: e.target.value.replace(/\D/g, '') }); setFound(null); }} />
          </label>
          {found ? (
            <>
              <p className="nbx-note">هل تضيف {found.name}؟ لا يمكنك تبديله بنفسك لاحقاً.</p>
              <button className="primary" disabled={busy} onClick={add}>نعم، أضفه</button>
            </>
          ) : (
            <button className="primary" disabled={busy || !deptId || !form.id} onClick={search}>بحث</button>
          )}
        </section>
      )}
    </main>
  );
}
