# Multi-Tenant Commerce Suite

A full-stack multi-tenant e-commerce project built as part of my software engineering portfolio. It brings together a FastAPI backend, five React web applications, a Flutter mobile app, and a Telegram Mini App + bot worker, with ABA Pay (KHQR) checkout and POS invoicing built in.

![Python](https://img.shields.io/badge/Backend-FastAPI%20%7C%20SQLAlchemy-009688?style=flat-square&logo=fastapi)
![React](https://img.shields.io/badge/Frontend-React%2018%20%7C%20Tailwind%20CSS-61DAFB?style=flat-square&logo=react)
![Flutter](https://img.shields.io/badge/Mobile-Flutter%20%7C%20Dart-02569B?style=flat-square&logo=flutter)
![Telegram](https://img.shields.io/badge/Integration-Telegram%20Mini%20App%20%26%20Bot-26A5E4?style=flat-square&logo=telegram)
![Database](https://img.shields.io/badge/Database-SQLite%20%2F%20PostgreSQL-336791?style=flat-square&logo=postgresql)

---

## About the Project

This project explores how a complete SaaS e-commerce system works from end to end. Each merchant gets their own storefront URL (`/:username`), custom branding (logo, banner, slideshow, and theme colors), product and order management, an in-store POS screen, bilingual Khmer/English PDF invoices, local KHQR payments, and Telegram alerts, all running off one shared REST API.

What I focused on learning and building here:

- Designing multi-tenant database models (`Shop`, `User`, `Category`, `Product`, `Order`, `Customer`, `ActivityLog`) where multiple stores share one backend safely.
- Connecting different types of clients (web storefronts, admin/merchant dashboards, mobile app, and an in-Telegram WebApp) to a single FastAPI service.
- Handling local KHQR payment flows with ABA Pay, verification endpoints, and webhook/polling updates.
- Implementing practical backend safeguards like bcrypt password hashing, JWT role-based access (`admin`, `shop_owner`, `staff`, `reseller`), rate limiting with slowapi, login lockouts, and ZIP/Excel/JSON backup & restore.

### Customizations Added in This Repository

- Redesigned `Frontend_User` into CommerceHub with a slate/emerald theme, a Quick Order Status Tracker in the hero, a cross-store Marketplace Products feed (`#marketplace`) with search and price sorting, and an Active Shops directory (`#directory`).
- Added cross-store product search (`GET /api/products/marketplace`), non-PII public order tracking (`GET /api/orders/public/status`), public storefront directory (`GET /api/shops/directory`), and live platform metrics (`GET /api/platform/stats`) in `Backend_API`.
- Added `ENABLE_DOCS=true` in `Backend_API/.env.example` and `config.py` so Swagger docs (`/docs`) are available locally and toggleable for production.
- Fixed a broken CSS hover block in `Frontend_User/src/index.css` and replaced the expired hardcoded promo timer with a rolling end-of-month countdown.
- Added a unified `start_dev.py` launcher (`python start_dev.py` or `python start_dev.py --all`) and automated backend unit tests in `Backend_API/tests/test_platform_api.py`.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        FU["Frontend_User<br/>Customer Storefront & Shop Signup (:3000)"]
        FA["Frontend_Admin<br/>Platform Admin Console (:3001)"]
        FD["Frontend_Dashboard_User<br/>Merchant Dashboard & POS (:3002)"]
        FR["Frontend_Reseller<br/>Reseller & Commission Portal"]
        FT["Frontend_Telegram_Mini_APP<br/>In-Telegram WebApp Storefront"]
        FM["Frontend_Mobile_APP<br/>Flutter Cross-Platform App"]
    end

    subgraph Automation["Background Worker"]
        BW["Backend_Telegram_Mini_App<br/>24/7 Bot Polling Worker (httpx)"]
    end

    API["Backend_API<br/>FastAPI + SQLAlchemy + Uvicorn (:8000)"]
    DB[("SQLite (Dev) / PostgreSQL (Prod)")]
    STORAGE[("Local Uploads, QR Codes & Backups")]
    PAY["ABA Pay / KHQR Gateway"]
    TG["Telegram Bot API"]

    FU & FA & FD & FR & FT & FM --> API
    BW <--> API
    API --> DB
    API --> STORAGE
    API <--> PAY
    API <--> TG
```

---

## Project Modules

| Module | Stack | Role |
|---|---|---|
| `Backend_API` | Python, FastAPI, SQLAlchemy, ReportLab, SlowAPI | Core REST API, auth and RBAC, multi-tenant logic, ABA KHQR payments, PDF invoices, ZIP/Excel backups |
| `Frontend_User` | React 18, Tailwind CSS, React Router, Axios | Public multi-shop storefront (`/:username`), cart, checkout, and shop registration |
| `Frontend_Admin` | React 18, Tailwind CSS, Chart.js | Platform admin console for managing shops, plans, and analytics |
| `Frontend_Dashboard_User` | React 18, Tailwind CSS, Chart.js | Shop owner dashboard for catalog, orders, POS, staff accounts, and backups |
| `Frontend_Reseller` | React 18, Tailwind CSS, Chart.js | Reseller portal for referral codes, promo discounts, and commissions |
| `Frontend_Telegram_Mini_APP` | React 18 | Storefront running directly inside Telegram (`?shop=<username>`) |
| `Frontend_Mobile_APP` | Flutter (Dart), Provider, HTTP | Cross-platform mobile app for browsing shops, cart, and checkout |
| `Backend_Telegram_Mini_App` | Python, `httpx` | Background polling worker that handles `/start` commands and links shop bots to the Mini App |

---

## Main Features

- Multi-tenant storefronts with custom `/:username` routes, theme colors, banners, nested categories, and product variations.
- Role-based access control using JWT for admin, shop owner, staff, and reseller accounts, along with failed-login lockouts.
- ABA Pay (KHQR) integration with local QR code generation (`qrcode` and `Pillow`), sandbox/live modes, and payment verification.
- In-store POS screen and bilingual Khmer/English PDF invoice generation using `reportlab` (with optional headless Edge/Chromium support).
- Store backup and restore supporting JSON, Excel (`openpyxl`), and ZIP archives that package product images.
- Telegram integration for order/payment/low-stock alerts, an embedded Mini App storefront, and a standalone `bot_worker.py` polling service.

---

## Tech Stack

- Backend: Python 3.10+, FastAPI (0.115.6), SQLAlchemy (2.0.36), Pydantic v2, Uvicorn, Gunicorn
- Security: bcrypt, python-jose (JWT), slowapi rate limiting, configurable CORS
- Web Frontends: React 18, Tailwind CSS 3, React Router v6, Axios, Chart.js, React Hot Toast
- Mobile: Flutter (Dart >=3.0.0), provider, http, shared_preferences, url_launcher, intl
- Files & Reports: reportlab, qrcode, Pillow, openpyxl

---

## Running Locally

All defaults are set up for local development and demo data only. Keep `.env` files, local databases, and secrets out of version control.

### 1. Backend API (port 8000)

```bash
cd Backend_API
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # macOS / Linux: cp .env.example .env
uvicorn main:app --reload --port 8000
```

Once running, open `http://localhost:8000/docs` to explore the Swagger API documentation.

### 2. Web Frontends

You can run any of the React apps independently:

```bash
# Customer Storefront (port 3000)
cd Frontend_User
npm install
npm start

# Platform Admin Panel (port 3001)
cd Frontend_Admin
npm install
npm start

# Shop Owner Dashboard (port 3002)
cd Frontend_Dashboard_User
npm install
npm start
```

Setup notes for `Frontend_Reseller`, `Frontend_Telegram_Mini_APP`, and `Backend_Telegram_Mini_App` are inside each folder's own README and `.env.example`. If you run `Frontend_Dashboard_User` and `Frontend_Reseller` at the same time, pass a separate port such as `PORT=3005` for `Frontend_Reseller`.

### 3. Flutter Mobile App

```bash
cd Frontend_Mobile_APP
flutter pub get
flutter run
```

---

## Security Checklist Before Production

- Generate a new `MINISHOP_SECRET_KEY` (`python -c "import secrets; print(secrets.token_hex(32))"`).
- Update the default seeded admin and demo passwords.
- Switch `DATABASE_URL` from SQLite to PostgreSQL and lock down `CORS_ORIGINS` to your actual domains.

---

## Attribution

Based on [MiniShopCambodia-FullStackWeb](https://github.com/ThyMuoyhak/MiniShopCambodia-FullStackWeb) by Thy Muoyhak (HakSimpleDev), modified for personal learning and portfolio showcase.
