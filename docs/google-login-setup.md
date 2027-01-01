# تفعيل تسجيل الدخول بـGoogle — تعليمات عبد الله

الكود جاهز: زر «المتابعة باستخدام Google» و«الدخول كضيف». الزر يظهر معطّلًا برسالة واضحة لين تُضاف بيانات Google للسيرفر، واللعب كضيف يشتغل دائمًا بدونها. التفعيل خطوتان صغيرتان في كل مرة:

## الخطوة 1–2: إنشاء بيانات Google

1. ادخل [Google Cloud Console](https://console.cloud.google.com/) بحسابك، وأنشئ مشروعًا جديدًا اسمه «جاوب أو بادل» (أو اختر مشروعك الحالي إن وجد).
2. من القائمة: **APIs & Services ← OAuth consent screen**، اختر **External**، واكتب اسم التطبيق «جاوب أو بادل» وبريدك للتواصل، واحفظ. النطاقات المطلوبة فقط: `openid` و`email` و`profile` (هي الافتراضية، ما تحتاج تضيف شي ثاني).

## الخطوة 3–4: إنشاء العميل وروابط إعادة التوجيه

3. من **APIs & Services ← Credentials ← Create credentials ← OAuth client ID**، اختر النوع **Web application** وسمّه «jawabbadel-web».
4. في **Authorized redirect URIs** أضف الرابطين بالضبط:
   - الإنتاج: `https://jawabbadel.com/api/auth/google/callback`
   - التجربة المحلية: `http://localhost:3000/api/auth/google/callback`
   
   وفي **Authorized JavaScript origins** أضف: `https://jawabbadel.com` و`http://localhost:3000`. ثم اضغط **Create** وانسخ **Client ID** و**Client secret** (لا ترسلهما في المحادثة).

## الخطوة 5–6: إضافة البيانات للسيرفر والنشر

5. أضف لمتغيرات بيئة السيرفر (نفس مكان `DATABASE_URL` و`JWT_SECRET`):
   ```
   GOOGLE_CLIENT_ID=<المعرّف>
   GOOGLE_CLIENT_SECRET=<السر>
   PUBLIC_ORIGIN=https://jawabbadel.com
   ```
   محليًا نفس المتغيرين في `apps/server/.env` مع `PUBLIC_ORIGIN=http://localhost:3000`.
6. ادمج الفرع وانشر كالمعتاد؛ قاعدة البيانات تُحدَّث تلقائيًا بهجرة `0010_player_accounts` (جداول حسابات اللاعبين وجلساتهم). بعدها جرّب من الموقع: «المتابعة باستخدام Google»، واختر حسابك، وبيظهر اسمك وصورتك في «حسابي» وفي خانة الاسم.

## ملاحظات

- شاشة موافقة Google في وضع **Testing** تسمح فقط للمستخدمين التجريبيين اللي تضيفهم؛ للنشر العام اضغط **Publish app** في OAuth consent screen (النطاقات الأساسية ما تحتاج مراجعة من Google عادة).
- تسجيل الدخول بـGoogle ما يعطي أي صلاحية أدمن؛ لوحة التحكم تبقى منفصلة تمامًا.
- تطبيق الجوال (Capacitor): الدخول كضيف يشتغل كما هو، وزر Google يظهر معطّلًا برسالة إن التسجيل متاح على الموقع حاليًا. تفعيله داخل التطبيق يحتاج لاحقًا إضافة رسمية لفتح متصفح النظام ورابط عودة للتطبيق (deep link) واختباره على جهاز فعلي، وإذا فُعّل دخول اجتماعي في تطبيق iOS قد تطلب Apple إضافة «Sign in with Apple» (يحتاج حساب مطور Apple مدفوعًا).
