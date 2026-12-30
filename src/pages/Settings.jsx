import { useState } from 'react';
import Hero, { HeroText } from '../components/Hero.jsx';
import { Segmented, Switch } from '../components/Controls.jsx';
import { ConfirmSheet } from '../components/Sheet.jsx';
import { useSettings } from '../lib/SettingsContext.jsx';
import { stamp } from '../lib/time.js';
import { APP_VERSION } from '../version.js';
import Icon from '../components/Icon.jsx';
import { useSub } from '../lib/sub.js';
import { copyText } from '../lib/clipboard.js';


const maskEmail = (e) => {
  const [u = '', d = ''] = String(e || '').split('@');
  return `${u.slice(0, 1)}***@${d}`;
};

export default function Settings({ account = { email: null, anonymous: true }, onLinkEmail, onLoginEmail, onUnlinkEmail, linked, onFinishLink, onReplaceLink, fetchedAt, hasSaved, pushSupported, onTogglePush, onHideMark, onClearData, onDeleteAccount, onOpenLicense, onOpenPrivacy, onShowIntro, onToast, onBack, active }) {
  const { settings, update } = useSettings();
  const sub = useSub();
  const [confirm, setConfirm] = useState(false);
  const [del, setDel] = useState(false);
  const [unlink, setUnlink] = useState(false);
  const [replace, setReplace] = useState(false);

  return (
    <main className="screen">
      <Hero onBack={onBack} title="الإعدادات" active={active} sig="settings">
        <HeroText title="الإعدادات" sub="المظهر والبيانات وحول التطبيق" />
      </Hero>

      <section className="group">
        <h3>المظهر</h3>
        <div className="row col">
          <span>السمة</span>
          <Segmented
            label="السمة"
            value={settings.theme}
            onChange={(theme) => update({ theme })}
            options={[{ value: 'auto', label: 'تلقائي' }, { value: 'light', label: 'فاتح' }, { value: 'dark', label: 'داكن' }]}
          />
        </div>
        <div className="row col">
          <span>حجم الخط</span>
          <Segmented
            label="حجم الخط"
            value={settings.fontScale}
            onChange={(fontScale) => update({ fontScale })}
            options={[{ value: 0.9, label: 'صغير' }, { value: 1, label: 'عادي' }, { value: 1.15, label: 'كبير' }]}
          />
        </div>
      </section>

      <section className="group">
        <h3>حسابك</h3>
        {account.anonymous ? (
          <>
            <button className="row" onClick={onLinkEmail} disabled={!hasSaved}>
              <div>
                <b>ربط بريدك (اختياري)</b>
                <small>{hasSaved ? 'لتستعيد علاماتك على جهاز جديد بتسجيل الدخول' : 'سجّل طالباً أولاً ثم اربط بريدك'}</small>
              </div>
            </button>
            {!hasSaved && (
              <button className="row" onClick={onLoginEmail}>
                <div>
                  <b>لدي حساب بريد</b>
                  <small>استرجع طالبك المرتبط ببريدك على هذا الجهاز</small>
                </div>
              </button>
            )}
            <div className="row"><small>التطبيق يعمل كاملاً بلا بريد (حساب زائر).</small></div>
          </>
        ) : (
          <>
            <div className="row">
              <div>
                <b>بريدك</b>
                <small dir="ltr">{maskEmail(account.email)}</small>
              </div>
              <button className="iconbtn sm" aria-label="نسخ البريد" onClick={async () => onToast((await copyText(account.email)) ? 'تم نسخ البريد' : 'تعذّر النسخ')}>
                <Icon name="copy" size={18} />
              </button>
            </div>
            {hasSaved && linked === false && (
              <button className="row" onClick={onFinishLink}>
                <div>
                  <b>إكمال الربط</b>
                  <small>تم توثيق البريد لكن لم يُربط الطالب بعد</small>
                </div>
              </button>
            )}
            {hasSaved && linked === 'other' && (
              <button className="row" onClick={() => setReplace(true)}>
                <div>
                  <b>البريد مرتبط بطالب آخر</b>
                  <small>اضغط لاستبداله بطالب هذا الجهاز</small>
                </div>
              </button>
            )}
            <button className="row danger" onClick={() => setUnlink(true)}>
              <div>
                <b>إزالة ربط البريد</b>
                <small>يبقى الطالب مربوطاً بهذا الجهاز، وتعود زائراً</small>
              </div>
            </button>
          </>
        )}
      </section>

      <ConfirmSheet
        open={replace}
        title="استبدال الطالب المرتبط بالبريد؟"
        message="سيُربط بريدك بطالب هذا الجهاز بدل الطالب المرتبط به الآن. لن تستطيع بعدها استعادة الطالب الأول بهذا البريد إلا بربطه من جديد."
        confirmLabel="نعم، استبدله"
        onClose={() => setReplace(false)}
        onConfirm={() => {
          setReplace(false);
          onReplaceLink();
        }}
      />

      <ConfirmSheet
        open={unlink}
        title="إزالة ربط البريد؟"
        message="لن تستطيع استعادة علاماتك بهذا البريد على جهاز جديد بعد الإزالة. يبقى ارتباط هذا الجهاز بطالبك، ويعمل التطبيق كزائر."
        confirmLabel="نعم، أزل الربط"
        onClose={() => setUnlink(false)}
        onConfirm={() => {
          setUnlink(false);
          onUnlinkEmail();
        }}
      />

      {pushSupported && (
        <section className="group">
          <h3>الإشعارات</h3>
          <div className="row">
            <div>
              <b>إشعارات العلامات</b>
              <small>تنبيه عند نزول علامة جديدة أو تعديل علامة</small>
            </div>
            <Switch label="إشعارات العلامات" checked={settings.push === 'on'} onChange={onTogglePush} />
          </div>
          <div className="row">
            <div>
              <b>إخفاء العلامة في الإشعار</b>
              <small>يظهر «وصلت علامة جديدة» بدل المادة والعلامة</small>
            </div>
            <Switch label="إخفاء العلامة في الإشعار" checked={settings.hideMark} onChange={onHideMark} />
          </div>
        </section>
      )}

      <section className="group">
        <h3>للتجربة</h3>
        <button type="button" className="ghost danger" onClick={() => setDel(true)}>حذف الحساب</button>
      </section>

      <ConfirmSheet
        open={del}
        title="حذف الحساب؟"
        message="سيُحذف الطالب المسجَّل والنسخة المحفوظة ويُفك ارتباط هذا الجهاز، فتستطيع التسجيل من جديد."
        confirmLabel="نعم، احذف"
        onClose={() => setDel(false)}
        onConfirm={() => {
          setDel(false);
          onDeleteAccount();
        }}
      />

      <section className="group">
        <h3>البيانات</h3>
        <div className="row">
          <div>
            <b>تحديث تلقائي عند الفتح</b>
            <small>يحدّث علاماتك كلما فتحت التطبيق وكان الإنترنت متوفراً</small>
          </div>
          <Switch label="تحديث تلقائي عند الفتح" checked={settings.autoRefresh} onChange={(autoRefresh) => update({ autoRefresh })} />
        </div>
        <div className="row">
          <div>
            <b>تنبيه المواد غير الناجحة</b>
            <small>يظهر في صفحة علاماتي عند وجود مواد غير ناجحة</small>
          </div>
          <Switch label="تنبيه المواد غير الناجحة" checked={settings.failAlert} onChange={(failAlert) => update({ failAlert })} />
        </div>
        <div className="row">
          <div>
            <b>آخر تحديث</b>
            <small>{fetchedAt ? stamp(fetchedAt) : 'لا توجد بيانات محفوظة'}</small>
          </div>
        </div>
        <button className="row danger" onClick={() => setConfirm(true)} disabled={!hasSaved}>
          <div>
            <b>مسح البيانات المحفوظة</b>
            <small>الرقم الجامعي والنسخة المخزّنة على هذا الجهاز</small>
          </div>
        </button>
      </section>

      <section className="group" aria-labelledby="sub-h">
        <h3 id="sub-h">الاشتراك</h3>
        <button className="row" onClick={onOpenLicense}>
          <div>
            <b>الحالة</b>
            <small>
              {account.anonymous
                ? 'سجّل بريدك لتتمكن من الاشتراك'
                : sub.status === 'active'
                  ? `فعّال حتى ${sub.expires?.slice(0, 10) || '—'} · الطلاب ${sub.count} من ${sub.max}`
                  : sub.status === 'expired' ? 'انتهى الاشتراك' : sub.status === 'revoked' ? 'أُلغي الاشتراك' : 'لا يوجد اشتراك: طالب واحد'}
            </small>
          </div>
        </button>
      </section>

      <section className="group">
        <h3>حول التطبيق</h3>
        <button className="row" onClick={onShowIntro}>
          <div>
            <b>شرح التطبيق</b>
            <small>أعد عرض الشاشتين التعريفيتين</small>
          </div>
        </button>
        <button className="row" onClick={onOpenPrivacy}>
          <div>
            <b>سياسة الخصوصية</b>
            <small>ما نجمعه من بيانات وكيف تطلب حذفها</small>
          </div>
        </button>
        <div className="row"><span>الإصدار</span><b dir="ltr">{APP_VERSION}</b></div>
      </section>

      <ConfirmSheet
        open={confirm}
        title="مسح البيانات المحفوظة؟"
        message="سيُحذف الرقم الجامعي والنسخة المحفوظة من هذا الجهاز. إعدادات المظهر والخط تبقى، وكذلك ارتباط الجهاز بالطالب (لا يُمسح من هنا)."
        confirmLabel="نعم، امسح"
        onClose={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          onClearData();
        }}
      />
    </main>
  );
}
