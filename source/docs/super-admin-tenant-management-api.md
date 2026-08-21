# Super Admin — إدارة وتعديل المنصات التعليمية (API + UI كامل)

> **Base URL:** `https://e.anmka.com/api`  
> **المصادقة:** Bearer Token لمستخدم `SUPER_ADMIN`  
> **مرجع إنشاء منصة جديدة:** [tenant-create-form-api.md](./tenant-create-form-api.md)

---

## فهرس

1. [خريطة الصفحات](#1-خريطة-الصفحات)
2. [المصادقة وشكل الـ Response](#2-المصادقة-وشكل-ال-response)
3. [كل الـ Endpoints](#3-كل-ال-endpoints)
4. [جلب منصة واحدة (GET)](#4-جلب-منصة-واحدة-get)
5. [تحديث المنصة (PUT) — الـ Body الكامل](#5-تحديث-المنصة-put--ال-body-الكامل)
6. [قائمة المنصات](#6-قائمة-المنصات)
7. [صفحة التعديل السريع](#7-صفحة-التعديل-السريع)
8. [صفحة الإدارة الشاملة (12 تبويب)](#8-صفحة-الإدارة-الشاملة-12-تبويب)
9. [المحرر المرئي (Live Editor)](#9-المحرر-المرئي-live-editor)
10. [إعدادات الشراء والأمان](#10-إعدادات-الشراء-والأمان)
11. [هياكل البيانات المرجعية](#11-هياكل-البيانات-المرجعية)
12. [أمثلة Integration](#12-أمثلة-integration)

---

## 1. خريطة الصفحات

| URL | الوصف | API الرئيسي |
|-----|--------|-------------|
| `/super-admin/tenants` | قائمة كل المنصات | `GET /super-admin/tenants` |
| `/super-admin/tenants/new` | إنشاء منصة | `POST /super-admin/tenants` |
| `/super-admin/tenants/{id}` | تعديل سريع (اسم، subdomain، features، ألوان) | `GET` + `PUT /super-admin/tenants/{id}` |
| `/super-admin/tenants/{id}/manage` | **إدارة شاملة** — 12 تبويب | `GET` + `PUT` + endpoints فرعية |
| `/super-admin/tenants/{id}/editor` | **المحرر المرئي** — معاينة live | `GET` + `PUT` + `POST upload-logo` |
| `/super-admin/settings?tenantId=` | أوضاع الشراء + جلسة جهاز واحد | purchase-policy + session-security |
| `/editor-preview/{id}` | iframe المعاينة (داخلي) | postMessage فقط |

---

## 2. المصادقة وشكل الـ Response

### Headers

```
Authorization: Bearer {accessToken}
Content-Type: application/json
X-Tenant-Host: e.anmka.com
```

### Login

```
POST /api/auth/login
{ "email": "...", "password": "..." }
```

**Response 200:**

```json
{
  "success": true,
  "message": "Success",
  "data": {
    "user": { "id": "...", "email": "...", "role": "SUPER_ADMIN", "name": "...", "status": "ACTIVE" },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ..."
  }
}
```

### شكل موحّد

| HTTP | success | ملاحظة |
|------|---------|--------|
| 200 | true | نجاح |
| 201 | true | إنشاء |
| 400 | false | validation / business error — قد يحتوي `errors: [{ field, message }]` |
| 401 | false | No token / invalid token |
| 403 | false | Super admin access required |
| 404 | false | Tenant not found |
| 502 | false | Upstream API unavailable (proxy) |

---

## 3. كل الـ Endpoints

### 3.1 المنصات (Tenants)

| Method | Endpoint | الاستخدام |
|--------|----------|-----------|
| `GET` | `/super-admin/tenants` | قائمة + بحث + pagination |
| `GET` | `/super-admin/tenants/{id}` | تفاصيل منصة كاملة |
| `PUT` | `/super-admin/tenants/{id}` | **تحديث شامل** (manage + editor + edit page) |
| `DELETE` | `/super-admin/tenants/{id}` | حذف المنصة (ما عدا subdomain `default`) |
| `PUT` | `/super-admin/tenants/{id}/toggle-status` | تفعيل/تعطيل (ACTIVE ↔ INACTIVE) |
| `POST` | `/super-admin/tenants/{id}/set-default` | تعيين المنصة الافتراضية للمعاينة |
| `POST` | `/super-admin/tenants` | إنشاء (انظر ملف الإنشاء) |

### 3.2 المحتوى والـ AI

| Method | Endpoint | الاستخدام |
|--------|----------|-----------|
| `GET` | `/super-admin/tenants/{id}/site-content` | جلب siteContent فقط |
| `PUT` | `/super-admin/tenants/{id}/site-content` | تحديث siteContent فقط |
| `POST` | `/super-admin/tenants/{id}/generate-content` | توليد محتوى AI (timeout ~240s) |
| `POST` | `/super-admin/tenants/{id}/generate-courses` | إنشاء دورات تجريبية AI |

### 3.3 الملفات

| Method | Endpoint | Body |
|--------|----------|------|
| `POST` | `/super-admin/upload-logo` | `multipart/form-data` — field: `file` |

**Response 200:**

```json
{
  "success": true,
  "message": "Success",
  "data": { "url": "/uploads/abc.webp", "path": "/uploads/abc.webp" }
}
```

### 3.4 المدراء

| Method | Endpoint | Body |
|--------|----------|------|
| `POST` | `/super-admin/tenants/{id}/admins` | `{ "name", "email", "password" }` |

**Response 201:**

```json
{
  "success": true,
  "message": "Admin account created successfully",
  "data": {
    "id": "uuid",
    "name": "أحمد",
    "email": "admin@example.com",
    "role": "ADMIN",
    "status": "ACTIVE",
    "createdAt": "2026-07-06T..."
  }
}
```

**Response 400:** `Email is already used by another account`

### 3.5 التصنيفات

| Method | Endpoint | Body / Params |
|--------|----------|---------------|
| `GET` | `/super-admin/tenants/{id}/categories` | — |
| `POST` | `/super-admin/tenants/{id}/categories` | `{ "name", "nameEn?", "parentId?" }` |
| `PUT` | `/super-admin/tenants/{id}/categories/{categoryId}` | `{ "name", "nameEn?", "parentId?" }` |
| `DELETE` | `/super-admin/tenants/{id}/categories/{categoryId}` | — |

**GET Response 200 (عنصر تصنيف):**

```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "name": "برمجة",
      "nameEn": "Programming",
      "slug": "brmg",
      "parentId": null,
      "position": 0,
      "status": "active",
      "parent": null,
      "children": [{ "id": "...", "name": "Python", "slug": "...", "parentId": "..." }]
    }
  ]
}
```

**POST Response 201:**

```json
{
  "success": true,
  "message": "Category added",
  "data": { "id": "...", "name": "...", "slug": "...", "tenantId": "...", "parentId": null }
}
```

### 3.6 الدومين المخصص

| Method | Endpoint | Body |
|--------|----------|------|
| `GET` | `/super-admin/tenants/{id}/custom-domain` | — |
| `POST` | `/super-admin/tenants/{id}/custom-domain` | `{ "domain": "academy.example.com" }` |
| `POST` | `/super-admin/tenants/{id}/custom-domain/verify` | — |
| `DELETE` | `/super-admin/tenants/{id}/custom-domain` | — |

**GET — لا يوجد دومين:**

```json
{
  "success": true,
  "data": { "customDomain": null, "status": "none", "dnsRecords": [] }
}
```

**POST — بعد الإضافة:**

```json
{
  "success": true,
  "message": "Custom domain added. Please configure DNS records.",
  "data": {
    "customDomain": "academy.example.com",
    "status": "pending_dns",
    "dnsRecords": [
      {
        "type": "CNAME",
        "name": "academy.example.com",
        "value": "{subdomain}.e.anmka.com",
        "description": "Point your domain to our servers"
      },
      {
        "type": "TXT",
        "name": "academy.example.com",
        "value": "medex-verify={first12CharsOfTenantId}",
        "description": "Verify domain ownership"
      }
    ]
  }
}
```

**POST verify — نجاح:**

```json
{
  "success": true,
  "data": {
    "verified": true,
    "status": "active",
    "customDomain": "academy.example.com"
  }
}
```

**POST verify — فشل DNS:**

```json
{
  "success": true,
  "data": {
    "verified": false,
    "status": "pending_dns",
    "checks": { "cname": false, "txt": false, "a": false },
    "errors": ["CNAME record found but doesn't match. Expected: ..."]
  }
}
```

### 3.7 الدفع (Fawaterak)

| Method | Endpoint |
|--------|----------|
| `GET` | `/super-admin/tenants/{id}/payment-settings` |
| `PUT` | `/super-admin/tenants/{id}/payment-settings` |

**GET Response 200:**

```json
{
  "success": true,
  "data": {
    "fawaterakEnabled": false,
    "fawaterakApiKey": "",
    "fawaterakSecretKey": "",
    "fawaterakMerchantCode": ""
  }
}
```

**PUT Body:**

```json
{
  "fawaterakEnabled": true,
  "fawaterakApiKey": "...",
  "fawaterakSecretKey": "...",
  "fawaterakMerchantCode": "..."
}
```

**PUT Response 200:** نفس شكل `data` أعلاه + `"message": "Payment settings updated"`

### 3.8 سياسة الشراء والأمان

| Method | Endpoint |
|--------|----------|
| `GET` | `/super-admin/tenants/{id}/purchase-policy` |
| `PUT` | `/super-admin/tenants/{id}/purchase-policy` |
| `GET` | `/super-admin/tenants/{id}/session-security` |
| `PUT` | `/super-admin/tenants/{id}/session-security` |

**Purchase policy Response:**

```json
{
  "success": true,
  "data": {
    "course_purchase_enabled": true,
    "category_bundle_purchase_enabled": false,
    "subscriptions_purchase_enabled": false,
    "chapter_purchase_enabled": false,
    "lesson_purchase_enabled": false
  }
}
```

**Session security Response:**

```json
{
  "success": true,
  "data": { "single_device_session_enabled": false }
}
```

### 3.9 Toggle Status

```
PUT /super-admin/tenants/{id}/toggle-status
```

**Response 200:**

```json
{
  "success": true,
  "message": "Platform activated",
  "data": {
    "id": "...",
    "status": "ACTIVE",
    "...": "tenant object enriched"
  }
}
```

### 3.10 Delete Tenant

```
DELETE /super-admin/tenants/{id}
```

**Response 200:**

```json
{ "success": true, "message": "Platform deleted successfully", "data": null }
```

---

## 4. جلب منصة واحدة (GET)

```
GET /api/super-admin/tenants/{id}
```

**Response 200 — الهيكل الكامل:**

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "أكاديمية التعلم",
    "slug": "my-academy",
    "subdomain": "my-academy",
    "domain": null,
    "customDomain": null,
    "domainStatus": "none",
    "domainVerifiedAt": null,
    "logo": "https://e.anmka.com/uploads/logo.webp",
    "status": "ACTIVE",
    "plan": "basic",
    "maxUsers": 100,
    "contactEmail": "contact@example.com",
    "contactPhone": "+966...",
    "description": "وصف المنصة...",
    "language": "ar",
    "whatsapp": "+966...",
    "address": "الرياض",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-07-06T00:00:00.000Z",

    "theme": { "primary_color": "#EB2D3C", "...": "..." },
    "features": { "courses": true, "store": true, "...": false },
    "socialMedia": [{ "platform": "facebook", "url": "https://..." }],
    "siteContent": { "hero_title": "...", "...": "..." },
    "communityConfig": { "version": 1, "blocks": [], "content": {}, "theme": {} },
    "pageBuilderConfig": { "version": 1, "pages": {} },
    "sectionConfig": { "hero": true, "categories": true, "...": false },
    "pageConfig": { "home": true, "courses": true, "...": false },
    "registrationConfig": { "student": true, "instructor": true, "teacher": true, "parent": true },
    "loginConfig": { "method": "both" },
    "customFields": [],
    "generalSettings": {
      "multi_trainer": true,
      "show_categories_in_header": true,
      "navbar_top_bar_enabled": true,
      "enabled_languages": { "ar": true, "en": true, "fr": false, "tr": false },
      "default_language": "ar",
      "sequential_lessons_enabled": true
    },

    "_count": { "users": 42, "courses": 8, "enrollments": 120 },
    "adminUser": { "id": "...", "email": "admin@...", "name": "...", "status": "ACTIVE" },
    "adminUsers": [{ "id": "...", "email": "...", "name": "...", "status": "ACTIVE", "createdAt": "..." }]
  }
}
```

> `siteContent` و `communityConfig` و `pageBuilderConfig` تُخزّن داخل JSON في DB؛ الـ API يُرجعها كائنات parsed.

---

## 5. تحديث المنصة (PUT) — الـ Body الكامل

```
PUT /api/super-admin/tenants/{id}
```

### 5.1 ما ترسله صفحة Manage (`saveAll`)

```json
{
  "name": "أكاديمية التعلم",
  "description": "وصف المنصة للـ AI",
  "language": "ar",
  "logo": "https://e.anmka.com/uploads/navbar-logo.webp",
  "contactEmail": "contact@example.com",
  "contactPhone": "+966500000000",
  "whatsapp": "+966500000000",
  "address": "الرياض",

  "theme": { "...": "انظر §11.1" },
  "features": { "...": "انظر §11.2" },
  "sectionConfig": { "...": "انظر §11.3" },
  "pageConfig": { "...": "انظر §11.4" },
  "socialMedia": [{ "platform": "facebook", "url": "https://facebook.com/page" }],
  "registrationConfig": { "student": true, "instructor": true, "teacher": true, "parent": true },
  "loginConfig": { "method": "both" },
  "generalSettings": {
    "multi_trainer": true,
    "show_categories_in_header": true,
    "navbar_top_bar_enabled": true,
    "enabled_languages": { "ar": true, "en": true, "fr": false, "tr": false },
    "default_language": "ar",
    "sequential_lessons_enabled": true
  },
  "customFields": [
    { "id": "field_123", "name": "الجامعة", "type": "text", "required": false }
  ],
  "siteContent": {
    "hero_title": "...",
    "hero_title_en": "...",
    "navbar_logo_url": "...",
    "footer_logo_url": "...",
    "favicon_url": "...",
    "site_name": "...",
    "home_layout": "1",
    "section_order_json": "[\"hero\",\"categories\",...]",
    "custom_elements_json": "[]",
    "...": "مئات المفاتيح — انظر §11.5"
  },
  "communityConfig": { "...": "انظر §11.7" },
  "pageBuilderConfig": { "...": "انظر §11.6" }
}
```

### 5.2 ما ترسله صفحة Edit السريعة

```json
{
  "name": "...",
  "subdomain": "my-academy",
  "domain": "academy.example.com",
  "contactEmail": "...",
  "contactPhone": "...",
  "plan": "basic",
  "maxUsers": 100,
  "status": "ACTIVE",
  "theme": {
    "primary_color": "#EB2D3C",
    "secondary_color": "#1a1a2e"
  },
  "features": { "courses": true, "...": false }
}
```

### 5.3 ما ترسله المحرر المرئي (`saveAll`)

```json
{
  "theme": { "...": "ألوان + theme_mode" },
  "sectionConfig": { "hero": true, "categories": false },
  "siteContent": {
    "...": "كل مفاتيح المحتوى",
    "section_order_json": "[\"navbar\",\"hero\",...]",
    "custom_elements_json": "[{\"id\":\"el_...\",\"type\":\"button\",...}]"
  },
  "logo": "https://..."
}
```

### 5.4 Response نجاح — `200`

```json
{
  "success": true,
  "message": "Platform updated successfully",
  "data": { "...": "نفس enrichTenant كامل كـ GET" }
}
```

### 5.5 Response فشل — أمثلة

**Validation:**

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "contactEmail", "message": "Invalid email" }]
}
```

**Subdomain مكرر:**

```json
{ "success": false, "message": "Subdomain already taken", "errors": null }
```

---

## 6. قائمة المنصات

**URL:** `/super-admin/tenants`

```
GET /api/super-admin/tenants?page=1&limit=50&search=academy&status=ACTIVE
```

**Response 200:**

```json
{
  "success": true,
  "data": {
    "tenants": [
      {
        "id": "...",
        "name": "أكاديمية",
        "subdomain": "my-academy",
        "domain": null,
        "status": "ACTIVE",
        "plan": "basic",
        "features": { "interactive_lessons": false, "brochure": false },
        "createdAt": "...",
        "_count": { "users": 10, "courses": 3 }
      }
    ],
    "pagination": {
      "total": 25,
      "page": 1,
      "limit": 50,
      "totalPages": 1
    }
  }
}
```

### Actions من القائمة

| Action | API |
|--------|-----|
| Toggle status | `PUT .../toggle-status` |
| Toggle interactive_lessons | `PUT .../{id}` `{ features: { interactive_lessons: true } }` |
| Toggle brochure | `PUT .../{id}` `{ features: { brochure: true } }` |
| Delete | `DELETE .../{id}` |
| Edit | صفحة `/super-admin/tenants/{id}` |
| Visual Editor | `/super-admin/tenants/{id}/editor` |

---

## 7. صفحة التعديل السريع

**URL:** `/super-admin/tenants/{id}`

### الحقول

| Field | API key | Type | Notes |
|-------|---------|------|-------|
| Platform Name | `name` | string | |
| Subdomain | `subdomain` | string | lowercase + `-` |
| Custom Domain | `domain` | string \| null | حقل `domain` في DB (ليس customDomain) |
| Status | `status` | `ACTIVE` \| `INACTIVE` \| `SUSPENDED` | |
| Plan | `plan` | `basic` \| `pro` \| `enterprise` | |
| Max Users | `maxUsers` | number | |
| Contact Email | `contactEmail` | string \| null | |
| Contact Phone | `contactPhone` | string \| null | |
| Primary Color | `theme.primary_color` | hex | |
| Secondary Color | `theme.secondary_color` | hex | |
| Feature Flags | `features` | object | كل مفاتيح §11.2 |

### Response بعد الحفظ

```json
{ "success": true, "message": "Platform updated successfully", "data": { "...": "tenant" } }
```

---

## 8. صفحة الإدارة الشاملة (12 تبويب)

**URL:** `/super-admin/tenants/{id}/manage`  
**حفظ:** زر «حفظ التغييرات» → `PUT /super-admin/tenants/{id}` (payload §5.1)  
**استثناء:** تبويب «بوابات الدفع» → endpoint منفصل §3.7

---

### تبويب 1: المحتوى (`content`)

| Input | API field | Notes |
|-------|-----------|-------|
| وصف المنصة | `description` | مطلوب لتوليد AI |
| مفتاح OpenAI | body في `generate-content` فقط | `{ "openaiKey": "sk-..." }` |
| كل حقول المحتوى | `siteContent.{key}` | من `CONTENT_LABELS` — §11.5 |

**AI — generate-content Response 200:**

```json
{
  "success": true,
  "message": "AI content generated successfully",
  "data": { "hero_title": "...", "categories_grid_json": "...", "...": "..." }
}
```

> AI يحفظ تلقائياً في DB؛ manage page يعيد `fetchTenant()` بعد النجاح.

---

### تبويب 2: الأقسام والصفحات (`sections`)

#### sectionConfig (أقسام الرئيسية)

| Key | Label AR |
|-----|----------|
| `hero` | البانر الرئيسي |
| `categories` | التصنيفات |
| `latest_products` | أحدث المنتجات |
| `partners` | الشركاء |
| `services` | الخدمات (خطوات) |
| `student_projects` | مشاريع الطلاب |
| `personal_partners` | شركاء أفراد |
| `corporate_partners` | شرkاء مؤسسات |
| `features` | المميزات |
| `masterclasses` | ماستر كلاس *(فقط subdomain `money-map`)* |
| `faq_home` | FAQ *(فقط subdomain `money-map`)* |
| `courses` | الدورات |
| `why_embryobloom` | سكشن EmbryoBloom |
| `dr_sera_learning_experience` | Dr. Sera AI |
| `embryobloom_support` | الدعم والاستشارة |
| `instructors` | المدربون |
| `about` | من نحن |
| `cta` | دعوة للعمل |
| `testimonials` | قالوا عنا |

**قيمة:** `true` = ظاهر، `false` = مخفي

#### siteContent إضافي

| Key | الوصف |
|-----|--------|
| `show_community_button` | `"true"` \| `"false"` — زر «انضم للمجتمع» في الهيرو |

#### pageConfig

| Key | Label |
|-----|-------|
| `home`, `courses`, `store`, `about`, `contact`, `community`, `instructors`, `blog`, `recommendations`, `plans`, `events` | تفعيل/تعطيل الصفحة |

#### features + Course Controls

نفس مفاتيح §11.2 + مجموعة Course Controls:

| Key | Label |
|-----|-------|
| `course_age` | عمر الطالب |
| `course_level` | مستوى الدورة |
| `course_details` | تفاصيل الدورة |
| `course_learning_outcomes` | مخرجات التعلم |
| `course_duration` | مدة الدورة |
| `demo_class_booking` | حجز الحصة التجريبية |

---

### تبويب 3: Community Builder (`community`)

**API field:** `communityConfig`

```json
{
  "version": 1,
  "theme": {
    "pageBackground": "#f9fafb",
    "containerMaxWidth": "max-w-2xl",
    "cardRadius": "1rem",
    "accentColor": "#EB2D3C"
  },
  "blocks": [
    { "id": "hero", "type": "hero", "enabled": true },
    { "id": "stats", "type": "stats", "enabled": true },
    { "id": "composer", "type": "composer", "enabled": true },
    { "id": "feed", "type": "feed", "enabled": true }
  ],
  "content": {
    "badgeAr": "...",
    "badgeEn": "...",
    "titleAr": "...",
    "titleEn": "...",
    "subtitleAr": "...",
    "subtitleEn": "...",
    "loginPromptAr": "...",
    "loginPromptEn": "...",
    "loginButtonAr": "...",
    "loginButtonEn": "..."
  }
}
```

---

### تبويب 4: Page Builder (`pagebuilder`)

**API field:** `pageBuilderConfig`

```json
{
  "version": 1,
  "pages": {
    "home": {
      "blocks": [
        {
          "id": "b_1234567890",
          "type": "successStories",
          "enabled": true,
          "data": {
            "title": { "en": "Success Stories" },
            "subtitle": { "en": "..." },
            "items": [{ "name": "...", "text": "..." }],
            "speedSeconds": 28
          }
        }
      ]
    },
    "about": { "blocks": [] },
    "contact": { "blocks": [] },
    "community": { "blocks": [] },
    "instructors": { "blocks": [] },
    "courses": { "blocks": [] },
    "store": { "blocks": [] }
  }
}
```

**أنواع Block:** `hero`, `richText`, `cta`, `successStories`

> إذا وُجدت blocks لصفحة، تُعرض بدل الصفحة الافتراضية.

---

### تبويب 5: اللغات (`languages`)

**API field:** `generalSettings.enabled_languages` + `generalSettings.default_language`

| Key | Default |
|-----|---------|
| `ar` | true |
| `en` | true |
| `fr` | false |
| `tr` | false |

**قواعد:** لغة واحدة على الأقل مفعّلة؛ `default_language` ∈ {ar, en, fr, tr} ويجب أن تكون مفعّلة.

---

### تبويب 6: الهوية والألوان (`branding`)

| Input | API field |
|-------|-----------|
| اسم المنصة | `name` |
| اللغة | `language` |
| اسم الموقع الظاهر | `siteContent.site_name` |
| حجم لوجو الهيدر (px) | `siteContent.navbar_logo_size` |
| Favicon | `siteContent.favicon_url` |
| شعار النافبار | `siteContent.navbar_logo_url` + `logo` |
| شعار الفوتر | `siteContent.footer_logo_url` |
| تصميم الرئيسية | `siteContent.home_layout` = `"1"` \| `"2"` |
| contactEmail/Phone/whatsapp/address | حقول tenant |
| socialMedia | `socialMedia[]` |
| ألوان theme | `theme.*` — §11.1 |
| الوضع الداكن | `theme.theme_mode` — §11.1 |
| خط عربي | `theme.arabic_font` |
| خط إنجليزي | `theme.english_font` |

---

### تبويب 7: الإعدادات العامة (`settings`)

| Input | API field | Default |
|-------|-----------|---------|
| منصة متعددة المدربين | `generalSettings.multi_trainer` | true |
| عرض التصنيفات في الهيدر | `generalSettings.show_categories_in_header` | true |
| الشريط العلوي | `generalSettings.navbar_top_bar_enabled` | true |
| إجبار ترتيب الدروس | `generalSettings.sequential_lessons_enabled` | true |
| أوضاع الشراء | رابط → `/super-admin/settings?tenantId=` | endpoints §3.8 |

---

### تبويب 8: بوابات الدفع (`payment`)

Endpoint منفصل — §3.7 (لا يُضمّن في `saveAll`)

---

### تبويب 9: التسجيل والدخول (`registration`)

| Input | API field |
|-------|-----------|
| student/instructor/teacher/parent | `registrationConfig.{key}` boolean |
| طريقة الدخول | `loginConfig.method`: `email` \| `phone` \| `both` |
| حقول مخصصة | `customFields[]` |

**customFields item:**

```json
{
  "id": "field_1700000000",
  "name": "الجامعة",
  "type": "text|number|email|phone|date|select|textarea",
  "required": false,
  "options": ["خيار1", "خيار2"]
}
```

---

### تبويب 10: إدارة المدراء (`admins`)

| Action | API |
|--------|-----|
| عرض القائمة | من `GET tenant` → `adminUsers` |
| إنشاء مدير | `POST .../admins` §3.4 |

---

### تبويب 11: التصنيفات (`categories`)

CRUD — §3.5 (فوري بدون `saveAll`)

| Input | API |
|-------|-----|
| name (AR) | `name` |
| nameEn | `nameEn` |
| parent | `parentId` |

---

### تبويب 12: الدومين المخصص (`domain`)

Flow — §3.6

> **ملاحظة:** `domain` في صفحة Edit ≠ `customDomain`.  
> - `domain`: دومين legacy في حقل tenant.domain  
> - `customDomain`: نظام DNS CNAME/TXT منفصل

---

## 9. المحرر المرئي (Live Editor)

**URL:** `/super-admin/tenants/{id}/editor`  
**Preview iframe:** `/editor-preview/{id}`  
**حفظ:** `PUT /super-admin/tenants/{id}` — §5.3

### 9.1 واجهة المحرر

| عنصر | الوظيفة |
|------|---------|
| تبويبات الصفحات | home, about, contact |
| أجهزة | desktop / tablet / mobile |
| قائمة الأقسام | ترتيب ↑↓، إظهار/إخفاء، اختيار للتعديل |
| لوحة التعديل | محتوى / وسائط / تصميم |
| معاينة كاملة | fullPreview — iframe بعرض كامل |
| حفظ | يرسل theme + sectionConfig + siteContent + logo |

### 9.2 postMessage (Editor ↔ Preview)

**Preview → Editor:**

```json
{ "type": "PREVIEW_READY" }
{ "type": "SECTION_CLICKED", "sectionId": "hero" }
```

**Editor → Preview:**

```json
{
  "type": "EDITOR_INIT | EDITOR_CONFIG_UPDATE",
  "siteContent": { "...": "..." },
  "theme": { "...": "..." },
  "sectionConfig": { "...": "..." },
  "pageConfig": { "...": "..." },
  "customElements": [],
  "logo": "...",
  "enabled_features": { "...": "..." },
  "business_name": "اسم المنصة",
  "tenant_subdomain": "my-academy"
}
```

```json
{ "type": "EDITOR_SELECT_SECTION", "sectionId": "hero" }
{ "type": "EDITOR_SET_INTERACTIVE", "interactive": true }
```

### 9.3 siteContent إضافي يُحفظ من المحرر

| Key | الوصف |
|-----|--------|
| `section_order_json` | JSON array ترتيب الأقسام |
| `custom_elements_json` | JSON array عناصر مخصصة |

**CustomElement:**

```json
{
  "id": "el_123_abc",
  "type": "button|image",
  "section": "hero",
  "text_ar": "زر",
  "text_en": "Button",
  "link": "/courses",
  "style": "primary|secondary|outline",
  "src": "https://...",
  "alt": "..."
}
```

### 9.4 أقسام الصفحة الرئيسية — كل حقول المحرر

لكل قسم: حقول **محتوى** (content) + **وسائط** (media) + **تصميم** (design).

#### navbar — شريط التنقل

| Key | Type | Label |
|-----|------|-------|
| `site_logo` | image | شعار النافبار |
| `favicon_url` | image | Favicon |
| `navbar_logo_size` | range 24–120 | حجم الشعار |
| `navbar_tagline` / `_en` | text | شعار |
| `navbar_logo_subtitle` / `_en` | text | وصف اللوجو |
| `navbar_cta_text` / `_en` | text | نص الزر |
| `navbar_cta_link` | text | رابط الزر |
| `navbar_style` | select | default \| transparent \| colored |
| `navbar_fixed` | toggle | تثبيت أعلى |
| `navbar_*_bg_color`, `_bg_image`, `_padding_*`, `_border_radius`, `_text_align` | design | تصميم القسم |

#### hero — البانر

| Key | Type |
|-----|------|
| `hero_badge`, `hero_badge_en` | text |
| `hero_title`, `hero_title_en` | text |
| `hero_subtitle`, `hero_subtitle_en` | textarea |
| `hero_cta_primary`, `_en`, `hero_cta_primary_link` | text |
| `hero_cta_secondary`, `_en`, `hero_cta_secondary_link` | text |
| `hero_image` | image |
| `hero_show_default_card` | toggle |
| `hero_images_json` | images (carousel JSON array) |
| `hero_image_position` | right \| left \| background |
| `hero_image_size` | small \| medium \| large \| full |
| `hero_image_radius` | range 0–60 |
| `hero_bg_color` | color |
| `hero_overlay_opacity` | range 0–100 |
| `hero_text_color` | color |
| `hero_min_height` | range 10–100 vh |
| `hero_layout` | default \| centered \| fullwidth |
| `hero_wave_enabled` | toggle |
| `hero_wave_style` | soft \| gentle \| deep \| simple |
| `hero_wave_color` | color |
| `hero_wave_height` | range 24–120 |
| + designFields | |

#### categories, latest_products, partners, services, personal_partners, corporate_partners, features, courses, instructors, about, testimonials, cta, footer

انظر `app/super-admin/tenants/[id]/editor/page.tsx` — `HOME_SECTIONS[]` للقائمة الكاملة (~200+ field key).

**أمثلة مهمة:**

- **partners:** `partner_1_logo` … `partner_6_logo`, `partner_N_name`, `partner_N_link`
- **features:** `feature_1_title` … `feature_6_*`, `features_columns`, `features_card_style`
- **testimonials:** `testimonial_1_name/role/text/avatar/rating` … ×4
- **cta:** `cta_whatsapp_number` (يتطلب feature `cta_whatsapp_link`)
- **footer:** `footer_logo`, `footer_col2_title`, social links, `footer_columns`

### 9.5 Speakora — أقسام خاصة

إذا `isSpeakoraTenantRecord(tenant)` → أقسام: `speakora_hero`, `speakora_value_props`, `speakora_courses`, `speakora_why`, `speakora_about`, `speakora_testimonials`, `speakora_cta`

### 9.6 صفحة About (في المحرر)

أقسام: `about_hero`, `about_story`, `about_mission`, `about_values`, `about_why` — حقول `about_page_*`, `about_story_*`, `about_mission_*`, إلخ.

### 9.7 صفحة Contact

قسم `contact_hero`: `contact_page_title`, `contact_address`, `contact_phone`, `contact_email`, `contact_map_embed`

---

## 10. إعدادات الشراء والأمان

**URL:** `/super-admin/settings?tenantId={id}`

### Purchase Policy PUT

```json
{
  "course_purchase_enabled": true,
  "category_bundle_purchase_enabled": false,
  "subscriptions_purchase_enabled": false,
  "chapter_purchase_enabled": false,
  "lesson_purchase_enabled": false
}
```

### Session Security PUT

```json
{ "single_device_session_enabled": true }
```

**Response:** `{ "success": true, "message": "... updated for platform", "data": { ... } }`

---

## 11. هياكل البيانات المرجعية

### 11.1 theme

```json
{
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
  "sidebar_text": "#ffffff",
  "arabic_font": "Cairo",
  "english_font": "Inter",
  "theme_mode": {
    "auto_generate_dark": true,
    "default_mode": "light",
    "dark": {
      "body_bg": "#0f1729",
      "body_text": "#f1f5f9",
      "header_bg": "#111827",
      "header_text": "#ffffff",
      "footer_bg": "#0b1220",
      "footer_text": "#ffffff",
      "button_bg": "#EB2D3C",
      "button_text": "#ffffff",
      "link_color": "#EB2D3C"
    }
  }
}
```

### 11.2 features (كل المفاتيح)

```
courses, store, community, instructors, exams, certificates, assignments,
live_sessions, teams_integration, messages, subscriptions, blog, recommendations, scorm,
interactive_lessons, lesson_attached_quiz, brochure, theme_toggle,
course_discussions, course_instructor_profile, course_completion_exam_request,
hero_upward_slider, about_cta_highlight, cta_whatsapp_link, contact_map,
events_workshops, contact_inquiry_forms, gamification, classes, attendance,
schedule, student_evaluations, performance_reports, free_preview_lessons,
student_portfolio, recorded_sessions, ai_chat, manual_payment_methods, access_codes,
parent_dashboard, parent_progress, parent_attendance, parent_grades,
parent_certificates, parent_payments, parent_upcoming_classes, parent_notifications,
parent_whatsapp, parent_reports, parent_messages,
course_age, course_level, course_details, course_learning_outcomes,
course_duration, demo_class_booking
```

### 11.3 sectionConfig keys

```
hero, categories, latest_products, partners, services, personal_partners,
corporate_partners, features, courses, instructors, about, testimonials, cta,
why_embryobloom, embryobloom_support, dr_sera_learning_experience,
student_projects, masterclasses, faq_home
```

### 11.4 pageConfig keys

```
home, courses, store, about, contact, community, instructors,
blog, recommendations, plans, events
```

### 11.5 siteContent — مفاتيح Manage (CONTENT_LABELS)

```
hero_title, hero_subtitle, hero_cta, hero_title_en, hero_subtitle_en, hero_cta_en,
about_title, about_description, about_title_en, about_description_en,
features_title, features_subtitle, features_title_en, features_subtitle_en,
courses_title, courses_subtitle, courses_title_en, courses_subtitle_en,
courses_page_hero_title, courses_page_hero_subtitle, courses_page_hero_title_en, courses_page_hero_subtitle_en,
instructors_title, instructors_subtitle, instructors_title_en, instructors_subtitle_en,
testimonials_title, testimonials_subtitle, testimonials_title_en, testimonials_subtitle_en,
cta_title, cta_subtitle, cta_button, cta_title_en, cta_subtitle_en, cta_button_en,
footer_description, footer_description_en,
categories_title, categories_subtitle, categories_title_en, categories_subtitle_en,
partners_title, partners_title_en,
contact_title, contact_subtitle, contact_title_en, contact_subtitle_en,
navbar_tagline, navbar_tagline_en, navbar_logo_subtitle, navbar_logo_subtitle_en,
about_page_badge, about_page_badge_en, about_page_hero_title, about_page_hero_title_en,
about_page_hero_subtitle, about_page_hero_subtitle_en,
about_story_title, about_story_title_en, about_story_text, about_story_text_en,
about_cta_highlight_ar, about_cta_highlight_en, cta_whatsapp_number,
about_mission_title, about_mission_title_en, about_mission_desc, about_mission_desc_en,
about_vision_title, about_vision_title_en, about_vision_desc, about_vision_desc_en,
about_values_title, about_values_title_en, about_values_desc, about_values_desc_en,
about_goals_title, about_goals_title_en, about_goals_desc, about_goals_desc_en,
about_why_title, about_why_title_en,
contact_page_title, contact_page_title_en, contact_page_subtitle, contact_page_subtitle_en,
hero_badge, hero_badge_en, hero_cta_primary, hero_cta_primary_en, hero_cta_secondary, hero_cta_secondary_en,
feature_1_title … feature_6_desc (+ _en variants),
cta_badge, cta_badge_en, newsletter_title, newsletter_subtitle, copyright_text (+ _en),
categories_section_label, categories_view_all, categories_card_cta (+ _en),
partners_section_headline, partners_section_body (+ _en),
why_embryobloom_*, embryobloom_support_*, dr_sera_learning_*, brand_story_*,
categories_grid_json, partners_grid_json, services_steps_json,
personal_partners_grid_json, corporate_partners_grid_json, faq_home_json,
services_title, personal_partners_title, corporate_partners_title (+ subtitles)
```

**مفاتيح إضافية (branding/editor):**

```
site_name, navbar_logo_url, footer_logo_url, footer_logo, favicon_url,
navbar_logo_size, home_layout, show_community_button,
section_order_json, custom_elements_json
```

### 11.6 pageBuilderConfig schema

```typescript
{
  version: 1,
  pages?: {
    home?: { blocks: Block[] },
    about?: { blocks: Block[] },
    contact?: { blocks: Block[] },
    community?: { blocks: Block[] },
    instructors?: { blocks: Block[] },
    courses?: { blocks: Block[] },
    store?: { blocks: Block[] }
  }
}

interface Block {
  id: string;       // min 1 char
  type: string;     // min 1 char — hero | richText | cta | successStories | ...
  enabled: boolean;
  data?: Record<string, unknown>;  // passthrough
}
// max 50 blocks per page
```

### 11.7 communityConfig

انظر §8 تبويب Community — يُخزّن داخل `siteContent.communityConfig` في DB ويُرجَع كـ `communityConfig` منفصل في GET.

### 11.8 registrationConfig

```json
{ "student": true, "instructor": true, "teacher": true, "parent": true }
```

### 11.9 loginConfig

```json
{ "method": "email" | "phone" | "both" }
```

### 11.10 socialMedia item

```json
{ "platform": "facebook", "url": "https://facebook.com/page" }
```

Platforms: `facebook`, `twitter`, `instagram`, `youtube`, `linkedin`, `tiktok`, `telegram`, `snapchat`

---

## 12. أمثلة Integration

### 12.1 جلب + تحديث feature واحد

```javascript
const API = 'https://e.anmka.com/api';
const headers = {
  Authorization: `Bearer ${token}`,
  'Content-Type': 'application/json',
  'X-Tenant-Host': 'e.anmka.com',
};

const tenant = await fetch(`${API}/super-admin/tenants/${id}`, { headers }).then(r => r.json());

await fetch(`${API}/super-admin/tenants/${id}`, {
  method: 'PUT',
  headers,
  body: JSON.stringify({
    features: { ...tenant.data.features, gamification: true },
  }),
});
```

### 12.2 تحديث محتوى hero فقط

```javascript
await fetch(`${API}/super-admin/tenants/${id}`, {
  method: 'PUT',
  headers,
  body: JSON.stringify({
    siteContent: {
      hero_title: 'مرحباً بكم',
      hero_title_en: 'Welcome',
      hero_subtitle: 'منصة تعليمية متكاملة',
    },
  }),
});
```

### 12.3 رفع لوجو ثم حفظ

```javascript
const fd = new FormData();
fd.append('file', fileInput.files[0]);
const up = await fetch(`${API}/super-admin/upload-logo`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'X-Tenant-Host': 'e.anmka.com' },
  body: fd,
}).then(r => r.json());

const logoUrl = 'https://e.anmka.com' + up.data.url;

await fetch(`${API}/super-admin/tenants/${id}`, {
  method: 'PUT',
  headers,
  body: JSON.stringify({
    logo: logoUrl,
    siteContent: { navbar_logo_url: logoUrl, footer_logo_url: logoUrl },
  }),
});
```

### 12.4 CORS

للمواقع الخارجية: استخدم **backend proxy** على سيرفرك — لا تضع Super Admin token في frontend عام.

---

## ملفات المصدر

| الملف | المحتوى |
|-------|---------|
| `app/super-admin/tenants/page.tsx` | قائمة المنصات |
| `app/super-admin/tenants/[id]/page.tsx` | تعديل سريع |
| `app/super-admin/tenants/[id]/manage/page.tsx` | إدارة شاملة (2538 سطر) |
| `app/super-admin/tenants/[id]/editor/page.tsx` | المحرر المرئي |
| `app/editor-preview/[id]/page.tsx` | iframe المعاينة |
| `app/super-admin/settings/page.tsx` | purchase + session security |
| `backend/src/modules/super-admin/super-admin.routes.ts` | Routes |
| `backend/src/modules/super-admin/super-admin.validation.ts` | Zod schemas |
| `backend/src/modules/super-admin/super-admin.service.ts` | Business logic |
| `lib/api.ts` | Client API methods |

---

*آخر تحديث: 2026-07-06*
