# Maizbhandar Ahmadia Emdadia Madrasah — Bilingual Institutional Website & Super Admin CMS Platform

An internationally polished, Bangla-first bilingual institutional website and comprehensive Super Admin Content Management System for **Maizbhandar Ahmadia Emdadia Madrasah (মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা)**, Gamritala, Fatikchhari, Chattogram, preserving the **React 19 + Vite 8 + TypeScript + Tailwind CSS v4 + Express.js + MongoDB Atlas** architecture and establishing **Better Auth** as the mandatory authentication and authorization layer.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Please review the preserved architecture, Better Auth integration, dynamic theme system, and verbatim 11-page institutional source incorporation before approving development:

- **Preserved Full-Stack Architecture**: Retains **React 19, Vite 8, TypeScript, Tailwind CSS v4, Express.js, and MongoDB Atlas (native driver)** on port 3000 without migrating to Next.js or Mongoose. Existing useful features (public bilingual routes, dynamic admissions form/tracking, academic management, and ImgBB image proxy) are preserved and integrated under the unified Super Admin CMS platform.
- **Better Auth (Mandatory Single Auth Layer)**: Replaces the interim custom auth/session layer with **Better Auth** (`better-auth` + `@better-auth/mongo-adapter` + Better Auth `admin` / RBAC plugin) mounted via `toNodeHandler(auth)` at `/api/auth/*` before `express.json()`. Supports atomic first-run Super Admin bootstrap, email/password sign-in, expiring HttpOnly sessions, password rotation, role-based access control, and strict server-side permission checks on every admin endpoint.
- **Canonical Bangla-First Routing (`/bn` Default)**: `/bn` serves as the default public homepage; visiting `/` redirects immediately to `/bn`, while all public routes mirror cleanly across `/bn/*` and `/en/*` (including custom CMS slug pages).
- **Total Super Admin Dynamic CMS (Independent Bangla & English Editing)**: Every public-facing detail—Website Identity (Bangla/English names, primary/alternate logos, favicon, address, contacts, socials, copyright), CSS-Variable Theme Studio (initialized to `#FFFFFF`, `#151515`, `#176B45`, `#C93636`, `#E9B83E`), Drag-and-Drop Homepage Editor, Unlimited Block-Based Page Builder (16 reusable block types), Header/Footer Navigation Editor, Media Library, all 18 Institutional Content Modules, and Draft → Preview → Publish/Schedule workflow—is independently editable in Bangla (`bn`) and English (`en`) without modifying source code.
- **Verbatim 11-Page Seed & Non-Silent Verification Queue**: All 11 pages—every paragraph, numbered/lettered rule, board member, teacher, designation, phone number, and quotation—are seeded word-for-word into MongoDB collections. All identified source inconsistencies remain untouched in the **Verification Queue** until explicitly resolved by an authorized administrator.
- **Modular MongoDB Atlas Collections (Production Mandatory)**: Stores entities across dedicated, indexed MongoDB collections rather than a single monolithic document. Production requires `MONGODB_URI` (failing fast if missing rather than silently falling back to local JSON).
- **Coordinated Motion Stack**: Integrates **Lenis** smooth scrolling synchronized with **GSAP + ScrollTrigger** (`lenis.on('scroll', ScrollTrigger.update)`) and **Motion (`motion/react`)**, with full `prefers-reduced-motion` support.

---

## 1. Overview & Core Concept

- **What It Does**: Unifies an editorial, university-grade bilingual public website (`/bn` default and `/en`) with a full-featured Super Admin CMS and institutional portal (`/portal`), pre-populated verbatim with the institution's 11-page Bangla and English booklet content.
- **Target Personas**:
  - **Super Admin**: Full control over Better Auth roles/permissions, website identity, logos, CSS theme tokens, homepage composition, custom page builder, navigation, media library, verification queue, and audit trails.
  - **Delegated Admins / Content Editors**: Manage assigned institutional directories, rules, announcements, events, documents, and drafts within server-enforced permission scopes.
  - **Guardians, Students & Community Visitors**: Read founder/leadership statements, admission and examination rules, marks distribution, uniform and shift schedules, management and faculty directories, student/parent guidance, notices, and events in Bangla or English.
- **Core Principle**: The administrator can evolve, redesign, expand, translate, preview, and publish the entire institutional web presence directly from the Admin Dashboard without developer intervention.

---

## 2. User Experience & Visual Design

### Design References & Editorial Character
Synthesizes the institutional credibility of **Harvard** and **Oxford**, the clean information architecture of **Stanford** and **MIT**, the cinematic storytelling of **Dalton X**, and the photography-led discovery of **Nepal Tourism Board** and **Travel China**—into an original, serene, dignified Islamic educational identity free of excessive gradients, neon colors, or generic rounded card clutter.

### Initial Theme Palette & CSS-Variable Engine
All colors, typography, surfaces, button geometry, and light/dark preferences are stored in the `themes` MongoDB collection and injected into `:root` CSS variables at runtime so Admin changes propagate immediately across the public website:
- **Primary Institutional Green**: `#176B45` (`--theme-primary`)
- **Clean Surfaces / White**: `#FFFFFF` (`--theme-surface`, paired with soft canvas `#F8F8F6` `--theme-bg`)
- **Primary Typography / Black**: `#151515` (`--theme-text`, paired with muted `#5A605A` `--theme-muted`)
- **Important Highlights / Urgent Notices**: `#C93636` (`--theme-highlight`)
- **Restrained Editorial Accents**: `#E9B83E` (`--theme-accent`)
- **Built-In Accessibility Guardrails**: Live WCAG AA contrast checks inside the Theme Studio and automatic `@custom-variant dark` support when Dark Mode is enabled.

### Bilingual Experience, Canonical Routing (`/bn` Default) & Typography
- **Default Homepage & Root Redirect**: **`/bn` is the canonical default public homepage.** Any request to `/` is redirected cleanly to `/bn` (with canonical `<link>` and `hreflang` metadata pointing `/bn` and `/en` cleanly). Unknown sub-routes resolve against published custom CMS page slugs (`/:locale/:slug`) before falling back to a localized 404 view.
- **Bangla (`/bn`, Default)**: `Hind Siliguri` (`line-height: 1.75`) with `bn-BD` date and Bengali numeral formatting.
- **English (`/en`)**: `Poppins` for body prose and UI controls, paired selectively with `Cormorant Garamond` for editorial display headings and `JetBrains Mono` (`tabular-nums`) for phone directories and marks tables.
- **Language Switching & Independent Bilingual CMS Content**: Persistent switcher preserves the active route (`/bn/about` ↔ `/en/about`, `/bn/admissions` ↔ `/en/admissions`, or `/bn/:slug` ↔ `/en/:slug`) and updates `<html lang>`, navigation, footer, forms, validation messages, and SEO metadata. Every institutional entity and CMS block stores separate Bangla (`bn`) and English (`en`) content structures so administrators edit each language independently without one overwriting the other.

### Animation & Interaction Architecture
- **Lenis + GSAP ScrollTrigger**: Single coordinated scroll controller (`lenis.on('scroll', ScrollTrigger.update)`) driving subtle hero parallax, editorial image reveals, and section entrances without scroll hijacking.
- **Motion (`motion/react`)**: Smooth navigation dropdowns, mobile drawer transitions, tab underlines, gallery lightboxes, and drag-and-drop builder states.
- **Reduced Motion**: Automatically disables Lenis and scroll animations when `prefers-reduced-motion: reduce` is active.

---

## 3. Key Product Decisions & Trade-Offs

- **Block-Based Dynamic CMS (`pages` + `page_sections`) Over Hardcoded Components**:
  - *Chosen Approach*: Both the Homepage and unlimited custom pages render from ordered `page_sections` in MongoDB across 16 reusable block types, with drag-and-drop reordering and Desktop/Tablet/Mobile viewport previews.
  - *Why*: Eliminates developer dependency for adding pages, rearranging homepage sections, or updating bilingual institutional content.
- **Better Auth + MongoDB Adapter Over Custom Auth**:
  - *Chosen Approach*: Mount Better Auth's Node handler on `/api/auth/*` with `@better-auth/mongo-adapter` and Better Auth's `admin` plugin for RBAC, session expiry, password updates, and atomic initial Super Admin bootstrap.
  - *Why*: Ensures industry-standard cryptographic session management, prevents privilege escalation via strict server-side authorization checks, and eliminates competing auth systems.
- **Verbatim 11-Page Seed + Non-Silent Verification Queue**:
  - *Chosen Approach*: Seed every paragraph, rule, table row, member, teacher, phone number, and quotation from all 11 source pages word-for-word into independent `bn` and `en` fields in MongoDB while recording every identified inconsistency in an explicit **Verification Queue**.
  - *Why*: Respects institutional authority—never silently normalizing names, phone digits, or formulas without formal sign-off—while empowering the Super Admin to inspect and resolve entries through audited CMS tools.

---

## 4. Technical Architecture & Data Strategy

### System Architecture Diagram

```
┌────────────────────────────────────────────────────────────────────────────┐
│                   CLIENT (React 19 + Vite 8 + Tailwind v4)                 │
│                                                                            │
│  ┌───────────────────────────────────┐  ┌───────────────────────────────┐  │
│  │  Public Bilingual Site (/bn, /en) │  │  Super Admin CMS & Portal     │  │
│  │  • CSS-Variable Theme Hydration   │  │  • Better Auth Client Session │  │
│  │  • Dynamic Homepage & Page Engine │  │  • Identity & Theme Studio    │  │
│  │    (16 Reusable Block Types)      │  │  • Drag & Drop Page Builder   │  │
│  │  • Institutional Directories      │  │  • Desktop/Tablet/Mobile View │  │
│  │  • Lenis + GSAP + Motion FX       │  │  • Navigation & Footer Editor │  │
│  │  • Draft Preview Mode (?preview)  │  │  • Media Library & Verification│  │
│  └────────────────┬──────────────────┘  └───────────────┬───────────────┘  │
│                   │         HTTPS / Cookies / JSON      │                  │
└───────────────────┼─────────────────────────────────────┼──────────────────┘
                    ▼                                     ▼
┌────────────────────────────────────────────────────────────────────────────┐
│                       EXPRESS.JS SERVER (Port 3000)                        │
│                                                                            │
│  1. Better Auth Catch-All (/api/auth/*) via toNodeHandler(auth)            │
│     • Mounted BEFORE express.json(); Email/Password, Sessions, Admin RBAC  │
│  2. Express JSON + Security Middleware (Zod Validation, HTML Sanitization) │
│  3. Public CMS & SEO APIs (/api/public/*, /sitemap.xml, /robots.txt)       │
│  4. Role-Guarded Admin APIs (/api/admin/*) + Revision & Audit Middleware   │
│  5. Secure Media Upload & Document Delivery (/api/admin/media/*)           │
└───────────────────────────────────┬────────────────────────────────────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    ▼                               ▼
┌────────────────────────────────────────┐  ┌────────────────────────────────┐
│   MongoDB Atlas (Native Driver)        │  │  Media Storage                 │
│   • users, sessions, roles (BetterAuth)│  │  • ImgBB Proxy (images)        │
│   • site_settings, themes, navigation  │  │  • MongoDB GridFS / Validated  │
│   • pages, page_sections, revisions    │  │    Document Store (PDFs/Docs)  │
│   • institutional_profiles, media      │  └────────────────────────────────┘
│   • management_members, teachers       │
│   • announcements, events, documents   │
│   • seo_metadata, audit_logs           │
└────────────────────────────────────────┘
```

### Modular MongoDB Collections & Indexes
- **Better Auth & RBAC**: `users` (unique index on `email`, `role`, `status`), `sessions` (TTL index on `expiresAt`), `accounts` (Better Auth credential store), `roles` (server-side permission matrix for `super_admin`, `admin`, `editor`, `teacher`, `student`, `guardian`).
- **Identity & Theme**: `site_settings` (independent Bangla/English institution names, tagline, description, primary/alternate logos, favicon, address, phones, emails, social links, copyright), `themes` (CSS variables, typography, button/surface styles, light/dark defaults).
- **Pages, Sections & Navigation**: `pages` (unique index on `slug`, independent `titleBn`/`titleEn`, `status`: `draft | published | unpublished`, `scheduledAt`, `seoBn`/`seoEn`, `showInNav`), `page_sections` (indexed by `pageId` + `order`, `blockType`, `layoutVariant`, `visible`, independent `contentBn` and `contentEn`, `revisions[]`), `navigation` (`header` dropdown trees and `footer` link groups, `order`, `visible`, independent `labelBn`/`labelEn`).
- **Media & Documents**: `media` (folder, category, MIME type, byte size, URL/GridFS ID, independent `altBn`/`altEn`, `createdAt`), `documents` (independent `titleBn`/`titleEn`, `descriptionBn`/`descriptionEn`, category, file reference, download count, `status`).
- **18 Institutional Content Modules (Independent `bn` & `en` Editing)**: `institutional_profiles` (keyed by `cover_identity`, `founder_message`, `president_statement`, `head_statement`, `admission_rules`, `exam_rules`, `marks_distribution`, `institutional_rules`, `guardian_guidelines`, `student_instructions`, `classroom_discipline`, `parent_guidance`, `sacred_quotes`, storing independent `bn` and `en` paragraphs/rules/quotes/signatures plus `verificationStatus`), `management_members` (indexed by `boardType`: `central_board | managing_committee`, `order`, `active`, independent `nameBn`/`nameEn`, `designationBn`/`designationEn`, `phoneBn`/`phoneEn`), `teachers` (indexed by `order`, `active`, independent `nameBn`/`nameEn`, `designationBn`/`designationEn`, `phoneBn`/`phoneEn`), `announcements` (`titleBn`/`titleEn`, `bodyBn`/`bodyEn`), `events` (unique `slug`, `bn`/`en` fields), `gallery` (`captionBn`/`captionEn`), `verification_items` (`status`: `pending_verification | verified | resolved`, source comparison snapshots), `seo_metadata` (`bn`/`en` meta fields), `audit_logs` (indexed by `timestamp`, `actorId`).

### Reusable CMS Block Types (16 Supported Blocks)
`hero` · `rich_text` · `image_gallery` · `video_embed` · `cta` · `statistics` · `profile_statement` · `management_directory` · `teachers_directory` · `announcements_notices` · `events_list` · `downloadable_documents` · `data_table` · `sacred_quotes_testimonials` · `faq_accordion` · `custom_section`

### Complete Bilingual CMS Mapping of the 11-Page Source Content

| Source Page | Target CMS Collection & Module | Target Public Route (`/` → `/bn` Redirect; `/bn/*` & `/en/*`) | Independently Editable `bn` & `en` Fields |
| :--- | :--- | :--- | :--- |
| **Page 1: Cover & Identity** | `site_settings`, `institutional_profiles` (`cover_identity`), `pages` (`home`) | `/bn` (Default Homepage; `/` redirects to `/bn`) & `/en` | Hero Block + Identity Settings: Bismillah, Al-Quran & Al-Hadith epigraphs (`bn`/`en`), Arabic/Bangla/English names, Founder attribution (`bn`/`en`), Gamritala address (`bn`/`en`), Student Diary metadata fields (`Name`, `Class`, `Roll`) |
| **Page 2: Management Boards** | `management_members` (`central_board` 01–09, `managing_committee` 01–10) | `/bn/about/management-boards` & `/en/about/management-boards` | `management_directory` Block: Serial (`bn`/`en`), Name (`bn`/`en`), Designation (`bn`/`en`), Phone (`bn`/`en`), Photo, Order, Active toggle, Verification badge in admin |
| **Page 3: Founder's Message** | `institutional_profiles` (`founder_message`) | `/bn/about/founder`, `/en/about/founder` & Homepage section | `profile_statement` + `sacred_quotes_testimonials` Blocks: Independent `bn` & `en` title, full statement, signature block, and Tahajjud quote |
| **Page 4: President's Statement** | `institutional_profiles` (`president_statement`) | `/bn/about/president` & `/en/about/president` | `profile_statement` Block: Independent `bn` & `en` salutation, poem epigraph, all 5 paragraphs, signature block, and Halal sustenance quote |
| **Page 5: Head of Institution** | `institutional_profiles` (`head_statement`) | `/bn/about/head-of-institution` & `/en/about/head-of-institution` | `profile_statement` Block: Independent `bn` & `en` salutation, all 3 paragraphs, Superintendent/Secretary signature, and Osi-e-Gausul Azam quote |
| **Page 6: Admission & Exam Rules** | `institutional_profiles` (`admission_rules`, `exam_rules`), `pages` (`admissions`) | `/bn/admissions` & `/en/admissions` (+ `/requirements`) | Independent `bn` & `en` structured rules lists: Re-admission (a–c), New Admission (a–c), Admission Test Rules (a–d), Examination Rules, Quality Assessment (`Man Jachai` 25+75, a–e), Sajjadanashin quote |
| **Page 7: Marks & Institutional Rules** | `institutional_profiles` (`marks_distribution`, `institutional_rules`), `pages` (`academics`) | `/bn/academics` & `/en/academics` (+ `/rules`) | `data_table` Block (`bn`/`en` First Term, Second Term, Ebtedayee, Annual formulas) + Independent `bn` & `en` Institutional Rules (Admission, Academic Year, NCTB/Institutional books, Exams, Shifts & Hours, Boys/Girls Uniforms & Badges, Daily Assembly, Contagious Diseases, Hashar quote) |
| **Page 8: Guardians & Teachers** | `institutional_profiles` (`guardian_guidelines`), `teachers` (01–17) | `/bn/campus-life/guardian-guidelines`, `/bn/academics/teachers` (& `/en/...`) | Independent `bn` & `en` Guardian Guidelines (Assembly 3x/year, Thursday 11–12 meeting, Leave, Tiffin, Extra Classes) + `teachers_directory` Block (all 17 entries with `bn`/`en` names, designations, phones, photos, order, active status) + Child capacity quote |
| **Page 9: Instructions for Students** | `institutional_profiles` (`student_instructions`) | `/bn/campus-life/student-instructions` & `/en/campus-life/student-instructions` | Independent `bn` & `en` numbered list of all 12 student instructions + Hashar quote |
| **Page 10–11: Classroom Discipline & Parent Guidance** | `institutional_profiles` (`classroom_discipline`, `parent_guidance`) | `/bn/campus-life/classroom-discipline`, `/bn/campus-life/parent-guidance` (& `/en/...`) | Independent `bn` & `en` numbered list of 12 classroom discipline rules + `rich_text` intro ("True education...") + 11 Parent/Guardian action items + Al-Hadith ("China") quote |

### Better Auth Super Admin Bootstrap, RBAC & Server-Side Enforcement
- **One-Time Atomic Super Admin Bootstrap**: When no user with `role: 'super_admin'` exists in MongoDB, `/portal` presents a dedicated **Initial Super Admin Setup** screen backed by an atomic server setup endpoint (`POST /api/setup/super-admin`). That endpoint verifies `countDocuments({ role: 'super_admin' }) === 0` inside an atomic bootstrap lock (using a partial unique index / setup state lock), creates the initial `super_admin` credential through Better Auth, and immediately seals the setup route (`403 Forbidden` once a `super_admin` exists). No hardcoded admin credentials or backdoors exist in client or server code.
- **Role-Based Access Control (RBAC)**: Powered by Better Auth's `admin` plugin with explicit server-side permission matrices:
  - `super_admin`: Unrestricted CMS, Identity, Theme Studio, Navigation, Page Builder, Media Library, Verification Queue resolution, Admin User/Role management, Password/Session revocation, Audit Logs, and Academic/Admissions management.
  - `admin`: Content, Pages, Navigation, Media, Notices, Events, Institutional Modules, Admissions, and Academic Operations; blocked by server middleware from altering `super_admin` accounts, modifying RBAC role definitions, or deleting audit logs.
  - `editor`: Draft creation and editing for assigned Bangla/English content modules, notices, events, and media; blocked from publishing/unpublishing protected system pages, altering themes/identity, or managing users.
  - `teacher` / `student` / `guardian`: Scoped strictly to their respective portal views and self-owned records; completely blocked from `/api/admin/*`.
- **Mandatory Server-Side Enforcement & Session Security**: Every `/api/admin/*` and `/api/portal/*` handler inspects the Better Auth session via `auth.api.getSession({ headers })` on the server, verifies active status (`banned !== true`), enforces expiry, checks the caller's database role against the required endpoint permission, rejects unauthorized requests (`401`/`403`), prevents privilege escalation (rejecting any client-supplied `role` overrides on self-profile/update endpoints), rotates passwords via Better Auth's verified password-change flow, and configures iframe-compatible HttpOnly cookie attributes (`SameSite=None; Secure; HttpOnly; Partitioned`). Every admin mutation writes an immutable entry to `audit_logs`.

### Publishing Workflow, Security & Privilege Separation
- **Draft → Preview → Publish**: Administrators edit Bangla (`bn`) and English (`en`) drafts independently, inspect changes in authorized `?preview=1` mode across Desktop/Tablet/Mobile viewports, publish/unpublish or schedule `scheduledAt`, restore earlier `revisions[]`, and confirm destructive deletions via SweetAlert2.
- **Strict Admin Sandbox**: Administrators cannot edit executable source files, read/write environment secrets (`MONGODB_URI`, `BETTER_AUTH_SECRET`, `IMGBB_API_KEY`), or bypass Better Auth internals from the CMS.
- **Upload & Rich-Text Safety**: Uploads enforce MIME allowlists (`jpeg`, `png`, `webp`, `svg`, `pdf`) and byte-size caps; rich text is sanitized server-side against XSS; all payloads pass Zod validation and `$`-operator key stripping.

---

## 5. Complete Verbatim 11-Page Institutional Source Content

> [!NOTE]
> The following bilingual text is preserved **verbatim** from all 11 source pages for initial CMS seeding without summarization, omission, or silent correction.

### Page 1: Cover (`103613.jpg`)

- **Arabic Invocation**: `بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ`
- **English Invocation**: `In the name of Allah, the Most Gracious, the Most Merciful`
- **Quran Epigraph (Bangla)**: `“পড় তোমার প্রভুর নামে, যিনি সৃষ্টি করেছেন”... আল-কোরআন`
- **Quran Epigraph (English)**: `“Read in the name of your Lord, who created”... Al-Quran`
- **Hadith Epigraph (Bangla)**: `“প্রত্যেক মুসলমান নর-নারীর জন্য জ্ঞানার্জন করা ফরজ”.... আল-হাদিস`
- **Hadith Epigraph (English)**: `“Seeking knowledge is obligatory upon every Muslim man and woman”.... Al-Hadith`
- **Arabic Institutional Name**: `المدرسة الاحمدية الامدادية بمائجبهندار`
- **Institution Name (Bangla)**: `মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা`
- **Institution Name (English)**: `Maizbhandar Ahmadia Emdadia Madrasah`
- **Founder Label & Name (Bangla)**: `প্রতিষ্ঠাতা | সাজ্জাদানশীনে দরবারে গাউছুল আ’জম আলহাজ্ব হযরত মওলানা শাহ্ ছুফী সৈয়দ এমদাদুল হক মাইজভাণ্ডারী (মঃজিঃআঃ)`
- **Founder Label & Name (English)**: `Founder | Sajjadanashin of Darbar-e-Gausul Azam Alhaj Hazrat Maulana Shah Sufi Syed Emdadul Huq Maizbhandari (M.Z.A.)`
- **Cover Diary Student Metadata Fields**: `নাম : ............................ | Name: ............................ শ্রেণি : ............................ | Class: ............................ রোল : ............................ | Roll: ............................`
- **Institution Footer / Address (Bangla)**: `মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা` · `গামরীতলা, ফটিকছড়ি, চট্টগ্রাম।`
- **Institution Footer / Address (English)**: `Maizbhandar Ahmadia Emdadia Madrasah` · `Gamritala, Fatikchhari, Chattogram.`

---

### Page 2: Management Boards (`103614.jpg`)

**Header**: `মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা`

#### কেন্দ্রীয় পরিচালনা বোর্ড (Bangla)

| ক্রমিক | নাম | পদবী | মোবাইল নম্বর |
| :--- | :--- | :--- | :--- |
| ০১ | আলহাজ্ব হযরত মাওলানা শাহ্ ছুফী সৈয়দ এমদাদুল হক মাইজভাণ্ডারী (মঃজিঃআঃ) | আহ্বায়ক | — |
| ০২ | আলহাজ্ব শাহজাদা সৈয়দ আহমদ হোসাইন মুহাম্মদ ইরফানুল হক মাইজভাণ্ডারী (মঃজিঃআঃ) | যুগ্ম-আহ্বায়ক | ০১৮১৬-০৩৫৫৯০ |
| ০৩ | জনাব শেখ মোহাম্মদ আলমগীর | সদস্য-সচিব | ০১৮২০-২৫১০২৬ |
| ০৪ | আলহাজ্ব মাওলানা জয়নাল আবেদীন ছিদ্দিকী | সম্মানিত সদস্য | ০১৮১৬-০৩৫৫৯১ |
| ০৫ | জনাব মেজবাউল আলম শৈবাল | সম্মানিত সদস্য | ০১৮১৯-২৮৯৭১৬ |
| ০৬ | জনাব মাওলানা আবু জাফর ছিদ্দিকী | সম্মানিত সদস্য | ০১৮১৭-৭৯০৭৭০ |
| ০৭ | জনাব হাফেজ মাওলানা মুহাম্মদ আবু মুছা | সম্মানিত সদস্য | ০১৮১৫-৭০৪১২০ |
| ০৮ | জনাব মাওলানা মুহাম্মদ আবুল মনসুর | সম্মানিত সদস্য | ০১৮১৫-৬৬১১৯৪ |
| ০৯ | জনাব এ. টি. এম. মুছা মাষ্টার | সম্মানিত সদস্য | ০১৮১৯-৭৪৯৫৭১ |

#### Central Management Board (English)

| Serial | Name | Designation | Mobile Number |
| :--- | :--- | :--- | :--- |
| 01 | Alhaj Hazrat Maulana Shah Sufi Syed Emdadul Huq Maizbhandari (M.Z.A.) | Convener | — |
| 02 | Alhaj Shahzada Syed Ahmad Hossain Muhammad Irfanul Huq Maizbhandari (M.Z.A.) | Joint Convener | 01816-035590 |
| 03 | Mr. Sheikh Mohammad Alamgir | Member Secretary | 01820-251026 |
| 04 | Alhaj Maulana Joynal Abedin Siddiqui | Honorable Member | 01816-035591 |
| 05 | Mr. Mezbaul Alam Shaibal | Honorable Member | 01819-289716 |
| 06 | Mr. Maulana Abu Zafar Siddiqui | Honorable Member | 01817-790770 |
| 07 | Mr. Hafez Maulana Muhammad Abu Musa | Honorable Member | 01815-704120 |
| 08 | Mr. Maulana Muhammad Abul Mansur | Honorable Member | 01815-661194 |
| 09 | Mr. A. T. M. Musa Master | Honorable Member | 01819-749571 |

#### মাদ্রাসা পরিচালনা কমিটি (Bangla)

| ক্রমিক | নাম | পদবী | মোবাইল নম্বর |
| :--- | :--- | :--- | :--- |
| ০১ | আলহাজ্ব শাহজাদা সৈয়দ আহমদ হোসাইন মুহাম্মদ ইরফানুল হক মাইজভাণ্ডারী (মঃজিঃআঃ) | সভাপতি | ০১৮১৬-০৩৫৫৯০ |
| ০২ | জনাব মাওলানা সোলায়মান সালাহউদ্দিন | সুপার/সচিব | 01879-968124 |
| ০৩ | জনাব আলহাজ্ব মাওলানা জয়নাল আবেদীন সিদ্দিকী | শিক্ষানুরাগী সদস্য | ০১৮১৬-০৩৫৫৯১ |
| ০৪ | জনাব মুহাম্মদ জয়নাল উদ্দিন | দাতা সদস্য | ০১৮১৯-৩১৭১৩৭ |
| ০৫ | জনাব মুহাম্মদ নাজিম উদ্দিন (লিটু) | অভিভাবক সদস্য | ০১৮১৫-১৪৬১২২ |
| ০৬ | জনাব মুহাম্মদ ইউনুছ | অভিভাবক সদস্য | ০১৮১৩-৯১১০১৯ |
| ০৭ | জনাব মুহাম্মদ শহিদুল্লাহ (দুলাল) | অভিভাবক সদস্য | ০১৮১৭-৭০৬০৯৫ |
| ০৮ | জনাব মুহাম্মদ নূরুল আবছার | অভিভাবক সদস্য | ০১৮৪৬-০৮৯৫৯৮ |
| ০৯ | জনাব মাওলানা মুহাম্মদ জালাল উদ্দিন | শিক্ষক প্রতিনিধি | ০১৮১৬-০৮৭৪০৩ |
| ১০ | জনাব মুহাম্মদ গোলাম হোসাইন (বাপ্পি) | শিক্ষক প্রতিনিধি | ০১৮২৯-৭৮৩২৫৫ |

#### Madrasah Managing Committee (English)

| Serial | Name | Designation | Mobile Number |
| :--- | :--- | :--- | :--- |
| 01 | Alhaj Shahzada Syed Ahmad Hossain Muhammad Irfanul Huq Maizbhandari (M.Z.A.) | President | 01816-035590 |
| 02 | Mr. Maulana Solaiman Ansari | Superintendent/Secretary | 01814-952069 |
| 03 | Mr. Alhaj Maulana Joynal Abedin Siddiqui | Education-Loving Member | 01816-035591 |
| 04 | Mr. Muhammad Joynal Uddin | Donor Member | 01819-317137 |
| 05 | Mr. Muhammad Nazim Uddin (Litu) | Guardian Member | 01815-146122 |
| 06 | Mr. Muhammad Yunus | Guardian Member | 01813-911019 |
| 07 | Mr. Muhammad Shahidullah (Dulal) | Guardian Member | 01817-706095 |
| 08 | Mr. Muhammad Nurul Absar | Guardian Member | 01846-089598 |
| 09 | Mr. Maulana Muhammad Jalal Uddin | Teacher Representative | 01816-087403 |
| 10 | Mr. Muhammad Golam Hossain (Bappi) | Teacher Representative | 01829-783255 |

---

### Page 3: Founder's Message (`103615.jpg`)

**Title**: `প্রতিষ্ঠাতার বাণী` | `Founder's Message`

**Bangla Text**:
> মহান আল্লাহ রাব্বুল আলামীনের অশেষ শোকরিয়া, নবী করিম (দঃ) এঁর অফুরন্ত রহমতে এবং ইমামুল আউলিয়া হযরত গাউছুল আ’জম মাইজভাণ্ডারী (কঃ) ও আমার মুর্শিদ অছিয়ে গাউছুল আ’জম (কঃ) এঁর মেহেরবাণীতে হযরত গাউছুল আ’জম মাইজভাণ্ডারী মাওলানা শাহ্ ছুফী সৈয়দ আহমদ উল্লাহ (কঃ) এবং অছিয়ে গাউছুল আ’জম হযরত মাওলানা শাহ্ ছুফী সৈয়দ দেলাওর হোসাইন মাইজভাণ্ডারী (কঃ) এঁর আদর্শ, উদ্দেশ্য, ত্বরীকত, ছলছিলা, শাজরা ও জনহিতকর কার্যক্রমের ধারাবাহিকতায় “মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা” নামকরণ করে একটি আদর্শ মাদ্রাসা চালু করেছি। প্রতিষ্ঠালগ্ন হতে এটি ফোরকানিয়া ও ইবতেদায়ী হিসেবে চালু হলেও বর্তমানে ইহা দাখিল পর্যন্ত চালু হয়ে আসছে। পর্যায়ক্রমে ইহা ‘আলীয়া’ মাদ্রাসায় রূপান্তরিত করার ইচ্ছা আমার রয়েছে। মাদ্রাসার শিক্ষার্থীরা যাতে কুরআন-হাদীস, ইজমা কিয়াসের ভিত্তিতে বেলায়েতের প্রকৃত হাক্বীকত (স্বরূপ) বিশ্ববাসীর কাছে তুলে ধরতে পারে সেটাই আমার মূল লক্ষ্য এবং এ কারণে অত্র মাদ্রাসা প্রতিষ্ঠিত। এ মাদ্রাসা প্রতিষ্ঠায় যারা অক্লান্ত পরিশ্রম করেছেন, আর্থিক অনুদান, জমি দিয়েছেন ও বিভিন্ন উৎসাহ-উদ্দীপনা সৃষ্টিমূলক কর্মকাণ্ডে অংশ নিয়েছেন এবং ছাত্র-ছাত্রী দিয়ে সহযোগিতা করেছেন তাঁদের সবাইকে জানাই আন্তরিক মোবারকবাদ।

**English Text**:
> With boundless gratitude to Almighty Allah, endless mercy of Prophet Muhammad (PBUH), and the grace of Imamul Auliya Hazrat Gausul Azam Maizbhandari (RA) and my Murshid Osi-e-Gausul Azam (RA), following the ideals, objectives, Tariqat, Silsila, Shajra, and humanitarian works of Hazrat Gausul Azam Maizbhandari Maulana Shah Sufi Syed Ahmad Ullah (RA) and Osi-e-Gausul Azam Hazrat Maulana Shah Sufi Syed Delaor Hossain Maizbhandari (RA), I have established an ideal madrasah named "Maizbhandar Ahmadia Emdadia Madrasah." Although it began from its inception as a Furqania and Ebtedayee madrasah, it currently runs up to Dakhil. Gradually, I intend to transform it into an 'Alia' madrasah. My core objective is for the students of this madrasah to present the true essence (Haqiqat) of Wilayat to the world based on the Quran, Hadith, Ijma, and Qiyas, and this is why this madrasah was founded. I extend my heartfelt congratulations to all those who worked tirelessly to establish this madrasah, contributed financial donations or land, participated in motivational activities, and supported it through students.

- **Signature (Bangla)**: `আরজগুজার` · `আলহাজ্ব সৈয়দ এমদাদুল হক মাইজভাণ্ডারী` · `প্রতিষ্ঠাতা` · `মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা।`
- **Signature (English)**: `Respectfully submitted by` · `Alhaj Syed Emdadul Huq Maizbhandari` · `Founder` · `Maizbhandar Ahmadia Emdadia Madrasah.`
- **Bottom Quote (Bangla)**: `“তাহাজ্জুদের নামাজ পড়িও, সালাতুত্ তাসবীহের নামাজ পড়িও।” ... হযরত গাউছুল আ’জম মাইজভাণ্ডারী (কঃ)`
- **Bottom Quote (English)**: `“Offer Tahajjud prayer and offer Salatut Tasbih prayer.” ... Hazrat Gausul Azam Maizbhandari (RA)`

---

### Page 4: President's Statement (`103616.jpg`)

**Title**: `সভাপতির বক্তব্য` | `President's Statement`

**Bangla Text**:
> সম্মানিত অভিভাবকমণ্ডলী, আস্‌সালামু আলাইকুম।
>
> “লক্ষ আশা অন্তরে, ঘুমিয়ে আছে মন্তরে ঘুমিয়ে আছে শিশুর পিতা, সব শিশুরই অন্তরে”।
>
> শিশু তার নিজের ভেতর একটি সুপ্ত প্রতিভা নিয়েই জন্মগ্রহণ করে। প্রত্যেক শিশুর পিতা-মাতাই যদিওবা নিজ নিজ সন্তানের প্রথম, সর্বোত্তম এবং মৌলিক শিক্ষক তথাপি সন্তানের শিক্ষা লাভের প্রক্রিয়া শিক্ষা প্রতিষ্ঠান। একটি মানসম্মত শিক্ষা প্রতিষ্ঠান ও পাঠদান বর্তমান সময়ের অনিবার্য দাবি যা পরিপূরণে আমরা বদ্ধপরিকর। আপনাদের সন্তানের জন্য আমাদের এ “মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া” মাদ্রাসাকে নির্বাচিত করায় আপনাদেরকে আন্তরিক অভিনন্দন ও মোবারকবাদ।
>
> ধর্মীয়, আধ্যাত্মিক এবং তাসাওফ ভিত্তিক শিক্ষা প্রদানের মাধ্যমে শিক্ষার্থীদেরকে আরবী, উর্দু, ফার্সী, বাংলা, ইংরেজী, গণিত, বিজ্ঞানসহ আধুনিক শিক্ষায় শিক্ষিত করাই আমাদের উদ্দেশ্য।
>
> এ লক্ষ্যকে বাস্তবে রূপদানের জন্য প্রয়োজন পরিচালনা কমিটি-অভিভাবক-শিক্ষার্থী-শিক্ষক এই চতুর্মাত্রিক প্রয়াস। পারস্পরিক সহযোগিতা, শ্রদ্ধাবোধ, ভালবাসা এবং সমন্বয়ের মাধ্যমেই অভীষ্ট লক্ষ্যে পৌঁছানো যায়। “ডায়েরী” হচ্ছে এ চমৎকার সমন্বয়ের একটি অতি কার্যকর উপায়।
>
> আমি আশা করবো শিক্ষার্থীরা যথাসময়ে মাদ্রাসায় উপস্থিত হবে, নিয়মিত বাড়িতে লেখাপড়া করবে এবং বাড়ির কাজগুলো ঠিকমত আদায় করবে। অভিভাবক হিসাবে আপনার অভিমত ব্যক্ত করবেন এটাই আমাদের দৃঢ় প্রত্যাশা। পরিশেষে আপনাদের, শিক্ষার্থীদের এবং সংশ্লিষ্ট সকলের নিরন্তর কল্যাণ কামনা করছি। মহান রাব্বুল আলামীন আমাদের সকলকে অভীষ্ট লক্ষ্যে পৌঁছার তৌফিক আতা করুন। আমিন।

**English Text**:
> Respected guardians, Assalamu Alaikum.
>
> “With a million hopes within, sleeping in the inner core, Sleeps the father of the child, within every child's core.”
>
> A child is born with a latent talent inside. Although every child's parents are their own child's first, best, and foundational teachers, the structured process of a child's education takes place in an educational institution. A quality educational institution and standard teaching are unavoidable demands of the present time, which we are committed to fulfilling. We extend our sincere congratulations and greetings to you for choosing our "Maizbhandar Ahmadia Emdadia" Madrasah for your child.
>
> Our goal is to educate students in modern subjects—including Arabic, Urdu, Persian, Bengali, English, mathematics, and science—alongside religious, spiritual, and Tasawwuf-based education.
>
> Realizing this goal requires a four-dimensional effort involving the managing committee, guardians, students, and teachers. Desired goals can be achieved only through mutual cooperation, respect, love, and coordination. The "Diary" is a very effective means for this wonderful coordination.
>
> I hope that students will attend the madrasah on time, study regularly at home, and complete their homework properly. It is our firm expectation that you will share your opinions as a guardian. Finally, I wish continuous well-being for you, the students, and everyone concerned. May Almighty Rabbul Alamin grant us all the Tawfiq to reach our desired goals. Amen.

- **Signature (Bangla)**: `সালামান্তে-` · `আলহাজ্ব সৈয়দ আহমদ হোসাইন মুহাম্মদ ইরফানুল হক মাইজভাণ্ডারী` · `সভাপতি` · `মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা পরিচালনা কমিটি`
- **Signature (English)**: `With regards,` · `Alhaj Syed Ahmad Hossain Muhammad Irfanul Huq Maizbhandari` · `President` · `Maizbhandar Ahmadia Emdadia Madrasah Managing Committee`
- **Bottom Quote (Bangla)**: `“হালাল খাও, হারাম খাইওনা, কবুতরের মত বাছিয়া খাও।” .. হযরত গাউছুল আ’জম মাইজভাণ্ডারী (কঃ)`
- **Bottom Quote (English)**: `“Eat what is halal, do not eat what is haram; pick and eat carefully like a pigeon.” .. Hazrat Gausul Azam Maizbhandari (RA)`

---

### Page 5: Head of Institution's Statement (`103617.jpg`)

**Title**: `প্রতিষ্ঠান প্রধানের বক্তব্য` | `Statement of the Head of Institution`

**Bangla Text**:
> সম্মানিত অভিভাবকমণ্ডলী, “আস্‌সালামু আলাইকুম”।
>
> মাইজভাণ্ডার দরবার শরীফ অধ্যাধ্য শরাফতের প্রতিষ্ঠাতা প্রাণপুরুষ ইমামুল আউলিয়া হযরত গাউছুল আ’জম মাইজভাণ্ডারী মাওলানা শাহ্ ছুফী সৈয়দ আহমদ উল্লাহ (কঃ) এবং তাঁর গদীর স্থলাভিষিক্ত রূহী ওয়ারেছ সাজ্জাদানশীন হযরত মাওলানা শাহ্ ছুফী সৈয়দ দেলাওর হোসাইন মাইজভাণ্ডারী (কঃ) এর সজরার ধারাবাহিকতায় গদীর স্থলাভিষিক্ত মনোনীত একমাত্র রূহী ওয়ারেছ সাজ্জাদানশীন আলহাজ্ব হযরত মাওলানা শাহ্ ছুফী সৈয়দ এমদাদুল হক মাইজভাণ্ডারী (মঃজিঃআঃ) প্রতিষ্ঠিত “মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসায়” আপনার সন্তানকে লেখাপড়া করার উদ্দেশ্যে ভর্তি করেছেন এ জন্য আন্তরিক কৃতজ্ঞতা প্রকাশ করছি। এ মাদ্রাসার প্রতিষ্ঠালগ্ন হতে যারা বিভিন্নভাবে সাহায্য সহযোগিতা করেছেন তাদেরকে ধন্যবাদ। বিশেষ করে অত্র মাদ্রাসার কেন্দ্রীয় পরিচালনা বোর্ড, ও পরিচালনা কমিটি তাঁদের মেধা, শ্রম ও আন্তরিকতা দিয়ে সুচারুরূপে অত্র মাদ্রাসার পরিচালনায় যাঁরা সহযোগিতা দিচ্ছেন তাঁদের সকলকে জানাই সালাম ও অভিনন্দন।
>
> মাদ্রাসার শিক্ষক, অভিভাবক ও শিক্ষার্থীর সাথে অবিচ্ছেদ্য সম্পর্কের মূল হচ্ছে “ডায়েরী”। ডায়েরী অনুসরণের ফলে সুশৃঙ্খল শিক্ষা ব্যবস্থা কায়েমের মাধ্যমে সুনির্দিষ্ট লক্ষ্যে পৌঁছানো যায়। এর মাধ্যমে অত্র মাদ্রাসার নিয়ম-কানুন ও দিক নির্দেশনা অনুসরণপূর্বক সকল অভিভাবক এবং শিক্ষার্থীরা সচেতন ও তা প্রতিপালনে সচেষ্ট থাকবেন -এ আমার দৃঢ় বিশ্বাস।
>
> সকলের সমন্বিত প্রয়াসে অত্র মাদ্রাসা উত্তরোত্তর উন্নতির চরম সোপানে পৌঁছে একটি আদর্শ মাদ্রাসা হিসাবে গড়ে উঠুক এটাই সৃষ্টিকর্তার দরবারে প্রার্থনা। আপনাদের গঠনমূলক পরামর্শ ও সহযোগিতা একান্ত কাম্য।

**English Text**:
> Respected guardians, “Assalamu Alaikum.”
>
> I express my heartfelt gratitude that you have admitted your child for studies at "Maizbhandar Ahmadia Emdadia Madrasah," founded by Alhaj Hazrat Maulana Shah Sufi Syed Emdadul Huq Maizbhandari (M.Z.A.), the sole nominated spiritual heir (Ruhi Wares) and Sajjadanashin succeeding to the seat in the Shajara lineage of Hazrat Maulana Shah Sufi Syed Delaor Hossain Maizbhandari (RA), who succeeded the seat of Imamul Auliya Hazrat Gausul Azam Maizbhandari Maulana Shah Sufi Syed Ahmad Ullah (RA), the founding lifeforce of Maizbhandar Darbar Sharif. Thanks to all who have helped and cooperated in various ways since the founding of this madrasah. In particular, I offer greetings and congratulations to all members of the Central Management Board and Managing Committee of this madrasah who are supporting its smooth operation with their intellect, labor, and sincerity.
>
> The key to the inseparable relationship among madrasah teachers, guardians, and students is the "Diary." Following the diary allows us to reach specific goals by establishing a disciplined educational system. Through this, I firmly believe that all guardians and students will remain aware of and strive to follow the rules, regulations, and guidelines of this madrasah.
>
> I pray to the court of the Creator that through the combined efforts of all, this madrasah reaches the highest heights of progress and develops into an ideal madrasah. Your constructive advice and cooperation are earnestly desired.

- **Signature (Bangla)**: `ধন্যবাদান্তে-` · `মাওলানা মুহাম্মদ সালাহউদ্দিন,` · `সুপার/সচিব` · `মাইজভাণ্ডার আহ্‌মদিয়া এমদাদীয়া মাদ্রাসা।`
- **Signature (English)**: `With thanks,` · `Mawlana Mohammad Salahuddin` · `Superintendent/Secretary` · `Maizbhandar Ahmadia Emdadia Madrasah.`
- **Bottom Quote (Bangla)**: `“হযরত গাউছুল আ’জম মাইজভাণ্ডারীর আদর্শ ঊর্ধ্বে তুলিয়া ধরিলে বিশ্ববাসীর চোখ চট্টগ্রামের মাইজভাণ্ডার দরবার শরীফের দিকে ঘুরিয়া যাইবে।” ........ অছিয়ে গাউছুল আ’জম (কঃ)`
- **Bottom Quote (English)**: `“If the ideals of Hazrat Gausul Azam Maizbhandari are upheld, the eyes of the people of the world will turn toward Maizbhandar Darbar Sharif in Chattogram.” ........ Osi-e-Gausul Azam (RA)`

---

### Page 6: Admission & Examination Rules (`103618.jpg`)

**Title**: `ভর্তি ও পরীক্ষা সংক্রান্ত` | `Admission and Examination Rules`

- **পুনঃ ভর্তি:** | **Re-admission:**
  - `(ক) ২ কপি পাসপোর্ট ও ২ কপি স্ট্যাম্প সাইজের রঙিন ছবি (ড্রেস সহকারে)।` | `(a) 2 copies of passport-size and 2 copies of stamp-size color photographs (in uniform).`
  - `(খ) ফলাফল বিবরণীর ফটোকপি।` | `(b) Photocopy of the result sheet/transcript.`
  - `(গ) পুনঃ ভর্তি ফরমে শ্রেণি শিক্ষকের মন্তব্য।` | `(c) Class teacher's remarks on the re-admission form.`
- **নতুন ভর্তি:** | **New Admission:**
  - `(ক) ২ কপি পাসপোর্ট ও ২ কপি স্ট্যাম্প সাইজের রঙিন ছবি (ছাত্রদের মাথায় টুপি ও ছাত্রীদের মাথায় স্কার্ফ ও ওড়না সহকারে); ভর্তি হওয়ার পর ড্রেস সহকারে ২ কপি পাসপোর্ট সাইজের ছবি।` | `(a) 2 copies of passport-size and 2 copies of stamp-size color photographs (with a cap/topi for boys and a scarf and orna for girls); after admission, 2 copies of passport-size photographs in uniform.`
  - `(খ) পূর্বের প্রতিষ্ঠানের ছাড়পত্র এবং ইউনিয়ন পরিষদ কর্তৃক প্রদত্ত জন্ম নিবন্ধন সনদের সত্যায়িত ফটোকপি।` | `(b) Transfer certificate/clearance from the previous institution and an attested photocopy of the birth registration certificate issued by the Union Parishad.`
  - `(গ) নির্দিষ্ট ফরমের মাধ্যমে আবেদন করতে হবে।` | `(c) Application must be submitted through the prescribed form.`
- **ভর্তি পরীক্ষার নিয়মাবলী:** | **Admission Test Rules:**
  - `(ক) সকল শ্রেণিতে আসন শূন্য থাকা সাপেক্ষে শ্রেণি উপযোগী প্রশ্নে ভর্তি পরীক্ষার মাধ্যমে ভর্তি করা হবে।` | `(a) Admission in all classes will be conducted through an admission test with class-appropriate questions, subject to vacant seats.`
  - `(খ) ৬ষ্ঠ ও ৯ম শ্রেণিতে সরকারী নিয়ম মোতাবেক ভর্তি করা হবে।` | `(b) Admission to Classes 6 and 9 will follow government rules.`
  - `(গ) বাংলা, ইংরেজী, গণিত, আরবী বিষয়ে (২০ × ৪) = ৮০ নম্বর + সাধারণ জ্ঞান ১০ নম্বর = ৯০ নম্বরের লিখিত পরীক্ষা এবং ১০ নম্বরের মৌখিক পরীক্ষাসহ মোট ১০০ নম্বরের পরীক্ষা নেওয়া হবে।` | `(c) A total 100-mark exam will be held, consisting of a 90-mark written test—Bengali, English, Mathematics, and Arabic (20 × 4) = 80 marks + General Knowledge 10 marks—and a 10-mark oral test.`
  - `(ঘ) শিশু শ্রেণিতে মৌখিক পরীক্ষার মাধ্যমে ভর্তি করা হবে।` | `(d) Admission to the beginner/infant class (Shishu) will be through an oral test.`
- **পরীক্ষা সংক্রান্ত:** | **Examination Rules:**
  - `শিক্ষার্থীদের প্রতিটি অভীক্ষায় তাদের “মান যাচাই” করা হবে এবং নম্বর দেওয়া হবে। এতে মান যাচাইয়ের জন্য ২৫ নম্বর এবং অভীক্ষার জন্য ৭৫ নম্বরসহ মোট ১০০ নম্বর থাকবে। অর্ধবার্ষিক এর পূর্বে একটি এবং বার্ষিক পরীক্ষার পূর্বে একটি অভীক্ষা অনুষ্ঠিত হবে।` | `Students' "quality/performance assessment" (Man Jachai) will be conducted and graded in each class test/assessment. It will carry a total of 100 marks: 25 marks for quality assessment and 75 marks for the test. One assessment will be held before the Half-Yearly exam and one before the Annual exam.`
- **মান যাচাই পদ্ধতি:** | **Quality Assessment Method:**
  - `(ক) নিয়মিত উপস্থিতি (খ) ড্রেস পরিধান ও আচার-ব্যবহার (গ) পরিষ্কার-পরিচ্ছন্নতা ও সহ পাঠ্যক্রমিক কার্যাবলীতে অংশগ্রহণ (ঘ) বাড়ীর কাজ (ঙ) মৌখিক উপস্থাপন।` | `(a) Regular attendance (b) Wearing uniform and conduct/behavior (c) Cleanliness and participation in co-curricular activities (d) Homework (e) Oral presentation.`
- **Bottom Quote (Bangla)**: `“ঈমান ছাড়া এতেবা হয়না, এতেবা ছাড়া মোতাবেয়ীন হওয়া যায়না।” -সাজ্জাদানশীন আলহাজ্ব হযরত মাওলানা শাহ্ ছুফী সৈয়দ এমদাদুল হক মাইজভাণ্ডারী (মঃজিঃআঃ)`
- **Bottom Quote (English)**: `“Without Iman there is no Eteba (following); without Eteba one cannot become a Mutabai (true follower).” -Sajjadanashin Alhaj Hazrat Maulana Shah Sufi Syed Emdadul Huq Maizbhandari (M.Z.A.)`

---

### Page 7: Marks Distribution & Institutional Rules (`103619.jpg`)

- **নম্বর বণ্টন : প্রথম সাময়িক** | **Marks Distribution: First Term**
  - `শ্রেণি অভীক্ষা: মান যাচাই ২৫ + পরীক্ষা ৭৫ = ১০০।` | `Class Assessment: Quality assessment 25 + Test 75 = 100.`
  - `অর্ধ বার্ষিক পরীক্ষা: শ্রেণি পরীক্ষা ২০% + অর্ধ বার্ষিক ৮০% = ১০০%` | `Half-Yearly Exam: Class test 20% + Half-Yearly 80% = 100%.`
- **নম্বর বণ্টন : দ্বিতীয় সাময়িক** | **Marks Distribution: Second Term**
  - `শ্রেণি অভীক্ষা: মান যাচাই ২৫ + পরীক্ষা ৭৫ = ১০০।` | `Class Assessment: Quality assessment 25 + Test 75 = 100.`
  - `ইব্‌তিদায়ী নির্বাচনী: অর্ধ বার্ষিক ৩০% + নির্বাচনী ৭০% = ১০০%` | `Ebtedayee Test/Selection Exam: Half-Yearly 30% + Selection 70% = 100%.`
  - `বার্ষিক পরীক্ষা: শ্রেণি অভীক্ষা ২০% + অর্ধ বার্ষিক ২০% বার্ষিক ৬০% = ১০০%` | `Annual Exam: Class assessment 20% + Half-Yearly 20% + Annual 60% = 100%.`
- **প্রাতিষ্ঠানিক নিয়মাবলী** | **Institutional Rules**
  - **ভর্তির নিয়মাবলী / Admission Rules**: `ভর্তির নিয়মাবলী: নির্ধারিত ভর্তি ফরমের মাধ্যমে আবেদন করতে হবে। নবাগত শিক্ষার্থীদের ভর্তি পরীক্ষার মাধ্যমে ভর্তি করা হবে।` | `Admission Rules: Applications must be submitted using the prescribed admission form. New students will be admitted through an admission test.`
  - **শিক্ষাবর্ষ / Academic Year**: `শিক্ষাবর্ষ: ১ জানুয়ারি থেকে ৩১ ডিসেম্বর।` | `Academic Year: January 1 to December 31.`
  - **অধ্যয়নের বিষয়সমূহ / Subjects of Study**: `অধ্যয়নের বিষয়সমূহ: স্ব-স্ব শ্রেণির জন্য জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড কর্তৃক নির্ধারিত ও অনুমোদিত পুস্তক এবং প্রতিষ্ঠান নির্ধারিত পুস্তকসমূহ।` | `Subjects of Study: Textbooks prescribed and approved by the National Curriculum and Textbook Board (NCTB) for each respective class, along with books prescribed by the institution.`
  - **পরীক্ষা / Examinations**: `পরীক্ষা: বৎসরে অর্ধ বার্ষিক ও বার্ষিক দু’টি পরীক্ষা এবং দু’টি শ্রেণি পরীক্ষা ও নির্বাচনী পরীক্ষা অনুষ্ঠিত হবে।` | `Examinations: Two main exams (Half-Yearly and Annual) will be held each year, along with two class tests and selection/test exams.`
  - **মাদ্রাসার সময় / Madrasah Hours**: `মাদ্রাসার সময়: শনি-বুধ প্রতিদিন সকাল ৯:০০টা থেকে ১১:৩০টা (মর্নিং শিফ্‌ট), ১১:৩০ থেকে ৪:০০টা (ডে শিফ্‌ট)। বৃহস্পতিবার সকাল ৯:০০টা থেকে ১:৩৫ মিনিট পর্যন্ত।` | `Madrasah Hours: Saturday–Wednesday daily from 9:00 AM to 11:30 AM (Morning Shift) and 11:30 AM to 4:00 PM (Day Shift). Thursday from 9:00 AM to 1:35 PM.`
  - **মর্নিং ও ডে শিফ্‌ট / Morning & Day Shift**: `মর্নিং শিফ্‌ট: শিশু ও কে.জি শ্রেণি, ডে শিফ্‌ট: প্রথম শ্রেণি থেকে দশম শ্রেণি।` | `Morning Shift: Shishu and KG classes; Day Shift: Class 1 to Class 10.`
  - **পোষাক / Uniform**:
    - `ছাত্র: সাদা পাজামা, গাঢ় সবুজ পাঞ্জাবী, সাদা টুপি, সাদা মোজা ও কালো জুতা।` | `Boys: White pajama, dark green panjabi, white cap/topi, white socks, and black shoes.`
    - `ছাত্রী: সাদা পাজামা, গাঢ় সবুজ কামিজ, সাদা স্কার্ফ, সাদা ওড়না, কোমরে সাদা বেল্ট, সাদা মোজা ও কালো জুতা। ছাত্রদের পাঞ্জাবীর বামপাশের পকেটে এবং ছাত্রীদের বাম বাহুতে কামিজের সাথে অবশ্যই মাদ্রাসার নির্ধারিত ব্যাজ সেলাই করে লাগাতে হবে।` | `Girls: White pajama, dark green kameez, white scarf, white orna, white waist belt, white socks, and black shoes. The madrasah's prescribed badge must be stitched onto the left pocket of the panjabi for boys and onto the left sleeve of the kameez for girls.`
  - **প্রাত্যহিক সমাবেশ / Daily Assembly**: `প্রাত্যহিক সমাবেশ: শিক্ষকবৃন্দের তত্ত্বাবধানে প্রাত্যহিক সমাবেশ অনুষ্ঠিত হয়। সমাবেশে নির্ধারিত পোশাক পরিধান এবং প্রতিষ্ঠানের প্রতিটি কর্মকাণ্ডে অংশগ্রহণ বাধ্যতামূলক।` | `Daily Assembly: Daily assembly is held under the supervision of teachers. Wearing the prescribed uniform at assembly and participating in every institutional activity is mandatory.`
  - **সংক্রামক রোগ / Contagious Diseases**: `সংক্রামক রোগ: কোন শিক্ষার্থীর ছোঁয়াচে বা সংক্রামক রোগ থাকলে তা অবশ্যই প্রতিষ্ঠান প্রধানকে অবহিত করতে হবে। প্রয়োজনে মাদ্রাসায় আসা হতে বিরত থাকতে হবে।` | `Contagious Diseases: If any student has a contagious or infectious disease, the head of the institution must be informed, and if necessary, the student must refrain from coming to the madrasah.`
- **Bottom Quote (Bangla)**: `“হাশরের মাঠে সর্বপ্রথম আমিই বলিব, লা ইলাহা ইল্লাল্লাহ” -হযরত গাউছুল আ’জম মাইজভাণ্ডারী (কঃ)`
- **Bottom Quote (English)**: `“On the Day of Gathering (Hashar), I will be the very first to say, La ilaha illallah.” -Hazrat Gausul Azam Maizbhandari (RA)`

---

### Page 8: Guardians, Teachers & Staff Directory (`103620.jpg`)

#### অভিভাবক নির্দেশিকা | Guardians' Information
- **অভিভাবক সমাবেশ / Guardian Assembly**: `অভিভাবক সমাবেশ: বৎসরে ৩ বার অর্থাৎ প্রতি বৎসর ভর্তির পর, প্রতি সাময়িক পরীক্ষার ফলাফল প্রকাশের দিন শিক্ষক, শিক্ষার্থী, অভিভাবক সমাবেশ অনুষ্ঠিত হবে। প্রয়োজনে পরিচালনা পরিষদের সদস্যবৃন্দও উপস্থিত থাকবেন।` | `Guardian Assembly: Held 3 times a year—after annual admission and on the result publication day of each term exam—bringing together teachers, students, and guardians. Managing committee members will also attend if needed.`
- **অভিভাবকের সাক্ষাত / Guardian Meetings**: `অভিভাবকের সাক্ষাত: প্রত্যেক বৃহস্পতিবার শিক্ষার্থীদের পাঠোন্নয়নসহ অন্যান্য প্রয়োজনে অভিভাবকগণ ১১:০০টা হতে ১২:০০টার মধ্যে প্রতিষ্ঠান প্রধানের সাথে সাক্ষাত করতে পারবেন।` | `Guardian Meetings: Every Thursday between 11:00 AM and 12:00 PM, guardians may meet the head of the institution regarding students' academic progress and other matters.`
- **শিক্ষার্থীদের ছুটি / Student Leave**: `শিক্ষার্থীদের ছুটি: প্রতিষ্ঠানের নির্ধারিত ছুটি ব্যতীত অন্যান্য ছুটির জন্য শিক্ষার্থীকে অবশ্যই অভিভাবকের স্বাক্ষর সম্বলিত আবেদন দিতে হবে এবং অভিভাবকগণ তা প্রতিষ্ঠান প্রধানকে পূর্বে মোবাইলে অবহিত করবেন। মাদ্রাসায় প্রবেশের পর কোন শিক্ষার্থী বিনা অনুমতিতে গেইটের বাইরে যেতে পারবে না।` | `Student Leave: For leave other than scheduled institutional holidays, the student must submit an application signed by a guardian, and guardians must inform the head of the institution by phone in advance. Once inside the madrasah, no student may leave through the gate without permission.`
- **টিফিন / Tiffin**: `টিফিন: শিক্ষার্থীরা প্রতিদিন টিফিন নিয়ে আসে কিনা সেই দিকে অভিভাবক-মণ্ডলীকে লক্ষ্য রাখতে হবে, যাতে বাইরের বাসী/পঁচা খাবার না খায়।` | `Tiffin: Guardians should ensure that students bring tiffin every day so they do not eat stale or spoiled food from outside.`
- **অতিরিক্ত ক্লাস / Extra Classes**: `অতিরিক্ত ক্লাস: বিভিন্ন শ্রেণির দুর্বল শিক্ষার্থীদের লেখাপড়ার উন্নতির জন্য ক্লাসের বাইরে অতিরিক্ত ক্লাসের ব্যবস্থা করা হয়েছে।` | `Extra Classes: Extra classes outside regular class hours are arranged to improve the studies of academically weaker students across classes.`

#### শিক্ষক পরিচিতি ও মোবাইল নম্বর (Bangla)

| ক্রমিক | শিক্ষক-শিক্ষিকার নাম | মোবাইল নম্বর |
| :--- | :--- | :--- |
| ০১ | মাওলানা সালাহউদ্দিন | ০১৮৭৯-৯৬৮১২৪ |
| ০২ | হাফেজ মাওলানা মুহাম্মদ আবুমুছা | ০১৮১৫-৭০৪১২০ |
| ০৩ | মাওলানা জালাল উদ্দীন | ০১৮১৬-০৮৭৪০৩ |
| ০৪ | মাওলানা ওছমান গণি | ০১৮১৪-৩৩৩১৩১ |
| ০৫ | মুহাম্মদ ইউনুছ আলমগীর | ০১৮১৫-৮১৯০৮১ |
| ০৬ | মোহাম্মদ আলম | ০১৭১৪-৯১৮০১৯ |
| ০৭ | গোলাম হোসাইন বাপ্পি | ০১৮২৯-৭৮৩২৫৫ |
| ০৮ | মাওলানা সালাহ উদ্দীন | ০১৮৭৯-৯৬৮১২৪ |
| ০৯ | জনাব সাঈদা খানম | ০১৭৫৯-৬০০৩১০ |
| ১০ | জনাব মোছাম্মৎ মাইমিন মারলিয়া (ইন্দোনেশিয়া) | ০১৮৩৭-৮৩৫৬২৯ |
| ১১ | হাফেজ মাওলানা মুহাম্মদ শফিউল আজম হোসাইনী | ০১৮১২-৫৪৮৫৩২ |
| ১২ | মাওলানা রফিকুল ইসলাম | ০১৮৭২-৯০৫৮৮৫ |
| ১৩ | মুহাম্মদ মোরশেদুল আলম | ০১৮১৫-১৮৬০২৫ |
| ১৪ | জনাব নূর বেগম | ০১৮২৪-৮৭৭২৩২ |
| ১৫ | মাওলানা শাহাদত হোসাইন | ০১৮১৫-৭২১২৩২ |
| ১৬ | মাওলানা আব্দুন নবী | ০১৮১৯-৭৮৩৭৮৮ |
| ১৭ | ক্বারী হাফেজ জাকির হোসাইন | ০১৮১৫-৪৩৭৪৬৪ |

#### Teachers' Directory (English)

| Serial | Name | Mobile Number |
| :--- | :--- | :--- |
| 01 | Maulana Salah Uddin | 01879-968124 |
| 02 | Hafez Maulana Muhammad Abu Musa | 01815-704120 |
| 03 | Maulana Jalal Uddin | 01816-087403 |
| 04 | Maulana Osman Gani | 01814-333131 |
| 05 | Muhammad Yunus Alamgir | 01815-819081 |
| 06 | Mohammad Alam | 01714-918019 |
| 07 | Golam Hossain Bappi | 01829-783255 |
| 08 | Maulana Salah Uddin | 01879-968124 |
| 09 | Ms. Saida Khanom | 01759-600310 |
| 10 | Ms. Mosammat Maimin Marlia (Indonesia) | 01837-835629 |
| 11 | Hafez Maulana Muhammad Shafiul Azam Hussaini | 01812-548532 |
| 12 | Maulana Rafiqul Islam | 01872-905885 |
| 13 | Muhammad Morshedul Alam | 01815-186025 |
| 14 | Ms. Nur Begum | 01824-877232 |
| 15 | Maulana Shahadat Hossain | 01815-721232 |
| 16 | Maulana Abdun Nabi | 01819-783788 |
| 17 | Qari Hafez Zakir Hossain | 01815-437464 |

- **Bottom Quote (Bangla)**: `“শিশুর ধারণ ক্ষমতা অনুযায়ী তাকে শিক্ষা দেওয়া উচিৎ তবেই সে একদিন কালজয়ী বিশেষজ্ঞ হতে পারবে”`
- **Bottom Quote (English)**: `“A child should be taught according to their capacity to grasp; only then can they one day become a timeless specialist.”`

---

### Page 9: Instructions for Students (`103621.jpg`)

**Title**: `শিক্ষার্থীদের প্রতি নির্দেশ` | `Instructions for Students`

1. `শ্রেণি কক্ষে প্রত্যেক শিক্ষার্থীকে নির্দিষ্ট ইউনিফর্ম পরে আসতে হবে।` | `Every student must come to the classroom wearing the prescribed uniform.`
2. `অত্র শিক্ষা প্রতিষ্ঠানে অধ্যয়নরত সকল শিক্ষার্থীকে প্রতিষ্ঠানের উন্নতিকল্পে এবং শৃঙ্খলা বজায় রাখার জন্য দায়িত্ববান হতে হবে।` | `All students studying at this institution must be responsible for the institution's progress and for maintaining discipline.`
3. `নিয়মিত প্রতিষ্ঠানে উপস্থিত থাকতে হবে এবং শ্রেণিকক্ষের শৃঙ্খলা বজায় রাখতে হবে।` | `Students must attend the institution regularly and maintain classroom discipline.`
4. `নিজ টিফিন ও পানীয় সঙ্গে আনতে হবে।` | `Students must bring their own tiffin and drinking water/beverage.`
5. `সর্বদা পরিষ্কার পরিচ্ছন্ন পোশাক পরিধান করে প্রাণবন্ত থাকতে হবে।` | `Students must always wear clean, neat clothes and stay lively.`
6. `শ্রেণি কক্ষে টিফিনের অবশিষ্ট, পেন্সিল কাটার পর অবশিষ্টাংশ বা কোন প্রকার ছেঁড়া কাগজপত্র যেখানে সেখানে ফেলা যাবে না, শ্রেণি কক্ষের নির্ধারিত ঝুড়িতে ফেলতে হবে।` | `Leftover tiffin, pencil shavings, or torn scraps of paper must not be thrown around the classroom; they must be placed in the designated bin in the classroom.`
7. `সর্বদা নিজ নিজ আসন ও শ্রেণিকক্ষসহ মাদ্রাসার পরিবেশ পরিষ্কার পরিচ্ছন্ন রাখতে হবে।` | `Students must always keep their own seats, classrooms, and the overall madrasah environment clean and tidy.`
8. `প্রতিষ্ঠানের কোন সম্পদ শিক্ষার্থী নষ্ট করলে তার ক্ষতিপূরণ দিতে হবে।` | `If a student damages any property of the institution, compensation must be paid.`
9. `কোন শিক্ষার্থী ১ম ঘণ্টায় এবং শেষ ঘণ্টায় ক্লাসের বাইরে যেতে পারবে না। তবে অন্যান্য ঘণ্টায় শিক্ষকের অনুমতি সাপেক্ষে পর্যায়ক্রমে প্রয়োজন অনুযায়ী শ্রেণিকক্ষের বাইরে যেতে পারবে।` | `No student may leave class during the first period or the last period. During other periods, students may step out of the classroom as needed, one at a time, with the teacher's permission.`
10. `অকারণে কোন শিক্ষার্থী প্রতিষ্ঠানের বারান্দায় যেতে পারবে না।` | `No student may go to the veranda of the institution without reason.`
11. `কোন শিক্ষার্থী মোবাইল ফোন ও অন্যান্য অপ্রয়োজনীয় ইলেকট্রনিক দ্রব্যাদি ধাতব স্কেল, ছুরি, ব্লেড, কাচি ইত্যাদি প্রতিষ্ঠানে আনতে পারবে না।` | `Students are not allowed to bring mobile phones or other unnecessary electronic items, metal scales, knives, blades, scissors, etc., to the institution.`
12. `পরীক্ষায় অসদুপায় অবলম্বন অমার্জনীয় অপরাধ হিসাবে গণ্য হবে।` | `Adopting unfair means in examinations will be considered an unpardonable offense.`

- **Bottom Quote (Bangla)**: `“হাশরের মাঠে সর্বপ্রথম আমিই বলিব, লা ইলাহা ইল্লাল্লাহ” -হযরত গাউছুল আ’জম মাইজভাণ্ডারী (কঃ)`
- **Bottom Quote (English)**: `“On the Day of Gathering (Hashar), I will be the very first to say, La ilaha illallah.” -Hazrat Gausul Azam Maizbhandari (RA)`

---

### Page 10: Classroom Discipline & Guidance for Parents (`103622.jpg`)

**Section 1 Title**: `শ্রেণিকক্ষের শৃঙ্খলা বিধান` | `Classroom Discipline Rules`

1. `১ম ঘণ্টা বাজার ৫ মিনিট পূর্বে শিক্ষার্থীরা শ্রেণিকক্ষে প্রবেশ করে সুশৃঙ্খল ভাবে বসে থাকবে।` | `Students must enter the classroom 5 minutes before the first bell rings and sit in an orderly manner.`
2. `শিক্ষক শ্রেণিকক্ষে প্রবেশের সময় শিক্ষার্থীরা দাঁড়াবে এবং সালাম দেবে।` | `When a teacher enters the classroom, students must stand up and offer Salam.`
3. `শিক্ষকের জন্য বরাদ্দকৃত চেয়ার শিক্ষার্থীরা ব্যবহার করতে পারবে না।` | `Students may not use the chair reserved for the teacher.`
4. `শিক্ষকের অনুমতি ছাড়া বোর্ডে কোন কিছু লেখা যাবে না।` | `Nothing may be written on the board without the teacher's permission.`
5. `শ্রেণিকক্ষের দেয়াল নোংরা করা যাবে না। দেয়ালে কোন কিছু লেখা যাবে না।` | `Classroom walls must not be dirtied, and nothing may be written on the walls.`
6. `ব্যাগ ও বই সুন্দরভাবে বেঞ্চে সাজিয়ে রাখতে হবে।` | `Bags and books must be arranged neatly on the benches.`
7. `শ্রেণি কক্ষের মেঝে নোংরা করা যাবে না। কোন কিছু খেয়ে অবশিষ্ট অংশ বা খালি প্যাকেট মেঝেতে ফেলা যাবে না, শ্রেণি কক্ষের নির্ধারিত ঝুড়িতে ফেলতে হবে।` | `The classroom floor must not be dirtied. Food leftovers or empty packets must not be thrown on the floor; they must be put in the designated bin in the classroom.`
8. `শ্রেণিকক্ষে উচ্চস্বরে কথাবার্তা ও শোরগোল করা যাবে না।` | `Loud talking and noise are not allowed in the classroom.`
9. `শ্রেণিকক্ষে প্রত্যেক শিক্ষার্থী একে অপরের সঙ্গে সৌহার্দ্যমূলক আচরণ করবে এবং সুশৃঙ্খল পরিবেশ বজায় রাখবে।` | `In the classroom, every student must treat one another cordially and maintain a disciplined environment.`
10. `ক্লাস চলাকালীন শ্রেণিকক্ষে অহেতুক কথাবার্তা ও শব্দ সৃষ্টি করে শিক্ষকের পাঠদান কর্মসূচিকে বাধাগ্রস্ত করা যাবে না।` | `During class hours, students must not disrupt the teacher's lesson by unnecessary talking or making noise.`
11. `প্রতিদিনের বাড়ীর কাজ লিখে নিতে হবে এবং যথাযথভাবে তা প্রস্তুত করে আনতে হবে।` | `Daily homework must be noted down and brought properly completed.`
12. `ছুটির ঘণ্টা বাজার পর শিক্ষার্থীরা সুশৃঙ্খল ভাবে শ্রেণিকক্ষ ত্যাগ করবে।` | `After the dismissal/closing bell rings, students must leave the classroom in an orderly manner.`

**Section 2 Title**: `পিতা-মাতা/অভিভাবকের প্রতি জ্ঞাতব্য` | `Note for Parents/Guardians`

**Bangla Text**:
> যে শিক্ষা আল্লাহর ভয় ও ভালবাসা জাগ্রত করে, ন্যায় ও সত্যের প্রতি অটল থেকে দেশপ্রেম ও জাতি গঠনে সাহায্য করে, পরস্পর হৃদয়তাপূর্ণ সম্পর্ক স্থাপনে অনুপ্রাণিত করে, দুনিয়া ও আখেরাতের কল্যাণে কাজ করতে উদ্বুদ্ধ করে, সে শিক্ষাই প্রকৃত শিক্ষা। পরিবার হচ্ছে সে শিক্ষার প্রকৃত সূতিকাগার। তাই শিক্ষার্থীদের তৈরী করার জন্য নিম্নলিখিত পদক্ষেপগুলো গ্রহণ করবেন।

**English Text**:
> True education is that which awakens the fear and love of Allah, helps build patriotism and the nation while remaining steadfast in justice and truth, inspires warm relationships with one another, and motivates working for welfare in both this world and the Hereafter. The family is the true cradle of such education. Therefore, please take the following steps to shape the students.

- **Bottom Quote (Bangla)**: `‘জ্ঞানার্জনের জন্য সুদূর চীন দেশ হলেও যাও’ - আল্‌-হাদীস।`
- **Bottom Quote (English)**: `“Seek knowledge even if you have to go as far as China” - Al-Hadith.`

---

### Page 11: Continued Guidance for Parents/Guardians (`103623.jpg`)

1. `আপনার সন্তানকে সকাল-সকাল ঘুম থেকে উঠায় অভ্যস্ত করুন। ইসলামী রীতিনীতি অনুস্মরণে অভ্যস্ত করুন।` | `Habitually wake your child early in the morning, and accustom them to following Islamic customs and practices.`
2. `প্রতিদিন দাঁত ব্রাশ করতে ও প্রতি সপ্তাহে হাত-পায়ের নখ কাটতে এবং পরিষ্কার পরিচ্ছন্ন থাকতে অভ্যস্ত করুন।` | `Accustom them to brushing their teeth daily, trimming their fingernails and toenails every week, and staying clean and tidy.`
3. `বাড়ীর কাজ ও প্রতিদিনের নির্দেশিত কাজ আপনার সন্তান নিয়মিত অনুস্মরণ করছে কিনা, সে ব্যাপারে আপনি ভূমিকা রাখুন।` | `Play an active role in checking whether your child regularly follows up on homework and daily assigned tasks.`
4. `আপনার সন্তানকে বই, খাতা, কলমসহ প্রয়োজনীয় জিনিস ও নাস্তা সেরে প্রতিষ্ঠানে আসতে অভ্যস্ত করুন।` | `Accustom your child to coming to the institution with necessary items—books, notebooks, pens—and after having breakfast.`
5. `কোন বিষয়ে অস্পষ্টতা নিরসনের জন্য যথা সময়ে শ্রেণি শিক্ষক বা কোর্স শিক্ষকের সহযোগিতা গ্রহণ করুন।` | `Seek help from the class teacher or subject teacher in due time to clear up any ambiguity on any topic.`
6. `প্রতিষ্ঠান বা রাষ্ট্রবিরোধী কোন কাজে সম্পৃক্ত হওয়া থেকে বিরত রাখুন।` | `Keep them away from involvement in any activities against the institution or the state.`
7. `মাঝে মধ্যে আপনার সন্তানের সাথে উপদেশমূলক গল্প, নবী-ওলী ও মনিষীদের জীবনী আলোচনা করুন এবং পারিবারিক কিছু দায়িত্ব পালনে অভ্যস্ত করুন।` | `Occasionally share moral/advisory stories with your child, discuss the biographies of Prophets, Awliya, and great thinkers, and accustom them to fulfilling certain family responsibilities.`
8. `যথা সময়ে পড়ার টেবিলে বসা নিশ্চিত করুন এবং আগামী দিনের পঠিতব্য বিষয় ও বাড়ীর কাজ সম্পন্ন করতে সহযোগিতা করুন। কখনো বাড়ীর কাজ নিজে তৈরী করে দেবেন না।` | `Ensure they sit at the study table on time and help them complete lessons for the next day and their homework. Never do their homework for them.`
9. `ইউনিফর্ম, বই-খাতা, কলম ইত্যাদি প্রয়োজনীয় জিনিসপত্র যথা সময়ে যোগান দিন।` | `Provide necessary items such as uniforms, books, notebooks, and pens in a timely manner.`
10. `শ্রেণিকক্ষে মনোযোগ সহকারে শিক্ষকের পাঠ গ্রহণ করতে, বন্ধুদের সাথে উত্তম আচরণ ও সত্য কথা বলতে উৎসাহিত করুন।` | `Encourage them to pay attentive focus to the teacher's lessons in class, treat friends well, and speak the truth.`
11. `শিক্ষার্থীর যাবতীয় উন্নতির জন্য শিক্ষক-অভিভাবক সমন্বয় করার চেষ্টা করুন।` | `Try to coordinate between teachers and guardians for the overall development of the student.`

- **Bottom Quote (Bangla)**: `‘জ্ঞানার্জনের জন্য সুদূর চীন দেশ হলেও যাও’ - আল্‌-হাদীস।`
- **Bottom Quote (English)**: `“Seek knowledge even if you have to go as far as China” - Al-Hadith.`

---

## 6. Institutional Verification List (For Administrative Approval)

> [!WARNING]
> **Strict Non-Correction Policy**: All 11 source pages—including every paragraph, list item, name, designation, phone number, and quotation—are seeded verbatim and flagged in the Admin **Verification Queue** (`pending_verification`). Inconsistencies are **never** silently corrected in the seed or public output; only an authorized administrator may inspect, edit (`bn` or `en` independently), and mark an item resolved with full audit history:

1. **Superintendent / Secretary Identity & Contact Discrepancy (Page 2 vs. Page 5)**:
   - *Page 2 Managing Committee (#02 Bangla)*: `জনাব মাওলানা সোলায়মান সালাহউদ্দিন` · `01879-968124` (English digits inside Bangla table).
   - *Page 2 Managing Committee (#02 English)*: `Mr. Maulana Solaiman Ansari` · `01814-952069` (different surname and phone number).
   - *Page 5 Head of Institution Statement*: `মাওলানা মুহাম্মদ সালাহউদ্দিন` / `Mawlana Mohammad Salahuddin`.
   - *Action Required*: Confirm the official spelling and active phone number(s) in the CMS Verification Queue.
2. **Duplicate Faculty Record Candidate (Page 8 Teachers' Directory)**:
   - `#01 মাওলানা সালাহউদ্দিন` (`০১৮৭৯-৯৬৮১২৪`) and `#08 মাওলানা সালাহ উদ্দীন` (`০১৮৭৯-৯৬৮১২৪`) share the exact same phone number (`01879-968124`) with minor spacing variation (`Maulana Salah Uddin` in English for both).
   - *Action Required*: Confirm whether entry `#08` should remain separate or be merged with `#01`.
3. **Cross-Board Transliteration & Diacritic Variations (Pages 1, 2, 3, 5, 8)**:
   - `আলহাজ্ব মাওলানা জয়নাল আবেদীন ছিদ্দিকী` (Central Board #04, `ছিদ্দিকী`) vs. `জনাব আলহাজ্ব মাওলানা জয়নাল আবেদীন সিদ্দিকী` (Managing Committee #03, `সিদ্দিকী`), sharing `01816-035591`.
   - `জনাব হাফেজ মাওলানা মুহাম্মদ আবু মুছা` (Central Board #07) vs. `হাফেজ মাওলানা মুহাম্মদ আবুমুছা` (Teachers' Directory #02), sharing `01815-704120`.
   - `জনাব মাওলানা মুহাম্মদ জালাল উদ্দিন` (Managing Committee #09) vs. `মাওলানা জালাল উদ্দীন` (Teachers' Directory #03), sharing `01816-087403`.
   - `জনাব মুহাম্মদ গোলাম হোসাইন (বাপ্পি)` (Managing Committee #10) vs. `গোলাম হোসাইন বাপ্পি` (Teachers' Directory #07), sharing `01829-783255`.
   - `মওলানা` (Page 1) vs. `মাওলানা` (Pages 2, 5); `মাদ্রাসা` (11-page booklet) vs. `মাদরাসা`.
4. **Marks Formula & Thursday Shift Timing Clarifications (Page 7 & Page 8)**:
   - Page 7 Annual Exam Bangla text reads `শ্রেণি অভীক্ষা ২০% + অর্ধ বার্ষিক ২০% বার্ষিক ৬০% = ১০০%` (missing `+` before `বার্ষিক ৬০%`; English reads `Class assessment 20% + Half-Yearly 20% + Annual 60% = 100%`).
   - Page 7 lists Thursday hours (`9:00 AM – 1:35 PM`) without splitting Morning vs. Day shifts; Page 8 specifies Thursday Guardian Meetings (`11:00 AM – 12:00 PM`).
5. **Unattributed Quote & Missing Public Assets**:
   - Page 8 bottom quote (*“শিশুর ধারণ ক্ষমতা অনুযায়ী তাকে শিক্ষা দেওয়া উচিৎ তবেই সে একদিন কালজয়ী বিশেষজ্ঞ হতে পারবে”*) has no source attribution in the booklet.
   - Official logo graphics, favicon, official email address, social media URLs, establishment year, and portraits for Founder, President, Superintendent, Board Members, and Teachers are absent from the source booklet and remain CMS-ready placeholders until uploaded by the Super Admin.

---

## 7. Phased Execution Roadmap (Upon Final Plan Approval)

1. **Phase 1 — Foundation: MongoDB Modular Schema, Better Auth & Security Middleware**: Configure modular MongoDB Atlas collections and startup indexes, enforce production `MONGODB_URI` guard, integrate Better Auth (`mongodbAdapter` + `admin` plugin + `toNodeHandler`), implement atomic first-run `super_admin` bootstrap, and enforce server-side RBAC + audit logging across all protected endpoints.
2. **Phase 2 — Verbatim 11-Page Bilingual Seed & Verification Queue**: Seed 100% of all 11 pages—every paragraph, list item, name, designation, phone number, and quotation—verbatim into independent `bn` and `en` CMS collection fields (`site_settings`, `themes`, `institutional_profiles`, `management_members`, `teachers`, `pages`, `page_sections`, `navigation`), and populate every identified discrepancy into `verification_items` without silent correction.
3. **Phase 3 — Dynamic Theme Engine, Canonical `/bn` Routing & Public Editorial Website**: Configure `/` → `/bn` redirect with `/bn` as the canonical default homepage, build CSS-variable theme hydration (`#FFFFFF`, `#151515`, `#176B45`, `#C93636`, `#E9B83E` initial palette), dynamic Header/Footer navigation, 16 reusable CMS block renderers, all institutional subpages + custom slug routes, Draft Preview mode, and Lenis + GSAP + Motion choreography.
4. **Phase 4 — Super Admin CMS Workspace**: Deliver independent Bangla & English editors across Website Identity & Theme Studio, Drag-and-Drop Homepage & Page Builder (with Desktop/Tablet/Mobile preview), Navigation Editor, Media Library, all 18 Institutional Content modules, Verification Queue resolution workflow, Publishing/Revision rollback, and User/Role management.
5. **Phase 5 — Verification, Accessibility & Production Check**: Verify Better Auth Super Admin bootstrap, RBAC & server-side enforcement, `/` → `/bn` redirect, independent Bangla/English editing persistence, `prefers-reduced-motion`, SEO (`sitemap.xml`, `robots.txt`), and run TypeScript lint and Vite production build checks.
