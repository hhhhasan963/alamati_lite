import { useEffect, useState } from 'react';
import Hero, { HeroText } from '../components/Hero.jsx';
import { fetchSchedule, savePicked, saveRemind } from '../lib/examApi.js';
import { shareCalendar, shareImage } from '../lib/examExport.js';
import { current, isPass, passMarkFor } from '../lib/grades.js';
import { useProfile, yearOptions } from '../lib/profile.js';
import { scheduleChanged, scheduleKey } from '../lib/nextExam.js';
import Countdown from '../components/Countdown.jsx';

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const at = (s) => new Date(`${s.date}T${s.time || '00:00'}`);
const daysLeft = (s) => Math.round((new Date(`${s.date}T00:00`) - new Date().setHours(0, 0, 0, 0)) / 864e5);
const left = (n) => (n < 0 ? 'انتهى' : n === 0 ? 'اليوم' : n === 1 ? 'غداً' : `بعد ${n} يوم`);

export default function Schedule({ student, active, onBack, onToast }) {
  const key = scheduleKey(student);
  const [data, setData] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  });
  const [picking, setPicking] = useState(null);
  const [failed, setFailed] = useState(false);
  const keep = (d) => {
    setData(d);
    localStorage.setItem(key, JSON.stringify(d));
    scheduleChanged();
  };
  useEffect(() => {
    if (!active) return;
    fetchSchedule().then((d) => { keep(d); setFailed(false); }, () => setFailed(true));
  }, [active]);

  const exam = data?.mode !== 'classes';
  const title = exam ? 'برنامج الامتحان' : 'برنامج الدوام';
  const pass = passMarkFor(student.faculty);
  const passed = new Set(current(student).filter((c) => isPass(c, pass)).map((c) => c.name));
  // غير الناجحة (راسبة أو لم تُقدَّم) من السنوات السابقة وسنة الطالب وسنة واحدة بعدها
  const profile = useProfile(student);
  const years = yearOptions(student, student.faculty);
  const myYear = years.includes(profile.year) ? profile.year : years[0];
  const open = (data?.courses || []).filter((c) => !passed.has(c.name) && (c.year || 0) <= myYear + 1);
  const rows = (data?.slots || [])
    .filter((s) => data.picked.includes(s.course_id) && open.some((c) => c.id === s.course_id))
    .map((s) => ({ ...s, id: s.course_id, name: open.find((c) => c.id === s.course_id).name }))
    .sort((a, b) => (exam ? at(a) - at(b) : a.day - b.day || String(a.time).localeCompare(b.time)));
  const clash = (r) => rows.some((x) => x !== r && x.time === r.time && (exam ? x.date === r.date : x.day === r.day));
  const info = (r) => [exam ? `${DAYS[at(r).getDay()]} ${r.date.split('-').reverse().join('/')}` : DAYS[r.day], r.time?.slice(0, 5), r.room && `القاعة ${r.room}`].filter(Boolean).join(' · ');
  const next = exam && rows.find((r) => at(r) > Date.now());
  const save = async () => {
    try {
      const picked = await savePicked(picking);
      keep({ ...data, picked: picked || picking });
      setPicking(null);
    } catch {
      onToast('تعذّر الحفظ، تحقق من الاتصال');
    }
  };
  const remind = async (time) => {
    try {
      keep({ ...data, remind: await saveRemind(time || null) });
    } catch {
      onToast('تعذّر الحفظ، تحقق من الاتصال');
    }
  };
  const share = (fn) => fn(title, rows.map((r) => ({ ...r, info: info(r) }))).catch(() => onToast('تعذّرت المشاركة'));

  const noData = !!data && (!!data.closed || !data.slots.length);

  return (
    <main className="screen">
      <Hero onBack={picking ? () => setPicking(null) : onBack} title={title} active={active} sig={title + rows.length}>
        <HeroText title={picking ? 'اختر موادك' : title} sub={picking ? 'مواد قسمك غير الناجحة' : student.department} />
      </Hero>
      {failed && data && !noData && <p className="nbx-note">تعذّر التحديث. المعروض آخر نسخة محفوظة.</p>}
      {!data || noData ? (
        <p className="sched-empty">
          {noData ? 'لا توجد بيانات لقسمك حالياً ... نعمل على تحديث البيانات بأقرب وقت' : failed ? 'تعذّر تحميل البرنامج، تأكد من الاتصال' : 'جاري تحميل البرنامج...'}
        </p>
      ) : picking ? (
        <>
          {open.map((c) => (
            <label className="nbx-card nbx-opt" key={c.id}>
              <span>{c.name}</span>
              <input type="checkbox" checked={picking.includes(c.id)} onChange={(e) => setPicking(e.target.checked ? [...picking, c.id] : picking.filter((i) => i !== c.id))} />
            </label>
          ))}
          <button className="primary" onClick={save}>حفظ ({picking.length})</button>
        </>
      ) : (
        <>
          {next && (
            <section className="nbx-card unread">
              <small>الامتحان القادم</small>
              <h3>{next.name}</h3>
              <p>باقي للمادة</p>
              <Countdown key={next.id} to={at(next).getTime()} />
            </section>
          )}
          {!rows.length && <p className="nbx-note">اختر موادك لعرض مواعيدها.</p>}
          {rows.map((r, i) => (
            <article className="nbx-card" key={i}>
              <h3>{r.name}</h3>
              <p>{info(r)}</p>
              <small>{clash(r) ? 'تعارض في الموعد' : exam ? left(daysLeft(r)) : ''}</small>
            </article>
          ))}
          <button className="primary" disabled={!data || !!data.closed} onClick={() => setPicking(data.picked)}>إضافة أو إزالة مواد</button>
          {data && !data.closed && exam && (
            <section className="pfields">
              <label>
                <span>تذكيرك قبل الامتحان بيوم</span>
                <select value={data.remind || ''} onChange={(e) => remind(e.target.value)}>
                  <option value="">دون تذكير</option>
                  {[...new Set([data.remind, '08:00', '12:00', '15:00', '18:00', '20:00', '22:00'].filter(Boolean))].sort().map((t) => (
                    <option key={t} value={t}>الساعة {t} بتوقيت دمشق</option>
                  ))}
                </select>
              </label>
            </section>
          )}
          {rows.length > 0 && (
            <div className="nbx-row">
              <button className="ghost" onClick={() => share(shareImage)}>مشاركة صورة</button>
              {exam && <button className="ghost" onClick={() => share(shareCalendar)}>إضافة للتقويم</button>}
            </div>
          )}
        </>
      )}
    </main>
  );
}
