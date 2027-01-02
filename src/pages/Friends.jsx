import { useEffect, useRef, useState } from 'react';
import Hero, { HeroText } from '../components/Hero.jsx';
import Result from './Result.jsx';
import Faculty from './Faculty.jsx';
import Department from './Department.jsx';
import StudentId from './StudentId.jsx';
import { pushBack } from '../lib/backStack.js';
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
  // إضافة صديق بنفس شاشات التسجيل الأولى: الكلية ← القسم ← الرقم ← التأكيد
  const [step, setStep] = useState(null); // null | faculty | department | id | confirm
  const [pick, setPick] = useState({ faculty: null, department: '', id: '' });
  const [found, setFound] = useState(null);
  const BACK = { faculty: null, department: 'faculty', id: 'department', confirm: 'id' };
  // رقم آخر طلب: مغادرة الشاشة تزيده، فيُهمل الرد المتأخر
  const req = useRef(0);
  const cancel = () => {
    req.current += 1;
    setBusy(false);
  };
  useEffect(() => () => { req.current += 1; }, []);
  const closeView = () => {
    cancel();
    setView(null);
  };
  useEffect(() => (view ? pushBack(closeView) : undefined), [!!view]);
  useEffect(() => {
    cancel();
    window.scrollTo(0, 0);
    return step ? pushBack(() => setStep(BACK[step])) : undefined;
  }, [step]);
  useEffect(() => {
    refreshSub();
  }, []);

  const open = async (f) => {
    const ticket = ++req.current;
    const saved = friendCache()[friendKey(f)];
    if (saved) setView({ friend: f, student: saved, at: null });
    setBusy(true);
    try {
      const d = await findDepartment(f.departmentId);
      const student = d && (await fetchStudent(f.id, d.faculty.name, d.department, f.departmentId));
      if (!student) throw new Error('none');
      saveFriend(f, student);
      if (ticket !== req.current) return;
      setView({ friend: f, student, at: Date.now() });
    } catch {
      if (ticket !== req.current) return;
      onToast(saved ? 'تعذّر التحديث، المعروض آخر نسخة' : 'تعذّر عرض العلامات');
    }
    setBusy(false);
  };

  const search = async (id) => {
    if (busy) return;
    const ticket = ++req.current;
    setBusy(true);
    setPick((p) => ({ ...p, id }));
    try {
      const { faculty, department } = pick;
      const deptId = faculty.deptIds[department];
      const r = await lookupStudent(id, deptId);
      if (ticket !== req.current) return;
      if (friends.some((x) => x.id === id && x.departmentId === deptId)) onToast('هذا الصديق مضاف من قبل');
      else if (r.status === 'ok' && r.bound) onToast('هذا رقمك أنت');
      else if (r.status === 'ok' && r.sub) {
        setFound({ id, name: r.name, deptId, facName: faculty.name, dep: department });
        setStep('confirm');
      } else onToast(r.status === 'sub_limit' ? 'وصلت إلى عدد أصدقائك المسموح' : r.status === 'not_found' ? 'لم نجد هذا الرقم' : 'لا يمكن إضافة هذا الرقم');
    } catch {
      if (ticket !== req.current) return;
      onToast('تعذّر البحث، حاول لاحقاً');
    }
    setBusy(false);
  };
  const add = async () => {
    const ticket = ++req.current;
    setBusy(true);
    try {
      await claimStudent(found.id, found.facName, found.dep, found.deptId);
      await refreshSub();
      if (ticket === req.current) setStep(null);
      onToast('أُضيف صديقك');
    } catch {
      onToast('تعذّرت الإضافة، حاول لاحقاً');
    }
    setBusy(false);
  };

  if (view)
    return (
      <Result heading="علامات صديقك" student={view.student} fetchedAt={view.at} refreshing={busy} online={online} active onRefresh={() => open(view.friend)} onBack={closeView} onToast={onToast} />
    );
  if (step === 'faculty')
    return <Faculty active onCancel={() => setStep(null)} onPick={(name) => { setPick({ faculty: FACULTIES.find((x) => x.name === name), department: '', id: '' }); setStep('department'); }} />;
  if (step === 'department')
    return <Department active faculty={pick.faculty} onBack={() => setStep('faculty')} onPick={(department) => { setPick({ ...pick, department }); setStep('id'); }} />;
  if (step === 'id')
    return <StudentId active faculty={pick.faculty} department={pick.department} initial={pick.id} sub="أدخل الرقم الجامعي لصديقك" onBack={() => setStep('department')} onSubmit={search} />;
  if (step === 'confirm')
    return (
      <main className="screen">
        <Hero onBack={() => setStep('id')} title="إضافة صديق" active sig="confirm">
          <HeroText badge={`${found.facName} · ${found.dep}`} title="إضافة صديق" sub="تأكد أنه صديقك" />
        </Hero>
        <section className="nbx-card">
          <p>وجدنا علامات للطالب</p>
          <h3>{found.name}</h3>
          <small>الرقم الجامعي <bdi dir="ltr">{found.id}</bdi></small>
        </section>
        <p className="nbx-note">بعد الإضافة لا يمكنك تبديله بنفسك.</p>
        <button className="primary" disabled={busy} onClick={add}>إضافة</button>
        <button className="ghost" disabled={busy} onClick={() => setStep('id')}>تغيير</button>
      </main>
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
        <button className="primary" onClick={() => { setPick({ faculty: null, department: '', id: '' }); setStep('faculty'); }}>إضافة صديق</button>
      )}
      {sub.status === 'active' && friends.length >= max && <p className="nbx-note">وصلت إلى عدد أصدقائك المسموح.</p>}
    </main>
  );
}
