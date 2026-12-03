# Expensy — Smart Expense Tracker & Financial Manager

Expensy is a privacy-first personal finance application built with **Next.js 14**, **React 18**, **Firebase**, and **Capacitor** (Android & iOS).

- **Live Web App (Vercel):** https://expensy-drab-pi.vercel.app
- **Android APK (v1.2.9):** https://github.com/Amit0730/expensy/releases/tag/v1.2.9

## Project Structure

- `frontend/` — Next.js App Router web app & Capacitor mobile project (Vercel Root Directory)
- `firestore.rules` — Firestore security rules
- `APP_NOTES.md` & `EXPENSY_ENGINEERING_RULES.md` — Architecture reference and engineering rules

## Local Development

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

For local production static serving (`out/` + `/api/payment/*`):

```bash
cd frontend
npm run build
node serve_apk.js
```
