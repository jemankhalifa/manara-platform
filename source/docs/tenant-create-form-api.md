# API — فورم إنشاء منصة جديدة (Super Admin)

> **الصفحة:** [https://e.anmka.com/super-admin/tenants/new](https://e.anmka.com/super-admin/tenants/new)  
> **الغرض:** توثيق كل الـ endpoints والـ responses المستخدمة في هذا الفورم، لبناء موقع خارجي يرسل نفس البيانات.

---

## 1. Base URL

| البيئة | Base URL |
|--------|----------|
| Production | `https://e.anmka.com/api` |
| من المتصفح | `{origin}/api` (مثال: `https://e.anmka.com/api`) |

الطلبات تمر عبر Next.js proxy: `/api/*` → Backend Express على `/api/*`.

---

## 2. المصادقة (مطلوبة لكل الـ endpoints)

الصفحة تتطلب مستخدمًا بدور **SUPER_ADMIN**. بدون Token ترجع `401`.

### 2.1 تسجيل الدخول

```
POST /api/auth/login
Content-Type: application/json
```

**Body:**

```json
{
  "email": "superadmin@anmka.com",
  "password": "AnmkaSuper2026!"
}
```

> يمكن استخدام `phone` بدل `email` إذا كان الحساب مسجّل برقم.

**Response ناجح — `200`:**

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "user": {
      "id": "uuid",
      "email": "super-admin@example.com",
      "name": "Super Admin",
      "role": "SUPER_ADMIN",
      "status": "ACTIVE",
      "tenantId": null
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Response فاشل — `401`:**

```json
{
  "success": false,
  "message": "Invalid email or password",
  "errors": null
}
```

**Response فاشل — `403` (ليس Super Admin):**

```json
{
  "success": false,
  "message": "Super admin access required",
  "errors": null
}
```

### 2.2 Headers لكل طلب Super Admin

```
Authorization: Bearer {accessToken}
Content-Type: application/json
X-Tenant-Host: e.anmka.com
```

> `X-Tenant-Host` يُرسل تلقائيًا من الواجهة؛ يُفضّل إرساله من موقعك أيضًا.

---

## 3. شكل الـ Response الموحّد

| الحالة | HTTP | الشكل |
|--------|------|-------|
| نجاح | 200 / 201 | `{ "success": true, "message": "...", "data": ... }` |
| خطأ تحقق | 400 | `{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }` |
| غير مصرّح | 401 | `{ "success": false, "message": "No token provided" }` |
| ممنوع | 403 | `{ "success": false, "message": "Super admin access required" }` |
| غير موجود | 404 | `{ "success": false, "message": "..." }` |
| خطأ سيرفر | 500 | `{ "success": false, "message": "..." }` |
| Backend غير متاح | 502 | `{ "success": false, "message": "Upstream API unavailable" }` |

---

## 4. Endpoints المستخدمة في الفورم

### ملخص

| # | Method | Endpoint | متى يُستخدم |
|---|--------|----------|-------------|
| 1 | `POST` | `/super-admin/upload-logo` | رفع اللوجو (اختياري) |
| 2 | `POST` | `/super-admin/tenants` | **إرسال الفورم الرئيسي** |
| 3 | `POST` | `/super-admin/tenants/:id/generate-content` | بعد النجاح — توليد محتوى AI (اختياري) |
| 4 | `POST` | `/super-admin/tenants/:id/generate-courses` | بعد النجاح — إنشاء دورات تجريبية AI (اختياري) |

---

## 5. رفع اللوجو (اختياري)

```
POST /api/super-admin/upload-logo
Authorization: Bearer {token}
Content-Type: multipart/form-data
```

**Body (FormData):**

| Field | Type | Required | Notes |
|-------|------|----------|-------|
| `file` | File | ✅ | PNG, JPG, GIF, WebP |

**Response ناجح — `200`:**

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "url": "/uploads/abc123.webp",
    "path": "/uploads/abc123.webp"
  }
}
```

**Response فاشل — `400` (لا ملف):**

```json
{
  "success": false,
  "message": "No file uploaded",
  "errors": null
}
```

**استخدام الرابط في الفورم:**

الواجهة تبني URL كامل:

```
logo = origin + data.url
// مثال: https://e.anmka.com/uploads/abc123.webp
```

---

## 6. إنشاء المنصة (الفورم الرئيسي)

```
POST /api/super-admin/tenants
Authorization: Bearer {token}
Content-Type: application/json
```

### 6.1 الحقول المطلوبة (*)

| Field | Type | Validation |
|-------|------|------------|
| `name` * | string | min 2 chars |
| `subdomain` * | string | 2–50 chars، lowercase + أرقام + `-` فقط |
| `adminName` * | string | min 2 chars |
| `adminEmail` * | string | email صالح |
| `adminPassword` * | string | min 6 chars |

### 6.2 الحقول الاختيارية

| Field | Type | Default | Notes |
|-------|------|---------|-------|
| `domain` | string | — | دومين مخصص (مثل `academy.example.com`) |
| `logo` | string | — | URL كامل أو مسار |
| `contactEmail` | string | — | email |
| `contactPhone` | string | — | |
| `plan` | `"basic"` \| `"pro"` \| `"enterprise"` | `"basic"` | |
| `maxUsers` | number | `100` | integer > 0 |
| `description` | string | — | يُستخدم في AI |
| `language` | string | `"ar"` | `ar`, `en`, `fr`, `tr` |
| `whatsapp` | string | — | |
| `address` | string | — | |
| `socialMedia` | array | — | انظر §6.4 |
| `theme` | object | defaults | انظر §6.5 |
| `features` | object | defaults | انظر §6.6 |
| `sectionConfig` | object | defaults | انظر §6.7 |
| `pageConfig` | object | defaults | انظر §6.8 |
| `registrationConfig` | object | defaults | انظر §6.9 |
| `loginConfig` | object | `{ "method": "both" }` | `email` \| `phone` \| `both` |
| `customFields` | array | — | انظر §6.10 |
| `generalSettings` | object | defaults | انظر §6.11 |
| `categories` | array | — | انظر §6.12 |
| `communityConfig` | object | — | غير مستخدم في UI الحالي |
| `pageBuilderConfig` | object | — | غير مستخدم في UI الحالي |

### 6.3 مثال Body كامل (كما يرسله الفورم)

```json
{
  "name": "أكاديمية التعلم",
  "subdomain": "my-academy",
  "domain": "academy.example.com",
  "logo": "https://e.anmka.com/uploads/abc123.webp",
  "contactEmail": "contact@example.com",
  "contactPhone": "+966500000000",
  "plan": "basic",
  "maxUsers": 100,
  "description": "منصة تعليمية متخصصة في البرمجة",
  "language": "ar",
  "whatsapp": "+966500000000",
  "address": "الرياض، السعودية",
  "socialMedia": [
    { "platform": "facebook", "url": "https://facebook.com/my-page" },
    { "platform": "instagram", "url": "instagram.com/my-page" }
  ],
  "theme": {
    "primary_color": "#EB2D3C",
    "secondary_color": "#1a1a2e",
    "header_bg": "#ffffff",
    "header_text": "#0F172A",
    "footer_bg": "#1a1a2e",
    "footer_text": "#ffffff",
    "body_bg": "#ffffff",
    "body_text": "#0F172A",
    "accent_color": "#EB2D3C",
    "button_bg": "#EB2D3C",
    "button_text": "#ffffff",
    "link_color": "#EB2D3C",
    "sidebar_bg": "#1a1a2e",
    "sidebar_text": "#ffffff"
  },
  "features": {
    "courses": true,
    "store": true,
    "community": true,
    "instructors": true,
    "exams": true,
    "certificates": true,
    "assignments": true,
    "live_sessions": true,
    "messages": true,
    "subscriptions": false,
    "blog": true,
    "recommendations": true,
    "scorm": false,
    "interactive_lessons": false,
    "lesson_attached_quiz": false,
    "brochure": false,
    "theme_toggle": false,
    "course_discussions": false,
    "course_instructor_profile": false,
    "course_completion_exam_request": false,
    "hero_upward_slider": false,
    "about_cta_highlight": false,
    "cta_whatsapp_link": false,
    "course_age": false,
    "course_level": false,
    "course_details": false,
    "course_learning_outcomes": false,
    "course_duration": false,
    "demo_class_booking": false,
    "contact_map": false,
    "events_workshops": false,
    "contact_inquiry_forms": false,
    "gamification": false,
    "classes": true,
    "attendance": true,
    "schedule": true,
    "student_evaluations": true,
    "performance_reports": true,
    "free_preview_lessons": false,
    "student_portfolio": false,
    "recorded_sessions": true,
    "ai_chat": false,
    "parent_dashboard": true,
    "parent_progress": true,
    "parent_attendance": true,
    "parent_grades": true,
    "parent_certificates": true,
    "parent_payments": true,
    "parent_upcoming_classes": true,
    "parent_notifications": true,
    "parent_whatsapp": true,
    "parent_reports": true,
    "parent_messages": true
  },
  "sectionConfig": {
    "hero": true,
    "categories": true,
    "latest_products": true,
    "partners": true,
    "services": true,
    "personal_partners": true,
    "corporate_partners": true,
    "features": true,
    "courses": true,
    "instructors": true,
    "about": true,
    "why_embryobloom": false,
    "embryobloom_support": false,
    "dr_sera_learning_experience": false,
    "testimonials": true,
    "cta": true
  },
  "pageConfig": {
    "home": true,
    "courses": true,
    "store": true,
    "about": true,
    "contact": true,
    "community": true,
    "instructors": true,
    "blog": true,
    "recommendations": true,
    "plans": true,
    "events": false
  },
  "registrationConfig": {
    "student": true,
    "instructor": true,
    "teacher": true,
    "parent": true
  },
  "loginConfig": {
    "method": "both"
  },
  "customFields": [
    {
      "id": "field_1234567890",
      "name": "الجامعة",
      "type": "text",
      "required": false
    },
    {
      "id": "field_1234567891",
      "name": "التخصص",
      "type": "select",
      "required": true,
      "options": ["علوم", "هندسة", "طب"]
    }
  ],
  "generalSettings": {
    "multi_trainer": true,
    "show_categories_in_header": true
  },
  "categories": [
    {
      "name": "برمجة",
      "children": [
        { "name": "Python" },
        { "name": "JavaScript" }
      ]
    },
    { "name": "تصميم" }
  ],
  "adminName": "أحمد محمد",
  "adminEmail": "admin@example.com",
  "adminPassword": "secret123"
}
```

> **ملاحظة:** الحقول الفارغة (`""`) تُزال تلقائيًا قبل الإرسال. الحقول الاختيارية غير المُرسلة لا تُضمّن في الـ body.

### 6.4 socialMedia

```json
[
  { "platform": "facebook", "url": "https://facebook.com/page" }
]
```

| platform (قيم UI) | facebook, twitter, instagram, youtube, linkedin, tiktok, telegram, snapchat |
|-------------------|-------------------------------------------------------------------------------|
| url | يُضاف `https://` تلقائيًا إذا لم يكن موجودًا |

### 6.5 theme — مفاتيح الألوان

| Key | Default |
|-----|---------|
| `primary_color` | `#EB2D3C` |
| `secondary_color` | `#1a1a2e` |
| `header_bg` | `#ffffff` |
| `header_text` | `#0F172A` |
| `footer_bg` | `#1a1a2e` |
| `footer_text` | `#ffffff` |
| `body_bg` | `#ffffff` |
| `body_text` | `#0F172A` |
| `accent_color` | `#EB2D3C` |
| `button_bg` | `#EB2D3C` |
| `button_text` | `#ffffff` |
| `link_color` | `#EB2D3C` |
| `sidebar_bg` | `#1a1a2e` |
| `sidebar_text` | `#ffffff` |

### 6.6 customFields — أنواع الحقول

| type | |
|------|--|
| `text`, `number`, `email`, `phone`, `date`, `select`, `textarea` | |

لـ `select`: أرسل `options` كمصفوفة strings.

### 6.7 categories — شجرة التصنيفات

```json
[
  { "name": "رئيسي", "children": [{ "name": "فرعي" }] }
]
```

أو strings مسطّحة (legacy): `["تصنيف 1", "تصنيف 2"]`

### 6.8 generalSettings

| Key | Default |
|-----|---------|
| `multi_trainer` | `true` |
| `show_categories_in_header` | `true` |
| `navbar_top_bar_enabled` | `true` (يُضبط من السيرفر) |
| `enabled_languages` | `{ "ar": true, "en": true, "fr": false, "tr": false }` |
| `default_language` | `"ar"` |

---

## 7. Response — إنشاء المنصة

### 7.1 نجاح — `201 Created`

```json
{
  "success": true,
  "message": "Platform created successfully",
  "data": {
    "tenant": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "أكاديمية التعلم",
      "slug": "my-academy",
      "domain": "academy.example.com",
      "subdomain": "my-academy",
      "customDomain": null,
      "domainStatus": "none",
      "domainVerifiedAt": null,
      "logo": "https://e.anmka.com/uploads/abc123.webp",
      "status": "ACTIVE",
      "plan": "basic",
      "maxUsers": 100,
      "contactEmail": "contact@example.com",
      "contactPhone": "+966500000000",
      "createdAt": "2026-07-06T13:00:00.000Z",
      "updatedAt": "2026-07-06T13:00:00.000Z",
      "description": "منصة تعليمية...",
      "language": "ar",
      "whatsapp": "+966500000000",
      "address": "الرياض، السعودية",
      "theme": { "primary_color": "#EB2D3C", "...": "..." },
      "features": { "courses": true, "...": true },
      "socialMedia": [{ "platform": "facebook", "url": "https://..." }],
      "siteContent": { "...": "محتوى افتراضي" },
      "communityConfig": { "version": 1, "...": "..." },
      "pageBuilderConfig": { "version": 1, "pages": {} },
      "sectionConfig": { "hero": true, "...": true },
      "pageConfig": { "home": true, "...": true },
      "registrationConfig": { "student": true, "instructor": true, "teacher": true, "parent": true },
      "loginConfig": { "method": "both" },
      "customFields": [],
      "generalSettings": {
        "multi_trainer": true,
        "show_categories_in_header": true,
        "navbar_top_bar_enabled": true,
        "enabled_languages": { "ar": true, "en": true, "fr": false, "tr": false },
        "default_language": "ar"
      }
    },
    "adminCredentials": {
      "email": "admin@example.com",
      "password": "secret123"
    },
    "accessUrl": "https://my-academy.e.anmka.com"
  }
}
```

**الحقول المهمّة لموقعك:**

| Field | الوصف |
|-------|-------|
| `data.accessUrl` | رابط المنصة الجديدة `{subdomain}.e.anmka.com` |
| `data.adminCredentials.email` | بريد مسؤول المنصة |
| `data.adminCredentials.password` | كلمة المرور (plain text — تُرجع مرة واحدة) |
| `data.tenant.id` | UUID — مطلوب لـ endpoints الـ AI |

> `accessUrl` يُبنى من `BASE_PROTOCOL` + `BASE_DOMAIN` على السيرفر (Production غالبًا `https`).

### 7.2 فشل — Validation — `400`

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "subdomain", "message": "Subdomain can only contain lowercase letters, numbers, and hyphens" },
    { "field": "adminPassword", "message": "Admin password must be at least 6 characters" }
  ]
}
```

### 7.3 فشل — Subdomain/Domain مكرر — `400`

```json
{
  "success": false,
  "message": "subdomain \"my-academy\" · slug \"my-academy\" (auto from platform name; Arabic-only names use subdomain as slug). Change subdomain, change platform name for a different slug, or use another domain. The seeded default platform uses subdomain and slug \"default\" — pick something else.",
  "errors": null
}
```

### 7.4 فشل — غير مصرّح — `401`

```json
{
  "success": false,
  "message": "No token provided",
  "errors": null
}
```

### 7.5 فشل — ليس Super Admin — `403`

```json
{
  "success": false,
  "message": "Super admin access required",
  "errors": null
}
```

---

## 8. توليد محتوى AI (بعد النجاح — اختياري)

```
POST /api/super-admin/tenants/{tenantId}/generate-content
Authorization: Bearer {token}
Content-Type: application/json
Timeout: 240 ثانية (طلب طويل)
```

**Body:**

```json
{
  "openaiKey": "sk-..."
}
```

> `openaiKey` اختياري إذا كان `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` مضبوطًا على السيرفر.  
> يتطلب `description` في بيانات المنصة.

**Response ناجح — `200`:**

```json
{
  "success": true,
  "message": "AI content generated successfully",
  "data": {
    "hero_title": "...",
    "hero_subtitle": "...",
    "hero_title_en": "...",
    "about_title": "...",
    "categories_grid_json": "{\"groups\":[...]}",
    "partners_grid_json": "{\"partners\":[...]}",
    "...": "مئات مفاتيح siteContent"
  }
}
```

`data` = كائن `siteContent` كامل (مفاتيح نصية + JSON strings للـ grids).

**Response فاشل — `400`:**

```json
{ "success": false, "message": "Platform description is required for AI generation", "errors": null }
```

```json
{ "success": false, "message": "OpenAI API key is required", "errors": null }
```

```json
{ "success": false, "message": "Tenant not found", "errors": null }
```

---

## 9. إنشاء دورات تجريبية AI (بعد النجاح — اختياري)

```
POST /api/super-admin/tenants/{tenantId}/generate-courses
Authorization: Bearer {token}
Content-Type: application/json
Timeout: 240 ثانية
```

**Body:**

```json
{
  "openaiKey": "sk-..."
}
```

**Response ناجح — `200`:**

```json
{
  "success": true,
  "message": "AI courses generated successfully",
  "data": [
    {
      "id": "course-uuid-1",
      "title": "دورة مجانية تجريبية",
      "slug": "dorat-mganya-tjribya",
      "description": "...",
      "price": 0,
      "level": "beginner",
      "status": "PUBLISHED",
      "instructorId": "admin-user-uuid",
      "tenantId": "tenant-uuid",
      "currency": "USD",
      "createdAt": "2026-07-06T13:05:00.000Z",
      "updatedAt": "2026-07-06T13:05:00.000Z"
    },
    {
      "id": "course-uuid-2",
      "title": "دورة مدفوعة",
      "slug": "dorat-mdfwaa",
      "description": "...",
      "price": 49,
      "level": "intermediate",
      "status": "PUBLISHED",
      "instructorId": "admin-user-uuid",
      "tenantId": "tenant-uuid",
      "currency": "USD",
      "createdAt": "2026-07-06T13:05:00.000Z",
      "updatedAt": "2026-07-06T13:05:00.000Z"
    }
  ]
}
```

> يُنشئ دورتين (واحدة مجانية + واحدة مدفوعة) مع 3 فصول × 2 دروس لكل دورة.

**Response فاشل — `400`:**

```json
{ "success": false, "message": "Platform description is required", "errors": null }
```

```json
{ "success": false, "message": "OpenAI API key is required", "errors": null }
```

```json
{ "success": false, "message": "Failed to parse AI courses response", "errors": null }
```

---

## 10. تدفق العمل من موقع خارجي

```
1. POST /api/auth/login          → accessToken
2. (اختياري) POST /api/super-admin/upload-logo  → logo URL
3. POST /api/super-admin/tenants → tenant + adminCredentials + accessUrl
4. (اختياري) POST .../generate-content
5. (اختياري) POST .../generate-courses
```

### مثال cURL — إنشاء منصة

```bash
# 1) Login
TOKEN=$(curl -s -X POST https://e.anmka.com/api/auth/login \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Host: e.anmka.com" \
  -d '{"email":"SUPER_ADMIN_EMAIL","password":"SUPER_ADMIN_PASSWORD"}' \
  | jq -r '.data.accessToken')

# 2) Create tenant
curl -s -X POST https://e.anmka.com/api/super-admin/tenants \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Host: e.anmka.com" \
  -d '{
    "name": "أكاديمية التعلم",
    "subdomain": "my-academy-test",
    "adminName": "أحمد",
    "adminEmail": "admin@test.com",
    "adminPassword": "pass1234",
    "language": "ar",
    "plan": "basic"
  }'
```

### مثال JavaScript (fetch)

```javascript
const API = 'https://e.anmka.com/api';
const headers = {
  'Content-Type': 'application/json',
  'X-Tenant-Host': 'e.anmka.com',
};

// Login
const loginRes = await fetch(`${API}/auth/login`, {
  method: 'POST',
  headers,
  body: JSON.stringify({ email: '...', password: '...' }),
}).then(r => r.json());

const token = loginRes.data.accessToken;

// Create tenant
const createRes = await fetch(`${API}/super-admin/tenants`, {
  method: 'POST',
  headers: { ...headers, Authorization: `Bearer ${token}` },
  body: JSON.stringify({
    name: 'أكاديمية التعلم',
    subdomain: 'my-academy',
    adminName: 'أحمد',
    adminEmail: 'admin@example.com',
    adminPassword: 'secret123',
  }),
}).then(r => r.json());

if (createRes.success) {
  console.log('URL:', createRes.data.accessUrl);
  console.log('Admin:', createRes.data.adminCredentials);
} else {
  console.error(createRes.message, createRes.errors);
}
```

---

## 11. CORS وموقع خارجي

- إذا كان موقعك على **دومين مختلف**، تأكد أن Backend يسمح بـ CORS لدومينك (أو استخدم **server-side proxy** على موقعك لتجنّب CORS وإخفاء الـ Token).
- **لا تضع Token Super Admin في frontend عام** — استخدم backend على موقعك.

---

## 12. ملفات المصدر في المشروع

| الملف | المحتوى |
|-------|---------|
| `app/super-admin/tenants/new/page.tsx` | واجهة الفورم + payload |
| `lib/api.ts` | `createTenant`, `uploadSuperAdminLogo`, `generateTenantAIContent`, `generateTenantAICourses` |
| `backend/src/modules/super-admin/super-admin.routes.ts` | Routes |
| `backend/src/modules/super-admin/super-admin.validation.ts` | Zod schema |
| `backend/src/modules/super-admin/super-admin.service.ts` | منطق الإنشاء + defaults |
| `backend/src/modules/super-admin/super-admin.controller.ts` | Controllers |
| `backend/src/utils/apiResponse.ts` | شكل JSON الموحّد |

---

*آخر تحديث: 2026-07-06*
