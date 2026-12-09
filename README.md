# مدرستي (Madrasty)

> **An open-source, tactile, mobile-first school bulletin board for students and a desktop-first management dashboard for school administration.**  
> Built with Next.js 16 (App Router), Tailwind CSS v4, Supabase (PostgreSQL), and Google Gemini AI moderation.

[![License: MIT](https://img.shields.io/badge/License-MIT-5B6B3A.svg)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16%20(App%20Router)-black)](https://nextjs.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Database-Supabase%20Postgres-3ecf8e)](https://supabase.com/)
[![Made by Ahmed codes](https://img.shields.io/badge/Made%20by-Ahmed%20codes-5B6B3A)](https://ahmedcodes.online)

---

## Overview

**Madrasty** digitizes the traditional school corkboard into a fast, anonymous-friendly, Arabic (RTL) web application. Students can share lost & found items, complaints, and suggestions without creating accounts or remembering passwords, while school administrators get a full desktop dashboard for moderation, events, official news, and class QR management.

---

## Key Features

### 1. Tactile School Bulletin Board
- **Paper-Card Aesthetic**: Color-coded cards by category (Lost & Found = warm yellow, Complaints = soft terracotta, Suggestions = sage green) with deterministic card tilt and pushpin offsets.
- **Optimistic Likes & Live Ranking**: Instant heart-bounce feedback and a time-decay ranking formula:
  $$\text{Score} = \frac{\text{likes}}{(\text{hours} + 2)^{1.2}}$$
- **Resolved Posts**: Admins can mark posts as resolved (`تم الحل`), which adds a resolved badge and moves them below active posts.

### 2. Zero-Login Device Identity & Privacy
- **Signed Device Sessions**: Each browser receives an `HMAC-SHA256` signed token stored in an `httpOnly`, `SameSite=Strict` cookie (plus `localStorage` fallback).
- **QR-Only Class Binding**: Scanning a classroom QR code (e.g. `/?c=2B`) binds the student's device to that class. Class codes are **never** exposed in public API responses—only visible to authenticated admins.
- **Salted IP Hashing**: Raw IP addresses are never stored; only a salted `SHA-256` hash is recorded.
- **2-Hour Cooldown**: Limits each device to one post every 2 hours to prevent spam, complete with a live countdown timer.

### 3. AI Content Moderation (Google Gemini)
- **Two-Layer Filtering**: Fast local bad-word check (Arabic, Egyptian dialect, and Franco-Arab) followed by Google Gemini API analysis.
- **Fail-Safe Queue**: Any flagged post—or any post submitted when the AI service is unreachable—is safely routed to `pending_review` for admin approval rather than being lost or published unmoderated.

### 4. School Hours Gate (`Africa/Cairo`)
- **Automated Schedule**: Enforces school operating hours in Cairo time with 3 animated SVG states (`/closed`):
  - **Before Open** (within 4 hours of opening)
  - **After Close** (after closing until midnight)
  - **Deep Night** (midnight until 4 hours before opening)
- **Manual Override**: Admins can switch between `auto`, `force_open`, and `force_closed` at any time.

### 5. Desktop-First Admin Dashboard (`/admin`)
- **Posts & Review Queue**: Search, filter, resolve, delete, approve/reject flagged posts, and block/unblock abusive devices (blocked devices can still like posts but cannot publish).
- **Events & Official News**: Create, edit, and delete school events and announcements.
- **Classes & Printable A4 QR Posters**: Generate classroom QR codes and download them as PNG or print-ready A4 posters.
- **Role-Based Access**: Owner account configured via environment variables, plus database-backed admin accounts with `bcrypt` password hashing and login rate limiting.

### 6. Custom Branding & PWA
- **Single-File Rebranding**: Customize school name, tagline, and color tokens in [`src/config/brand.ts`](src/config/brand.ts).
- **PWA Support**: Installable on mobile home screens with a custom olive theme (`#5B6B3A`) and offline-friendly SVG assets.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 16 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS v4, Google Fonts (`Cairo` & `Lalezar`) |
| **Database** | Supabase (PostgreSQL with RLS, RPC functions & triggers) |
| **AI Moderation** | Google Gemini API (`gemini-3.5-flash-lite`) |
| **Security** | CSP, `X-Frame-Options`, `HMAC-SHA256`, Salted IP Hashing, `bcrypt`, Rate Limiting |
| **Deployment** | Vercel / Cloudflare |

---

## Project Structure

```text
src/
├── app/
│   ├── page.tsx              # Main student bulletin board feed
│   ├── new/page.tsx          # Create new post page
│   ├── events/page.tsx       # School events page
│   ├── news/page.tsx         # Official school news page
│   ├── closed/page.tsx       # School-hours gate animations
│   ├── admin/page.tsx        # Desktop-first admin dashboard
│   └── api/                  # REST API routes (posts, likes, device sync, admin)
├── components/               # UI components (PostCard, BottomNav, Pushpin, NewsStrip, etc.)
├── config/brand.ts           # School branding & color tokens
├── context/                  # AdminContext & DeviceContext
└── lib/                      # Auth, moderation, school-hours, Supabase helpers, i18n
supabase/
├── schema.sql                # Full database schema, RLS, triggers, and RPCs
└── seed-demo.sql             # Idempotent demo seed data
```

---

## Getting Started

### 1. Clone & Install
```bash
git clone https://github.com/A7MED907/madrasty.git
cd madrasty
npm install
```

### 2. Set Up Supabase
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy your **Project URL** and **service_role key** from **Project Settings -> API**.

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and fill in your values:
```bash
cp .env.example .env.local
```

Key variables:
- `NEXT_PUBLIC_SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY`
- `DEVICE_TOKEN_SECRET`, `ADMIN_SESSION_SECRET`, `IP_SALT`
- `OWNER_USERNAME` & `OWNER_PASSWORD_HASH` (escape `$` as `\$` in `.env.local`)
- `GEMINI_API_KEY` & `GEMINI_MODEL`

### 4. Demo Mode & Seed Data (Optional)
For presentations or local testing without class QR scanning:
```env
DEMO_MODE="true"
NEXT_PUBLIC_DEMO_MODE="true"
```
- Bypasses the school-hours gate, QR class requirement, and 2-hour cooldown.
- Adds a `+10` likes boost button on cards to demonstrate live FLIP re-ranking.
- Admin authentication and AI moderation remain active.

To populate realistic demo data, run [`supabase/seed-demo.sql`](supabase/seed-demo.sql) in the Supabase SQL Editor.

### 5. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Deployment

### Vercel
1. Push the repository to GitHub.
2. Import the project in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example`.
4. Deploy.

---

## License & Attribution

This project is open source under the **MIT License** — see [LICENSE](LICENSE) for full details.

- **Free to use**: Anyone is welcome to use, study, modify, and deploy this project for their school or community.
- **Attribution required**: You must retain the original copyright notice and credit to **[Ahmed codes](https://ahmedcodes.online)** in all copies or substantial portions of the software. **No one may claim authorship or present this work as their own.**

---

**Made by [Ahmed codes](https://ahmedcodes.online)**
