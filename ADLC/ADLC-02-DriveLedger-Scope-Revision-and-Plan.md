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
| Users and currency | Not decided | **One person**. **One currency per account** (for example NZD and HKD) |
| Test banks | Not decided | **ANZ (NZ, NZD)** and **Hang Seng Bank (Hong Kong) (HKD)** |
| Duplicate check | Hash and per-transaction check | **Import log with first and last record, file hash, then each row** (see section 4) |
| Local data | Not encrypted | **Encrypted from version 1** (see section 7) |
| Warranty receipts | Part of the same upload flow | **Separate function**, own Drive folder (see section 5) |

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
2. **Structure rules** find rows: a row starts at a line with an amount in the money-in or money-out column. A row with no date uses the date above. A line with no amount belongs to the row above. (See ADLC-05 for what the real samples showed.)
3. **Balance check** is the final guard:
   `opening balance + money in − money out = closing balance`.
   If the numbers do not match, the app does not save anything.

If the statement has a balance column, the app can also use the change in balance to know if a row is money in or money out.

## 4. Store JSON only

The app saves **numbers and text**, not the PDF file. This saves space and protects privacy.

The cost is that we cannot read an old PDF again with a better reader. To reduce this problem:

- Each import saves a **file hash** (SHA-256), the statement dates, the bank profile name and the parser version. The file itself is not saved.
- The hash stops the user from importing the **same file twice**.
- Every upload is written to the **import log** (a table). Each log row has the file name, the first transaction, the last transaction, the statement dates and the file hash.
- **Duplicate rule (blocks saving):** if the first and last transaction match an earlier import, or the file hash matches, the file is marked **duplicate**. Nothing is saved. The attempt is still shown in the log.
- **Overlap rule:** if a new statement overlaps an older one, any single transaction that already exists is marked as a duplicate row. These rows cannot be saved.
- An optional setting "Keep original PDF" is available. It is **off by default**.

## 5. Warranty tracking

The user enters the product name, purchase date and warranty length in months. The app calculates the end date. **No AI is needed.**

**A conflict in the first idea:** If the app never saves the receipt, there is nothing to delete when the warranty ends. Also, a warranty claim often needs proof of purchase.

**Decision:**
- Warranty is a **separate function** from the daily statement import. It has its own upload button, its own screen and its own Drive folder.
- The user uploads a receipt and marks it as a **warranty receipt**. Any file type is fine: PDF or image (screenshot). The app only **stores** the file. It does not read it.
- The app saves the file straight into the Drive folder `warranty-receipts/`. The file name comes from the warranty, for example `2026-11-20_dyson-v15_ends-2028-11-20.pdf` (purchase date, product, end date). If the user edits the warranty, the app renames the file.
- A **warranty table** lists each item: product, purchase date, end date, receipt file name and status.
- When a warranty ends, the app **asks** the user if the receipt file should be removed. If the user says yes, the app removes it from Google Drive. The default is the Drive **trash** (restore for 30 days). The user can choose "Delete forever" to free the space at once.
- There is **no automatic delete**. The app has no server, so the question appears **the next time the user opens the app**.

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

### Currency

- Each **account** has one currency (for example `NZD` for ANZ and `HKD` for Hang Seng Bank).
- A statement is read in the currency of the account the user picks. Transactions do not store their own currency.
- Reports and the dashboard **group totals by currency**. The app never adds NZD and HKD together. There is no exchange-rate conversion in version 1.
- Transfers between accounts with different currencies are not supported in version 1.

### Local encryption (from version 1)

- The user makes a **passphrase** the first time. The app turns it into a key with PBKDF2 (Web Crypto API). Records are encrypted with AES-GCM before they go into IndexedDB.
- The key lives in **memory only**. The user unlocks the app with the passphrase when it opens. The app locks again after a time of no use.
- Because records are encrypted, the app finds them by `id` and `month` only. It decrypts one month at a time and searches in memory. This is fast enough for one person's data.
- The copy on **Drive stays normal JSON** in version 1. It is protected by the user's Google account. If the user forgets the passphrase, the data can be loaded again from Drive and a new passphrase can be set. Changes that were not synced would be lost.
- Sync can run only while the app is **unlocked**, because the app needs the key to read local changes.
- Backup ZIP files can be encrypted with the same passphrase (optional).

## 8. Milestones

| ID | Name | Main work | Done when |
|---|---|---|---|
| M0 | Requirements and design | Collect sample statements, finish data model and screens | ADLC-03 approved |
| M1 | App skeleton | PWA, encrypted IndexedDB, unlock screen, MVVM layers, manual transaction CRUD | User can unlock the app, then add and edit transactions offline |
| M2 | Sync | Google sign-in, Drive read/write, merge, outbox | Two devices stay in sync; offline changes upload later |
| M3 | Backup and reports | ZIP backup, restore, monthly and category reports | Backup then restore gives identical data |
| M4 | Statement import | pdf.js reader, ANZ and Hang Seng Bank profiles, balance check, import log, duplicate rules, CSV | Same file twice adds nothing; balance check passes on samples from both banks |
| M5 | Warranty (separate feature) and reminders | Warranty CRUD, receipt upload to Drive, warranty table, Calendar events, `.ics`, expiry review and file removal | Edit or delete a warranty updates its Calendar event and receipt file |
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

## 10. Decisions from the owner (2026-12-01)

1. One person. Each account has its own currency (NZD and HKD for the first tests). Reports never add different currencies together.
2. Test banks: **ANZ** (New Zealand, NZD) and a **Hang Seng Bank** (HKD).
3. Duplicate rule: log every upload with its first and last transaction. A match blocks saving (see section 4).
4. Local data is **encrypted from version 1**.
5. Dexie, Zustand and Recharts are accepted.
6. Warranty receipts are kept for warranty items only, as a separate function (see section 5).
7. Sync conflicts: last write wins, no conflict screen in version 1 (assumed; one person, so conflicts are rare). The conflict log is kept.

## 11. Open questions

1. May we make **synthetic** test PDFs (fake data, same layout as each bank)? Real statements stay on your computer only. (Recommended: yes.)
2. Can you share a longer Hang Seng sample? (More than one day, or more than one page. See ADLC-05.)
3. Should the Drive copy also be encrypted? (Default now: no.)
4. Is Google Calendar plus `.ics` OK for reminders?
