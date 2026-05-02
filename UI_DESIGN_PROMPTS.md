# IL Real Estate OS — UI Design Prompts
## Complete Prompt Pack for Image Generation Models

---

## ═══ MASTER STYLE GUIDE (أرفق هذا مع كل برومبت) ═══

```
Design a professional Arabic RTL real estate management web application screen.

DESIGN SYSTEM:
- Direction: Right-to-left (RTL), Arabic interface
- Font: IBM Plex Sans Arabic — clean, modern, geometric
- Primary color: Deep navy #0A3D62
- Accent/hover: Steel blue #1A5F9E
- Page background: Light gray #F1F5F9
- Card/surface: Pure white #FFFFFF
- Border: Soft gray #E2E8F0
- Primary text: Near-black #0F172A
- Muted text: Medium gray #64748B
- Faint text: #94A3B8
- Success green: #22C55E
- Error red: #EF4444
- Warning amber: #F59E0B
- Purple accent: #7C3AED

COMPONENT STYLE:
- Cards: white background, 14px border-radius, 1px #E2E8F0 border, subtle shadow
- Buttons: 9px radius, 7px 14px padding, 600 weight
- Primary button: navy fill, white text
- Secondary button: light gray fill, dark text
- Inputs: 8px radius, 1px border, focus ring in navy
- Badges/pills: small colored rounded pills (red=hot/urgent, yellow=warm, blue=new, green=available)
- Tables: right-aligned headers, alternating subtle hover, compact rows
- Sidebar: 252px wide, deep navy #0A3D62, white icons and text
- Topbar: 56px height, white background, sticky

OVERALL FEEL: Enterprise SaaS, clean minimalist, professional, data-dense but readable.
```

---

## ═══ SCREEN 1: LOGIN PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: Login / Authentication Page — IL Real Estate OS

LAYOUT: Two-column split screen, full viewport height.

LEFT PANEL (40% width — navy gradient #0A3D62 → #1A5F9E):
- Top: Square logo badge "IL" in white on navy, 38px, bold 900 weight, 10px radius
- Company name: "نظام IL العقارية" in large white Arabic text (22px, 800 weight)
- Subtitle: "نظام متكامل لإدارة العمليات العقارية — عملاء، وحدات، مبيعات، تسويق وأكثر" in white, 60% opacity, good line height
- Bottom section separated by faint horizontal line: "DEMO ACCOUNTS" label in tiny uppercase letters (opacity 40%), then 3 demo account rows each with a small role badge (navy pill) and email address in white text
- Decorative watermark: Large "IL" text in bottom-right corner, 90px, white 6% opacity

RIGHT PANEL (60% width — white #F1F5F9 background, card centered):
- White card, 18px radius, soft shadow, 440px max-width
- Tab switcher at top: "تسجيل دخول" | "حساب جديد" — pill tab style, active tab has white background in light gray pill container
- Active tab shown: Login form:
  - Label "البريد الإلكتروني" + email input field
  - Label "كلمة المرور" + password input (with dots)
  - Full-width navy "دخول" button, 14px, 10px padding

DETAILS: Clean white space, no clutter, subtle background pattern (optional: very faint grid lines on right panel).
```

---

## ═══ SCREEN 2: DASHBOARD — MAIN ═══

```
[MASTER STYLE GUIDE]

Screen: Main Dashboard — IL Real Estate OS (Director view)

LAYOUT: Full app shell visible.
- Right sidebar (252px, navy #0A3D62): Logo at top, navigation items with icons, active item has white semi-transparent highlight
- Topbar (56px, white): Search bar in center, right side has notification bell (with red dot badge showing unread count), dark mode toggle, user avatar
- Main content area: light gray background, 22px 24px padding

CONTENT AREA:
Page header row: "مرحباً، أحمد" (large 20px 800 weight), subtitle "ملخص اليوم — الأحد 13 أبريل 2026"

STATS GRID (6 cards, auto-fit responsive):
Each stat card is white, 12px radius, subtle border. Contains:
- Small colored square icon container (34px, 9px radius)
- Large number (22px, 800 weight)
- Label text below (12.5px, 600 weight)
- Sub-label in muted gray
- Small sparkline/mini-chart at bottom (for some cards)

Card 1: Icon navy, "127" clients total, "14 ساخن" below, mini blue sparkline
Card 2: Icon purple, "43" available units, "من 89 إجمالي", mini purple chart
Card 3: Icon green, "28" active tasks, "12 منتهية", mini green chart
Card 4: Icon amber, "5" active campaigns, "230 ليد", mini amber chart
Card 5: Icon red, "7" today's clients, "إضافة اليوم"
Card 6: Icon cyan, "18" active team members, "عضو نشط"

BOTTOM SECTION — two columns:
Left card "آخر العملاء": table with columns (الاسم / الهاتف / الحالة / المتابعة). Show 4-5 rows. Status column has colored badge pills. "عرض الكل" button in card header.
Right card "مهام عاجلة": list items, each row has a colored dot (red=urgent, green=normal), task title bold, assignee name and due date in muted text, status badge on far left.

SIDEBAR NAVIGATION ITEMS (right to left text):
- بورتال المدير (active, highlighted)
- لوحة التحكم
- العملاء
- الوحدات
- المهام
- الحملات
- طلبات الإعلان
- الرسائل
- الزيارات
- التخزين
- الفريق
- الموافقات
- سجل الأحداث
- الإعدادات
Bottom of sidebar: User avatar + name + role, logout button
```

---

## ═══ SCREEN 3: CLIENTS PAGE (CRM) ═══

```
[MASTER STYLE GUIDE]

Screen: Clients Management Page (CRM) — IL Real Estate OS

LAYOUT: Full app shell. Main content focused.

PAGE HEADER:
- Title "العملاء" (20px 800), subtitle showing total count "127 عميل"
- Right side: "عميل جديد +" button (navy fill)

FILTER BAR (horizontal row of controls):
- Search input (right-aligned icon, placeholder "بحث بالاسم أو الهاتف...")
- Dropdown: "كل المشاريع" 
- Dropdown: "كل الحالات" (options: ساخن/دافئ/بارد/مؤهل/رُفض/وقّع)
- Dropdown: "المسؤول"
- Toggle buttons: "كل العملاء" | "عملائي"
- View toggle: Grid icon | Table icon (table currently active)
- Export CSV button (secondary style, small)

TABLE VIEW (main card, white):
Card header: "العملاء (127)" | "تصدير CSV" button
Table columns: الاسم / الهاتف / الوحدة / المشروع / الحالة / المتابعة / المسؤول / الإجراءات
Table rows (show 6 rows):
- Row 1: "محمد حسن" / 01012345678 / A-201 / IL Tower / [red pill "ساخن"] / 14 أبريل (red color, overdue) / avatar + name / edit+view buttons
- Row 2: "سارة أحمد" / 01198765432 / — / — / [yellow pill "دافئ"] / 20 أبريل / avatar / buttons
- Row 3: "كريم عبدالله" / 01567891234 / B-105 / Green Hills / [blue pill "جديد"] / 15 أبريل / avatar / buttons
- (more rows similar)
- Overdue follow-up dates shown in red color

BOTTOM: "عرض المزيد (67)" button centered, secondary style

Right side: Floating AI assistant button (navy, "IL" text, fixed bottom-left)
```

---

## ═══ SCREEN 4: CLIENT DETAIL MODAL ═══

```
[MASTER STYLE GUIDE]

Screen: Client Detail / Edit Modal overlay — IL Real Estate OS

OVERLAY: Semi-transparent dark background (45% opacity black)

MODAL (white card, 18px radius, 560px wide, tall):
HEADER: "تفاصيل العميل" title + X close button

BODY (scrollable, 20px padding, fields arranged in a form):
Two-column grid layout for most fields:

Row 1: الاسم الكامل (text input with value) | الهاتف (tel input, LTR direction)
Row 2: الهاتف الثاني (optional) | البريد الإلكتروني
Row 3: المشروع (dropdown select) | الوحدة (dropdown select)
Row 4: الحالة (dropdown, currently "ساخن" selected with red highlight) | التصنيف (star rating: 1-5 stars visual)
Row 5: مصدر العميل (dropdown: فيسبوك/واتساب/إحالة/موقع...) | تاريخ المتابعة (date picker)
Row 6: المسؤول (dropdown with user avatars) | الميزانية التقديرية
Full-width: ملاحظات (textarea, 3 rows)

TABS below form: تفاصيل | المتابعة | الوثائق | الزيارات
Active tab "المتابعة" shows: timeline of follow-up history entries with dates and notes

FOOTER: "حذف" (red destructive button, left) | "إلغاء" (secondary) | "حفظ" (navy primary, right)
```

---

## ═══ SCREEN 5: UNITS PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: Real Estate Units Inventory Page — IL Real Estate OS

PAGE HEADER:
- Title "الوحدات" | Count "89 وحدة"
- "وحدة جديدة +" navy button

FILTER BAR:
- Search (بحث بالكود أو العنوان...)
- Dropdown: المشروع (IL Tower / Green Hills / الكل)
- Dropdown: النوع (شقة/فيلا/محل/مكتب)
- Dropdown: الحالة (متاح/محجوز/مباع/معلق)
- Dropdown: التشطيب
- Price range inputs: من — إلى (ج.م)
- View toggle: GRID active | TABLE

GRID VIEW (3-4 column auto-fit):
Unit cards (white, 12px radius, border, hover effect):
Each card:
- Status badge top-right corner (green "متاح" / red "محجوز" / gray "مباع")
- Featured star top-left (amber, for featured units)
- Unit illustration area (top, placeholder with project color gradient)
- Card body: Code "IL-A-201" bold, Project name muted, "3 غرف | 2 حمام | 120 م²" spec row with small icons, Floor "الدور 3", Price "2,450,000 ج.م" large navy text, Payment plan pill "تقسيط 7 سنوات"
- Footer: Edit button | View button

Show 8-12 unit cards in the grid
BOTTOM: "عرض المزيد (41)" button
```

---

## ═══ SCREEN 6: TASKS PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: Tasks Management Page — IL Real Estate OS

PAGE HEADER:
- Title "المهام" | "مهمة جديدة +" button

FILTER / STAT ROW:
Small cards showing: كل المهام (34) | معلقة (18) | جارية (10) | منتهية (12) | عاجلة (5)
Currently "معلقة" tab selected (navy underline/fill)

TASKS LIST (card view, each task is a row inside a white card):

Task row layout:
- Priority dot (red circle = عاجل, amber = عادي, gray = منخفض)
- Task title (bold, 600 weight) — e.g. "متابعة عميل محمد حسن"
- Meta row below: assignee avatar + name | due date (red if overdue) | entity link (e.g. "العميل: محمد حسن" as a blue pill)
- Right side: Status badge pill (معلقة=blue/pending, جارية=amber, منتهية=green) | action buttons (3 dots menu)

Show 6-8 task rows

URGENT TASKS section: highlighted with left red border strip, slightly different background tint

Tasks show different assignees with avatar circles, colored priority dots, overdue dates in red.
```

---

## ═══ SCREEN 7: CAMPAIGNS PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: Marketing Campaigns Page — IL Real Estate OS

PAGE HEADER:
- Title "الحملات الإعلانية" | "حملة جديدة +" button

FILTER TABS: كل الحملات | نشطة | متوقفة | مكتملة

CAMPAIGNS TABLE (white card):
Header row: الحملة / المنصة / الميزانية / المنفق / الليدات / CPL / الوصول / الحالة / الإجراءات

Campaign rows (5-6 rows):
- "حملة IL Tower - فيسبوك" | Facebook icon + "فيسبوك" | 50,000 ج.م | 32,400 ج.م | 87 | 372 ج.م | 120K | [green "نشطة"] | edit/pause buttons
- "Green Hills - إنستغرام" | Instagram icon | 30,000 | 15,200 | 43 | 353 | 85K | [green "نشطة"] | buttons
- "حملة رمضان" | Google icon | 20,000 | 20,000 | 31 | 645 | 55K | [gray "مكتملة"] | buttons
- More rows...

STATS CARDS at top (4 cards):
- إجمالي الحملات: 8 (purple icon)
- إجمالي الليدات: 231 (navy icon)  
- إجمالي الإنفاق: 87,600 ج.م (amber icon)
- متوسط CPL: 379 ج.م (green icon)

Platform icons: Facebook blue, Instagram gradient, Google colorful, TikTok black
```

---

## ═══ SCREEN 8: DIRECTOR PORTAL ═══

```
[MASTER STYLE GUIDE]

Screen: Director Management Portal — IL Real Estate OS

PAGE HEADER:
- Title "بورتال المدير" (large, 800 weight) | subtitle "نظرة شاملة على الأداء — الأحد 13 أبريل 2026"
- Right: "إرسال إشعار" button (secondary style with bell icon)

STATS ROW (6 stat cards):
1. إجمالي العملاء: 127 (navy icon)
2. عملاء ساخنون: 14 (red icon, red-tinted)
3. عقود موقعة: 8 (green icon)
4. مهام الفريق: 34 (purple icon)
5. حملات نشطة: 5 (amber icon)
6. موافقات معلقة: 3 (teal icon, click to navigate)

TEAM PERFORMANCE TABLE (large card, left column):
Title: "أداء الفريق"
Columns: الموظف / الدور / العملاء / ساخن / زيارات / عقود / مهام
Rows (7-8 employees):
- "أحمد سالم" | [role badge "مبيعات" blue] | 24 | 3 (red bold) | 7 | 2 (green bold) | 5
- "سارة كمال" | [role badge "تسويق" purple] | 18 | 1 | 3 | 1 | 3
- "نور الهدى" | [role badge "مبيعات" blue] | 31 | 5 (red) | 12 | 3 (green) | 8
(More rows...)
Avatar + name in first column

RIGHT COLUMN (active campaigns card):
Title: "الحملات النشطة (5)"
Campaign list items: name, platform badge, leads count, budget
"عرض الكل" button

BOTTOM SECTION:
Wide card with chart showing clients/contracts over time (7-day trend line chart)
```

---

## ═══ SCREEN 9: MARKETING PORTAL ═══

```
[MASTER STYLE GUIDE]

Screen: Marketing Team Portal — IL Real Estate OS

PAGE HEADER:
- Title "بورتال التسويق" | subtitle "أدوات المحتوى والحملات"

STATS ROW (4 cards):
1. حملات نشطة: 5 (purple)
2. إجمالي الليدات: 231 (navy)
3. طلبات معلقة: 7 (amber)
4. وحدات متاحة: 43 (green)

TABS: نظرة عامة | مولد المحتوى | الطلبات
(Active: "مولد المحتوى")

AI CONTENT GENERATOR SECTION (white card):
Card header: "مولد المحتوى بالذكاء الاصطناعي" with small AI sparkle icon

Quick prompt buttons row (5 pill buttons): 
"وحدات متاحة" | "عملاء ساخنون" | "ولد إعلان فيسبوك" | "رسالة واتساب" | "تقرير الأداء"

Text area: "اكتب طلبك هنا..." (multiline input, 3 rows, arabic placeholder)
"توليد" button (navy, with loading spinner concept)

Generated content output area below (white bordered box, light teal background tint):
Shows Arabic marketing copy text: "🏠 فرصة لا تفوتك! وحدات متميزة في IL Tower..."
(Well-formatted output with emojis, pricing, features list)
Copy button top-right of output area
```

---

## ═══ SCREEN 10: SALES PORTAL ═══

```
[MASTER STYLE GUIDE]

Screen: Sales Representative Portal — IL Real Estate OS

PAGE HEADER:
- Title "بورتال المبيعات" | subtitle "أداءك اليوم — الأحد 13 أبريل 2026"

MY PERFORMANCE CARDS (4 mini stats):
1. عملائي: 31 (navy)
2. متابعات اليوم: 8 (red — urgent attention)
3. زيارات الأسبوع: 4 (green)
4. عقود هذا الشهر: 2 (amber)

AI BANNER (gradient navy→steel blue, 14px radius):
"IL" watermark large in background (semi-transparent)
"مساعد المبيعات الذكي" title in white
"اطرح أي سؤال عن العملاء أو الوحدات أو استراتيجية المبيعات" subtitle white 70% opacity
"ابدأ المحادثة" button (white text, white-bordered)

TWO COLUMNS BELOW:
Left card "متابعات اليوم":
List of clients needing follow-up today:
- Avatar circle + Client name (bold) + phone number
- Status badge + "متابعة" call-to-action button
- Overdue dates in red
"عرض الكل" in header

Right card "الوحدات المتاحة":
Project tabs: IL Tower | Green Hills | الكل
Unit list items: Unit code (bold navy) | type/rooms/area spec | Price | [available badge]
```

---

## ═══ SCREEN 11: TEAM PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: Team Members Management Page — IL Real Estate OS

PAGE HEADER:
- Title "الفريق" | "عضو جديد +" button (director only)
- Stats inline: "18 عضو نشط | 3 موافقات معلقة"

TEAM MEMBERS GRID (auto-fit, min 200px cards):
Employee cards (white, 12px radius, border):
Each card:
- Avatar circle top-center (large, 52px, colorful initial if no photo) with online status dot
- Name centered (600 weight)
- Role badge centered (colored pill: المدير/مبيعات/تسويق/مصور/مصمم/مونتاج/استقبال/إدخال بيانات)
- Divider line
- Stats row: العملاء: 24 | العقود: 3
- Star rating (5 stars with filled amber for rating)
- Phone number muted text
- Bottom: "عرض الملف" button + more options

Show 8-10 member cards in grid (3-4 per row)

STATUS BADGES:
- Active members: green dot on avatar
- Pending approval: amber badge "معلق"
- Inactive: gray styling
```

---

## ═══ SCREEN 12: STORAGE PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: File Storage Management Page — IL Real Estate OS

PAGE HEADER:
- Title "التخزين والملفات" | Upload button "رفع ملف +" (navy)
- Storage usage bar: "2.4 GB من 10 GB" with progress bar (navy fill)

FILTER ROW:
- Search "بحث في الملفات..."
- Dropdown: النوع (كل الملفات / صور / فيديو / PDF / Excel)
- Dropdown: القسم (التسويق / المبيعات / الكل)
- Sort: الأحدث | الأقدم | الأكبر

FILES GRID (4-5 columns):
File cards (white, 10px radius, small border):
Image files: thumbnail preview (property photos)
PDF files: red PDF icon on light gray
Video files: dark thumbnail with play button overlay
Excel files: green spreadsheet icon

Each card:
- File preview/icon area (upper 60%)
- File name below (bold, truncated with ellipsis)
- Size + upload date (muted, small)
- Hover: overlay with Download | Delete buttons
- Category tag bottom-left

File categories shown: "تسويق" (purple pill) | "مبيعات" (blue pill) | "وثائق" (gray pill)
```

---

## ═══ SCREEN 13: SETTINGS PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: System Settings Page — IL Real Estate OS

PAGE HEADER:
- Title "الإعدادات"

SETTINGS SECTIONS (vertical list of white cards):

SECTION 1 — "الملف الشخصي":
Avatar upload area (large circle, "تغيير الصورة" hover overlay)
Form grid: الاسم / البريد الإلكتروني / الهاتف / القسم
"حفظ التغييرات" button

SECTION 2 — "تغيير كلمة المرور":
3 inputs: كلمة المرور الحالية / الجديدة / تأكيد الجديدة
Password strength indicator bar (weak=red / medium=amber / strong=green)
"تحديث" button

SECTION 3 — "المظهر":
Dark mode toggle switch (large pill toggle, currently OFF showing sun icon, ON would show moon)
Label: "الوضع الليلي" with description "تفعيل المظهر الداكن"

SECTION 4 (Director only) — "إعدادات النظام":
Fields: اسم الشركة / العملة الافتراضية / المشاريع
"إضافة مشروع" button

SECTION 5 — "الإشعارات":
Toggle switches for: إشعارات المهام | إشعارات العملاء | رسائل جديدة | الموافقات
Each row: icon + label + description + toggle switch
```

---

## ═══ SCREEN 14: NOTIFICATIONS DROPDOWN ═══

```
[MASTER STYLE GUIDE]

Screen: Notifications Panel — IL Real Estate OS (floating dropdown)

CONTEXT: Topbar bell icon clicked, dropdown open below it

DROPDOWN (white card, 14px radius, soft shadow, 320px wide, max 400px height):
Header row: "الإشعارات" title (bold) | "تحديد الكل كمقروء" link (blue small text)

NOTIFICATION ITEMS (scrollable list):

Item 1 (UNREAD — light blue background tint):
- Navy circle with task icon
- "مهمة جديدة مسندة إليك" bold title
- "متابعة عميل محمد حسن — عاجل" body text
- "منذ 5 دقائق" timestamp right-aligned muted

Item 2 (UNREAD):
- Green circle with client icon
- "عميل جديد مضاف" bold
- "تم إضافة سارة أحمد إلى قائمة عملائك"
- "منذ 23 دقيقة"

Item 3 (READ — normal white):
- Amber circle with bell icon
- "تذكير متابعة"
- "موعد متابعة كريم عبدالله اليوم"
- "منذ 2 ساعة"

Item 4 (READ):
- Red circle with alert icon
- "طلب موافقة"
- "طلب حساب جديد من: علي محمود"
- "منذ 4 ساعات"

Bottom link: "عرض كل الإشعارات" (centered, blue text, 12px)

Unread badge: amber pill "4" on the topbar bell icon
```

---

## ═══ SCREEN 15: AUDIT LOGS PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: Audit Logs & Activity History — IL Real Estate OS

PAGE HEADER:
- Title "سجل الأحداث" | date range picker button

FILTER ROW:
- Search "بحث في الأحداث..."
- Dropdown: الموظف
- Dropdown: نوع الحدث (إضافة / تعديل / حذف / تسجيل دخول)
- Date range: من — إلى

EVENTS TABLE (white card):
Columns: الوقت / المستخدم / الحدث / التفاصيل / الـ IP

Rows (7-8 entries):
- 10:23 ص | avatar "أحمد" | [blue pill "تعديل"] | "تعديل بيانات العميل: محمد حسن" | 192.168.1.5
- 10:15 ص | avatar "سارة" | [green pill "إضافة"] | "إضافة عميل جديد: كريم عبدالله" | 192.168.1.8
- 09:47 ص | avatar "نور" | [blue pill "تعديل"] | "تحديث حالة الوحدة IL-A-201 → محجوزة" | 192.168.1.12
- 09:30 ص | avatar "مدير" | [amber pill "تسجيل دخول"] | "تسجيل دخول ناجح" | 192.168.0.1
- 09:15 ص | avatar "أحمد" | [red pill "حذف"] | "حذف مهمة: مراجعة عروض" | 192.168.1.5
(more rows...)

Color coding: green=add, blue=edit, red=delete, amber=login
Compact timestamp format, LTR for IP addresses
```

---

## ═══ SCREEN 16: DARK MODE — DASHBOARD ═══

```
[MASTER STYLE GUIDE — DARK MODE VARIANT]

Override colors for dark mode:
- Page background: #0F172A (very dark navy)
- Card/surface: #1E293B (dark navy-gray)
- Border: #334155
- Primary text: #F8FAFC (near white)
- Muted text: #94A3B8
- Faint text: #475569

Screen: Main Dashboard — Dark Mode — IL Real Estate OS

Same layout and content as SCREEN 2 (Dashboard) but with dark mode colors applied.

SIDEBAR: Slightly lighter than normal dark: #1E293B background (sidebar stands out from #0F172A page)
TOPBAR: Dark surface #1E293B, border #334155
CARDS: #1E293B background, #334155 borders
INPUTS: Dark background, lighter text
Sparkline charts: brighter colored lines stand out well against dark
Tables: dark hover state, #334155 borders

Accent colors remain vibrant: navy buttons still #0A3D62, status badges keep their colors
The "IL" logo watermark and gradient banner look especially good in dark mode.
```

---

## ═══ SCREEN 17: APPROVALS PAGE ═══

```
[MASTER STYLE GUIDE]

Screen: Pending Approvals Management — IL Real Estate OS (Director view)

PAGE HEADER:
- Title "الموافقات" | "3 طلبات معلقة" amber badge

TABS: طلبات الحسابات | طلبات الإعلانات | طلبات أخرى
Active: "طلبات الحسابات"

PENDING ACCOUNTS LIST (white card):

Request cards (each a row with gentle left amber border):
User info: Large avatar initials | "علي محمود" name bold | "ali.mahmoud@email.com" email muted
Role requested: [role badge "مبيعات"] | Phone: 01099999999
Department: فريق المبيعات
Date submitted: "منذ 2 ساعة"
Action buttons: "قبول" (green, bok style) | "رفض" (red, bd style)

Show 3 pending requests
Empty state when none: centered illustration + "لا توجد طلبات معلقة حالياً" muted text

APPROVED ACCOUNTS section below (collapsed, expandable):
Shows recently approved accounts with green checkmark and "تمت الموافقة منذ 3 أيام"
```

---

## ═══ SCREEN 18: AI ASSISTANT CHAT ═══

```
[MASTER STYLE GUIDE]

Screen: IL AI Assistant Chat Widget — Floating bottom-left — IL Real Estate OS

WIDGET BUTTON (when closed):
- 48px square button, 13px radius, navy #0A3D62 fill
- "IL" text bold white, 900 weight
- Soft navy box-shadow

CHAT WIDGET (when open, 320px wide, attached above button):
HEADER (navy gradient):
- "IL" text + "المساعد الذكي" label in white bold
- Pulsing green dot (online indicator)
- X close button

MESSAGES AREA (270px tall, scrollable):
AI message bubble (left-aligned, light gray background):
  "مرحباً! أنا مساعد IL الذكي. كيف يمكنني مساعدتك اليوم؟"

User message bubble (right-aligned, navy fill white text):
  "كم عدد العملاء الساخنين اليوم؟"

AI response bubble (left-aligned, light gray):
  "لديك حالياً 14 عميلاً ساخناً، أعلى 3 منهم بأولوية متابعة:
   • محمد حسن — متابعة منذ 3 أيام
   • سارة النجار — موعد اليوم
   • كريم عبدالله — ساخن جديد"

INPUT ROW (bottom, white background):
- Text input: "اكتب رسالتك..." placeholder
- Send button: small navy square with arrow icon
```

---

## ═══ BONUS: MOBILE RESPONSIVE VIEW ═══

```
[MASTER STYLE GUIDE]

Screen: Mobile View (375px width) — Clients Page — IL Real Estate OS

MOBILE LAYOUT:
- No sidebar (hidden, accessible via hamburger menu)
- Topbar: hamburger menu icon (right) | "IL" logo centered | notification bell + avatar (left)
- Hamburger opens slide-over drawer from right with full navigation

PAGE CONTENT (full width, smaller padding 16px):
- Filter controls stack vertically
- Stats shown in 2x2 grid (smaller cards)
- Client list switches to CARD VIEW (no table):
  Each client card:
  - Name bold + status badge on same row
  - Phone number row
  - Project + unit row
  - Follow-up date row (red if overdue)
  - Action buttons row (متابعة | تعديل)

Bottom navigation bar (fixed): 
5 tabs with icons: الرئيسية | العملاء | الوحدات | المهام | المزيد
Active tab highlighted in navy
```

---

## ═══ TIPS للاستخدام ═══

**كيف تستخدم هذه البرومبتات:**

1. **Midjourney**: الصق برومبت الـ Master Style Guide + برومبت الشاشة المطلوبة، أضف `--ar 16:9 --v 6`
2. **DALL-E 3**: الصق البرومبت كاملاً، وضح "UI screenshot" في البداية
3. **Stable Diffusion**: أضف `ui design, web app, dashboard, screenshot, clean, professional, 8k` في النهاية
4. **Figma AI / Framer AI**: استخدم القسم الأول (Design System) لبناء tokens + component descriptions
5. **Adobe Firefly**: مناسب للبدء بـ Master Style Guide أولاً كـ "style reference"

**نصيحة**: لكل شاشة، ابدأ بـ Master Style Guide ثم أضف برومبت الشاشة مباشرة بعده.
