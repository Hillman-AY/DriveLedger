# ADLC-01: DriveLedger — Project Charter and Feasibility

> **Project name:** DriveLedger (old name: FINANCE APP)
> **Status:** Draft v0.2 · **Date:** 2026-12-01
> **ADLC phase:** 1 — Ideation and Feasibility
> **Related files:** [ADLC-02 Scope and Plan](ADLC-02-DriveLedger-Scope-Revision-and-Plan.md) · [ADLC-03 Architecture](ADLC-03-DriveLedger-Architecture-Plan.md)

> **Note:** The first draft of this file planned to read screenshots with AI. That idea was removed. This version matches the current scope. See ADLC-02 for the reasons.

---

## 1. Summary

DriveLedger is a **web app** to manage personal or household spending.

- The user uploads a **PDF bank statement** (or a CSV file). The app reads the transactions.
- The user can also add transactions **by hand**.
- The user can track **warranties** and get a reminder before they end.
- All data is kept in **the user's own Google Drive folder**. No company database holds it.
- The app works on a computer first. It will work on phones later as a PWA (installable web app).

## 2. Goals and non-goals

**Goals**
1. Manage spending in a web browser: add, edit, search, group by category, see reports.
2. Import PDF bank statements without AI and without sending data away.
3. Keep data in the user's own Google Drive.
4. Support manual backup and restore.
5. Track warranties and remind the user before they end.
6. Be ready for phones later (PWA).

**Non-goals (for now)**
- No direct bank connection.
- No screenshot reading.
- No live teamwork for many users.
- No native phone app in the first version.
- No investment or tax features.

## 3. Feasibility verdict

**The project is feasible.** The table shows each need.

| Need | Feasible? | Short reason |
|---|---|---|
| Web app on a computer | Yes | Normal single-page app |
| Phone use later | Yes | PWA uses the same code |
| Google Drive as storage | Yes, with limits | Use Drive API with the `drive.file` permission |
| Read PDF statements | Yes | Most bank PDFs have real text, so rules can read them |
| Warranty tracking | Yes | Simple data and date maths |
| Reminders | Yes, with limits | Google Calendar events; see ADLC-02 |
| Manual backup | Yes | Export to a ZIP file |
| "Data stays with the user" | Yes | No server holds user data |

## 4. Main ideas

1. **Local-first.** The app saves data in the browser first (IndexedDB). It copies data to Google Drive in the background. The app feels fast and works offline.
2. **No backend server.** The app is only static files. The hosting service never sees user data.
3. **Rules first, AI optional.** PDF reading uses rules and a balance check. AI is an optional extra.
4. **Check before saving money data.** Every import must pass a balance check and the user must confirm it.
5. **Encrypted local data.** Data in the browser is encrypted with the user's passphrase.

## 5. Risks

| # | Risk | Plan |
|---|---|---|
| R1 | PDF format changes and the reader breaks | Use bank profile files, version numbers, and sample tests |
| R2 | Two devices change the same data | Merge by record; keep delete markers |
| R3 | Browser deletes local data | Ask for persistent storage; keep Drive copy and manual backups |
| R4 | Wrong numbers are saved | Balance check plus user confirmation |
| R5 | Google sign-in limits | Use the smallest permission; keep test mode for personal use |
| R6 | User loses a receipt needed for a warranty claim | Offer to keep warranty receipts |

## 6. ADLC roadmap

| Phase | What happens | Output |
|---|---|---|
| 1. Ideation and Feasibility | This report | ADLC-01 |
| 2. Requirements | User stories, rules, acceptance tests | ADLC-02 (scope) |
| 3. Design | Architecture, data model, user flows | ADLC-03, 03a, 03b |
| 4. Build | Build in small milestones | Code and pull requests |
| 5. Evaluate | Test with synthetic statements (and real ones on the owner's computer only) | Test report |
| 6. Deploy | Publish to static hosting | Release |
| 7. Monitor and Improve | Fix errors and update bank profiles | Updates |

## 7. Short glossary

| Word | Meaning |
|---|---|
| PWA | A website that can be installed like an app |
| IndexedDB | A database inside the web browser |
| OAuth | The safe way to sign in with Google |
| Drive API | The way the app reads and writes Google Drive |
| Tombstone | A mark that says "this record was deleted" |
| MVVM | A way to split code into View, ViewModel and Model |

## 8. Decisions from the owner (2026-12-01)

1. **One person** uses the app. One Drive folder is one ledger.
2. **One currency per account.** Each account has its own currency. The first test accounts are NZD (ANZ, New Zealand) and HKD (Hang Seng Bank (Hong Kong)).
3. **Two test banks:** ANZ (New Zealand, NZD) and Hang Seng Bank (Hong Kong) (HKD).
4. Local data is **encrypted from version 1**.

## 9. Open questions

1. May we make **synthetic** test PDFs (fake data, same layout as each bank)? Real statements stay on your computer only. (Recommended: yes.)
