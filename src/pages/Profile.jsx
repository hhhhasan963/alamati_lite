import { useMemo, useState } from 'react';
import TopBar from '../components/TopBar.jsx';
import ScoreRing from '../components/ScoreRing.jsx';
import Icon from '../components/Icon.jsx';
import { ConfirmSheet } from '../components/Sheet.jsx';
import { fmt, gradeOf, stats } from '../lib/grades.js';
import { ago, stamp } from '../lib/time.js';

async function copyText(t) {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = t;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

// الملف الشخصي: بيانات الطالب المسجَّل + ملخص أكاديمي + تسجيل الخروج (نسيان الطالب)
export default function Profile({ selection, student, fetchedAt, onOpenGrades, onSignOut, onToast }) {
  const [confirm, setConfirm] = useState(false);
  const all = useMemo(() => (student ? student.semesters.flatMap((s) => s.courses) : []), [student]);
  const total = useMemo(() => stats(all), [all]);
  const best = useMemo(() => all.reduce((m, c) => (!m || c.total > m.total ? c : m), null), [all]);
  const worst = useMemo(() => all.reduce((m, c) => (!m || c.total < m.total ? c : m), null), [all]);

  if (!selection) {
    return (
      <main className="screen">
        <TopBar title="الملف الشخصي" />
        <div className="center-msg">
          <div className="empty-ico" aria-hidden="true"><Icon name="user" size={34} /></div>
          <p className="big">لا يوجد طالب مسجَّل</p>
          <p className="crumb">ابحث عن علاماتك أولاً وسيظهر ملفك هنا</p>
          <button className="primary" onClick={onOpenGrades}>اختيار الكلية والبحث</button>
        </div>
      </main>
    );
  }

  const g = gradeOf(total.avg);
  const copy = async () => onToast((await copyText(selection.studentId)) ? 'تم نسخ الرقم الجامعي' : 'تعذّر النسخ');

  return (
    <main className="screen">
      <TopBar title="الملف الشخصي" />

      <section className="student big">
        <div className="avatar" aria-hidden="true">{student ? student.name.trim()[0] : <Icon name="user" size={30} />}</div>
        <div>
          <h2>{student ? student.name : 'طالب بدون علامات'}</h2>
          <p>{selection.faculty.name} · {selection.department}</p>
          {student && <p>{student.year}</p>}
          <p className="idline">
            الرقم الجامعي <bdi dir="ltr">{selection.studentId}</bdi>
            <button className="copy" onClick={copy} aria-label="نسخ الرقم الجامعي"><Icon name="copy" size={16} /></button>
          </p>
        </div>
      </section>

      {student ? (
        <>
          <section className={'summary t-' + g.tone}>
            <div className="ring-wrap">
              <ScoreRing value={total.avg} tone={g.tone} />
              <div className="ring-num"><b>{fmt(total.avg)}</b><span>المعدل العام</span></div>
            </div>
            <ul className="kpis">
              <li><b>{g.label}</b><span>التقدير العام</span></li>
              <li><b>{total.passedCredits}/{total.credits}</b><span>ساعات منجزة</span></li>
              <li><b>{student.semesters.length}</b><span>الفصول</span></li>
            </ul>
          </section>

          <div className="hl-grid">
            {best && (
              <div className="hl t-ex">
                <span>أفضل مادة</span>
                <b>{best.name}</b>
                <em>{best.total}</em>
              </div>
            )}
            {worst && (
              <div className={'hl ' + 't-' + gradeOf(worst.total).tone}>
                <span>أضعف مادة</span>
                <b>{worst.name}</b>
                <em>{worst.total}</em>
              </div>
            )}
          </div>
        </>
      ) : (
        <p className="crumb">لم يتم العثور على علامات لهذا الرقم</p>
      )}

      {fetchedAt && <p className="updated" title={stamp(fetchedAt)}><i aria-hidden="true" />آخر تحديث: {ago(fetchedAt)} · <bdi>{stamp(fetchedAt)}</bdi></p>}

      <div className="stack">
        <button className="primary" onClick={onOpenGrades}>عرض العلامات</button>
        <button className="ghost danger" onClick={() => setConfirm(true)}><Icon name="logout" size={18} /> تغيير الطالب</button>
      </div>

      <ConfirmSheet
        open={confirm}
        title="تغيير الطالب؟"
        message="سيتم حذف الرقم الجامعي والنسخة المحفوظة من هذا الجهاز، وستبدأ من اختيار الكلية."
        confirmLabel="نعم، غيّر الطالب"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          onSignOut();
        }}
      />
    </main>
  );
}
