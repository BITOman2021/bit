# نشر wacrm (نسخة GSW العربية) على Hostinger: خطوة بخطوة

**البنية:**
- GitHub (مستودع خاص `gsw-crm`) ← Hostinger Web App (Node.js 22، Next.js) ← Supabase Cloud (قاعدة البيانات والدخول) ← Meta WhatsApp Cloud API.
- أي `push` إلى `main` يعيد النشر تلقائياً.

> واجهات Hostinger وSupabase قد تغيّر أسماء الأزرار. المعنى ثابت.
> المرجع الرسمي: https://wacrm.tech/docs/deployment-hostinger

---

## الخطوة 0: ما تحتاجه
| العنصر | ملاحظة |
|---|---|
| خطة Hostinger تدعم Node.js Web Apps | حسب README المشروع: Premium أو Business أو Cloud (استضافة مشتركة). Single لا يكفي |
| دومين | مثل `gsw-om.com`، وسننشر على النطاق الفرعي `crm.gsw-om.com` |
| حساب GitHub | مستودع خاص لنسختك |
| حساب Supabase | الخطة المجانية تكفي للبداية |
| حساب Meta Business وتطبيق WhatsApp | راجع `meta-whatsapp-setup-ar.md` |

---

## الخطوة 1: مستودع GSW الخاص (مرة واحدة)
> ✅ تم: المستودع الخاص `BITOman2021/gsw-crm` (الفرع `main`، commit `8d4aa61`). انتقل للخطوة 2. ما يلي للإعادة فقط.

1. أنشئ في GitHub مستودعاً **خاصاً** فارغاً باسم `gsw-crm`، بدون README.
2. شغّل الأمر التالي، فيبني نسخة wacrm مع التعريب ويرفعها:
   ```bash
   .claude/skills/wacrm-crm/scripts/prepare-deploy-repo.sh ~/gsw-crm git@github.com:<حسابك>/gsw-crm.git
   ```
   السكربت يثبّت wacrm على النسخة `183b310`، ويطبّق `patches/arabic-rtl.patch` في commit واحد، ويحتفظ بـ`upstream` للتحديثات.
   تم التحقق: `next build` ناجح بالعربية.

## الخطوة 2: مشروع Supabase
1. ادخل https://supabase.com/dashboard، ثم **New project**:
   - الاسم: `gsw-crm`.
   - كلمة مرور قوية لقاعدة البيانات. احفظها.
   - المنطقة: اختر الأقرب لعُمان من القائمة المتاحة (مثلاً Mumbai أو Frankfurt).
2. طبّق الـ migrations الـ 68، من جهازك أو من بيئة Claude:
   ```bash
   cd ~/gsw-crm
   npx supabase login                                 # يفتح المتصفح
   npx supabase link --project-ref <PROJECT_REF>       # الـ ref من رابط المشروع
   npx supabase db push                                # يطلب كلمة مرور قاعدة البيانات
   ```
3. من **Project Settings → API** انسخ ثلاث قيم:
   - Project URL، وتوضع في `NEXT_PUBLIC_SUPABASE_URL`.
   - `anon` / publishable key، ويوضع في `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
   - `service_role` / secret key، ويوضع في `SUPABASE_SERVICE_ROLE_KEY`. **سرّي جداً، للخادم فقط.**
4. من **Authentication → URL Configuration**:
   - Site URL: `https://crm.gsw-om.com`
   - Redirect URLs: `https://crm.gsw-om.com/**`، ويمكنك إضافة `http://localhost:3000/**` للتطوير.

   بدون هذا الإعداد تشير روابط تأكيد البريد واستعادة كلمة المرور إلى localhost.

## الخطوة 3: توليد الأسرار (على جهازك)
```bash
openssl rand -hex 32   # ENCRYPTION_KEY (64 حرفاً hex). احفظه، فبدونه لا تُفك التوكنات المخزّنة
openssl rand -hex 32   # AUTOMATION_CRON_SECRET
```

## الخطوة 4: إنشاء الموقع في Hostinger
1. افتح **hPanel → Websites → Create site / Add website**، ثم اختر **Web App** (Node.js).
2. اختر **Import from GitHub**، واربط حسابك، ثم اختر `gsw-crm` والفرع `main`.
3. في **Review build settings** تأكد من:
   - Framework: Next.js، ويكتشفه تلقائياً.
   - Node version: **22**. المشروع يتطلب `>=22.12.0`.
   - Build: `npm run build`، و Start: `npm start`.
4. في الشاشة نفسها أضف **Environment variables**:

| المتغير | القيمة |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | من الخطوة 2 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | من الخطوة 2 |
| `SUPABASE_SERVICE_ROLE_KEY` | من الخطوة 2 (سرّي) |
| `ENCRYPTION_KEY` | من الخطوة 3 (سرّي) |
| `META_APP_SECRET` | App Secret من Meta (سرّي) |
| `NEXT_PUBLIC_SITE_URL` | `https://crm.gsw-om.com` |
| `NEXT_PUBLIC_APP_LOCALE` | `ar` |
| `AUTOMATION_CRON_SECRET` | من الخطوة 3 (سرّي) |
| `META_APP_ID` | اختياري: لقوالب الرسائل التي فيها صورة |

   متغيرات `NEXT_PUBLIC_*` تُثبَّت وقت البناء، فأي تعديل عليها يتطلب **Redeploy**.
5. اضغط **Deploy**، وتابع **Logs** حتى يكتمل البناء.

## الخطوة 5: الدومين وSSL
1. اربط `crm.gsw-om.com` بالموقع من إعدادات الدومين في hPanel.
   - إن كان الدومين خارج Hostinger، أضف سجل DNS حسب ما يطلبه hPanel (CNAME أو A).
2. تأكد أن SSL مفعّل (Let's Encrypt) وأن `https://crm.gsw-om.com` يعمل. واتساب يرفض Webhook بدون HTTPS.
3. افحص: `https://crm.gsw-om.com/api/health` يجب أن يستجيب.

## الخطوة 6: أول دخول
1. افتح `https://crm.gsw-om.com/signup` وأنشئ حسابك، فتصبح **المالك** لمساحة العمل.
2. أكّد البريد. إن لم تصل الرسالة، فخدمة البريد الافتراضية في Supabase محدودة؛ اضبط SMTP خاصاً من **Authentication → Emails → SMTP**.
3. من **الإعدادات → أعضاء الفريق** ادعُ الموظفين.

## الخطوة 7: ربط واتساب
اتبع المرحلة 7 من `meta-whatsapp-setup-ar.md`:
- أدخل Phone Number ID و WABA ID والتوكن الدائم و PIN و Verify token في الإعدادات ← واتساب.
- Webhook في Meta: `https://crm.gsw-om.com/api/whatsapp/webhook`، مع الاشتراك في `messages`.
- حوّل تطبيق Meta إلى **Live**.
- اختبر برسالة حقيقية.

## الخطوة 8: مؤقّت الأتمتة (لخطوات "انتظر" في الأتمتة)
المسار `GET /api/automations/cron` يحتاج أن يُستدعى كل دقيقة، مع الترويسة `x-cron-secret`.
الحل داخل Supabase نفسه: في **SQL Editor**، بعد تفعيل الإضافتين `pg_cron` و `pg_net` من **Database → Extensions**:
```sql
select cron.schedule(
  'wacrm-automations', '* * * * *',
  $$ select net.http_get(
       url := 'https://crm.gsw-om.com/api/automations/cron',
       headers := jsonb_build_object('x-cron-secret', '<AUTOMATION_CRON_SECRET>')
     ); $$
);
```
البديل: أي خدمة cron خارجية تدعم الترويسات المخصّصة.

## الخطوة 9: ما بعد الإطلاق
- **النسخ الاحتياطي:** Supabase المجاني لا يوفر نسخاً يومية قابلة للاستعادة الذاتية مثل الخطط المدفوعة. للإنتاج فكّر في خطة Pro، أو `pg_dump` دوري.
- **التحديث من المصدر:**
  ```bash
  cd ~/gsw-crm && git fetch upstream && git merge upstream/main
  npx vitest run src/i18n/messages.test.ts   # يكشف مفاتيح ترجمة جديدة تحتاج تعريباً
  git push                                   # Hostinger يعيد النشر
  ```
  ثم `npx supabase db push` إن أضاف التحديث migrations جديدة.
- **الأمان:** لا تضع أي سرّ في المستودع، ولا ترسله في محادثة. الأسرار مكانها متغيرات hPanel فقط.

## قائمة تحقق قبل الإطلاق
- [ ] `/api/health` يستجيب عبر HTTPS
- [ ] تسجيل الدخول وتأكيد البريد يعودان للدومين وليس localhost
- [ ] الواجهة بالعربية واتجاهها RTL
- [ ] رسالة واتساب واردة تظهر في صندوق الوارد
- [ ] رد صادر يصل للعميل
- [ ] قالب Utility واحد معتمد على الأقل
- [ ] cron الأتمتة يعمل (سجل الأتمتة يتقدّم بعد خطوة "انتظر")
