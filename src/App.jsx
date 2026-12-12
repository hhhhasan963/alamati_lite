import { useCallback, useEffect, useRef, useState } from 'react';
import Splash from './components/Splash.jsx';
import Stepper from './components/Stepper.jsx';
import { SideNav, TabBar } from './components/Nav.jsx';
import Faculty from './pages/Faculty.jsx';
import Department from './pages/Department.jsx';
import StudentId from './pages/StudentId.jsx';
import Searching from './pages/Searching.jsx';
import Result from './pages/Result.jsx';
import NotFound from './pages/NotFound.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import logo from './assets/logo.png';
import { FACULTIES } from './data/faculties.js';
import { APP_VERSION } from './version.js';
import { useAndroidBack } from './hooks/useAndroidBack.js';
import { useOnline } from './hooks/useOnline.js';
import { useToast } from './hooks/useToast.js';
import { OfflineError, fetchStudent } from './lib/api.js';
import { clearCache, loadCache, saveCache } from './lib/cache.js';
import { handleBack } from './lib/backStack.js';
import { useSettings } from './lib/SettingsContext.jsx';
import { clearSelection, loadSelection, saveSelection } from './lib/storage.js';

const SEARCH_MS = 3000; // مدة «جاري البحث» عند أول بحث
const REFRESH_MS = 1200; // مدة محاكاة التحديث

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// اختيار محفوظ + نسخة محفوظة من النتيجة؟ نبدأ من صفحة النتيجة مباشرة (تحت شاشة البداية)
function initial() {
  const saved = loadSelection();
  if (!saved) return { saved: null, data: null };
  const cache = loadCache(saved.studentId);
  return { saved, data: cache ? { student: cache.student, fetchedAt: cache.fetchedAt } : null };
}

export default function App() {
  const { settings } = useSettings();
  const [init] = useState(initial);
  const saved = init.saved;

  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState('home'); // home | profile | settings
  const [step, setStep] = useState(saved ? (init.data ? 'result' : 'searching') : 'faculty'); // faculty → department → id → searching → result
  const [faculty, setFaculty] = useState(saved?.faculty ?? null);
  const [department, setDepartment] = useState(saved?.department ?? '');
  const [studentId, setStudentId] = useState(saved?.studentId ?? '');
  const [registered, setRegistered] = useState(!!saved);
  const [data, setData] = useState(init.data); // { student|null, fetchedAt } أو { error:'offline' }
  const [refreshing, setRefreshing] = useState(false);
  const [toast, showToast] = useToast();
  const online = useOnline();

  const student = data?.student ?? null;
  const onSplashDone = useCallback(() => setBooting(false), []);

  // ---- بحث جديد: ننسى الاختيارات والنسخة المحفوظة ونبدأ من اختيار الكلية
  const restart = useCallback(() => {
    clearSelection();
    clearCache();
    setFaculty(null);
    setDepartment('');
    setStudentId('');
    setRegistered(false);
    setData(null);
    setStep('faculty');
    setTab('home');
  }, []);

  // ---- الرجوع خطوة واحدة (نفس منطق السهم وزر أندرويد)
  const back = useCallback(() => {
    if (step === 'department') setStep('faculty');
    else if (step === 'id') setStep('department');
    else if (step === 'searching') setStep('id');
    else if (step === 'result') {
      if (student) restart();
      else setStep('id');
    }
  }, [step, student, restart]);

  // ---- أول بحث: ننتظر 3 ثوانٍ على الأقل ثم نعرض النتيجة (أو خطأ الاتصال)
  useEffect(() => {
    if (step !== 'searching') return undefined;
    let dead = false;
    Promise.all([fetchStudent(studentId, faculty.name, department).catch((e) => e), sleep(SEARCH_MS)]).then(([r]) => {
      if (dead) return;
      if (r instanceof Error) {
        setData({ error: r instanceof OfflineError ? 'offline' : 'error' });
      } else {
        const d = { student: r, fetchedAt: Date.now() };
        setData(d);
        if (r) saveCache({ studentId, student: r, fetchedAt: d.fetchedAt });
      }
      setStep('result');
    });
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // ---- تحديث النتيجة (زر التحديث، السحب للأسفل، أو تلقائياً عند الفتح)
  const sel = useRef({});
  sel.current = { faculty, department, studentId };
  const busy = useRef(false);
  const refresh = useCallback(
    async ({ silent = false } = {}) => {
      const s = sel.current;
      if (busy.current || !s.faculty || !s.studentId) return;
      busy.current = true;
      setRefreshing(true);
      try {
        const r = await fetchStudent(s.studentId, s.faculty.name, s.department, { delay: REFRESH_MS });
        const d = { student: r, fetchedAt: Date.now() };
        setData(d);
        if (r) saveCache({ studentId: s.studentId, student: r, fetchedAt: d.fetchedAt });
        else clearCache();
        if (!silent) showToast('تم التحديث');
      } catch (e) {
        showToast(e instanceof OfflineError ? 'لا يوجد اتصال — يعرض آخر نسخة محفوظة' : 'تعذّر التحديث');
      } finally {
        busy.current = false;
        setRefreshing(false);
      }
    },
    [showToast]
  );

  // تحديث تلقائي مرة واحدة بعد شاشة البداية (إن كان مفعّلاً وكان الإنترنت متوفراً)
  const started = useRef(false);
  useEffect(() => {
    if (booting || started.current) return;
    started.current = true;
    if (saved && init.data && settings.autoRefresh && navigator.onLine !== false) refresh({ silent: true });
  }, [booting, saved, init.data, settings.autoRefresh, refresh]);

  // ---- زر رجوع أندرويد: يتجاهل أثناء شاشة البداية، يغلق النوافذ أولاً، ثم يعود للعلامات، ثم يرجع خطوة
  const state = useRef({});
  state.current = { booting, step, tab, back, setTab };
  useAndroidBack(
    () => {
      const s = state.current;
      if (s.booting) return true;
      if (handleBack()) return true;
      if (s.tab !== 'home') {
        s.setTab('home');
        return true;
      }
      if (s.step === 'faculty') return false;
      s.back();
      return true;
    },
    () => showToast('اضغط مرة أخرى للخروج')
  );

  const selection = registered && faculty && studentId ? { faculty, department, studentId } : null;

  return (
    <>
      <div className="shell">
        <aside className="brand">
          <img src={logo} alt="" draggable="false" />
          <h1>أهلاً بكم في تطبيق علاماتي لايت</h1>
          <SideNav tab={tab} onTab={setTab} />
          {tab === 'home' && <Stepper step={step} faculty={faculty} department={department} studentId={studentId} />}
          <small className="brand-ver">الإصدار <bdi dir="ltr">{APP_VERSION}</bdi></small>
        </aside>

        <div className="content">
          <div className="pane" hidden={tab !== 'home'}>
            {step === 'faculty' && (
              <Faculty
                onPick={(name) => {
                  setFaculty(FACULTIES.find((f) => f.name === name));
                  setStep('department');
                }}
              />
            )}
            {step === 'department' && (
              <Department
                faculty={faculty}
                onBack={back}
                onPick={(d) => {
                  setDepartment(d);
                  setStep('id');
                }}
              />
            )}
            {step === 'id' && (
              <StudentId
                faculty={faculty}
                department={department}
                initial={studentId}
                onBack={back}
                onSubmit={(id) => {
                  setStudentId(id);
                  saveSelection({ facultyId: faculty.id, department, studentId: id });
                  setRegistered(true);
                  setData(null);
                  setStep('searching');
                }}
              />
            )}
            {step === 'searching' && <Searching onBack={back} />}
            {step === 'result' &&
              (student ? (
                <Result
                  student={student}
                  fetchedAt={data.fetchedAt}
                  refreshing={refreshing}
                  online={online}
                  active={tab === 'home' && !booting}
                  onRefresh={() => refresh()}
                  onNewSearch={restart}
                  onToast={showToast}
                />
              ) : (
                <NotFound
                  kind={data?.error}
                  faculty={faculty}
                  department={department}
                  studentId={studentId}
                  onEditId={() => setStep('id')}
                  onRetry={() => setStep('searching')}
                  onRestart={restart}
                />
              ))}
          </div>

          <div className="pane" hidden={tab !== 'profile'}>
            <Profile
              selection={selection}
              student={student}
              fetchedAt={data?.fetchedAt}
              onOpenGrades={() => setTab('home')}
              onSignOut={() => {
                restart();
                showToast('تم تغيير الطالب');
              }}
              onToast={showToast}
            />
          </div>

          <div className="pane" hidden={tab !== 'settings'}>
            <Settings
              fetchedAt={data?.fetchedAt}
              hasSaved={registered}
              onClearData={() => {
                restart();
                showToast('تم مسح البيانات المحفوظة');
              }}
            />
          </div>
        </div>
      </div>

      <TabBar tab={tab} onTab={setTab} />
      {booting && <Splash onDone={onSplashDone} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </>
  );
}
