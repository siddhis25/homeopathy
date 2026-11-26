# HomeoGuide

Clinical decision support for homeopathy clinics, built for doctors, clinic assistants and administrators who need fast, reliable workflows during live consultations.

- **Guided consultations.** A three-panel workspace: patient context, an eight-step case-taking wizard, and live decision support (suggested conditions with red-flag referral prompts, ranked remedies, potency guidance, references and a knowledge graph).
- **Patient management.** Searchable records, advanced filters, timeline, visit and prescription history, offline attachments and follow-up scheduling.
- **Prescriptions.** A builder with a live A4 preview, print and save-as-PDF.
- **Knowledge.** A Notion-style knowledge base plus Medicines (materia medica), Symptoms (repertory rubrics with grades) and Diseases.
- **Insight.** A dashboard, analytics and exportable reports.
- **Offline-first.** Every change is saved on the device and synced when a connection is available. The app shell loads with no network.

> Decision support only. Suggestions are a starting point. Always confirm against the full materia medica and your clinical judgement.

## Repository layout

```
frontend/   React 18 + TypeScript (strict) + Vite + Tailwind, shadcn/ui-style components on Radix
backend/    FastAPI sync server (SQLite)
```

### Frontend structure

```
src/
  app/            app root, router (code-split routes), theme, shortcuts, UI state
  components/
    ui/           design system: button, input, select, combobox, data grid, dialog, drawer, toast…
    layout/       sidebar, header, command palette, shortcuts dialog
    sync/         offline indicator, sync indicator, sync overlay
    charts/       lazily loaded Recharts primitives (validated colour palette)
  domain/         types, repertorization engine, analytics selectors
  data/           reference materia medica, rubrics, conditions, knowledge, demo clinic
  store/          IndexedDB-backed store with an outbox of pending changes
  sync/           push/pull sync engine
  features/       dashboard, patients, consultation, prescriptions, knowledge, catalog,
                  reports, analytics, settings, auth
```

## Getting started

### Frontend

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build
```

Set `VITE_API_URL` (see `.env.example`) to point at the sync server. Without a server, choose **Continue with offline workspace** on the sign-in screen. Everything works and is kept on that device.

### Backend (sync server)

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
DOCTOR_PASSWORD='choose-a-strong-password' uvicorn main:app --reload --port 8000
pytest -q
```

| Variable | Default | Purpose |
|---|---|---|
| `DOCTOR_PASSWORD` | *(unset: login disabled)* | Password for the doctor account |
| `DOCTOR_EMAIL` | `doctor@homeoguide.app` | Sign-in email |
| `DOCTOR_NAME`, `DOCTOR_QUALIFICATION`, `DOCTOR_REGISTRATION` | | Shown on prescriptions |
| `CLINIC_NAME`, `CLINIC_ADDRESS`, `CLINIC_PHONE` | | Prescription letterhead |
| `ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:4173` | CORS origins (comma separated) |
| `HOMEOGUIDE_DB` | `backend/homeoguide.db` | SQLite file |
| `HOMEOGUIDE_TOKEN_TTL_HOURS` | `720` | Session lifetime |

## How offline sync works

1. Every create/edit/delete is written to IndexedDB immediately and added to an **outbox** (one entry per record).
2. The sync engine pushes the outbox in batches (`POST /api/sync/push`) shortly after edits, on reconnect, on an interval and on **Sync now**.
3. It then pulls changes since its cursor (`GET /api/sync/pull`), merging with **last-write-wins** on `updatedAt`. A record that still has a local pending change is never overwritten.
4. The header shows online/offline, the pending count, last synced time and a manual sync button with a progress overlay.

## Design system

- **Colour.** Emerald `#16A34A` primary (solid buttons use `#15803D` so white labels meet WCAG AA), Medical Blue `#2563EB`, slate neutrals. The tokens live in `src/styles/globals.css`, with a separately tuned dark theme.
- **Charts.** The categorical palette is validated for colour-vision deficiency and contrast in both themes. Every chart has a screen-reader table.
- **Typography and layout.** Inter (self-hosted for offline use), an 8px spacing grid, 12–16px radii and subtle layered shadows.
- **Motion.** Framer Motion for page transitions, sidebar collapse, dialogs, toasts and micro-interactions. It respects `prefers-reduced-motion`.
- **Accessibility.** All screens pass axe-core WCAG 2 A/AA checks in light and dark themes. Other features: keyboard-navigable tree and data grids, a skip link, ARIA labelling and visible focus rings.

## Keyboard shortcuts

| Keys | Action |
|---|---|
| `Ctrl/⌘ K` or `/` | Command palette and global search |
| `Ctrl/⌘ B` | Collapse sidebar |
| `G` then `D/P/C/K/S/I/M/R/E/A` | Go to a section |
| `N` then `C` / `N` then `P` | New consultation / new patient |
| `Alt ←/→` | Previous/next consultation step |
| `?` | Show all shortcuts |
