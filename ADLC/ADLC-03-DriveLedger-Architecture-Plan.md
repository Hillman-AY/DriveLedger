# ADLC-03: DriveLedger — Architecture Plan

> **Project:** DriveLedger · **Status:** Draft v0.2 · **Date:** 2026-12-01
> **ADLC phase:** 3 — Design
> **Related files:** [ADLC-01](ADLC-01-DriveLedger-Project-Charter.md) · [ADLC-02](ADLC-02-DriveLedger-Scope-Revision-and-Plan.md) · [ER Diagram](ADLC-03a-ER-Diagram.md) · [User Diagrams](ADLC-03b-User-Diagrams.md)

---

## 1. Design principles

1. **Local-first.** The app reads and writes IndexedDB first. The screen is always fast and works offline.
2. **Drive is the synced copy.** Google Drive holds the user's data. The app does not wait for Drive on every action.
3. **No backend server.** The app is static files. No server stores user data.
4. **Rules first, AI optional.** PDF and CSV import use rules and a balance check.
5. **Check money data.** Every import passes a balance check and user confirmation.
6. **Sync is not backup.** Keep a separate manual backup.
7. **Clean code.** Use MVVM, layers, SOLID, and tests (see sections 3 and 4).
8. **Encrypt local data.** Records in IndexedDB are encrypted. The key stays in memory.
9. **Separate features.** Statement import and warranty are two different features. They have their own screens, use cases and Drive folders.

## 2. System overview

```mermaid
flowchart TB
    subgraph Host["Static hosting (GitHub Pages)"]
        Files["HTML, JS, CSS, manifest, service worker"]
    end

    subgraph Device["User device (browser / PWA)"]
        Pres["Presentation layer<br/>Views + ViewModels"]
        Dom["Domain layer<br/>Entities, Use cases, Repository interfaces"]
        Data["Data layer<br/>Repository implementations, Sync engine"]
        Infra["Infrastructure<br/>pdf.js, ZIP, AI providers, Calendar client"]
        IDB[("IndexedDB<br/>main local database")]
        SW["Service worker<br/>offline cache"]
    end

    subgraph Google["User's own Google account"]
        Auth["Google sign-in (OAuth)"]
        Drive[("Google Drive<br/>DriveLedger folder")]
        Cal["Google Calendar"]
    end

    subgraph Opt["Optional AI (user's choice)"]
        Ollama["Local Ollama"]
        Gemini["Gemini API (user's key)"]
    end

    Files -->|"first load"| SW
    Pres --> Dom
    Data --> Dom
    Data --> IDB
    Data <-->|"Drive API, drive.file"| Drive
    Infra --> Cal
    Pres --> Auth
    Dom --> Infra
    Infra -.->|"fallback only"| Ollama
    Infra -.-> Gemini
```

Data moves only between the **user's device** and the **user's own Google account**. The hosting service sends only static files.

## 3. Code design: MVVM with layers

### 3.1 Why MVVM

- React already uses **one-way data flow** and **hooks**. This fits **MVVM** (Model–View–ViewModel) very well.
- In classic **MVC**, the Controller handles user input and updates the View. In React, components already do both jobs. A separate controller adds extra code with little benefit.
- MVVM keeps the **View simple** (only shows data and sends user actions). The **ViewModel** holds screen state and screen logic. This makes screen logic easy to test **without a browser**.

### 3.2 The three parts

| Part | Job | In this project | May import from |
|---|---|---|---|
| **View** | Show data. Send user actions. No business rules. | React components | ViewModel only |
| **ViewModel** | Hold screen state. Run screen commands. Turn Model data into display data. | Custom hooks (for example `useTransactionListViewModel`) and small stores | Domain (use cases) |
| **Model** | Business rules and data access | Domain layer + Data layer | Domain: nothing outside itself. Data: Domain. |

### 3.3 Layers and the dependency rule

```mermaid
flowchart TB
    V["View<br/>React components"] --> VM["ViewModel<br/>hooks and stores"]
    VM --> UC["Domain: Use cases"]
    UC --> E["Domain: Entities and pure services<br/>(warranty dates, balance check, merge)"]
    UC --> RI["Domain: Repository interfaces"]
    DR["Data: Repository implementations<br/>(Dexie, Drive)"] -.->|"implements"| RI
    DR --> DS["Data sources<br/>IndexedDB, Drive client, mappers"]
    INF["Infrastructure adapters<br/>pdf.js, ZIP, Calendar, AI"] -.->|"implements"| RI
```

**Dependency rule:** arrows point **inward** to the Domain. The Domain does **not** import React, Dexie, pdf.js or any Google library. This means business rules can be tested fast and can be reused in a future phone app.

### 3.4 Example: adding a transaction

```mermaid
classDiagram
    class TransactionListView {
        +render()
    }
    class useTransactionListViewModel {
        +transactions
        +isLoading
        +error
        +addTransaction(input)
    }
    class AddTransactionUseCase {
        +execute(input) Result
    }
    class TransactionRepository {
        <<interface>>
        +save(tx)
        +findByMonth(month)
    }
    class DexieTransactionRepository {
        +save(tx)
        +findByMonth(month)
    }
    class OutboxService {
        +enqueue(change)
    }
    TransactionListView --> useTransactionListViewModel : uses
    useTransactionListViewModel --> AddTransactionUseCase : calls
    AddTransactionUseCase --> TransactionRepository : depends on
    AddTransactionUseCase --> OutboxService : queues sync
    DexieTransactionRepository ..|> TransactionRepository : implements
```

```mermaid
sequenceDiagram
    autonumber
    participant V as View
    participant VM as ViewModel
    participant UC as Use case
    participant R as Repository
    participant DB as IndexedDB
    participant S as Sync engine

    V->>VM: user presses Save
    VM->>UC: execute(input)
    UC->>UC: validate input (domain rules)
    UC->>R: save(transaction)
    R->>DB: write record
    UC->>S: enqueue change
    UC-->>VM: Result.ok
    VM-->>V: state updates, screen refreshes
    S-->>S: upload to Drive later
```

## 4. Best practices we will follow

| Area | Practice |
|---|---|
| **SOLID** | One job per class or module. Depend on interfaces, not on tools. |
| **Repository pattern** | Domain talks to `TransactionRepository`, not directly to Dexie or Drive. |
| **Strategy pattern** | Bank profiles and AI providers are swappable strategies behind one interface. |
| **Adapter pattern** | Google Drive, Calendar, pdf.js and ZIP are wrapped in small adapters. |
| **Command / Outbox pattern** | Each change is queued as a command so sync can retry safely. |
| **Dependency injection** | One **composition root** (`src/app`) creates objects and passes them in. No hidden global state. |
| **Validation at the edges** | Use `zod` for data from Drive, files and user input. Inside the app, use typed entities. |
| **Error handling** | Use a `Result` type for expected errors (for example "balance check failed"). Use exceptions only for real bugs. |
| **Immutability** | Entities are not changed in place. Updates create a new object with a new `updatedAt`. |
| **Money** | Store amounts as **integers** (minor units like cents). Format only for display. |
| **Time** | Store UTC timestamps. Store calendar dates as `YYYY-MM-DD` text. |
| **Testing** | Many unit tests (domain, ViewModels). Some integration tests (repositories, sync). Few end-to-end tests (Playwright). |
| **Quality gates** | TypeScript `strict`, ESLint, Prettier, and CI that must pass before merge. |
| **Git** | Small pull requests, conventional commit messages, one ADR for each big decision. |
| **Accessibility and i18n** | Use semantic HTML and keyboard support. Keep all text in translation files. |
| **Security** | Strict Content Security Policy, no secrets in code, tokens in memory only. |

## 5. Technology choices (proposed)

| Area | Choice | Reason |
|---|---|---|
| UI | React + TypeScript + Vite | Familiar, typed, fast build |
| PWA | `vite-plugin-pwa` (Workbox) | Install and offline cache |
| Local database | IndexedDB via **Dexie** | Simple queries and live updates |
| ViewModel state | Hooks + Zustand (or React Query) | Small and testable |
| PDF | `pdfjs-dist` | Reads text and positions in the browser |
| Validation | `zod` | Safe parsing at boundaries |
| ZIP | `fflate` | Small and fast |
| Dates | `date-fns` | Month end and leap year handling |
| Charts | Recharts | Simple charts |
| Tests | Vitest, Testing Library, Playwright | Unit, component, end-to-end |
| Sign-in | Google Identity Services | Works without a server |
| Encryption | Web Crypto API (PBKDF2 + AES-GCM) | Built into the browser, no extra library |

## 6. Data layers

| Place | What is stored | Role |
|---|---|---|
| IndexedDB | All business data, outbox, sync info (**encrypted**) | **Main database at run time** |
| Drive JSON | `config`, monthly transactions, `imports`, `warranties` | Synced copy for many devices |
| Drive files | Warranty receipts and backups only | Optional files |
| Memory only | Access token, PDF password | Never saved to disk |

**Drive folder**
```
DriveLedger/
├── config.json
├── transactions/
│   └── YYYY-MM.json
├── imports.json
├── warranties.json
├── warranty-receipts/        # receipt files, named by date and product
└── backups/
```

### 6.1 Local encryption

- **Key:** made from the user's passphrase with PBKDF2 (high iteration count, random salt stored in IndexedDB). The key is kept in memory only and is cleared when the app locks.
- **Records:** each record is saved as `{ id, month, updatedAt, iv, ciphertext }`. Only these plain fields are indexed. All other fields are inside the ciphertext (AES-GCM, a new random `iv` for each write).
- **Queries:** the app decrypts one month at a time and filters in memory. For one person this is fast enough.
- **Lock:** the app asks for the passphrase when it opens and locks after a time of no use. Sync runs only while unlocked.
- **Drive copy:** stays as normal JSON in version 1. If the passphrase is lost, the user can sign in again, reload the data from Drive and set a new passphrase. Changes that were not synced would be lost.
- **Sync flow:** download from Drive → merge → encrypt → save locally. Local records → decrypt in memory → upload as JSON.
- **Backup:** ZIP files can be encrypted with the same passphrase (optional).
- **Limit:** this protects data on a lost or shared device. It does not protect against bad code that runs inside the app, so keep the strict CSP and few dependencies.

### 6.2 Currency

- Each **account** has one currency (ISO 4217 code, for example `NZD` or `HKD`). All transactions and import balances of that account use this currency.
- Transactions have **no** currency field. They use the currency of their account. A statement is read in the currency of the account the user picks.
- `amountMinor` uses the minor unit of the currency (for most currencies this is cents with 2 decimals; some currencies have 0 or 3). The shared money helper reads the number of decimals from the currency code.
- **Reports and the dashboard group totals by currency.** The app never adds different currencies together. There is no exchange-rate conversion in version 1.
- Transfers between accounts with different currencies are not supported in version 1.

## 7. Sync engine

### Rules
- **Write path:** every change goes to IndexedDB and to the **outbox**. The screen updates at once.
- **Upload:** while the app is open, changes upload a few seconds later (debounce). If offline, they wait.
- **On app open:** show local data first. Then do a **light check** on Drive (Changes API or `modifiedTime`). Download only files that changed.
- **App closed:** background sync is **not reliable**. iOS has no Background Sync. The sign-in token lasts about an hour, and there is no server to renew it. The app shows "N changes not synced" and uploads first the next time it opens.

### Merge rules (per record)
- Each record has `id`, `updatedAt`, `deletedAt` (tombstone) and `rev`.
- Same `id` on both sides → the **newer `updatedAt` wins** (last write wins).
- A newer tombstone means "deleted".
- If both sides changed the same record after the last sync, the newer one wins and the app writes an entry in the **conflict log**.
- Keep tombstones about 90 days, then remove them.

### Upload steps
1. If the remote `headRevisionId` changed, download the remote file.
2. Merge with local data.
3. Check the remote revision again. If it changed, repeat steps 1–2.
4. Upload.

> **Known limit:** Drive has no atomic compare-and-write. A very small race window remains between steps 3 and 4. For personal or family use this is acceptable. The worst case is losing one recent edit. Backups and Drive version history cover this.

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant App as App
    participant DB as IndexedDB
    participant Sync as Sync engine
    participant Drive as Google Drive

    U->>App: change a transaction
    App->>DB: save record and outbox item
    DB-->>App: screen updates now
    Note over Sync: wait a few seconds
    Sync->>DB: read outbox
    Sync->>Drive: check file revision
    alt remote file changed
        Drive-->>Sync: download remote JSON
        Sync->>Sync: merge by record
        Sync->>DB: save merged data
    end
    Sync->>Drive: upload merged JSON
    Drive-->>Sync: OK
    Sync->>DB: clear outbox, save sync info
    Sync-->>App: status "synced"
```

### Sign-in and tokens
- Use the Google Identity Services token model. No client secret is needed in the browser.
- Renew the token quietly while the app is open. If that fails, ask the user to sign in again.

## 8. Import pipeline (PDF and CSV)

```mermaid
flowchart LR
    A["User picks PDF or CSV"] --> B{"File type"}
    B -->|CSV| C["Map columns"]
    B -->|PDF| D["pdf.js reads text and positions<br/>(ask for password if needed)"]
    D --> E{"Has text layer?"}
    E -->|No| X["Show message: scanned PDF not supported<br/>(optional AI fallback)"]
    E -->|Yes| F["Group text into lines by y position"]
    F --> G["Bank profile: keywords for start, end, skip"]
    G --> H["Row rules: an amount in the money-in or money-out column starts a row,<br/>a missing date uses the date above, extra lines join the row above"]
    C --> I["Standard transactions"]
    H --> I
    I --> J{"Balance check passes?"}
    J -->|No| K["Show the difference. Do not save."]
    J -->|Yes| L["Duplicate check: file hash, first and last record, each row"]
    L --> M["Preview table"]
    M --> N["User confirms"]
    N --> O["Save to IndexedDB and log the import"]
    O --> P["Sync to Drive"]
```

- Bank rules live in **profile files (JSON)**, not in code. This uses the **Strategy pattern**.
- Only the **file hash** is saved, not the PDF (unless the user turns on "Keep original PDF").
- **Import log:** every upload adds a row with the file name, the first and last transaction, the statement dates and the file hash.
- **Duplicate rule:** if the first and last transaction match an earlier import, or the file hash matches, the file is marked **duplicate**. Nothing is saved. The attempt stays in the log.
- **Overlap rule:** a single transaction that already exists is marked as a duplicate row and cannot be saved.
- **Findings from real samples:** see [ADLC-05](ADLC-05-Bank-Statement-Findings.md).
- **First bank profiles:** ANZ (New Zealand, NZD) and Hang Seng Bank (Hong Kong) (HKD). Other banks come later. Each profile has a default currency that must match the account.
- Each import saves a `parserVersion`.

## 9. Warranty and reminders

Warranty is a **separate feature** from statement import. It has its own screens, use cases (`src/domain/usecases/warranty`), repositories and Drive folder. It does not share the import pipeline.

- The user enters product, purchase date and months. The app calculates the end date (handles month end and leap years).
- **Receipt upload:** the user uploads a file and marks it as a warranty receipt. Any file type is fine (PDF or image). The app stores the file and does not read it.
- The file goes straight into Drive `warranty-receipts/`. The name is `<purchase date>_<product>_ends-<end date>.<ext>`, for example `2026-11-20_dyson-v15_ends-2028-11-20.pdf`. If the name already exists, add `-2`. If the warranty is edited, the app renames the file.
- A **warranty table** shows product, purchase date, end date, receipt file name and status. It is saved in `warranties.json`.
- Reminder order: (1) in-app list, (2) Google Calendar event 90, 30 and 7 days before, (3) `.ics` file as backup.
- **After the end date,** the app **asks** if the receipt file should be removed. If the user says yes, the app removes the file from Google Drive. The default is the Drive trash (restore for 30 days). The user can choose **Delete forever** to free space at once. There is no automatic delete. The question appears the next time the user opens the app.
- If a warranty is edited or deleted, its Calendar event is updated or deleted too.

## 10. Backup and restore

- **Backup:** export all data (with schema version) to a ZIP file. Download it or save it in Drive `backups/YYYY-MM-DD/`.
- **Restore:** check schema version and checksum. Make a snapshot of the current data first. Offer **merge** or **replace**.
- Drive version history is a second safety net.

## 11. Optional AI provider

```ts
interface ExtractionProvider {
  id: string;
  isAvailable(): Promise<boolean>;
  extractTransactions(input: { text?: string; images?: Blob[] }): Promise<ExtractedTransaction[]>;
}
```

- Off by default. The user turns it on.
- Used only for scanned PDFs or when rules fail.
- Output goes through the same balance check and user confirmation.
- API keys stay in the user's browser only.
- Local Ollama works only on a computer, and browsers may limit access to `localhost`. Test this before building.

## 12. Security and privacy

| Topic | Plan |
|---|---|
| Google permissions | `drive.file` only. Add `calendar.events` only if the user wants Calendar reminders. |
| Token and PDF password | Memory only |
| Local data | **Encrypted from version 1** (see section 6.1). Offer "Sign out and clear local data". |
| Content Security Policy | Strict. No inline scripts. |
| Third-party scripts | As few as possible. Lock versions. Review often. |
| Persistent storage | Call `navigator.storage.persist()`. On iOS, ask the user to install to the home screen. |
| Logs | Never log amounts, descriptions or file names |

## 13. Deployment

```mermaid
flowchart LR
    Dev["Push to GitHub"] --> CI["GitHub Actions<br/>lint, test, build"]
    CI --> Pages["GitHub Pages<br/>static HTTPS site"]
    Pages --> User["User opens the URL<br/>and installs the PWA"]
```

- Personal or family use: keep Google OAuth in Testing mode and add test users.
- Public use: Google verification is needed. A Google Play listing is possible later with a TWA wrapper.

## 14. Project folder layout

```
driveledger/
├── ADLC/                      # these reports
├── src/
│   ├── app/                   # composition root, providers, routes, DI
│   ├── presentation/
│   │   ├── views/             # React components and pages (no business rules)
│   │   └── viewmodels/        # hooks and stores, one per screen
│   ├── domain/
│   │   ├── entities/          # Transaction, Warranty, Account, ...
│   │   ├── usecases/          # AddTransaction, ImportStatement, ...
│   │   ├── services/          # pure logic: balance check, warranty date, merge
│   │   └── repositories/      # interfaces only
│   ├── data/
│   │   ├── local/             # Dexie schema and queries
│   │   ├── remote/            # Drive client, Calendar client
│   │   ├── repositories/      # implementations of domain interfaces
│   │   ├── sync/              # outbox, merge runner, scheduler
│   │   └── mappers/           # DTO <-> entity, zod schemas
│   ├── infrastructure/
│   │   ├── pdf/               # pdf.js adapter
│   │   ├── profiles/          # bank profile JSON files
│   │   ├── ai/                # optional providers
│   │   ├── backup/            # ZIP export and import
│   │   ├── crypto/            # Web Crypto: key from passphrase, encrypt and decrypt
│   │   └── pwa/               # service worker setup
│   └── shared/                # Result type, errors, date and money helpers
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── e2e/
│   └── fixtures/              # synthetic (fake) PDFs and CSVs only; real files never go in the repo
└── public/
```

## 15. Architecture decisions (ADR summary)

| # | Decision | Why | Trade-off |
|---|---|---|---|
| ADR-1 | Local-first with IndexedDB | Fast, works offline | Needs sync and merge code |
| ADR-2 | No backend server | Privacy, zero cost | No background push or sync |
| ADR-3 | Monthly JSON files | Small files, fewer conflicts | Cross-month search uses the local database |
| ADR-4 | Per-record last-write-wins with tombstones | Simple, fits personal use | A rare same-time edit can lose one change |
| ADR-5 | Rules plus balance check, AI optional | Accurate, fast, private | One profile per bank |
| ADR-6 | Save file hash, not the PDF | Privacy and space | Cannot re-read old files |
| ADR-7 | Keep receipts for warranty items only | Needed for claims | Small Drive use |
| ADR-8 | Calendar reminders plus `.ics` | Works without a server | Sensitive permission; token limits |
| ADR-9 | Money as integers | No rounding errors | Needs formatting for display |
| ADR-10 | **MVVM with layered (clean) architecture** | Fits React; testable; easy to reuse later | More files and interfaces to write |
| ADR-11 | Encrypt local data with a passphrase (AES-GCM, PBKDF2) | Protects data on a lost or shared device | Unlock step; records found by `id` and `month` only; sync only when unlocked |
| ADR-12 | Duplicate check uses an import log, first and last record, and file hash | Simple and visible to the user | Partial overlaps need the per-row check |
| ADR-13 | One person; **one currency per account**, no conversion | Statements are in the account's currency; no exchange-rate data is needed | Totals are grouped by currency; transfers between currencies are not supported yet |
| ADR-14 | Warranty is a separate feature with its own Drive folder | Different data and flow from statements | Some extra code |
| ADR-15 | First two bank profiles: ANZ (New Zealand) and Hang Seng Bank (Hong Kong) | Owner's test accounts | Real samples received; synthetic test PDFs needed |

## 16. Effect on milestones

M1 builds the MVVM skeleton, the encrypted local database and the unlock screen. M2 adds sync. M3 adds backup and reports. M4 adds import. M5 adds warranty and reminders. See ADLC-02 section 8.

## 17. Open questions

1. May we make **synthetic** test PDFs (fake data, same layout as each bank)? Real statements stay on your computer only. (Recommended: yes.)
2. Should the Drive copy also be encrypted? (Default: no, see section 6.1.)
3. Is last-write-wins enough? (Assumed yes for one person. No conflict screen in version 1.)
