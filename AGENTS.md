# AGENTS.md — Guide for AI agents

This file tells an AI agent (or a new developer) how to work on **DriveLedger**.

## 1. What this project is

DriveLedger is a web app (React + TypeScript + Vite, PWA) to manage personal spending. Data stays in the **user's own Google Drive** and in the browser (IndexedDB). There is **no backend server**.

**Current status:** planning. Read `ADLC/STATUS.md` first to see the current milestone.

## 2. Read in this order

1. `ADLC/README.md` — index of all documents
2. `ADLC/STATUS.md` — what is done, what is next
3. `ADLC/ADLC-02-DriveLedger-Scope-Revision-and-Plan.md` — scope and milestones
4. `ADLC/ADLC-03-DriveLedger-Architecture-Plan.md` — architecture and decisions
5. `ADLC/ADLC-03a-ER-Diagram.md` — data model
6. `ADLC/ADLC-03b-User-Diagrams.md` — user flows and screens
7. `ADLC/ADLC-04-Deployment-Runbook.md` — how to deploy
8. `ADLC/ADLC-05-Bank-Statement-Findings.md` — how to read ANZ and Hang Seng statements

## 3. Rules you must not break

1. **No backend.** Do not add servers, API routes or any service that stores user data.
2. **Privacy.** User data goes only to the user's browser and the user's own Google Drive. Never log amounts, descriptions or file names.
3. **Do not save original PDF files.** Save only a SHA-256 hash and import details. (Exception: warranty receipts, and the optional "Keep original PDF" setting.)
4. **Money is an integer** in the smallest unit (for example cents). Expenses are negative. Format only when showing.
5. **Balance check before saving an import:** `opening + money in − money out = closing`. If it fails, do not save.
6. **MVVM with layers.** View → ViewModel → Domain → Data. The **Domain layer must not import** React, Dexie, pdf.js or Google libraries.
7. **No automatic delete.** Always ask the user first. The default is the Drive trash. Permanent delete only if the user chooses "Delete forever" in the confirm dialog.
8. **Tokens and PDF passwords stay in memory only.** Do not write them to disk or storage.
9. **AI is optional and off by default.** Core features must work without AI.
10. **Local data is encrypted.** Records in IndexedDB are encrypted with a key made from the user's passphrase. The key stays in memory only.
11. **Statement import and warranty are separate features.** Do not share their upload flows. Warranty receipts are only stored, never read.
12. **Duplicate imports are blocked.** Log every upload with its first and last transaction. A match with an earlier import means "duplicate": do not save.
13. **One person. One currency per account.** Each account has a currency code (for example NZD or HKD). Transactions have no currency field. Never add different currencies together. No exchange-rate conversion in version 1.
14. **Big decisions are in ADLC-03 section 15.** Do not change them without asking the owner.

## 4. Code style

- TypeScript `strict`. Validate data from Drive, files and users with `zod`.
- Use a `Result` type for expected errors. Use exceptions only for real bugs.
- Do not change entities in place. Create a new object and set a new `updatedAt`.
- Use UTC timestamps. Use `YYYY-MM-DD` text for calendar dates.
- Keep user-facing text in translation files.
- Write documents and code comments in **Simple English**.

## 5. Folder layout (planned)

```
src/
  app/            composition root, providers, routes, DI
  presentation/   views/ (components) and viewmodels/ (hooks, stores)
  domain/         entities/, usecases/, services/, repositories/ (interfaces)
  data/           local/, remote/, repositories/, sync/, mappers/
  infrastructure/ pdf/, profiles/, ai/, backup/, crypto/, pwa/
  shared/         Result, errors, date and money helpers
tests/            unit/, integration/, e2e/, fixtures/synthetic/
tools/            scripts, for example tools/synthetic-statements (makes the fake test PDFs)
```

## 6. Commands (planned — they exist after milestone M1)

```
npm install
npm run dev
npm run lint
npm test
npm run build
```

## 7. Definition of done

- Lint, type check and tests pass.
- New business rules have unit tests in the Domain layer.
- Sync and import changes have integration tests.
- `ADLC/STATUS.md` is updated.
- If you made a big decision, add it to ADLC-03 section 15 (ADR table).

## 8. Do not

- Do not commit secrets, tokens or real bank statements. Real statements stay on the owner's computer in `private-samples/` (ignored by git). Tests use **synthetic** PDFs (fake data) in `tests/fixtures/synthetic/`.
- Do not copy names, addresses, account numbers or real transactions from a statement into any file, log, commit message or test.
- Do not add dependencies without a clear reason. Lock versions.
- Do not use Next.js or server-side features. The project uses **React + Vite** and static hosting (GitHub Pages).
- Do not read or write the owner's real Google Drive data while developing. Use test accounts.

## 9. When you are not sure

Ask the owner. Open questions are at the end of each ADLC document and in `ADLC/STATUS.md`.
