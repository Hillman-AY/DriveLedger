# STATUS

> Update this file at the end of every work session.

**Last updated:** 2026-12-01
**Current phase:** 3 — Design (finishing). Next: M0 sign-off, then M1.
**Code written:** none yet

## Milestones

| ID | Name | State |
|---|---|---|
| M0 | Requirements and design | In progress (samples received, synthetic test files made; see ADLC-05) |
| M1 | App skeleton (PWA, encrypted IndexedDB, unlock screen, MVVM layers, manual transactions) | Not started |
| M2 | Google sign-in and Drive sync | Not started |
| M3 | Backup, restore and reports | Not started |
| M4 | PDF and CSV import (ANZ and Hang Seng Bank (Hong Kong)), import log, duplicate check | Not started |
| M5 | Warranty feature (separate), receipt upload, reminders | Not started |
| M6 | Extras (more banks, optional AI, verification) | Not started |

## Done

- ADLC-01 to ADLC-04 written in Simple English
- Project README, AGENTS.md and CLAUDE.md added
- Owner answered the open questions (see decisions below)
- Owner shared one ANZ sample and one Hang Seng sample. They show **real spending**, so they are **not** in the repository. Layout findings are in ADLC-05 (no personal data).
- `.gitignore` blocks PDFs and private folders
- Synthetic test statements made (7 PDFs plus expected answers) with a generator in `tools/synthetic-statements/`. Checked with an independent parser.

## Decisions from the owner (2026-12-01)

| # | Decision |
|---|---|
| 1 | **One person.** One Drive folder is one ledger. |
| 2 | **One currency per account.** Test accounts: NZD (ANZ, New Zealand) and HKD (Hang Seng Bank (Hong Kong)). Transactions use the currency of their account. Totals are grouped by currency and never added together. |
| 3 | **Two test banks:** ANZ (New Zealand) and Hang Seng Bank (Hong Kong). Each gets its own bank profile. |
| 4 | **Duplicate rule:** every upload is written to an import log with the file name, the first transaction and the last transaction. If the first and last transaction match an earlier import (or the file hash matches), the file is marked **duplicate** and nothing is saved. |
| 5 | **Local data is encrypted from version 1** (passphrase, Web Crypto, AES-GCM). |
| 6 | Dexie, Zustand and Recharts are accepted. |
| 7 | **Warranty is a separate feature** from statement import. The user uploads a receipt (PDF or image) and marks it as a warranty receipt. The app saves it in the Drive folder `warranty-receipts/`, named by date and product, and records it in a warranty table. When the warranty ends, the app asks if the file should be removed. If yes, it is removed from Google Drive. |

Assumed (not yet confirmed): sync conflicts use last-write-wins, with no conflict screen in version 1. This is low risk with one person.

## Next steps

1. Owner confirms whether the banks give PDF only or CSV too.
2. Finish the two bank profiles (drafts are in ADLC-05). They will be tested with the synthetic PDFs in M4.
3. Start M1: create the Vite project, lint, tests and the folder layout from AGENTS.md. Build the encrypted database and unlock screen first.
4. Add the GitHub Actions workflow from ADLC-04.

## Open questions

1. Do the banks give PDF only, or CSV too? (The answer "No, only CSV" was not clear. We assume PDF.)
2. Should the Drive copy also be encrypted? (Default now: no. See ADLC-03 section 6.1.)
3. Is Google Calendar plus an `.ics` file OK for reminders?

## Known risks to watch

- Bank PDF layouts change over time.
- Hong Kong statements may contain Chinese text. The bank profile may need keywords in both languages. Check this with the real sample.
- Google Calendar permission is "sensitive". In Testing mode, tokens may expire after about 7 days. Check Google's latest rules.
- Background sync is not reliable when the app is closed (no server to renew tokens, and iOS has no Background Sync).
- Sync runs only while the app is unlocked, because the app needs the key.
- If the passphrase is lost, local data cannot be read. The user can reload from Drive, but changes that were not synced are lost.
- GitHub Pages cannot set HTTP headers. The Content Security Policy has to use a `<meta>` tag, which is weaker.

## Decision log (short)

| Date | Decision |
|---|---|
| 2026-12-01 | Drop screenshot reading. Support PDF and CSV only. |
| 2026-12-01 | Local-first: IndexedDB is the main database. Drive is the synced copy. |
| 2026-12-01 | Use MVVM with layers. |
| 2026-12-01 | Use React + Vite (not Next.js). Host on GitHub Pages. |
| 2026-12-01 | AI is optional and off by default. |
| 2026-12-01 | One person; one currency per account; ANZ and Hang Seng Bank (Hong Kong) as test banks. |
| 2026-12-01 | Encrypt local data from version 1. |
| 2026-12-01 | Duplicate check uses first and last record, file hash, then each row. |
| 2026-12-01 | Warranty is a separate feature with its own Drive folder. |
| 2026-12-01 | Use synthetic (fake) PDFs for tests. No other account types for now. |
