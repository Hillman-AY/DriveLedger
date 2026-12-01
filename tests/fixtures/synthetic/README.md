# Synthetic test statements

Every file here is **fake**. Names, numbers, shops and amounts are made up.
The layout copies the structure of two bank statements (see `ADLC/ADLC-05-Bank-Statement-Findings.md`).
Each PDF has the words "SYNTHETIC TEST DATA - NOT A REAL STATEMENT" on it.

Make them again with:

```
cd tools/synthetic-statements
npm install
npm run generate
```

The same seed always gives the same data. Each PDF has a matching `.expected.json` file with the right answer
(dates, amounts in minor units, balances, totals).

| File | What it tests |
|---|---|
| `anz-nz-basic` | ANZ-style, NZD, 6 pages, page totals, "brought forward" lines, type codes, "Orig date" lines, same-day identical rows |
| `anz-nz-year-cross` | Period from 15 Dec 2026 to 14 Jan 2027: the year must change in the middle |
| `anz-nz-bad-balance` | Same as basic, but one printed amount is wrong. The balance check **must fail**. |
| `hangseng-hk-basic` | Hang Seng-style, HKD, 3 pages, rows without a date, balance printed only on the last row of a day |
| `hangseng-hk-year-cross` | Opening balance in Dec 2026 and statement date in Jan 2027 |
| `hangseng-hk-owner-protected` | Same data as basic, but the PDF has owner protection (no password needed to open) |
| `no-text-layer` | A PDF with no text. The reader must say it is not supported. |

**Assumptions to check later:** the 3-page layout of the Hang Seng-style files, and "balance only on the last row of a day",
are guesses from a one-page sample. Change the generator when a real long statement shows something different.
**Never** put a real statement in this folder.
