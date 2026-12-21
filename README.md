# Inventory Management System

A minimalist, modern, single-admin **Inventory Management System** built with **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS v4**, and **MongoDB (Mongoose)**.

---

## Features

- **Single-Admin Authentication** — Credential check against `.env.local` using timing-safe SHA-256 comparison, signed `jose` JWT stored in an `HttpOnly`, `SameSite=Lax`, `Secure` (in production) cookie, protected by Next.js `src/proxy.ts` and server-side API route wrappers.
- **Dashboard (`/`)** — 4 KPI cards (Total Products, Inventory Cost/Retail Value, Low Stock Alerts, Total Suppliers), one-click `+1` / `+5` restock on low-stock items, and the 5 most recent stock movements.
- **Inventory Management (`/inventory`)** — Full CRUD via slide-over drawers, debounced real-time search (Name, SKU, Category), dropdown filters (Category, Supplier, Stock Status), inline `-` / `qty` / `+` one-click stock buttons, and custom adjustment modal with reason & note.
- **Supplier Management (`/suppliers`)** — Full CRUD, instant search by supplier name/contact/phone, and live count of linked inventory items.
- **PDF Quotation Generator (`/quotations` & `/quotations/new`)** — Pick products from live MongoDB inventory, edit quantities/unit prices, auto-calculate subtotal/discount/tax/grand total, save with auto-generated `QT-YYYY-XXXX` numbers, and download crisp A4 PDFs via `jspdf` + `jspdf-autotable`.
- **Stock Logs (`/logs`)** — Paginated, read-only audit trail searchable by item name and filterable by reason (`restock`, `sale`, `damaged`, `adjustment`, `return`).

---

## Tech Stack

| Layer           | Technology                                         |
| --------------- | -------------------------------------------------- |
| Framework       | Next.js 16.5 (App Router, Turbopack)               |
| Language        | TypeScript 5                                       |
| Styling         | Tailwind CSS v4 + `lucide-react` icons             |
| Database        | MongoDB + Mongoose 9 (cached global connection)    |
| Auth            | `jose` (HS256 JWT cookies) + Node `timingSafeEqual`|
| Validation      | `zod` (shared client & server schemas)             |
| PDF Export      | `jspdf` + `jspdf-autotable`                        |

---

## Project Structure

```text
.
├── src/
│   ├── app/
│   │   ├── (auth)/login/              # Login page & form
│   │   ├── (dashboard)/               # Authenticated AppShell layout
│   │   │   ├── page.tsx               # Dashboard (KPIs, low stock, recent logs)
│   │   │   ├── inventory/             # Inventory CRUD, filters & quick stock
│   │   │   ├── suppliers/             # Supplier CRUD & linked item counts
│   │   │   ├── quotations/            # Saved quotes list + /new builder
│   │   │   └── logs/                  # Stock movement audit trail
│   │   └── api/
│   │       ├── auth/{login,logout,me} # Session endpoints
│   │       ├── dashboard/             # Aggregated KPI endpoint
│   │       ├── inventory/             # CRUD, categories & /[id]/adjust
│   │       ├── suppliers/             # Supplier CRUD
│   │       ├── quotations/            # Quote list, create, status & delete
│   │       └── logs/                  # Paginated stock logs
│   ├── components/
│   │   ├── layout/                    # AppShell, collapsible Sidebar, Header (Ctrl+K)
│   │   └── ui/                        # Button, Input, Badge, Card, Drawer/Modal, Table, Toast
│   ├── lib/
│   │   ├── mongodb.ts                 # Global cached Mongoose connection
│   │   ├── session.ts & auth.ts       # JWT cookie & timing-safe credential helpers
│   │   ├── api.ts                     # withAuth wrapper & JSON response helpers
│   │   ├── validations.ts             # Zod schemas
│   │   ├── pdf.ts                     # A4 PDF quotation generator
│   │   ├── constants.ts               # Business header info (printed on PDFs)
│   │   └── seed.ts                    # Optional sample data seeder
│   ├── models/                        # Supplier, InventoryItem, StockLog, Quotation
│   ├── types/                         # Shared TypeScript interfaces
│   └── proxy.ts                       # Next.js 16 route & API protection
├── .env.example                       # Environment template (safe to commit)
├── package.json
└── tsconfig.json
```

---

## Local Setup Instructions

### 1. Prerequisites
- **Node.js v20+** (`node -v`)
- **MongoDB** — either a local MongoDB instance (`mongodb://127.0.0.1:27017/inventory`) or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster.

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure `.env.local`

Copy the template to `.env.local`:

```bash
# macOS / Linux / Git Bash
cp .env.example .env.local

# Windows PowerShell
Copy-Item .env.example .env.local
```

Generate a random 64-character `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Fill in `.env.local`:

| Variable         | Description                                                  | Example                                   |
| ---------------- | ------------------------------------------------------------ | ----------------------------------------- |
| `MONGODB_URI`    | Local MongoDB or MongoDB Atlas connection string             | `mongodb://127.0.0.1:27017/inventory`     |
| `ADMIN_USERNAME` | Single admin username                                        | `admin`                                   |
| `ADMIN_PASSWORD` | Single admin password                                        | `change-me-strong-password`               |
| `JWT_SECRET`     | Secret key for signing JWT cookies (at least 32 characters)  | Output from the `crypto.randomBytes` cmd  |

### 4. (Optional) Seed Sample Data

Populate sample suppliers, products, stock logs, and a quotation:

```bash
npm run seed
# Or wipe and re-seed:
npm run seed -- --reset
```

*(Even without seeding, every screen renders clean empty states with "Add Your First Item" actions.)*

### 5. Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD`.

### Customizing Your PDF Business Header
Edit `BUSINESS` and `CURRENCY` in [`src/lib/constants.ts`](./src/lib/constants.ts) to customize the company name, address, phone, email, and currency printed on exported quotation PDFs.

---

## Pushing Safely to GitHub

`.gitignore` is configured to ignore `.env`, `.env.local`, `.env.*.local`, `node_modules`, `.next`, and `out` while keeping `.env.example`.

```bash
# 1. Verify .env.local is ignored and NOT staged
git status
git check-ignore -v .env.local

# 2. Stage, commit, and push
git add .
git commit -m "feat: build minimalist inventory management system prototype"
git push -u origin main
```
