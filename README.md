# Nagarik Sathi (नागरिक साथी) — Nepali Civic & E-Governance PWA

A hackathon-ready, bilingual (**English ↔ नेपाली**), offline-first Progressive Web App built with **React**, **Vite**, **Tailwind CSS**, **@xyflow/react (React Flow)**, **lucide-react**, and **vite-plugin-pwa**.

## Core Features

1. **Interactive Service Flowcharts (`@xyflow/react`)**
   - 3 Nepali government workflows: **e-Passport Renewal**, **Citizenship Certificate (Nagarikta)**, and **Driving License (DoTM)**.
   - Zoomable, pannable node-and-edge flowcharts with clickable step cards.
   - Slide-over / bottom-sheet detail drawer with step description, interactive required-document checklist (persisted to `localStorage`), fee in NPR, office/counter, estimated time, and citizen pro tips.
2. **Full Bilingual Toggle (`EN` ↔ `नेपाली`)**
   - Switches navbar, tabs, flowchart nodes/edges, checklists, error explanations, and budget breakdowns instantly with clean Devanagari typography (`Noto Sans Devanagari`).
   - Persists language selection in `localStorage`.
3. **Offline-First PWA (`vite-plugin-pwa`)**
   - Installable manifest, PNG app icons (`192x192`, `512x512`, `180x180`), and Workbox service worker.
   - Automatically caches workflows, error codes, ward budgets, and user checklist state in `localStorage`.
   - Detects `navigator.onLine` and displays an **"Offline Mode (using saved data)"** badge when disconnected.
4. **Teammate-Ready API Layer (`src/services/api.js`)**
   - Reads `VITE_API_BASE_URL` from `.env` and automatically falls back to mock JSON files in `src/data/` when unset or offline.
   - Ready for backend endpoints:
     - `GET /api/services`
     - `GET /api/errors`
     - `GET /api/budget`
     - `POST /api/rag/errors` (`{ query, lang }`)
     - `POST /api/rag/budget` (`{ query, lang, filters }`)

## Quick Start

```bash
npm install
npm run dev
```

To build for production (generates PWA service worker + manifest in `dist/`):

```bash
npm run build
npm run preview
```
