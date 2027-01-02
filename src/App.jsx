import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Splash from './components/Splash.jsx';
import Stepper from './components/Stepper.jsx';
import { SideNav, TabBar } from './components/Nav.jsx';
import Home from './pages/Home.jsx';
import Faculty from './pages/Faculty.jsx';
import Department from './pages/Department.jsx';
import StudentId from './pages/StudentId.jsx';
import Searching from './pages/Searching.jsx';
import Result from './pages/Result.jsx';
import NotFound from './pages/NotFound.jsx';
import Profile from './pages/Profile.jsx';
import Settings from './pages/Settings.jsx';
import Privacy from './pages/Privacy.jsx';
import Onboarding from './components/Onboarding.jsx';
import ClaimSheet from './components/ClaimSheet.jsx';
import LicenseSheet from './components/LicenseSheet.jsx';
import logo from './assets/logo.png';
import { FACULTIES, findDepartment, loadCatalog } from './data/faculties.js';
import { BoundNotice, SwitchPrompt } from './components/BoundSheets.jsx';
import Sheet from './components/Sheet.jsx';
import UpdateGate from './components/UpdateGate.jsx';
import NoticeSheet from './components/NoticeSheet.jsx';
import PushPrompt from './components/PushPrompt.jsx';
import { disablePush, enablePush, ensureChannels, pushStep, pushSupported, syncPush, watchPush } from './lib/push.js';
import CaptchaSheet from './components/CaptchaSheet.jsx';
import { APP_VERSION } from './version.js';
import { isMessage, isSubscriptionNotice, openPushUrl } from './lib/pushData.js';
import Subscription from './pages/Subscription.jsx';
import { maybePing } from './lib/ping.js';
import { syncPhone } from './lib/phone.js';
import { INBOX_ENABLED } from './lib/inboxApi.js';
import { loadInbox, startInbox } from './lib/inbox.js';
import Inbox from './pages/Inbox.jsx';
import NotifSettings from './pages/NotifSettings.jsx';
import Schedule from './pages/Schedule.jsx';
import { useHideBadge, useNextExam } from './lib/nextExam.js';
import { useNewMark } from './lib/newMarks.js';
import { EXAMS_ENABLED } from './lib/examApi.js';
import { useAndroidBack } from './hooks/useAndroidBack.js';
import { useOnline } from './hooks/useOnline.js';
import { useToast } from './hooks/useToast.js';
import * as gate from './lib/refreshGate.js';
import { checkStamp } from './lib/stamp.js';
import { BoundError, LimitError, OfflineError, accountLink, accountRestore, accountUnlink, claimStudent, fetchStudent, getBinding, lookupStudent, requestDeletion, ownStudent } from './lib/api.js';
import { errCode, failText } from './lib/errors.js';
import { createAutoRefresher } from './lib/autoRefresh.js';
import { newGuestSession, sessionInfo } from './lib/auth.js';
import AuthScreen from './components/AuthScreen.jsx';
import { clearCache, loadCache, saveCache } from './lib/cache.js';
import { handleBack } from './lib/backStack.js';
import { useSettings } from './lib/SettingsContext.jsx';
import { clearSelection, loadSelection, saveSelection } from './lib/storage.js';
import { inList, purgeExtras, refreshSub, subState, useSub } from './lib/sub.js';
import AccountConflict from './components/AccountConflict.jsx';
import Friends from './pages/Friends.jsx';
import { isFirstLaunch, markLaunched, markOnboarded, needsOnboarding } from './lib/firstRun.js';

const SEARCH_MS = 3000; // مدة «جاري البحث» عند أول بحث

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// اختيار محفوظ + نسخة محفوظة من النتيجة؟ نبدأ من صفحة النتيجة مباشرة (تحت شاشة البداية)
function initial() {
  const saved = loadSelection();
  if (!saved) return { saved: null, data: null };
  const cache = loadCache(saved.studentId);
  return { saved, data: cache ? { student: cache.student, fetchedAt: cache.fetchedAt } : null };
}

const fmtWait = (s) => (s < 60 ? `${Math.max(1, s)} ثانية` : s < 3600 ? `${Math.ceil(s / 60)} دقيقة` : `${Math.ceil(s / 3600)} ساعة`);
const limitText = (e) => (e.status === 'blocked_version' ? 'يلزم تحديث التطبيق للمتابعة' : e.status === 'wait' ? `حاول بعد ${fmtWait(e.retryAfter)}` : 'تعذّر إكمال الطلب');

// هل ما زال هذا الطالب هو المختار؟ يمنع ردّاً متأخراً من الظهور أو الحفظ لطالب آخر
const stillSelected = (studentId, deptId) => {
  const n = loadSelection();
  return !!n && n.studentId === String(studentId) && n.faculty.deptIds[n.department] === deptId;
};

export default function App() {
  const { settings, update } = useSettings();
  const [init] = useState(initial);
  const saved = init.saved;

  const [booting, setBooting] = useState(true);
  const [tab, setTab] = useState('home'); // home | grades | profile | settings
  const [step, setStep] = useState(saved ? (init.data ? 'result' : 'searching') : 'faculty'); // faculty → department → id → searching → result
  const [faculty, setFaculty] = useState(saved?.faculty ?? null);
  const [department, setDepartment] = useState(saved?.department ?? '');
  const [studentId, setStudentId] = useState(saved?.studentId ?? '');
  const [registered, setRegistered] = useState(!!saved);
  const [data, setData] = useState(init.data); // { student|null, fetchedAt } أو { error:'offline' }
  const [refreshing, setRefreshing] = useState(false);
  const [toast, showToast] = useToast();
  const online = useOnline();
  const [pending, setPending] = useState(null); // نتيجة بانتظار تأكيد ربط الجهاز بالطالب
  const [licenseSheet, setLicenseSheet] = useState(null); // { reason }
  // طالب الجهاز مرتبط ببريد والمستخدم دون بريد (بعد إعادة التثبيت مثلاً): نذكّره بالدخول
  const [askLogin, setAskLogin] = useState(() => localStorage.getItem('alamati-lite.ask-login.v1') === '1');
  const markAskLogin = (on) => {
    if (on) localStorage.setItem('alamati-lite.ask-login.v1', '1');
    else localStorage.removeItem('alamati-lite.ask-login.v1');
    setAskLogin(on);
  };
  const [boundNotice, setBoundNotice] = useState(null); // الرقم المرتبط بالجهاز بعد محاولة بحث عن رقم آخر
  const [switchPrompt, setSwitchPrompt] = useState(null); // عرض الانتقال إلى الرقم المرتبط عند فتح التطبيق
  const [tick, setTick] = useState(0);
  const [notice, setNotice] = useState(null); // { title, message }
  const [captcha, setCaptcha] = useState(false);
  const [emailSheet, setEmailSheet] = useState(null); // شاشة المتابعة بالبريد: 'auth'
  const subNow = useSub();
  const full = subNow.status === 'active'; // المشترك لا يبدّل طالبه الأساسي
  const [conflict, setConflict] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [busyConflict, setBusyConflict] = useState(false);
  const [authSeen, setAuthSeen] = useState(() => !!localStorage.getItem('alamati-lite.auth-intro.v1'));
  const closeAuth = () => {
    localStorage.setItem('alamati-lite.auth-intro.v1', '1');
    setAuthSeen(true);
    setEmailSheet(null);
  };
  const [acct, setAcct] = useState(sessionInfo); // { email, anonymous }
  const [linked, setLinked] = useState(null); // ربط الحساب بالطالب: null غير معروف | true | false (لم يُربط بعد) | 'other' (البريد مرتبط بطالب آخر)

  const student = data?.student ?? null;
  // الكليات والأقسام: طلب واحد عند الإقلاع، ويُعاد عند عودة الاتصال
  useEffect(() => {
    loadCatalog();
  }, [online]);
  // صفحتا «علاماتي» والملف الشخصي للطالب المسجَّل فقط
  const needsStudent = (t) => t === 'grades' || t === 'profile';
  const go = (t) => {
    if (needsStudent(t) && !student) {
      setTab('home');
      showToast('سجّل أولاً لتفتح هذه الصفحة');
    } else setTab(t);
  };
  useEffect(() => {
    if (!student && needsStudent(tab)) setTab('home');
  }, [student, tab]);
  // ---- الرجوع (السهم وزر الهاتف) يذهب إلى الرئيسية دائماً، ولا يعود إلى خطوات اختيار الطالب
  const goHome = () => {
    // من تبويب آخر نعود إلى الرئيسية كما تُركت، فلا يضيع اختيار من يسجّل لأول مرة
    if (student || tab !== 'home') setTab('home');
    else restart();
  };
  // أول تشغيل: 3 ثوانٍ ثم شرح قصير؛ بعده ثانية واحدة فقط
  const [firstLaunch] = useState(isFirstLaunch);
  const [intro, setIntro] = useState(needsOnboarding); // يظهر بعد شاشة البداية
  const onSplashDone = useCallback(() => {
    markLaunched();
    setBooting(false);
  }, []);
  const closeIntro = useCallback(() => {
    markOnboarded();
    setIntro(false);
  }, []);

  // ---- بحث جديد: ننسى الاختيارات والنسخة المحفوظة ونبدأ من اختيار الكلية
  const restart = useCallback(() => {
    clearSelection();
    if (subState().status !== 'active') clearCache(); // المشترك تبقى نسخ طلابه
    gate.reset();
    setFaculty(null);
    setDepartment('');
    setStudentId('');
    setRegistered(false);
    setData(null);
    setStep('faculty');
    setTab('home');
  }, []);

  // إلغاء اختيار لم يكتمل (طالب غير مؤكَّد أو ممنوع): نرجع لخطوة الرقم الجامعي ونحتفظ بما كُتب
  const revertSelection = useCallback(() => {
    clearSelection();
    setRegistered(false);
    setData(null);
    setStep('id');
  }, []);

  // ---- العودة إلى الرقم المرتبط بالجهاز على السيرفر (يُعاد البحث به تلقائياً)
  const restoreBound = async (b) => {
    const found = await findDepartment(b.departmentId);
    if (!found) {
      restart();
      showToast('تعذّر تحميل الكليات، حاول مرة أخرى');
      return;
    }
    setFaculty(found.faculty);
    setDepartment(found.department);
    setStudentId(b.universityId);
    saveSelection({ facultyId: found.faculty.id, departmentId: b.departmentId, studentId: b.universityId });
    setRegistered(true);
    setData(null);
    setStep('searching');
    setTab('home');
    setTick((t) => t + 1);
  };
  // بحث عن رقم والجهاز مرتبط بغيره: نخبر المستخدم ثم نعيده للرقم المرتبط
  const handleBound = async () => {
    let err = null;
    try {
      const b = await getBinding();
      if (b) {
        setBoundNotice(b);
        if (b.linked && sessionInfo().anonymous) markAskLogin(true);
        return;
      }
    } catch (e) {
      err = e;
    }
    revertSelection();
    setNotice({ title: 'تعذّر التحقق', message: failText(err, 'تعذّر التحقق من ارتباط هذا الجهاز. حاول لاحقاً') });
  };

  // عند فتح التطبيق دون طالب محفوظ: إن كان الجهاز مرتبطاً برقم نعرض الانتقال إليه
  const promptedBound = useRef(false);
  useEffect(() => {
    if (booting || intro || promptedBound.current || saved || !online) return;
    promptedBound.current = true;
    // عند الفشل (دون اتصال مثلاً) نسمح بإعادة المحاولة عند عودة الاتصال
    getBinding().then(
      (b) => {
        if (!b) return;
        setSwitchPrompt(b);
        if (b.linked && sessionInfo().anonymous) markAskLogin(true);
      },
      () => {
        promptedBound.current = false;
      },
    );
  }, [booting, intro, saved, online]);

  // ---- أول بحث: ننتظر 3 ثوانٍ على الأقل. السيرفر يعطي الاسم فقط ثم يُربط الجهاز بعد التأكيد
  // ربط الطالب على الخادم وجلب العلامات وعرضها
  const finishClaim = async (captchaToken) => {
    try {
      const r = await claimStudent(studentId, faculty.name, department, faculty.deptIds[department], captchaToken);
      if (!stillSelected(studentId, faculty.deptIds[department])) return;
      if (!r) {
        setData({ student: null, fetchedAt: Date.now() });
        setStep('result');
        return;
      }
      refreshSub();
      const d = { student: r, fetchedAt: Date.now() };
      setData(d);
      saveCache({ studentId, student: r, fetchedAt: d.fetchedAt });
      setStep('result');
      setTab('grades');
    } catch (e) {
      if (!stillSelected(studentId, faculty.deptIds[department])) return;
      if (e instanceof LimitError && e.status === 'captcha_required') {
        setCaptcha(true);
      } else if (e instanceof LimitError) {
        revertSelection();
        showToast(limitText(e));
      } else if (e instanceof BoundError && e.status === 'sub_limit') {
        revertSelection();
        setLicenseSheet({ reason: 'sub_limit' });
      } else if (e instanceof BoundError) {
        await handleBound();
      } else {
        setData({ error: e instanceof OfflineError ? 'offline' : 'error', code: errCode(e) });
        setStep('result');
      }
    }
  };
  const onCaptchaToken = useRef(null);
  onCaptchaToken.current = (t) => {
    setCaptcha(false);
    finishClaim(t);
  };
  const captchaCb = useCallback((t) => onCaptchaToken.current(t), []);

  useEffect(() => {
    if (step !== 'searching') return undefined;
    let dead = false;
    (async () => {
      const [r] = await Promise.all([lookupStudent(studentId, faculty.deptIds[department]).catch((e) => e), sleep(SEARCH_MS)]);
      if (dead) return;
      if (r instanceof LimitError) {
        revertSelection();
        if (r.status === 'wait') setNotice({ title: 'محاولات كثيرة', message: `لقد جرّبت عدة أرقام. حاول مرة أخرى بعد ${fmtWait(r.retryAfter)}.` });
        else showToast(limitText(r));
        return;
      }
      if (r instanceof Error) {
        setData({ error: r instanceof OfflineError ? 'offline' : 'error', code: errCode(r) });
        setStep('result');
        return;
      }
      if (r.status === 'not_found') {
        setData({ student: null, fetchedAt: Date.now() }); // لا علامات: لا يُربط الجهاز
        setStep('result');
        return;
      }
      if (r.status === 'bound_other') {
        await handleBound();
        return;
      }
      if (r.status === 'sub_limit') {
        revertSelection();
        setLicenseSheet({ reason: 'sub_limit' });
        return;
      }
      // مربوط بالجهاز أصلاً، أو طالب اشتراك سبق إضافته: بلا تأكيد
      if (r.bound || inList({ id: studentId, departmentId: faculty.deptIds[department] })) await finishClaim();
      else setPending({ sub: !!r.sub, preview: { id: studentId, name: r.name, faculty: faculty.name, department } });
    })();
    return () => {
      dead = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, tick]);

  const confirmClaim = async () => {
    if (!pending) return;
    setPending(null);
    await finishClaim();
  };
  const cancelClaim = () => {
    setPending(null);
    revertSelection();
  };

  useEffect(() => {
    if (!booting) refreshSub();
  }, [booting]);

  // ---- تحديث النتيجة (زر التحديث، السحب للأسفل، أو تلقائياً عند الفتح)
  const sel = useRef({});
  sel.current = { faculty, department, studentId };
  const busy = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  // جلب تلقائي بعد إشعار: يُجمَّع (مؤقت واحد وجلب إضافي واحد على الأكثر). انظر lib/autoRefresh.js
  const refreshRef = useRef(null);
  const autoRef = useRef(null);
  autoRef.current ??= createAutoRefresher({ isBusy: () => busy.current, run: () => refreshRef.current({ silent: true, force: true }) });
  const scheduleAuto = useCallback((ms) => autoRef.current.schedule(ms), []);
  // manual: تحديث يدوي (السحب أو الزر) يخضع للتهدئة. silent: بلا رسالة نجاح. force: بلا فحص البصمة ولا تهدئة (من إشعار)
  const refresh = useCallback(
    async ({ silent = false, manual = false, force = false } = {}) => {
      const s = sel.current;
      if (busy.current || !s.faculty || !s.studentId) return;
      if (manual && !force) {
        const g = gate.check();
        if (g.blocked) {
          showToast(g.level >= 3 ? `أكثرت من الطلبات. انتظر ${fmtWait(g.remaining)}، وستتأخر الطلبات القادمة إذا استمررت` : 'انتظر قليلاً');
          return;
        }
      }
      busy.current = true;
      setRefreshing(true);
      try {
        const deptId = s.faculty.deptIds[s.department];
        const old = dataRef.current?.student ?? null;
        if (!force && old && old.v != null) {
          const v = await checkStamp(deptId);
          if (!stillSelected(s.studentId, s.faculty.deptIds[s.department])) return;
          if (v !== null && v <= old.v) {
            // لا علامات جديدة في القسم: لا استدعاء للخادم
            const d = { student: old, fetchedAt: Date.now() };
            setData(d);
            saveCache({ studentId: s.studentId, student: old, fetchedAt: d.fetchedAt });
            if (manual) gate.fruitless();
            if (!silent) showToast('لا توجد علامات جديدة');
            return;
          }
        }
        const r = await fetchStudent(s.studentId, s.faculty.name, s.department, deptId, old?.sig);
        if (!stillSelected(s.studentId, s.faculty.deptIds[s.department])) return;
        if (r?.unchanged) {
          // تغيّرت بصمة القسم لكن علامات هذا الطالب لم تتغير (الخادم ردّ ردّاً صغيراً): محاولة عقيمة تُصعّد التهدئة اليدوية
          const next = old ? { ...old, v: r.v ?? old.v, sig: r.sig ?? old.sig } : old;
          const d = { student: next, fetchedAt: Date.now() };
          setData(d);
          if (next) saveCache({ studentId: s.studentId, student: next, fetchedAt: d.fetchedAt });
          if (manual) gate.fruitless();
          if (!silent) showToast('لا توجد علامات جديدة');
          return;
        }
        const d = { student: r, fetchedAt: Date.now() };
        setData(d);
        if (r) saveCache({ studentId: s.studentId, student: r, fetchedAt: d.fetchedAt });
        else clearCache();
        // رد كامل بلا توقيع سابق ولا تغيّر في إصدار القسم (أول جلب بعد الربط): عقيم أيضاً
        if (r && old && !old.sig && r.v != null && r.v === old.v) {
          if (manual) gate.fruitless();
        } else gate.reset();
        if (!silent) showToast('تم التحديث');
      } catch (e) {
        if (!stillSelected(s.studentId, s.faculty.deptIds[s.department])) return;
        if (e instanceof BoundError) {
          restart();
          refreshSub();
          handleBound(); // طالب إضافي انتهى اشتراكه: نعود لطالب الجهاز
          showToast('لم يعد هذا الطالب متاحاً على هذا الجهاز');
        } else if (e instanceof LimitError) showToast(limitText(e));
        else showToast(e instanceof OfflineError ? 'لا يوجد اتصال — يعرض آخر نسخة محفوظة' : failText(e, 'تعذّر التحديث'));
      } finally {
        busy.current = false;
        setRefreshing(false);
        autoRef.current.done();
      }
    },
    [showToast]
  );
  refreshRef.current = refresh;
  useEffect(() => () => autoRef.current.cancel(), []);

  // ---- إشعارات العلامات (أندرويد مع Firebase فقط)
  const pushOn = pushSupported();
  const [pushPrompt, setPushPrompt] = useState(false);
  const askedPush = useRef(false);
  useEffect(() => {
    if (booting || intro || !student || !pushOn || settings.push !== 'unset' || askedPush.current) return;
    askedPush.current = true;
    setPushPrompt(true);
  }, [booting, intro, !!student, pushOn, settings.push]);
  // قنوات الإشعارات عند كل فتح (لا تحتاج إذناً)
  useEffect(() => {
    ensureChannels().catch(() => {});
  }, []);

  // تسجيل إصدار الجهاز عند الفتح وعند العودة من الخلفية (كل 6 ساعات على الأكثر)
  useEffect(() => {
    if (booting || intro || !student || !online) return undefined;
    maybePing();
    syncPhone();
    const onVis = () => document.visibilityState === 'visible' && maybePing();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [booting, intro, !!student, online]);

  // صندوق الإشعارات: عند تحديد الطالب وعند العودة للتطبيق
  const owner = student ? `${faculty?.id}:${department}:${student.id}` : null;
  const openInbox = INBOX_ENABLED && owner ? () => setTab('inbox') : undefined;
  useEffect(() => {
    if (!owner) return undefined;
    startInbox(owner);
    const onVis = () => document.visibilityState === 'visible' && loadInbox();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [owner]);

  // مزامنة الرمز عند الفتح، والاستماع للإشعارات
  useEffect(() => {
    if (!pushOn || settings.push !== 'on' || !student) return undefined;
    let off;
    let dead = false;
    syncPush(settings.hideMark);
    watchPush({
      // وصل إشعار والتطبيق مفتوح: تأخير عشوائي حتى 20 ثانية يوزّع الحمل على الخادم
      onReceived: (n) => {
        loadInbox();
        if (isMessage(n?.data)) return showToast(n.title || 'وصلت رسالة جديدة');
        showToast('وصلت علامة جديدة');
        scheduleAuto(Math.random() * 20000);
      },
      // الضغط على الإشعار: نفتح علاماتي ونحدّث فوراً دون فحص البصمة ودون احتساب التهدئة
      onTap: (e) => {
        const data = e?.notification?.data;
        openPushUrl(data?.url);
        if (isSubscriptionNotice(data, e?.notification?.title)) return setTab('subscription');
        if (EXAMS_ENABLED && data?.page === 'schedule') return setTab('schedule');
        if (isMessage(data)) {
          if (INBOX_ENABLED) setTab('inbox');
          return;
        }
        setTab('grades');
        scheduleAuto(0);
      },
    }).then((f) => (dead ? f() : (off = f)));
    return () => {
      dead = true;
      off?.();
    };
  }, [pushOn, settings.push, settings.hideMark, !!student]);
  const togglePush = async (on) => {
    if (!on) {
      await disablePush();
      update({ push: 'off' });
      return;
    }
    showToast('جاري تفعيل الإشعارات...');
    const r = await Promise.race([enablePush(settings.hideMark), new Promise((res) => setTimeout(() => res('hang'), 25000))]);
    if (r === 'hang') {
      update({ push: 'off' });
      showToast(`تعذّر تفعيل الإشعارات، حاول لاحقاً (رمز: ${pushStep || 'غير معروف'})`);
      return;
    }
    update({ push: r === 'ok' ? 'on' : 'off' });
    showToast(r === 'ok' ? 'تم تفعيل الإشعارات' : r === 'denied' ? 'فعّل إذن الإشعارات للتطبيق من إعدادات الجهاز' : `تعذّر تفعيل الإشعارات، حاول لاحقاً (رمز: ${pushStep || 'غير معروف'})`);
  };
  const hideMark = async (h) => {
    update({ hideMark: h });
    if (settings.push === 'on') await enablePush(h);
  };

  // ---- حساب البريد الاختياري (زائر بلا بريد يعمل كاملاً)
  // نتيجة accountLink ← حالة العرض: ok مربوط، account_other طالب آخر (لا يُكمَل بإعادة المحاولة)، وغير ذلك لم يُربط بعد
  const linkState = (r) => (r.status === 'ok' ? true : r.status === 'account_other' ? 'other' : false);
  const errMsg = (e, base) => (e instanceof OfflineError ? 'لا يوجد اتصال' : e instanceof LimitError ? limitText(e) : failText(e, base));
  // يطابق الحساب مع الجهاز: على الجهاز طالب ← ربط (أو تعارض)، وإلا ← استرجاع طالب البريد
  const synced = useRef(false);
  const syncAccount = async () => {
    synced.current = true;
    try {
      await refreshSub();
      if (await getBinding()) {
        const r = await accountLink();
        setLinked(linkState(r));
        if (r.status === 'account_other') setConflict(true);
        return;
      }
      const r = await accountRestore();
      if (r.status === 'ok') {
        setLinked(true);
        showToast('تم استرجاع طالبك');
        await restoreBound({ departmentId: r.department_id, universityId: String(r.university_id), name: r.name });
      } else if (r.status !== 'none') showToast('تعذّر استرجاع الطالب، سنعيد المحاولة لاحقاً');
    } catch (e) {
      synced.current = false; // يبقى مسجّلاً، وتُعاد المحاولة
      showToast(errMsg(e, 'تعذّر استرجاع الطالب، سنعيد المحاولة لاحقاً'));
    }
  };
  const onSignedIn = async () => {
    closeAuth();
    markAskLogin(false);
    setAcct(sessionInfo());
    await syncAccount();
  };
  useEffect(() => {
    if (booting || acct.anonymous || synced.current || !online) return;
    syncAccount();
  }, [booting, acct.anonymous, !!student, online]);
  const backToOwn = () => {
    const own = ownStudent();
    if (own && !stillSelected(own.universityId, own.departmentId)) restoreBound(own);
  };
  const backRef = useRef(backToOwn);
  backRef.current = backToOwn;
  useEffect(() => {
    const ended = () => backRef.current();
    window.addEventListener('alamati:subended', ended);
    return () => window.removeEventListener('alamati:subended', ended);
  }, []);
  const signOut = async () => {
    await newGuestSession();
    purgeExtras();
    setConflict(false);
    setAcct(sessionInfo());
    setLinked(null);
    synced.current = false;
    backRef.current();
  };
  const onReplaceLink = async () => {
    setBusyConflict(true);
    try {
      await accountUnlink();
      setLinked(false);
      const r = await accountLink();
      setLinked(linkState(r));
      if (r.status === 'ok') {
        setConflict(false);
        showToast('رُبط بريدك برقمك');
      } else showToast('تعذّر الربط، أعد المحاولة');
    } catch (e) {
      showToast(errMsg(e, 'تعذّر الربط، أعد المحاولة أو ألغِ الدخول'));
    } finally {
      setBusyConflict(false);
      refreshSub();
    }
  };
  useEffect(() => {
    const out = () => {
      purgeExtras();
      backRef.current();
      setAcct(sessionInfo());
      setLinked(null);
      synced.current = false;
      setNotice({ title: 'انتهت جلستك', message: 'أصبحت بدون بريد. سجّل دخولك من جديد من الإعدادات.' });
    };
    window.addEventListener('alamati:signedout', out);
    return () => window.removeEventListener('alamati:signedout', out);
  }, []);

  // تحديث تلقائي مرة واحدة بعد شاشة البداية (إن كان مفعّلاً وكان الإنترنت متوفراً)
  const started = useRef(false);
  useEffect(() => {
    if (booting || started.current) return;
    started.current = true;
    if (saved && init.data && settings.autoRefresh && navigator.onLine !== false) refresh({ silent: true });
  }, [booting, saved, init.data, settings.autoRefresh, refresh]);

  // التبويبات الأربعة تحفظ موضع تمريرها، والصفحات الفرعية تبدأ من الأعلى
  const scrollPos = useRef({});
  const tabRef = useRef(tab);
  useEffect(() => {
    const save = () => {
      scrollPos.current[tabRef.current] = window.scrollY;
    };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, []);
  useLayoutEffect(() => {
    tabRef.current = tab;
    window.scrollTo(0, ['home', 'schedule', 'grades', 'profile', 'settings'].includes(tab) ? scrollPos.current[tab] || 0 : 0);
  }, [tab]);
  useLayoutEffect(() => {
    scrollPos.current = {};
    window.scrollTo(0, 0);
  }, [step, studentId]);
  const nextExam = useNextExam(student);
  const hideBadge = useHideBadge();
  const newMark = useNewMark(student, tab === 'grades');
  // الضغط على التبويب الحالي يصعد إلى الأعلى
  const onTab = (t) => (t === tab ? window.scrollTo({ top: 0, behavior: 'smooth' }) : go(t));

  // ---- زر رجوع أندرويد: يتجاهل أثناء شاشة البداية، يغلق النوافذ أولاً، ثم يعود للعلامات، ثم يرجع خطوة
  const state = useRef({});
  state.current = { booting, step, tab, goHome, setTab, student };
  useAndroidBack(
    () => {
      const s = state.current;
      if (s.booting) return true;
      if (handleBack()) return true;
      if (s.tab === 'schedule') {
        s.setTab('home');
        return true;
      }
      if (s.tab === 'friends') {
        s.setTab('home');
        return true;
      }
      if (s.tab === 'subscription') {
        s.setTab('settings');
        return true;
      }
      if (s.tab === 'notifset') {
        s.setTab('inbox');
        return true;
      }
      if (s.tab === 'inbox') {
        s.setTab('home');
        return true;
      }
      if (s.tab === 'privacy') {
        s.setTab('settings');
        return true;
      }
      if (s.tab === 'home' && (s.step === 'faculty' || (s.step === 'result' && s.student))) return false;
      s.goHome();
      return true;
    },
    () => showToast('اضغط مرة أخرى للخروج')
  );

  const homeOn = tab === 'home';
  const selection = registered && faculty && studentId ? { faculty, department, studentId } : null;

  return (
    <>
      <div className="shell">
        <aside className="brand">
          <img src={logo} alt="" draggable="false" />
          <h1>علاماتي لايت</h1>
          <SideNav tab={tab === 'privacy' || tab === 'subscription' ? 'settings' : tab} onTab={onTab} />
          {(tab === 'home' || tab === 'grades') && <Stepper step={step} faculty={faculty} department={department} studentId={studentId} />}
          <small className="brand-ver">الإصدار <bdi dir="ltr">{APP_VERSION}</bdi></small>
        </aside>

        <div className="content">
          <div className="pane" hidden={tab !== 'home'}>
            {step === 'faculty' && (
              <Faculty
                active={homeOn}
                onHaveAccount={() => setEmailSheet('auth')}
                onPick={(name) => {
                  setFaculty(FACULTIES.find((f) => f.name === name));
                  setStep('department');
                }}
              />
            )}
            {step === 'department' && (
              <Department
                active={homeOn}
                faculty={faculty}
                onBack={goHome}
                onPick={(d) => {
                  setDepartment(d);
                  setStep('id');
                }}
              />
            )}
            {step === 'id' && (
              <StudentId
                active={homeOn}
                faculty={faculty}
                department={department}
                initial={studentId}
                onBack={goHome}
                onSubmit={(id) => {
                  setStudentId(id);
                  saveSelection({ facultyId: faculty.id, departmentId: faculty.deptIds[department], studentId: id });
                  setRegistered(true);
                  setData(null);
                  setStep('searching');
                }}
              />
            )}
            {step === 'searching' && <Searching onBack={goHome} active={homeOn} faculty={faculty} department={department} />}
            {step === 'result' &&
              (student ? (
                <Home student={student} active={homeOn} nextExam={nextExam} onSchedule={() => setTab('schedule')} onFriends={subNow.status === 'active' ? () => setTab('friends') : undefined} onInbox={openInbox} onOpenGrades={() => go('grades')} />
              ) : (
                <NotFound
                  active={homeOn}
                  kind={data?.error}
                  code={data?.code}
                  faculty={faculty}
                  department={department}
                  studentId={studentId}
                  onBack={goHome}
                  onEditId={() => setStep('id')}
                  onRetry={() => setStep('searching')}
                  onRestart={restart}
                />
              ))}
          </div>

          <div className="pane" hidden={tab !== 'grades'}>
            {step === 'result' && student && (
              <Result
                key={student.id}
                student={student}
                fetchedAt={data.fetchedAt}
                refreshing={refreshing}
                online={online}
                active={tab === 'grades' && !booting}
                onRefresh={() => refresh({ manual: true })}
                onBack={goHome}
                onNewSearch={full ? undefined : restart}
                onToast={showToast}
              />
            )}
          </div>

          <div className="pane" hidden={tab !== 'profile'}>
            <Profile
              onBack={goHome}
              active={tab === 'profile'}
              selection={selection}
              student={student}
              fetchedAt={data?.fetchedAt}
              onOpenGrades={() => go('grades')}
              onInbox={openInbox}
              canChange={!full}
              onSignOut={() => {
                restart();
                showToast('تم تغيير الطالب');
              }}
              onToast={showToast}
            />
          </div>

          <div className="pane" hidden={tab !== 'settings'}>
            <Settings
              account={acct}
              linked={linked}
              onFinishLink={syncAccount}
              onLogout={signOut}
              onLinkEmail={() => setEmailSheet('auth')}
              pushSupported={pushOn}
              onTogglePush={togglePush}
              onHideMark={hideMark}
              onRequestDeletion={async () => {
                try {
                  const r = await requestDeletion();
                  setNotice(r.status === 'ok' ? { title: 'وصل طلبك', message: 'وصل طلبك، وسنتواصل معك على بريدك.' } : { title: 'سجّل دخولك', message: 'طلب الحذف متاح للمسجّلين بالبريد.' });
                } catch (e) {
                  showToast(errMsg(e, 'تعذّر إرسال الطلب'));
                }
              }}
              onBack={goHome}
              active={tab === 'settings'}
              onOpenLicense={() => setTab('subscription')}
              onOpenPrivacy={() => setTab('privacy')}
              onShowIntro={() => setIntro(true)}
              onToast={showToast}
              fetchedAt={data?.fetchedAt}
              hasSaved={registered}
            />
          </div>

          {EXAMS_ENABLED && tab === 'schedule' && (
            <div className="pane">
              {student ? (
                <Schedule key={studentId} student={student} active onBack={goHome} onToast={showToast} />
              ) : (
                <main className="screen">
                  <p className="nbx-note">اختر كليتك ورقمك من الرئيسية أولاً، ليظهر برنامجك هنا.</p>
                  <button className="primary" onClick={goHome}>إلى الرئيسية</button>
                </main>
              )}
            </div>
          )}
          {INBOX_ENABLED && (
            <>
              <div className="pane" hidden={tab !== 'inbox'}>
                <Inbox onOpenSchedule={EXAMS_ENABLED ? () => setTab('schedule') : undefined} onOpenSubscription={() => setTab('subscription')} active={tab === 'inbox'} onBack={goHome} onSettings={() => setTab('notifset')} onOpenGrades={() => go('grades')} />
              </div>
              <div className="pane" hidden={tab !== 'notifset'}>
                <NotifSettings active={tab === 'notifset'} onBack={() => setTab('inbox')} hideMark={settings.hideMark} onHideMark={pushOn ? hideMark : undefined} />
              </div>
            </>
          )}
          {tab === 'friends' && (
            <div className="pane">
              <Friends online={online} onBack={goHome} onToast={showToast} />
            </div>
          )}
          <div className="pane" hidden={tab !== 'subscription'}>
            <Subscription active={tab === 'subscription'} account={acct} onBack={() => setTab('settings')} onLinkEmail={() => setEmailSheet('auth')} onToast={showToast} />
          </div>
          <div className="pane" hidden={tab !== 'privacy'}>
            <Privacy active={tab === 'privacy'} onBack={() => setTab('settings')} />
          </div>
        </div>
      </div>

      <ClaimSheet open={!!pending} student={pending?.preview} onConfirm={confirmClaim} onCancel={cancelClaim} />
      <UpdateGate ready={!booting} onBlocked={setBlocked} />
      <PushPrompt
        open={pushPrompt}
        onEnable={() => {
          setPushPrompt(false);
          togglePush(true);
        }}
        onLater={() => {
          setPushPrompt(false);
          update({ push: 'off' });
        }}
      />
      <AuthScreen
        open={!blocked && (emailSheet === 'auth' || (!authSeen && !booting && !intro && acct.anonymous))}
        intro={emailSheet !== 'auth'}
        onClose={closeAuth}
        onLinked={onSignedIn}
        onLoggedIn={onSignedIn}
      />
      <Sheet
        open={askLogin && acct.anonymous && authSeen && !booting && !intro && !blocked && !emailSheet && !switchPrompt && !boundNotice}
        onClose={() => markAskLogin(false)}
        title="استعد حسابك"
      >
        <p className="sheet-msg">هذا الطالب مرتبط ببريد. إن كان بريدك فسجّل دخولك لاستعادة حسابك واشتراكك.</p>
        <div className="sheet-actions">
          <button className="primary" onClick={() => { markAskLogin(false); setEmailSheet('auth'); }}>تسجيل الدخول</button>
          <button className="ghost" onClick={() => markAskLogin(false)}>لاحقاً</button>
        </div>
      </Sheet>
      <AccountConflict open={conflict && !blocked} busy={busyConflict} onCancel={signOut} onReplace={onReplaceLink} />
      <NoticeSheet open={!!notice} title={notice?.title} message={notice?.message} onClose={() => setNotice(null)} />
      <CaptchaSheet
        open={captcha}
        onToken={captchaCb}
        onClose={() => {
          setCaptcha(false);
          revertSelection();
        }}
      />
      <SwitchPrompt
        open={!!switchPrompt}
        binding={switchPrompt}
        onSwitch={() => {
          const b = switchPrompt;
          setSwitchPrompt(null);
          restoreBound(b);
        }}
        onClose={() => setSwitchPrompt(null)}
      />
      <BoundNotice
        open={!!boundNotice}
        binding={boundNotice}
        onContinue={() => {
          const b = boundNotice;
          setBoundNotice(null);
          restoreBound(b);
        }}
      />
      <LicenseSheet open={!!licenseSheet} reason={licenseSheet?.reason} account={acct} onLinkEmail={() => setEmailSheet('auth')} onClose={() => setLicenseSheet(null)} onToast={showToast} />
      <TabBar examDays={!hideBadge && nextExam ? nextExam.days : null} newMark={newMark} tab={tab === 'privacy' || tab === 'subscription' ? 'settings' : tab === 'inbox' || tab === 'notifset' || tab === 'friends' ? 'home' : tab} onTab={onTab} />
      <Onboarding open={intro && !booting} onDone={closeIntro} />
      {booting && <Splash onDone={onSplashDone} duration={3000} />}
      {toast && createPortal(<div className="toast" role="status">{toast}</div>, document.body)}
    </>
  );
}
