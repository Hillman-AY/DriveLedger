# STATUS

> Update this file at the end of every work session.

**Last updated:** 2026-12-01
**Current phase:** 3 — Design (finishing). Next: M0 sign-off, then M1.
**Code written:** none yet

## Milestones

| ID | Name | State |
|---|---|---|
| M0 | Requirements and design | In progress |
| M1 | App skeleton (PWA, IndexedDB, MVVM layers, manual transactions) | Not started |
| M2 | Google sign-in and Drive sync | Not started |
| M3 | Backup, restore and reports | Not started |
| M4 | PDF and CSV import | Not started |
| M5 | Warranty and reminders | Not started |
| M6 | Extras (more banks, optional AI, verification) | Not started |

## Done

- ADLC-01 to ADLC-03b written in Simple English
- Project README, AGENTS.md and CLAUDE.md added
- Decided: React + TypeScript + Vite, static hosting on GitHub Pages, MVVM with layers, local-first with IndexedDB, rules-based PDF reading with a balance check

## Next steps

1. Owner answers the open questions below.
2. Get 1–2 **masked** sample statement PDFs and the bank name. Design the first bank profile.
3. Start M1: create the Vite project, set up lint, tests and the folder layout from AGENTS.md.
4. Add the GitHub Actions workflow from ADLC-04.

## Open questions

1. One person or a family sharing one Drive folder?
2. One currency or many?
3. Which bank should be supported first?
4. Is last-write-wins enough for sync conflicts, or is a conflict screen needed?
5. Should local data be encrypted from version 1?
6. Are Dexie, Zustand and Recharts accepted?
7. Keep receipts for warranty items only? (Recommended: yes)

## Known risks to watch

- Bank PDF layouts change over time.
- Google Calendar permission is "sensitive". In Testing mode, tokens may expire after about 7 days. Check Google's latest rules.
- Background sync is not reliable when the app is closed (no server to renew tokens, and iOS has no Background Sync).
- GitHub Pages cannot set HTTP headers. The Content Security Policy has to use a `<meta>` tag, which is weaker.

## Decision log (short)

| Date | Decision |
|---|---|
| 2026-12-01 | Drop screenshot reading. Support PDF and CSV only. |
| 2026-12-01 | Local-first: IndexedDB is the main database. Drive is the synced copy. |
| 2026-12-01 | Use MVVM with layers. |
| 2026-12-01 | Use React + Vite (not Next.js). Host on GitHub Pages. |
| 2026-12-01 | AI is optional and off by default. |
