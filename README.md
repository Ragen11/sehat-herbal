# SehatHerbal — Herbal Clinic Web Ecosystem

A 3-application web ecosystem for a modern herbal clinic (**Public Landing Page**, **Mobile-First Patient Portal**, and **Doctor & Clinic Operations Admin Dashboard**) built with **React 18**, **Vite**, **Tailwind CSS**, **Framer Motion**, **Lenis**, and **Supabase** (*Auth, RBAC, Realtime, PostgreSQL RPC*).

## Architecture Overview

```text
dr-herbal-Web/
├── landing/   # Public clinic landing page (Vite port 5175)
├── patient/   # Mobile-first patient portal — 12 pages (Vite port 5173)
├── admin/     # Doctor & clinic operations dashboard — 6 pages (Vite port 5174)
└── scripts/   # Utility scripts (demo data anonymization & article publishing)
```

All three frontend applications share a single Supabase backend and a unified *Botanical Clinical Intelligence* design token system.

## Core Applications & Features

### 1. Public Clinic Landing (`landing/`)
- Realtime **Doctor Online** status synced from `clinic_settings`
- Doctor profile, credentials (SIP), clinic address, consultation fee, and weekly practice schedules (`practice_schedules`)
- Interactive herbal product showcase with category filters (`products`, `product_categories`)
- Clinically reviewed herbal ingredient index (`herb_info`), educational articles (`disease_articles`), and FAQ (`bot_faqs`)
- Smooth scroll choreography powered by **Framer Motion** and **Lenis**

### 2. Mobile-First Patient Portal (`patient/`)
- **Home:** Realtime doctor availability, active order tracker, quick service access, symptom search, and latest health articles
- **Online Consultation:** Realtime chat room with doctor, photo upload, and **1-click prescription-to-cart** checkout
- **Offline Booking:** Automatic slot availability lookup (`available_slots`) and in-clinic appointment scheduling
- **Pharmacy, Cart & Checkout:** Category-filtered catalog, persistent per-account cart with guest auto-merge, delivery or clinic pickup (`create_order`)
- **Orders, Addresses & Profile:** Live order status tracking, shipping address manager, and account settings
- **Encyclopedia & Chatbot Assistant:** Reviewed herbal reference and automated FAQ/herb assistant

### 3. Doctor & Clinic Operations Dashboard (`admin/`)
- **Role-Based Admin Auth:** Supabase authentication enforcing `admin` role validation
- **Overview & Financial Reports:** Product & consultation revenue summary, gross margin, daily trends, top-selling products, today's queue, low-stock alerts, and **CSV export**
- **Realtime Consultation & Prescriptions:** Live patient chat with image sharing and structured herbal prescription builder (`create_prescription`)
- **Offline Booking Management:** Auto-numbered daily queue, appointment status confirmation, practice schedule & holiday configuration
- **Catalog, Inventory & Orders:** Full CRUD herbal catalog with `<canvas>` image cropping, COGS/margin tracking, stock monitoring, and live order queue
- **Clinic & Chatbot CMS:** Doctor profile, consultation/shipping fees, educational article publishing, and chatbot knowledge management

## Tech Stack

- **Frontend:** React 18, Vite 5, React Router v6, Tailwind CSS 3
- **Motion & UX:** Framer Motion, Lenis Smooth Scroll
- **Backend & Data:** Supabase (`@supabase/supabase-js` — Auth, RBAC, Realtime subscriptions, PostgreSQL RPC)

## Local Development

Each app runs independently with its own `.env` file (copied from `.env.example`):

```bash
# 1. Landing Page (http://localhost:5175)
cd landing && npm install && cp .env.example .env && npm run dev

# 2. Patient Portal (http://localhost:5173)
cd patient && npm install && cp .env.example .env && npm run dev

# 3. Admin Dashboard (http://localhost:5174)
cd admin && npm install && cp .env.example .env && npm run dev -- --port 5174
```

> **Security Note:** Never commit `.env` files or `service_role` keys. Use only the public `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in frontend apps.
