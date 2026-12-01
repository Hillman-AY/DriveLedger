# DriveLedger

DriveLedger is a **web app** to manage personal or household spending.

Your data stays in **your own Google Drive folder**. No company database holds it, and there is no backend server.

> **Project status: planning (ADLC phases 1–3).** The design documents are ready. The app code is not written yet. See [Roadmap](#roadmap).

---

## What it will do

- **Track spending.** Add, edit, search and group transactions by category. See monthly and category reports.
- **Import bank statements.** Upload a PDF (or CSV) statement. The app reads it in your browser. No AI is needed. ANZ (New Zealand) and Hang Seng Bank (Hong Kong) are the first supported banks. Duplicate files are blocked.
- **Many currencies.** Each account has its own currency (for example NZD and HKD). Totals are never mixed across currencies.
- **Check the numbers.** Every import must pass a balance check before it is saved: `opening balance + money in − money out = closing balance`.
- **Track warranties.** Enter a product, purchase date and warranty length. Upload the receipt (PDF or image) to a Drive folder. Get a reminder before it ends, then choose if the receipt file is removed.
- **Work offline.** Data is saved in the browser first (IndexedDB) and synced to Google Drive in the background.
- **Encrypt local data.** Data in your browser is encrypted with your passphrase.
- **Back up by hand.** Export everything to a ZIP file and restore it later.
- **Install like an app.** It is a PWA (Progressive Web App), so it can be installed on a computer and later on a phone.

## Privacy

- Your data lives in your browser (encrypted with your passphrase) and in **your own** Google Drive folder.
- The app asks only for the `drive.file` permission (and Google Calendar only if you want reminders).
- PDF statements are read **inside your browser**. The file is not uploaded anywhere. The app saves only a file hash to stop duplicate imports.
- AI is **off by default**. It is an optional fallback for scanned PDFs, and you must turn it on.

## How it is built

| Area | Choice |
|---|---|
| UI | React + TypeScript + Vite |
| Code design | MVVM with layers (View → ViewModel → Domain → Data) |
| Local database | IndexedDB (Dexie) |
| Storage and sync | Google Drive API (`drive.file`) |
| PDF reading | `pdf.js` (in the browser) |
| Checks | `zod` for data, Vitest and Playwright for tests |
| Hosting | GitHub Pages (static files) |

**Key rule:** the Domain layer does not import React, Dexie, pdf.js or any Google library. This keeps business rules easy to test.

## Documents

All design documents are in the [`ADLC/`](ADLC) folder. We use the Agent Development Lifecycle (ADLC).

| File | What it covers |
|---|---|
| [ADLC-01 Project Charter](ADLC/ADLC-01-DriveLedger-Project-Charter.md) | Goals, feasibility, risks |
| [ADLC-02 Scope and Plan](ADLC/ADLC-02-DriveLedger-Scope-Revision-and-Plan.md) | Scope changes, milestones M0–M6 |
| [ADLC-03 Architecture](ADLC/ADLC-03-DriveLedger-Architecture-Plan.md) | MVVM design, sync, import, security, decisions |
| [ADLC-03a ER Diagram](ADLC/ADLC-03a-ER-Diagram.md) | Data model and data dictionary |
| [ADLC-03b User Diagrams](ADLC/ADLC-03b-User-Diagrams.md) | Use cases, user flows, screens |
| [ADLC-04 Deployment Runbook](ADLC/ADLC-04-Deployment-Runbook.md) | How to build, publish and hand over the project |
| [ADLC-05 Bank Statement Findings](ADLC/ADLC-05-Bank-Statement-Findings.md) | How ANZ and Hang Seng statements are laid out |
| [ADLC Index](ADLC/README.md) and [STATUS](ADLC/STATUS.md) | Reading order and current progress |

The diagrams use Mermaid. GitHub shows them automatically.

**For AI agents and new developers:** start with [`AGENTS.md`](AGENTS.md), then read [`ADLC/STATUS.md`](ADLC/STATUS.md).

## Roadmap

| Milestone | Work |
|---|---|
| M0 | Requirements and design (in progress) |
| M1 | App skeleton: PWA, IndexedDB, MVVM layers, manual transactions |
| M2 | Google sign-in and Drive sync |
| M3 | Backup, restore and reports |
| M4 | PDF and CSV statement import |
| M5 | Warranty tracking and reminders |
| M6 | Extras: more banks, optional AI, Google verification |

## Getting started

There is no code to run yet. When M1 starts, this section will show how to install and run the app (planned: `npm install`, `npm run dev`, `npm test`, `npm run build`).

## Contributing

This is a personal project in an early stage. Please read the documents in `ADLC/` before you suggest changes. Big decisions are recorded in ADLC-03 section 15.

## License

Not chosen yet.
