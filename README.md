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
  components/         Splash · Stepper · Nav (شريط سفلي/جانبي) · Sheet (نوافذ) · ShareSheet · Controls · Icon ...
  hooks/              useAndroidBack · usePullToRefresh · useOnline · useToast · useNow
  lib/api.js          الوصول للعلامات (تجريبي الآن) · SIMULATE_NETWORK
  lib/cache.js        النسخة المحفوظة لعرضها بدون إنترنت
  lib/settings.js     السمة (تلقائي/فاتح/داكن) وحجم الخط والتحديث التلقائي
  lib/render.js       رسم صورة النتيجة (Canvas) · lib/pdf.js ملف PDF · lib/share.js المشاركة
  lib/backStack.js    زر الرجوع يغلق النوافذ المفتوحة أولاً
  data/               faculties.js (الكليات والأقسام) · students.js (طلاب تجريبيون)
  styles/base.css     الألوان (فاتح/داكن) + تصميم الجوال + تصميم الشاشات الكبيرة
android/              مشروع أندرويد الأصلي
tools/bump-version.mjs  npm run bump ← يزيد الإصدار (V0.02 → V0.03)
```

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
