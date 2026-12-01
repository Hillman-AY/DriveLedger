# ADLC-05: Bank Statement Findings and Bank Profile Draft

> **Status:** Draft v0.1 · **Date:** 2026-12-01
> **ADLC phase:** 3 — Design (input for M4)
> **Related:** [ADLC-02](ADLC-02-DriveLedger-Scope-Revision-and-Plan.md) · [ADLC-03 Architecture](ADLC-03-DriveLedger-Architecture-Plan.md) · [ADLC-03a ER Diagram](ADLC-03a-ER-Diagram.md)

## 1. Privacy note

The owner gave two sample statements. They show **real spending**.

- The real files are **not** in this repository and must **never** be committed.
- This document has **no personal data**. It describes the layout only: no names, addresses, account numbers or real transactions.
- The `.gitignore` file blocks `*.pdf` and the folders `private-samples/` and `tests/fixtures/real/`. Only **synthetic** PDFs (fake data, made by us) may go in `tests/fixtures/synthetic/`.

## 2. What the two samples look like

| Topic | ANZ (New Zealand, NZD) | Hang Seng Bank (Hong Kong, HKD) |
|---|---|---|
| Pages | 6 | 1 |
| PDF protection | None | Owner permissions (RC4), but it opens without a password. `pdf.js` should open it. Test this. |
| Has a text layer | Yes | Yes |
| Amount columns | Withdrawals, Deposits, Balance | Deposit, Withdrawal, Balance in HKD |
| Balance on each row | Yes, on every row | Only on some rows. In the sample it shows after the last row of a day. Check with a longer sample. |
| Date format | `DD Mon` (no year) | `DD Mon` (no year) |
| Where the year comes from | Line "Statement period" with full dates | Statement date at the top, in the form `DD Month YYYY` |
| Opening row | "Opening balance" (has a date) | "B/F Balance" (its date is the previous statement date, not in this period) |
| Closing row | Last page shows the closing balance in "Totals at end of period" | "C/F Balance" |
| Page lines to skip | "Balance brought forward from previous page", "Totals at end of page", legend of type codes, footer | "Transaction Summary", notes, phone numbers |
| Totals for a second check | "Totals at end of period": total withdrawals, total deposits, closing balance | "Transaction Summary": total deposits, total withdrawals |
| Extra lines under a row | Masked card number and "Orig date dd/mm/yyyy" | A reference code |
| Row type code | Two letters at the start of the details (for example VT, EP, BP, DC, DD) | None |
| Amount text | Thousands commas. The page totals have a `$` sign. | Thousands commas |
| Other | Repeated header "… - continued" on each page. A stray text line at the very top. | A row without a date reuses the date above it. Each row has a details line, then a reference line. |

The ANZ sample ends with "available credit". The balance still follows the same maths: `opening + deposits − withdrawals = closing`. This was true in both samples.

## 3. What we learned (design findings)

| # | Finding | What the reader must do |
|---|---|---|
| F1 | Dates have **no year**. | Take the year from the statement period (ANZ) or the statement date (Hang Seng). If a row's month is later than the end month, use the **previous year**. This handles periods that cross New Year. |
| F2 | The row layout is different in each bank. | A row **starts at a line that has an amount** in a money-in or money-out column. A line **without an amount** joins the row above. A row with **no date** uses the date of the row above. |
| F3 | The sign is given by the **column**, not by a minus sign. | Decide money in or out from the x position of the amount. Use the balance change as a second check when the balance is shown. |
| F4 | Both banks show totals. | Use `opening + money in − money out = closing` as the main check. Use the printed totals as a second check. Both must pass. |
| F5 | Many lines are not transactions. | Each profile has a list of lines to skip (page totals, "brought forward", legends, notes, footers, phone numbers). |
| F6 | The **same transaction can happen twice on the same day** (same date, amount and shop). These are real. | The duplicate key must not use only date, amount and text. Add the **balance after the row** (when shown) and a **count of same rows on that day**. |
| F7 | ANZ shows the original card date as well as the posting date. | Save the posting date as `date`. Save the other as optional `originalDate`. |
| F8 | ANZ rows have a type code. | Save it as optional `typeCode`. It can help to suggest a category. |
| F9 | Statements contain names, addresses, account numbers and masked card numbers. | Do **not** save these. Save only the transaction text. The user picks the account by hand. Optional: keep the last 4 digits of the account number to suggest the account. |
| F10 | The HK file is protected with owner permissions. | The PDF reader must not fail when the file has owner protection but no open password. Add a test. |
| F11 | Layouts can change. | Each profile has a `version`. Keep a synthetic sample for each profile as a test. |

## 4. Bank profile draft

A bank profile is a JSON file in `src/infrastructure/profiles/`. These drafts are examples. They hold **no personal data**.

```json
{
  "id": "anz-nz-statement",
  "version": 1,
  "bank": "ANZ New Zealand",
  "currency": "NZD",
  "detect": { "allKeywords": ["ANZ Bank New Zealand", "Statement of Accounts"] },
  "period": { "keyword": "Statement period", "format": "DD MMM YYYY - DD MMM YYYY" },
  "table": {
    "headerKeywords": ["Date", "Transaction type and details", "Withdrawals", "Deposits", "Balance"],
    "dateFormat": "DD MMM",
    "yearFrom": "period",
    "columns": { "withdrawal": "Withdrawals", "deposit": "Deposits", "balance": "Balance" },
    "rowStartsAt": "amount",
    "undatedRowUsesPreviousDate": true
  },
  "markers": {
    "opening": ["Opening balance"],
    "carriedForward": ["Balance brought forward from previous page"],
    "pageTotals": ["Totals at end of page"],
    "periodTotals": ["Totals at end of period"]
  },
  "skipLineStarts": ["Text", "text", "AP Automatic Payment", "AT Automatic Teller", "Payment dates displayed"],
  "typeCodes": ["AP", "AT", "BP", "CQ", "DC", "DD", "ED", "EP", "FX", "IA", "IF", "IP", "VT"],
  "extraLines": { "originalDate": "Orig date" }
}
```

```json
{
  "id": "hangseng-hk-statement",
  "version": 1,
  "bank": "Hang Seng Bank",
  "currency": "HKD",
  "detect": { "allKeywords": ["Balance in HKD", "B/F Balance"] },
  "period": { "statementDateKeyword": "Date", "format": "DD MMMM YYYY" },
  "table": {
    "headerKeywords": ["Date", "Transaction Details", "Deposit", "Withdrawal", "Balance"],
    "dateFormat": "DD MMM",
    "yearFrom": "statementDate",
    "columns": { "deposit": "Deposit", "withdrawal": "Withdrawal", "balance": "Balance" },
    "rowStartsAt": "amount",
    "undatedRowUsesPreviousDate": true
  },
  "markers": {
    "opening": ["B/F Balance"],
    "closing": ["C/F Balance"],
    "periodTotals": ["Transaction Summary"]
  },
  "skipLineStarts": ["Important Notes", "Customer Service Hotline"]
}
```

The Hang Seng sample may also contain Chinese text on other statements. Add keywords in both languages when we see a real example.

## 5. Parsing steps (both banks)

1. Open the PDF with `pdf.js`. Handle owner-protected files and ask for a password only if one is needed.
2. Collect all text pieces with their x and y positions. Group pieces with the same y into **lines**. Keep the order across pages.
3. Choose the profile by its `detect` keywords. If none match, show "bank not supported".
4. Read the **period or statement date** and the **currency**. Check that the currency matches the account the user picked.
5. Find the opening balance and the closing balance.
6. Walk through the lines of the table:
   1. Skip lines that match the skip rules and the page markers.
   2. If the line has an amount in the money-in or money-out column, **start a new row**. Read the date (or reuse the date above) and the balance if shown.
   3. If the line has no amount, **add its text** to the row above (card text, reference, original date).
7. Work out the year for each date (finding F1).
8. Run the **balance check** and the **totals check**. If any check fails, stop and show the difference.
9. Build the duplicate key (finding F6). Run the duplicate rules from ADLC-03 section 8.
10. Show the preview. The user confirms.

## 6. Test plan

- **Synthetic PDFs** copy the layout of each bank but contain fake names, fake shops and fake amounts. Keep them in `tests/fixtures/synthetic/`.
- Real statements stay on the owner's computer in `private-samples/` (ignored by git). A local script can run the reader on them and print **only pass or fail counts**, never the content.

| Test | Expected result |
|---|---|
| Normal statement for each bank | Balance check and totals check pass |
| Multi-page ANZ statement | Page totals and carried-forward lines are ignored |
| Period that crosses New Year | Dates get the right year |
| Same-day identical rows | Both rows are kept. They get different duplicate keys. |
| Row with no date (Hang Seng) | Uses the date above |
| Reference line under a row (Hang Seng) | The reference joins the row above. It is not a new row. |
| Owner-protected PDF | Opens without a password |
| Same file uploaded twice | Marked duplicate. Nothing saved. Logged. |
| One digit changed in an amount | Balance check fails. Nothing saved. |
| Scanned PDF (no text) | Clear message: not supported |

## 7. Synthetic test files (done)

The owner agreed to **synthetic** PDFs. The generator is in `tools/synthetic-statements/`. The files are in `tests/fixtures/synthetic/` (see the README there).

| File | Tests |
|---|---|
| `anz-nz-basic` | 6 pages, page totals, brought-forward lines, type codes, same-day identical rows |
| `anz-nz-year-cross` | Year changes from 2026 to 2027 inside one statement |
| `anz-nz-bad-balance` | One wrong printed amount. The balance check must fail. |
| `hangseng-hk-basic` | 3 pages, rows without a date, balance only on the last row of a day |
| `hangseng-hk-year-cross` | Opening balance in December, statement date in January |
| `hangseng-hk-owner-protected` | Owner-protected PDF, opens without a password |
| `no-text-layer` | PDF with no text |

Each file has an `.expected.json` with the right answer. A quick check with an independent script (using the rules in section 5) read all rows correctly. The bad-balance file failed the balance check, as it should.

**Assumptions** (from a one-page Hang Seng sample): the 3-page layout and "balance only on the last row of a day". The parser must also work when the balance is printed on every row.

## 8. Owner answers (2026-12-01) and open questions

| Question | Answer |
|---|---|
| Make synthetic test PDFs? | Yes |
| A longer Hang Seng sample? | Not now. Use made-up data instead. |
| Other account types (for example a credit card)? | No other types now. |
| CSV export? | The answer was "No, only CSV". It is not clear. We assume the banks give **PDF**, and keep CSV as a later extra. |

**Open:**
1. Please confirm: do the banks give you PDF only, or CSV too?
2. When a real long Hang Seng statement is available, check the assumptions in section 7.
