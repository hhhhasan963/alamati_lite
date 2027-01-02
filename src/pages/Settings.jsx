import { useState } from 'react';
import Hero, { HeroText } from '../components/Hero.jsx';
import { Segmented, Switch } from '../components/Controls.jsx';
import { ConfirmSheet } from '../components/Sheet.jsx';
import { useSettings } from '../lib/SettingsContext.jsx';
import { stamp } from '../lib/time.js';
import { APP_VERSION } from '../version.js';
import Icon from '../components/Icon.jsx';
import { useSub } from '../lib/sub.js';
import { setHideBadge, useHideBadge } from '../lib/nextExam.js';
import { copyText } from '../lib/clipboard.js';


export default function Settings({ account = { email: null, anonymous: true }, onLinkEmail, onLogout, linked, onFinishLink, fetchedAt, hasSaved, pushSupported, onTogglePush, onHideMark, onRequestDeletion, onOpenLicense, onOpenPrivacy, onShowIntro, onToast, onBack, active }) {
  const { settings, update } = useSettings();
  const sub = useSub();
  const hideBadge = useHideBadge();
  const [del, setDel] = useState(false);

  return (
    <main className="screen">
      <Hero onBack={onBack} title="الإعدادات" active={active} sig="settings">
        <HeroText title="الإعدادات" sub="حسابك والمظهر وحول التطبيق" />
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
        <h3>الحساب والاشتراك</h3>
        {account.anonymous ? (
          <>
            <button className="row" onClick={onLinkEmail}>
              <div>
                <b>المتابعة بالبريد</b>
                <small>لا تفقد حسابك عند تغيير الجوال</small>
              </div>
            </button>
    <button className="row" onClick={onOpenLicense}>
              <div>
                <b>الاشتراك</b>
                <small>
                  {account.anonymous
                    ? 'سجّل بريدك لتتمكن من الاشتراك'
                    : sub.status === 'active'
                      ? <>فعّال حتى <bdi dir="ltr">{sub.expires?.slice(0, 10) || '—'}</bdi> · أصدقاؤك {Math.max(0, sub.count - 1)} من {sub.max - 1}</>
                      : sub.status === 'expired' ? 'انتهى الاشتراك' : sub.status === 'revoked' ? 'أُلغي الاشتراك' : 'لا يوجد اشتراك: طالب واحد'}
                </small>
              </div>
            </button>
          </>
        ) : (
          <>
            <div className="row">
              <div>
                <b>بريدك</b>
                <small dir="ltr">{account.email}</small>
              </div>
              <button className="iconbtn sm" aria-label="نسخ البريد" onClick={async () => onToast((await copyText(account.email)) ? 'تم نسخ البريد' : 'تعذّر النسخ')}>
                <Icon name="copy" size={18} />
              </button>
            </div>
    <button className="row" onClick={onOpenLicense}>
              <div>
                <b>الاشتراك</b>
                <small>
                  {account.anonymous
                    ? 'سجّل بريدك لتتمكن من الاشتراك'
                    : sub.status === 'active'
                      ? <>فعّال حتى <bdi dir="ltr">{sub.expires?.slice(0, 10) || '—'}</bdi> · أصدقاؤك {Math.max(0, sub.count - 1)} من {sub.max - 1}</>
                      : sub.status === 'expired' ? 'انتهى الاشتراك' : sub.status === 'revoked' ? 'أُلغي الاشتراك' : 'لا يوجد اشتراك: طالب واحد'}
                </small>
              </div>
            </button>
            {hasSaved && linked === false && (
              <button className="row" onClick={onFinishLink}>
                <div>
                  <b>إكمال الربط</b>
                  <small>تم توثيق البريد لكن لم يُربط الطالب بعد</small>
                </div>
              </button>
            )}
            <button className="row danger" onClick={onLogout}>
              <div>
                <b>تسجيل الخروج</b>
                <small>يبقى بريدك مرتبطاً بطالبه</small>
              </div>
            </button>
            <button type="button" className="row danger" onClick={() => setDel(true)}>
              <div>
                <b>طلب حذف الحساب</b>
                <small>نتواصل معك على بريدك</small>
              </div>
            </button>
          </>
        )}
      </section>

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

      <ConfirmSheet
        open={del}
        title="طلب حذف الحساب؟"
        message="سنستلم طلبك ونتواصل معك على بريدك. لا يتغيّر شيء في التطبيق الآن."
        confirmLabel="نعم، أرسل الطلب"
        onClose={() => setDel(false)}
        onConfirm={() => {
          setDel(false);
          onRequestDeletion();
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
      </section>

      <section className="group">
        <h3>برنامجي</h3>
        <div className="row">
          <div>
            <b>عدّاد الأيام على «برنامجي»</b>
            <small>عدد الأيام الباقية للامتحان القادم</small>
          </div>
          <Switch label="إظهار عدّاد الأيام" checked={!hideBadge} onChange={(on) => setHideBadge(!on)} />
        </div>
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

    </main>
  );
}
