import { useState } from 'react';
import TopBar from '../components/TopBar.jsx';
import { Segmented, Switch } from '../components/Controls.jsx';
import { ConfirmSheet } from '../components/Sheet.jsx';
import { useSettings } from '../lib/SettingsContext.jsx';
import { IS_DEMO } from '../data/students.js';
import { stamp } from '../lib/time.js';
import { APP_VERSION } from '../version.js';

export default function Settings({ fetchedAt, hasSaved, onClearData }) {
  const { settings, update } = useSettings();
  const [confirm, setConfirm] = useState(false);

  return (
    <main className="screen">
      <TopBar title="الإعدادات" />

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

      <section className="group">
        <h3>حول التطبيق</h3>
        <div className="row"><span>الإصدار</span><b dir="ltr">{APP_VERSION}</b></div>
        {IS_DEMO && (
          <div className="row">
            <div>
              <b>بيانات تجريبية</b>
              <small>العلامات المعروضة للتجربة فقط وليست علامات حقيقية</small>
            </div>
          </div>
        )}
      </section>

      <ConfirmSheet
        open={confirm}
        title="مسح البيانات المحفوظة؟"
        message="سيُحذف الرقم الجامعي والنسخة المحفوظة من هذا الجهاز. إعدادات المظهر والخط تبقى كما هي."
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
