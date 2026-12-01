# ADLC-02: DriveLedger — Scope Changes and Plan

> **Project:** DriveLedger · **Status:** Draft v0.3 · **Date:** 2026-12-01
> **ADLC phase:** 2 — Requirements
> **Related files:** [ADLC-01 Charter](ADLC-01-DriveLedger-Project-Charter.md) · [ADLC-03 Architecture](ADLC-03-DriveLedger-Architecture-Plan.md)

---

## 1. What changed

| Topic | Old plan | Current plan |
|---|---|---|
| Input | Manual, PDF, screenshot | **Manual, PDF, CSV** (no screenshots) |
| AI | Needed to read screenshots | **Optional**, only as a fallback |
| Stored files | JSON plus original files | **JSON only**. Warranty receipts are the one exception. |
| App data | Read from Drive each time | **Local-first**: IndexedDB in the browser, synced to Drive |
| New features | None | **Warranty tracking and reminders** |
| Code design | Not decided | **MVVM with layers** (see ADLC-03) |

## 2. Why PDF only is easier

1. Most bank PDFs have a **text layer**. The app can read the text directly. No AI or OCR is needed.
2. The PDF is read **inside the browser**. It never leaves the user's device. This protects privacy.
3. Rule-based reading gives the **same result every time**. It is easy to test.
4. It costs nothing. No API key is needed.

**Limits to plan for**
- Each bank has a different layout. We need one **bank profile** (a small JSON file) per bank. Start with one or two banks.
- Some PDFs have a password. The browser library `pdf.js` can open them. The password stays in memory only.
- Scanned PDFs have no text layer. The first version shows a clear message: "not supported yet".
- If the bank changes its layout, the profile must be updated. Keep sample files for tests.
- If the bank offers a **CSV export**, support it too. CSV is simpler and more accurate than PDF.

## 3. How the PDF reader stays accurate

The app uses three steps:

1. **Keywords** find the start and end of the transaction section (for example "Opening balance").
2. **Structure rules** find rows: a row starts with a date and ends with an amount. A row with no date belongs to the line above it.
3. **Balance check** is the final guard:
   `opening balance + money in − money out = closing balance`.
   If the numbers do not match, the app does not save anything.

If the statement has a balance column, the app can also use the change in balance to know if a row is money in or money out.

## 4. Store JSON only

The app saves **numbers and text**, not the PDF file. This saves space and protects privacy.

The cost is that we cannot read an old PDF again with a better reader. To reduce this problem:

- Each import saves a **file hash** (SHA-256), the statement dates, the bank profile name and the parser version. The file itself is not saved.
- The hash stops the user from importing the **same file twice**.
- A second check compares each transaction to stop overlap between statements.
- An optional setting "Keep original PDF" is available. It is **off by default**.

## 5. Warranty tracking

The user enters the product name, purchase date and warranty length in months. The app calculates the end date. **No AI is needed.**

**A conflict in the first idea:** If the app never saves the receipt, there is nothing to delete when the warranty ends. Also, a warranty claim often needs proof of purchase.

**Decision:**
- Save the receipt **only for items marked as warranty**. A compressed file is usually a few hundred KB.
- When a warranty ends, the app **asks** the user. If the user agrees, the receipt moves to the Drive **trash** (it can be restored for 30 days).
- There is **no automatic permanent delete**. Deleting cannot be undone, and legal protection can last longer than the maker's warranty.
- The app has no server, so this question appears **the next time the user opens the app**.

## 6. Reminders

| Option | Works when app is closed? | Needs a server? | Use |
|---|---|---|---|
| In-app list | No | No | Always on (basic) |
| Google Calendar event | Yes | No | **Main option** |
| `.ics` file download | Yes, after import | No | Backup option |
| Web push or email | Yes | Yes | Not planned |

Calendar events need the `calendar.events` permission. This is a **sensitive** Google permission. For personal use, the app can stay in Google's "Testing" mode. In this mode, sign-in tokens may expire after about 7 days. Check Google's latest rules before building.

## 7. Local-first sync (short version)

- The app reads and writes **IndexedDB** first. The screen updates at once.
- Changes upload to Drive a few seconds later, while the app is open.
- When the app opens, it makes a **light check** for changes on Drive and downloads only changed files.
- Sync **cannot run reliably when the app is closed**. The Google sign-in token lasts about one hour and there is no server to renew it. The app shows "N changes not synced" until it can upload them.
- Sync is **not a backup**. Keep the manual backup.
- Details are in ADLC-03.

## 8. Milestones

| ID | Name | Main work | Done when |
|---|---|---|---|
| M0 | Requirements and design | Collect sample statements, finish data model and screens | ADLC-03 approved |
| M1 | App skeleton | PWA, IndexedDB, MVVM layers, manual transaction CRUD | User can add and edit transactions offline |
| M2 | Sync | Google sign-in, Drive read/write, merge, outbox | Two devices stay in sync; offline changes upload later |
| M3 | Backup and reports | ZIP backup, restore, monthly and category reports | Backup then restore gives identical data |
| M4 | Statement import | pdf.js reader, bank profile, balance check, duplicate check, CSV | Same file twice adds nothing; balance check passes on samples |
| M5 | Warranty and reminders | Warranty CRUD, Calendar events, `.ics`, expiry review | Edit or delete a warranty updates its Calendar event |
| M6 | Extras | Second bank, optional AI, Google verification, Play Store review | Decided after M5 |

Write a short ADLC report after each milestone: what was tested, decisions made, known issues.

## 9. Risks

| # | Risk | Plan |
|---|---|---|
| R1 | Bank PDF layout changes | Parser version number, clear error message, sample tests |
| R2 | No original file to re-read | Optional "keep PDF" setting; keep file hash and import log |
| R3 | User deletes a needed receipt | Ask first; move to trash only |
| R4 | Calendar permission or token problem | `.ics` backup; personal use in Testing mode |
| R5 | Two devices edit at once | Merge by record; keep delete marks; conflict log |
| R6 | No receipt for a warranty claim | Keep receipts for warranty items |

## 10. Open questions

1. Keep warranty receipts for warranty items only? (Recommended: yes)
2. Is "ask first, then move to trash" OK instead of automatic delete?
3. Is Calendar plus `.ics` OK for reminders?
4. Which bank first? Can you share one or two **masked** sample PDFs?
5. One person or a family? One currency or many?
