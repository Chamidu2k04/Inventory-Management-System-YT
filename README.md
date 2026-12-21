# Inventory Management System

A minimalist, single-admin **Inventory Management System** built with Next.js (App Router), TypeScript, Tailwind CSS, and MongoDB.

> **Status:** 🚧 Project initialized — features are not built yet. See the [Roadmap](#8-roadmap).

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Planned Folder Structure](#3-planned-folder-structure)
4. [Prerequisites](#4-prerequisites)
5. [Local Setup Instructions](#5-local-setup-instructions)
6. [Environment Variables](#6-environment-variables)
7. [Git & GitHub Workflow](#7-git--github-workflow)
8. [Roadmap](#8-roadmap)

---

## 1. Project Overview

This app is designed for a **single administrator** who needs a fast, clean tool to manage stock. Planned features:

- **Inventory CRUD** — create, view, update, and delete products.
- **Supplier CRUD** — manage supplier contact details and link them to products.
- **Quick stock adjustments with logs** — increase/decrease stock in one click, with every change recorded in an audit log.
- **Search & filter** — quickly find products by name, SKU, supplier, or stock level.
- **PDF quotation generation** — build a quotation from inventory items and download it as a PDF.

## 2. Tech Stack

| Layer            | Technology                                                    |
| ---------------- | ------------------------------------------------------------- |
| Framework        | [Next.js](https://nextjs.org/) 16 (App Router)                |
| Language         | [TypeScript](https://www.typescriptlang.org/)                 |
| Styling          | [Tailwind CSS](https://tailwindcss.com/) v4                   |
| Database         | [MongoDB](https://www.mongodb.com/) via [Mongoose](https://mongoosejs.com/) |
| Auth (sessions)  | [`jose`](https://github.com/panva/jose) — signed JWT cookies  |
| Validation       | [`zod`](https://zod.dev/)                                     |
| PDF generation   | [`jspdf`](https://github.com/parallax/jsPDF) + `jspdf-autotable` |
| Icons            | [`lucide-react`](https://lucide.dev/)                         |
| Linting          | ESLint (`eslint-config-next`)                                 |

## 3. Planned Folder Structure

```
.
├── public/                     # Static assets
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   └── login/          # Login page
│   │   ├── (dashboard)/        # Protected admin pages
│   │   ├── api/
│   │   │   ├── auth/           # Login / logout endpoints
│   │   │   ├── inventory/      # Product CRUD + stock adjustments
│   │   │   ├── suppliers/      # Supplier CRUD
│   │   │   ├── quotations/     # Quotation data for PDFs
│   │   │   └── logs/           # Stock adjustment logs
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/                 # Reusable UI primitives (buttons, inputs, ...)
│   │   └── layout/             # Sidebar, header, page shells
│   ├── lib/                    # DB connection, auth helpers, utilities
│   ├── models/                 # Mongoose models
│   └── types/                  # Shared TypeScript types
├── .env.example                # Environment variable template
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

> Empty folders contain a `.gitkeep` file so Git tracks them. You can delete it once real files are added.

## 4. Prerequisites

Make sure you have the following installed:

- **Node.js v20 or newer** — check with `node -v`
- **npm** (bundled with Node.js) — check with `npm -v`
- **Git** — check with `git --version`
- **A MongoDB database**, either:
  - a local MongoDB server ([install guide](https://www.mongodb.com/docs/manual/installation/)), or
  - a free cloud cluster on [MongoDB Atlas](https://www.mongodb.com/atlas)

## 5. Local Setup Instructions

**1. Clone the repository** (skip if you already have it locally)

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

**2. Install dependencies**

```bash
npm install
```

**3. Create your local environment file**

```bash
# macOS / Linux / Git Bash
cp .env.example .env.local

# Windows PowerShell
Copy-Item .env.example .env.local
```

**4. Fill in your credentials**

Open `.env.local` and set a value for each variable (see the [table below](#6-environment-variables)).

**5. Start the development server**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

**Other useful scripts**

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Start the dev server with hot reload |
| `npm run lint`  | Run ESLint                           |
| `npm run build` | Create a production build            |
| `npm run start` | Run the production build             |

## 6. Environment Variables

| Variable         | Required | Description                                                                 | Example                                       |
| ---------------- | :------: | --------------------------------------------------------------------------- | --------------------------------------------- |
| `MONGODB_URI`    | ✅       | MongoDB connection string (local or Atlas).                                 | `mongodb://127.0.0.1:27017/inventory`         |
| `ADMIN_USERNAME` | ✅       | Username of the single admin account.                                       | `admin`                                       |
| `ADMIN_PASSWORD` | ✅       | Password of the admin account. Use a strong, unique password.               | `a-very-strong-password`                      |
| `JWT_SECRET`     | ✅       | Secret key used to sign session cookies. Use at least 32 random characters. | `3f9c...` (64 hex characters)                 |

**Generate a secure `JWT_SECRET`:**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

or, if you have OpenSSL:

```bash
openssl rand -hex 32
```

> ⚠️ **Never commit `.env.local`.** It is already listed in `.gitignore`. Only `.env.example` (with empty values) is committed.

## 7. Git & GitHub Workflow

**1. Initialize Git** (skip if the folder already has a `.git` directory)

```bash
git init
git branch -M main
```

**2. Create an empty repository on GitHub**

Go to [github.com/new](https://github.com/new), name your repository, and **do not** add a README, `.gitignore`, or license (they already exist locally).

**3. Connect the remote**

```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git remote -v   # verify
```

**4. Make sure secrets are NOT staged**

```bash
git status
git check-ignore -v .env.local   # should print the .gitignore rule that ignores it
```

`.env.local`, `node_modules/`, and `.next/` must **not** appear in the list of files to be committed.

**5. Commit and push**

```bash
git add .
git status                       # double-check one more time
git commit -m "chore: initialize Next.js project scaffolding"
git push -u origin main
```

> 💡 If you ever accidentally commit a secret, remove it with `git rm --cached .env.local`, commit, and **rotate the leaked credentials** immediately.

## 8. Roadmap

- [x] **Phase 0 — Project setup:** Next.js, TypeScript, Tailwind, ESLint, dependencies, folder scaffolding
- [ ] **Phase 1 — Auth:** single-admin login with `jose` JWT session cookies and route protection
- [ ] **Phase 2 — Models:** Mongoose connection + Product, Supplier, StockLog, and Quotation models
- [ ] **Phase 3 — Suppliers:** supplier CRUD (API + UI)
- [ ] **Phase 4 — Inventory & Stock Logs:** product CRUD, quick stock adjustments, audit logs, search & filter
- [ ] **Phase 5 — Dashboard:** overview stats, low-stock alerts, recent activity
- [ ] **Phase 6 — PDF Quotations:** build quotations and export to PDF with `jspdf` + `jspdf-autotable`
