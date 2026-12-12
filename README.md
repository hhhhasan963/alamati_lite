# علاماتي لايت (Alamati Lite)

تطبيق أندرويد مبني كتطبيق ويب **React + Vite** ومغلَّف بـ **Capacitor** لإنتاج APK.
(الهيكل منقول من مشروع «كلمة» مع إزالة كل ما يخصه: Supabase، الدروس، الصوت، الاهتزاز.)

## التشغيل كموقع (للتطوير)
```bash
npm install
npm run dev        # http://localhost:5173
```

## بناء APK
### الطريقة 1: GitHub Actions (بدون تثبيت أي شيء على جهازك)
1. ارفع المشروع إلى مستودع GitHub (الفرع `main`).
2. تبويب **Actions** ← «Android debug APK» ← تشغيل. ينزل الملف من Artifacts باسم `alamati-debug-apk`.

### الطريقة 2: Android Studio
```bash
npm install
npm run android    # يبني الويب ويزامنه ويفتح Android Studio
# Build ▸ Build Bundle(s) / APK(s) ▸ Build APK(s)
```
بعد أي تعديل على الكود: `npm run cap:sync`.

## النسخة الموقّعة (للنشر)
تُبنى يدوياً من «Android signed release APK». أنشئ مفتاح التوقيع مرة واحدة واحفظه في مكان آمن (فقدانه يمنعك من تحديث التطبيق):
```bash
keytool -genkeypair -v -keystore alamati-release.jks -alias alamati -keyalg RSA -keysize 2048 -validity 10000
base64 -w0 alamati-release.jks     # انسخ الناتج إلى السر KEYSTORE_BASE64
```
أسرار المستودع (Settings ▸ Secrets and variables ▸ Actions): `KEYSTORE_BASE64` و`KEYSTORE_PASSWORD` و`KEY_ALIAS` و`KEY_PASSWORD`.

## البنية
```
index.html            صفحة الدخول (RTL، viewport-fit=cover)
capacitor.config.json معرّف الحزمة com.alamati_lite.app، الاسم، الشاشة الأولى، شريط الحالة
src/
  App.jsx             الهيكل: 3 تبويبات (العلامات · الملف الشخصي · الإعدادات) + خطوات الاستعلام
  pages/              Faculty · Department · StudentId · Searching · Result · NotFound · Profile · Settings
  components/         Hero (الهيدر العائم) · Splash · Stepper · Nav (شريط سفلي/جانبي) · Sheet · ShareSheet · Controls · Icon ...
  hooks/              useAndroidBack · usePullToRefresh · useOnline · useToast · useNow
  lib/api.js          الوصول للعلامات (تجريبي الآن) · SIMULATE_NETWORK
  lib/cache.js        النسخة المحفوظة لعرضها بدون إنترنت
  lib/settings.js     السمة (تلقائي/فاتح/داكن) وحجم الخط والتحديث التلقائي
  lib/render.js       رسم صورة النتيجة (Canvas) · lib/pdf.js ملف PDF · lib/share.js المشاركة
  lib/backStack.js    زر الرجوع يغلق النوافذ المفتوحة أولاً
  data/               faculties.js (الكليات والأقسام) · students.js (طلاب تجريبيون)
  styles/base.css     الألوان (فاتح/داكن) + تصميم الجوال + تصميم الشاشات الكبيرة
android/              مشروع أندرويد الأصلي
tools/bump-version.mjs  npm run bump ← يزيد الإصدار (V0.03 → V0.04)
```

## ما الجديد في V0.04: «طالب واحد لكل جهاز» + الاشتراك (بدون سيرفر)
**القاعدة:** كل جهاز يعرض علامات **طالب واحد** مجاناً. للمزيد يلزم **رمز ترخيص** خاص بالجهاز.

**كيف يعمل**
- أول بحث ينجح (طالب له علامات) يفتح نافذة «تأكيد الطالب»؛ بعد التأكيد يُربط الجهاز بالطالب. إدخال رقم خاطئ أو طالب بلا علامات لا يربط شيئاً.
- أي طالب آخر → نافذة «يلزم اشتراك» (لا تظهر علاماته). الطالب نفسه يبقى متاحاً دائماً.
- «مسح البيانات» و«تغيير الطالب» لا يمسحان الربط.
- **التخزين:** سجل القفل يُحفظ في تخزين التطبيق **و Block Store** (خدمات Google Play، يُرجَّح أنه يصمد بعد حذف التطبيق — اختبره على جوال حقيقي)، وعند الإقلاع يُدمج المكانان.
- **رمز الجهاز:** 16 حرفاً مشتقة من `ANDROID_ID` (SHA-256)، يظهر في الإعدادات ونافذة الاشتراك.
- **الترخيص:** رمز موقّع بـ ECDSA P-256 يحتوي: رمز الجهاز، عدد الطلاب، تاريخ الانتهاء. يُتحقق منه داخل التطبيق بالمفتاح العام، ولا يعمل إلا على الجهاز المقصود. تقديم الساعة للخلف لا يمدّد الاشتراك (نحفظ أكبر يوم شوهد). عند انتهائه يبقى **أول** طالب فقط.

**إصدار التراخيص (على جهازك أنت، بدون سيرفر)**
```bash
npm run license -- init          # مرة واحدة قبل النشر: ينشئ license-private.jwk (سرّي! لا ترفعه) ويكتب المفتاح العام في src/lib/licensePublic.js
npm run license -- issue --device ABCD-EFGH-JKMN-PQRS --max 3 --days 90   # يطبع رمز الترخيص لترسله للطالب
npm run license -- verify <الرمز> --device ABCD-EFGH-JKMN-PQRS
```
> ⚠️ المشروع يحوي **مفتاحاً تجريبياً** (`tools/demo-license-private.jwk`) للتجربة فقط، والتطبيق يحذّر منه في الإعدادات. **لا تنشر قبل `license -- init`**، وإلا يستطيع أي شخص لديه هذا الملف إصدار تراخيص. وبعد `init` احفظ `license-private.jwk` نسخةً آمنة: فقدانه يعني أن كل التراخيص القديمة لن تُجدّد.

**ملفات جديدة:** `src/lib/license.js` · `lock.js` · `deviceLock.js` · `LockContext.jsx` · `components/ClaimSheet.jsx` · `LicenseSheet.jsx` · `tools/license.mjs` · `android/.../DeviceLockPlugin.java` (إضافة محلية: ANDROID_ID + Block Store) · وتبعية `play-services-auth-blockstore` في `android/app/build.gradle`.

**حدود هذا الحل (لأنه بلا سيرفر):**
- من يفك الـ APK ويعدّله يستطيع تعطيل القفل. الحماية الحقيقية تحتاج سيرفراً (انظر تصميم Supabase في المحادثة).
- إعادة ضبط المصنع (يتغير ANDROID_ID) أو جوال ثانٍ يبدأ من جديد. وعلى أجهزة بدون خدمات Google لا يعمل Block Store فيُمسح القفل مع بيانات التطبيق.
- تنبيه: وقّع النسخ الرسمية دائماً بمفتاح ثابت، فـ ANDROID_ID يتبع مفتاح التوقيع.

## ما الجديد في V0.03
- **هيدر «هيرو» عائم في كل الصفحات** (منقول من تطبيق كلمة): بطاقة علوية تصغر مع التمرير إلى شريط بارتفاع 52px مثبّت في الأعلى، والعنوان ينتقل إلى منتصف الشريط، والشعار يطير إلى خانته، ثم تكبر عند الرجوع للأعلى. الكود في `src/components/Hero.jsx` (يُستعمل: `<Hero title onBack actions showLogo>`). كل صفحة تتمرّر بقدر كافٍ ليصغّر الهيدر حتى لو كانت قصيرة.
- **حدّ النجاح حسب الكلية:** 50 في الآداب و60 في بقية الكليات (`src/lib/grades.js`، دالة `passMarkFor`)، ويُطبَّق على الألوان والتقديرات والمعدلات والتصفية والصورة/PDF.

## ميزات V0.02
- **نسخة محفوظة وتحديث:** تُحفظ آخر نتيجة فتُعرض فوراً حتى بدون إنترنت مع «آخر تحديث»؛ تحديث بالزر أو بالسحب للأسفل أو تلقائياً عند الفتح (يمكن إيقافه من الإعدادات).
- **مشاركة النتيجة** كصورة PNG أو ملف PDF (الفصل المعروض أو كل الفصول). على أندرويد عبر نافذة المشاركة الأصلية (إضافتا `@capacitor/share` و`@capacitor/filesystem`)، وعلى الويب تنزيل مباشر.
- **المواد:** بحث وتصفية (الكل/ناجح/راسب) وترتيب، وتمييز المواد الراسبة.
- **الوضع الداكن** (تلقائي حسب الجهاز أو يدوي) وحجم الخط، من شاشة **الإعدادات**.
- **الملف الشخصي:** بيانات الطالب وملخصه وأفضل/أضعف مادة وتغيير الطالب.
- **تصميمان:** جوال (شريط تنقل سفلي) وشاشات كبيرة (لوحة جانبية).

> بعد سحب هذه النسخة شغّل `npm install` ثم `npm run cap:sync` ليُضاف الإضافتان الجديدتان إلى مشروع أندرويد.

### ربط المصدر الحقيقي للعلامات لاحقاً
- عدّل `fetchStudent` في `src/lib/api.js` فقط، واجعل `SIMULATE_NETWORK = false` و`IS_DEMO = false` في `src/data/students.js`.
- لا تضع علامات الطلاب داخل التطبيق نفسه: ملف الـ APK يمكن فكّه. اجلبها من سيرفر وأضف تحقق هوية (رمز سري).

## قبل النشر على المتجر
- **معرّف الحزمة** `com.alamati_lite.app`: غيّره قبل أول نشر (لا يمكن تغييره بعدها) في ثلاثة أماكن: `capacitor.config.json`، و`android/app/build.gradle` (namespace وapplicationId)، ومجلد `android/app/src/main/java/com/alamati_lite/app` مع سطر `package` في `MainActivity.java`، وقيم `strings.xml`.
- **الأيقونة** مأخوذة من الشعار (القبعة والدرع). لتغييرها استخدم بـ `npx @capacitor/assets generate` بعد وضع `assets/icon.png` (1024×1024).
- **خلفية التطبيق** `#F4F9FF` في: `capacitor.config.json`، `index.html`، `src/styles/base.css`، `android/app/src/main/res/values/colors.xml`.
- **إصدار جديد:** `npm run bump` (يغيّر versionName وversionCode تلقائياً).
