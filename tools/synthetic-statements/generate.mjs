// Makes FAKE bank statement PDFs for tests.
// - The layout copies the structure of two bank statements (see ADLC-05).
// - Every name, number, shop and amount is made up. Nothing here is real.
// - The same seed always gives the same data.
// Run: npm install && npm run generate

import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../tests/fixtures/synthetic');
fs.mkdirSync(OUT, { recursive: true });

// ---------- small helpers ----------
const FIXED_DATE = new Date(Date.UTC(2026, 0, 1));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const NOTICE = 'SYNTHETIC TEST DATA - NOT A REAL STATEMENT';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const randInt = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const utc = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const dayDiff = (a, b) => Math.round((b - a) / 86400000);
const p2 = (n) => String(n).padStart(2, '0');
const iso = (d) => d.toISOString().slice(0, 10);
const dayMon = (d) => `${p2(d.getUTCDate())} ${MON[d.getUTCMonth()]}`;
const dayMonthYear = (d) => `${p2(d.getUTCDate())} ${MONTH_FULL[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const dayMonYear = (d) => `${p2(d.getUTCDate())} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
const slashDate = (d) => `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
function money(minor) {
  const neg = minor < 0;
  const s = (Math.abs(minor) / 100).toFixed(2);
  const [i, f] = s.split('.');
  return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + f;
}

function newDoc(opts) {
  return new PDFDocument({
    size: 'A4',
    margin: 0,
    autoFirstPage: true,
    info: { Title: 'SYNTHETIC TEST STATEMENT', Author: 'DriveLedger test generator', CreationDate: FIXED_DATE, ModDate: FIXED_DATE },
    ...opts,
  });
}
function L(doc, text, x, y, size = 8, font = 'Helvetica') {
  doc.font(font).fontSize(size).text(text, x, y, { lineBreak: false });
}
function R(doc, text, right, y, size = 8, font = 'Helvetica') {
  doc.font(font).fontSize(size);
  doc.text(text, right - doc.widthOfString(text), y, { lineBreak: false });
}
function save(doc, file) {
  return new Promise((resolve, reject) => {
    const s = fs.createWriteStream(path.join(OUT, file));
    s.on('finish', resolve);
    s.on('error', reject);
    doc.pipe(s);
    doc.end();
  });
}
function writeJson(file, obj) {
  fs.writeFileSync(path.join(OUT, file), JSON.stringify(obj, null, 2) + '\n');
}

// ---------- ANZ-style statement (NZD) ----------
const SHOPS = ['FAKE MART N', 'TEST CAFE CH', 'SAMPLE BURGERS', 'DEMO PHARMACY', 'EXAMPLE HARDWARE', 'NOT A SHOP LTD', 'PRETEND BAKERY', 'MOCK FUEL STOP', 'SAMPLE ONLINE', 'TEST PARKING'];

function buildAnzRows({ seed, start, end, opening, count, dupAt }) {
  const r = rng(seed);
  const span = dayDiff(start, end);
  const rows = [];
  let lastOff = 0;
  for (let i = 0; i < count; i++) {
    const off = Math.max(lastOff, Math.min(span, Math.floor((i + r() * 0.9) * span / count)));
    lastOff = off;
    const date = addDays(start, off);
    const k = r();
    let row;
    if (k < 0.62) {
      const orig = addDays(date, -randInt(r, 1, 3));
      row = { code: 'VT', details: `VT ${pick(r, SHOPS)}`, line2: `400000******0000 Orig date ${slashDate(orig)}`, orig, out: randInt(r, 300, 12000), in: 0 };
    } else if (k < 0.74) {
      row = { code: 'EP', details: `EP ${pick(r, SHOPS)} 400000****** 0000 C`, line2: null, orig: null, out: randInt(r, 1000, 9000), in: 0 };
    } else if (k < 0.82) {
      row = { code: 'BP', details: 'BP Example Rent 1 Test Street S Person 0000', line2: null, orig: null, out: 44000, in: 0 };
    } else if (k < 0.87) {
      row = { code: 'DD', details: 'DD 00-0000-0000000-00 DEBIT TRANSFER 000000', line2: null, orig: null, out: 600, in: 0 };
    } else if (k < 0.96) {
      row = { code: 'DC', details: `DC 00-0000-0000000-01 CREDIT TRANSFER ${randInt(r, 100000, 999999)}`, line2: null, orig: null, out: 0, in: randInt(r, 5000, 60000) };
    } else {
      row = { code: 'DC', details: `DC EXAMPLE EMPLOYER PAYROLL ref${randInt(r, 100000, 999999)}`, line2: null, orig: null, out: 0, in: randInt(r, 80000, 120000) };
    }
    row.date = date;
    rows.push(row);
  }
  // Same-day identical rows are real in bank data. Copy some rows on purpose.
  for (const idx of dupAt) {
    let j = idx;
    while (j < rows.length && rows[j].code !== 'VT') j++;
    if (j < rows.length) rows.splice(j + 1, 0, { ...rows[j] });
  }
  // Running balance. If a row would make the balance negative, turn it into a deposit.
  let bal = opening;
  for (const row of rows) {
    if (row.out && bal - row.out < 0) {
      row.code = 'DC';
      row.details = 'DC 00-0000-0000000-01 CREDIT TRANSFER 123456';
      row.line2 = null;
      row.orig = null;
      row.in = row.out + 30000;
      row.out = 0;
    }
    bal += row.in - row.out;
    row.balance = bal;
  }
  return rows;
}

function paginate(rows, capFirst, capNext) {
  const pages = [];
  let cur = [];
  let used = 0;
  let cap = capFirst;
  for (const row of rows) {
    const need = row.line2 ? 2 : 1;
    if (used + need > cap) {
      pages.push(cur);
      cur = [];
      used = 0;
      cap = capNext;
    }
    cur.push(row);
    used += need;
  }
  pages.push(cur);
  return pages;
}

async function makeAnz({ file, seed, start, end, opening, count, dupAt, tamper }) {
  const rows = buildAnzRows({ seed, start, end, opening, count, dupAt });
  const totalOut = rows.reduce((s, x) => s + x.out, 0);
  const totalIn = rows.reduce((s, x) => s + x.in, 0);
  const closing = opening + totalIn - totalOut;
  if (closing !== rows[rows.length - 1].balance) throw new Error('ANZ balance maths is wrong');

  const pages = paginate(rows, 13, 27);
  // For the "bad balance" file: change the printed amount of the first withdrawal at or after tamper.row.
  const tamperIdx = tamper ? rows.findIndex((x, i) => i >= tamper.row && x.out > 0 && x.out !== tamper.newOut) : -1;
  const tamperRow = tamperIdx >= 0 ? rows[tamperIdx] : null;
  if (tamper && !tamperRow) throw new Error('No row to change for the bad-balance file');
  const doc = newDoc({ layout: 'landscape' });
  const X = { date: 40, details: 95, wd: 560, dep: 680, bal: 800 };
  const LH = 13;
  let prevBal = opening;
  let cumOut = 0;
  let cumIn = 0;

  pages.forEach((pageRows, pi) => {
    if (pi > 0) doc.addPage({ size: 'A4', layout: 'landscape', margin: 0 });
    L(doc, NOTICE, 40, 14, 7);
    let y;
    if (pi === 0) {
      R(doc, 'Statement of Accounts', 800, 30, 14, 'Helvetica-Bold');
      R(doc, `Your accounts at a glance as at ${dayMonthYear(end)}`, 800, 50, 9);
      ['MISS SAMPLE PERSON &', 'MR TEST PERSON', '1 EXAMPLE STREET', 'EXAMPLEVILLE', 'SAMPLE CITY 0000'].forEach((t, i) => L(doc, t, 40, 80 + i * 11, 8));
      L(doc, "Today's statements", 40, 150, 9, 'Helvetica-Bold');
      L(doc, 'Account type', 40, 164, 8);
      L(doc, 'Account number', 400, 164, 8);
      R(doc, 'Balance', 800, 164, 8);
      L(doc, 'Sample', 40, 176, 8);
      L(doc, '00-0000-0000000-00', 400, 176, 8);
      R(doc, money(closing), 800, 176, 8);
      L(doc, 'Sample', 40, 198, 10, 'Helvetica-Bold');
      L(doc, 'Account name', 40, 212, 8); L(doc, 'MISS SAMPLE PERSON & MR TEST PERSON', 160, 212, 8);
      L(doc, 'Account number', 40, 223, 8); L(doc, '00-0000-0000000-00', 160, 223, 8);
      L(doc, 'Statement number', 40, 234, 8); L(doc, '00001', 160, 234, 8);
      L(doc, 'Statement period', 40, 245, 8); L(doc, `${dayMonYear(start)} - ${dayMonYear(end)}`, 160, 245, 8);
      y = 252;
    } else {
      L(doc, 'Sample - continued', 40, 50, 9, 'Helvetica-Bold');
      y = 66;
    }
    // table header
    L(doc, 'Date', X.date, y, 8, 'Helvetica-Bold');
    L(doc, 'Transaction type and details', X.details, y, 8, 'Helvetica-Bold');
    R(doc, 'Withdrawals', X.wd, y, 8, 'Helvetica-Bold');
    R(doc, 'Deposits', X.dep, y, 8, 'Helvetica-Bold');
    R(doc, 'Balance', X.bal, y, 8, 'Helvetica-Bold');
    y += LH + 2;
    // opening or carried-forward line
    if (pi === 0) {
      L(doc, dayMon(start), X.date, y, 8);
      L(doc, 'Opening balance', X.details, y, 8);
    } else {
      L(doc, 'Balance brought forward from previous page', X.date, y, 8);
    }
    R(doc, money(prevBal), X.bal, y, 8);
    y += LH;
    let pageOut = 0;
    let pageIn = 0;
    let lastBal = prevBal;
    pageRows.forEach((row) => {
      L(doc, dayMon(row.date), X.date, y, 8);
      L(doc, row.details, X.details, y, 8);
      let shownOut = row.out;
      if (tamper && row === tamperRow) shownOut = tamper.newOut; // wrong printed amount
      if (row.out) R(doc, money(shownOut), X.wd, y, 8);
      if (row.in) R(doc, money(row.in), X.dep, y, 8);
      R(doc, money(row.balance), X.bal, y, 8);
      if (row.line2) { y += LH; L(doc, row.line2, X.details, y, 8); }
      y += LH;
      pageOut += row.out; pageIn += row.in; lastBal = row.balance;
    });
    cumOut += pageOut; cumIn += pageIn;
    y += 4;
    L(doc, 'Totals at end of page', X.date, y, 8, 'Helvetica-Bold');
    R(doc, `$${money(pageOut)}`, X.wd, y, 8, 'Helvetica-Bold');
    R(doc, `$${money(pageIn)}`, X.dep, y, 8, 'Helvetica-Bold');
    R(doc, `$${money(lastBal)}`, X.bal, y, 8, 'Helvetica-Bold');
    y += LH;
    L(doc, 'Text', X.date, y, 6); y += 8; L(doc, 'text', X.date, y, 6);
    if (pi === pages.length - 1) {
      y += 14;
      L(doc, 'Totals at end of period', X.date, y, 8, 'Helvetica-Bold');
      R(doc, `$${money(cumOut)}`, X.wd, y, 8, 'Helvetica-Bold');
      R(doc, `$${money(cumIn)}`, X.dep, y, 8, 'Helvetica-Bold');
      R(doc, `$${money(closing)}`, X.bal, y, 8, 'Helvetica-Bold');
      y += 16;
      L(doc, 'Payment dates displayed on bank statements are business day dates only.', X.date, y, 7);
    }
    prevBal = lastBal;
    L(doc, 'AP Automatic Payment      BP Bill Payment      DC Direct Credit   ED Electronic Dishonour   FX Foreign Exchange   IP International EFTPOS Transaction   IF International Payment', 40, 520, 6);
    L(doc, 'AT Automatic Teller Machine   CQ Cheque/Withdrawal   DD Direct Debit   EP EFTPOS Transaction   IA International Money Machine   VT Visa Transaction', 40, 529, 6);
    L(doc, 'anz.co.nz   0800 000 000   1 Example Road, Sample City', 200, 555, 7);
    L(doc, `ANZ Bank New Zealand Limited (${NOTICE})`, 40, 570, 7);
    R(doc, `Page ${pi + 1} of ${pages.length}`, 800, 570, 7);
  });

  await save(doc, `${file}.pdf`);
  writeJson(`${file}.expected.json`, {
    note: 'All data is fake. Amounts are integer minor units (cents). Negative = money out.',
    profile: 'anz-nz-statement',
    currency: 'NZD',
    periodStart: iso(start),
    periodEnd: iso(end),
    openingBalanceMinor: opening,
    closingBalanceMinor: closing,
    totalWithdrawalsMinor: totalOut,
    totalDepositsMinor: totalIn,
    pageCount: pages.length,
    expect: tamper ? { balanceCheck: 'fail', reason: `the printed amount of transaction ${tamperIdx} was changed (true amount ${rows[tamperIdx].out}, printed ${tamper.newOut})`, changedTransactionIndex: tamperIdx } : { balanceCheck: 'pass' },
    transactions: rows.map((row) => ({
      date: iso(row.date),
      originalDate: row.orig ? iso(row.orig) : null,
      typeCode: row.code,
      descriptionLines: row.line2 ? [row.details, row.line2] : [row.details],
      amountMinor: row.in ? row.in : -row.out,
      balanceAfterMinor: row.balance,
    })),
  });
  console.log(`ok ${file}.pdf (${rows.length} rows, ${pages.length} pages)`);
}

// ---------- Hang Seng-style statement (HKD) ----------
function buildHsRows({ seed, prevStmt, stmt, opening, count }) {
  const r = rng(seed);
  const span = dayDiff(prevStmt, stmt);
  const offs = Array.from({ length: count }, () => randInt(r, 1, span)).sort((a, b) => a - b);
  const rows = offs.map((off) => {
    const date = addDays(prevStmt, off);
    const ref = `NA13${String(randInt(r, 0, 99999999)).padStart(8, '0')}(${p2(date.getUTCDate())}${MON[date.getUTCMonth()].toUpperCase()}${String(date.getUTCFullYear()).slice(2)})`;
    if (r() < 0.55) {
      return { date, details: pick(r, ['CR TO 000-000000-000', 'EPS PAYMENT TEST SHOP', 'ATM WITHDRAWAL TEST BRANCH', 'FPS PAYMENT TO SAMPLE']), ref, out: randInt(r, 500, 300000), in: 0 };
    }
    return { date, details: pick(r, ['FROM SAMPLE PERSON', 'SALARY EXAMPLE CO LTD', 'INTEREST SAMPLE']), ref, out: 0, in: randInt(r, 800, 1500000) };
  });
  let bal = opening;
  for (const row of rows) {
    if (row.out && bal - row.out < 0) {
      row.details = 'FROM SAMPLE PERSON';
      row.in = row.out + 100000;
      row.out = 0;
    }
    bal += row.in - row.out;
    row.balance = bal;
  }
  // The balance is printed only on the last row of each day (as seen in the sample).
  rows.forEach((row, i) => { row.balancePrinted = i === rows.length - 1 || iso(rows[i + 1].date) !== iso(row.date); });
  return rows;
}

async function makeHs({ file, seed, prevStmt, stmt, opening, count, protectedPdf, expectedFile }) {
  const rows = buildHsRows({ seed, prevStmt, stmt, opening, count });
  const totalOut = rows.reduce((s, x) => s + x.out, 0);
  const totalIn = rows.reduce((s, x) => s + x.in, 0);
  const closing = opening + totalIn - totalOut;
  if (closing !== rows[rows.length - 1].balance) throw new Error('HS balance maths is wrong');

  const CAP_FIRST = 14;
  const CAP_NEXT = 21;
  const pages = [];
  rows.forEach((row, i) => {
    if (i < CAP_FIRST) { (pages[0] ||= []).push(row); return; }
    const pi = 1 + Math.floor((i - CAP_FIRST) / CAP_NEXT);
    (pages[pi] ||= []).push(row);
  });

  const docOpts = protectedPdf
    ? { userPassword: '', ownerPassword: 'owner-password-for-tests-only', permissions: { printing: 'highResolution', modifying: false, copying: true, annotating: true }, pdfVersion: '1.7' }
    : {};
  const doc = newDoc(docOpts);
  const X = { date: 40, details: 100, dep: 380, wd: 460, bal: 555 };
  let prevDate = null;

  pages.forEach((pageRows, pi) => {
    if (pi > 0) doc.addPage({ size: 'A4', margin: 0 });
    L(doc, NOTICE, 40, 14, 7);
    L(doc, 'Branch', 40, 30, 8); L(doc, 'TEST BRANCH', 100, 30, 8);
    L(doc, 'Bank Code', 330, 30, 8); L(doc, '000', 400, 30, 8);
    L(doc, 'Page', 470, 30, 8); L(doc, `${pi + 1} of ${pages.length}`, 505, 30, 8);
    L(doc, 'Account Number', 330, 44, 8); L(doc, '000-000000-000', 430, 44, 8);
    let y;
    if (pi === 0) {
      ['MR SAMPLE PERSON/', 'MISS TEST PERSON', 'FLAT 1, 1/F', 'EXAMPLE BUILDING', 'SAMPLE DISTRICT'].forEach((t, i) => L(doc, t, 40, 90 + i * 11, 8));
      L(doc, 'Date', 400, 170, 8); L(doc, `:${dayMonthYear(stmt)}`, 430, 170, 8);
      L(doc, 'Statement of Savings Account', 90, 205, 9, 'Helvetica-Bold');
      L(doc, 'SAMPLE NOTICE LINE FOR TESTING ONLY. NOT A REAL NOTICE.', 40, 225, 7);
      y = 255;
    } else {
      y = 100;
    }
    L(doc, 'Date', X.date, y, 8, 'Helvetica-Bold');
    L(doc, 'Transaction Details', X.details, y, 8, 'Helvetica-Bold');
    R(doc, 'Deposit', X.dep, y, 8, 'Helvetica-Bold');
    R(doc, 'Withdrawal', X.wd, y, 8, 'Helvetica-Bold');
    R(doc, 'Balance in HKD', X.bal, y, 8, 'Helvetica-Bold');
    y += 16;
    if (pi === 0) {
      L(doc, dayMon(prevStmt), X.date, y, 8);
      L(doc, 'B/F Balance', X.details, y, 8);
      R(doc, money(opening), X.bal, y, 8);
      y += 14;
    }
    pageRows.forEach((row) => {
      const sameDay = prevDate && iso(prevDate) === iso(row.date);
      if (!sameDay) L(doc, dayMon(row.date), X.date, y, 8); // later rows of the same day have no date
      L(doc, row.details, X.details, y, 8);
      if (row.in) R(doc, money(row.in), X.dep, y, 8);
      if (row.out) R(doc, money(row.out), X.wd, y, 8);
      if (row.balancePrinted) R(doc, money(row.balance), X.bal, y, 8);
      y += 11;
      L(doc, row.ref, X.details, y, 7);
      y += 13;
      prevDate = row.date;
    });
    if (pi === pages.length - 1) {
      y += 4;
      L(doc, dayMon(stmt), X.date, y, 8);
      L(doc, 'C/F Balance', X.details, y, 8);
      R(doc, money(closing), X.bal, y, 8);
      y += 30;
      L(doc, 'Transaction Summary', X.details, y, 8, 'Helvetica-Bold');
      R(doc, money(totalIn), X.dep, y, 8, 'Helvetica-Bold');
      R(doc, money(totalOut), X.wd, y, 8, 'Helvetica-Bold');
      L(doc, 'Important Notes', 200, 745, 8, 'Helvetica-Bold');
      ['This is a sample note for tests only.', 'It is not from any bank.', 'Customer Service Hotline   0000 0000 (sample)', 'e-Banking   example.invalid/e-Banking'].forEach((t, i) => L(doc, t, 120, 760 + i * 11, 7));
    }
  });

  await save(doc, `${file}.pdf`);
  writeJson(`${expectedFile || file}.expected.json`, {
    note: 'All data is fake. Amounts are integer minor units (cents). Negative = money out. The multi-page layout is an ASSUMPTION until a real long statement is seen.',
    profile: 'hangseng-hk-statement',
    currency: 'HKD',
    statementDate: iso(stmt),
    openingBalanceDate: iso(prevStmt),
    openingBalanceMinor: opening,
    closingBalanceMinor: closing,
    totalDepositsMinor: totalIn,
    totalWithdrawalsMinor: totalOut,
    pageCount: pages.length,
    ownerProtected: !!protectedPdf,
    expect: { balanceCheck: 'pass' },
    transactions: rows.map((row) => ({
      date: iso(row.date),
      descriptionLines: [row.details, row.ref],
      amountMinor: row.in ? row.in : -row.out,
      balanceAfterMinor: row.balance,
      balancePrintedOnRow: row.balancePrinted,
    })),
  });
  console.log(`ok ${file}.pdf (${rows.length} rows, ${pages.length} pages${protectedPdf ? ', owner-protected' : ''})`);
}

// ---------- PDF with no text layer ----------
async function makeNoText() {
  const doc = newDoc();
  doc.rect(40, 40, 515, 40).stroke();
  for (let i = 0; i < 20; i++) doc.moveTo(40, 100 + i * 20).lineTo(555, 100 + i * 20).stroke();
  await save(doc, 'no-text-layer.pdf');
  writeJson('no-text-layer.expected.json', { note: 'A PDF with only lines. It has no text. The reader must show: scanned or no-text PDF not supported.', expect: { result: 'no_text_layer' } });
  console.log('ok no-text-layer.pdf');
}

// ---------- make all files ----------
await makeAnz({ file: 'anz-nz-basic', seed: 101, start: utc(2026, 3, 1), end: utc(2026, 4, 30), opening: 250000, count: 72, dupAt: [8, 30] });
await makeAnz({ file: 'anz-nz-year-cross', seed: 202, start: utc(2026, 12, 15), end: utc(2027, 1, 14), opening: 180000, count: 30, dupAt: [12] });
await makeAnz({ file: 'anz-nz-bad-balance', seed: 101, start: utc(2026, 3, 1), end: utc(2026, 4, 30), opening: 250000, count: 72, dupAt: [8, 30], tamper: { row: 20, newOut: 99999 } });
await makeHs({ file: 'hangseng-hk-basic', seed: 303, prevStmt: utc(2026, 9, 22), stmt: utc(2026, 10, 22), opening: 1200000, count: 46 });
await makeHs({ file: 'hangseng-hk-year-cross', seed: 404, prevStmt: utc(2026, 12, 22), stmt: utc(2027, 1, 22), opening: 800000, count: 12 });
await makeHs({ file: 'hangseng-hk-owner-protected', expectedFile: 'hangseng-hk-owner-protected', seed: 303, prevStmt: utc(2026, 9, 22), stmt: utc(2026, 10, 22), opening: 1200000, count: 46, protectedPdf: true });
await makeNoText();
