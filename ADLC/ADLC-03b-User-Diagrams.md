# ADLC-03b: DriveLedger — User Diagrams

> **Status:** Draft v0.2 · **Date:** 2026-12-01 · **Part of:** [ADLC-03 Architecture Plan](ADLC-03-DriveLedger-Architecture-Plan.md)

This file shows the app from the user's side: who uses it, what they do, and how each flow works. Each flow also shows which MVVM part does the work.

## 1. Actors

| Actor | Description |
|---|---|
| **User (ledger owner)** | Owns the Google account and the Drive folder. The main person using the app. |
| **Google services** | Sign-in, Drive and Calendar (outside systems). |
| **AI provider (optional)** | Local Ollama or Gemini. The user turns it on. |

## 2. Use case diagram

```mermaid
flowchart LR
    User(["User"])
    Google(["Google services<br/>Sign-in, Drive, Calendar"])
    AI(["AI provider<br/>(optional)"])

    subgraph App["DriveLedger"]
        direction TB
        subgraph Acc["Account and settings"]
            UC1["Sign in with Google and pick the ledger folder"]
            UC2["Manage accounts and categories"]
            UC3["Install as a PWA"]
        end
        subgraph Tx["Transactions"]
            UC4["Add, edit and delete a transaction"]
            UC5["Import a PDF bank statement"]
            UC6["Import a CSV file"]
            UC7["Preview, check and confirm import"]
            UC8["Search and filter"]
            UC9["See monthly and category reports"]
        end
        subgraph War["Warranty"]
            UC10["Add a warranty"]
            UC11["Upload a warranty receipt (PDF or image)"]
            UC12["See warranties that end soon"]
            UC13["Get an expiry reminder"]
            UC14["Review and clean up ended warranties"]
        end
        subgraph Data["Data and sync"]
            UC15["See sync status"]
            UC16["Make a manual backup"]
            UC17["Restore a backup"]
            UC18["Sign out and clear local data"]
            UC19["Unlock the app with the passphrase"]
        end
    end

    User --> UC1 & UC2 & UC3
    User --> UC4 & UC5 & UC6 & UC8 & UC9
    User --> UC10 & UC12 & UC14
    User --> UC15 & UC16 & UC17 & UC18 & UC19

    UC5 -.->|include| UC7
    UC6 -.->|include| UC7
    UC10 -.->|extend| UC11
    UC10 -.->|include| UC13

    UC1 --- Google
    UC15 --- Google
    UC11 --- Google
    UC13 --- Google
    UC16 --- Google
    UC14 --- Google
    UC5 -.->|"fallback: scanned PDF or parse failure"| AI
```

## 3. User journeys

### 3.1 First use
```mermaid
flowchart TD
    A["Open the web address"] --> B["Show intro and install hint<br/>(iOS: how to Add to Home Screen)"]
    B --> C["Press Sign in with Google"]
    C --> D["Allow Drive access (drive.file)"]
    D --> D2["Create a passphrase for local encryption"]
    D2 --> E{"DriveLedger folder exists?"}
    E -->|Yes| F["Download config and monthly data to the device"]
    E -->|No| G["Create the folder and starter config"]
    G --> H["Set up accounts (each with a currency) and default categories"]
    F --> I["Open the home screen"]
    H --> I
    I --> J["Ask for persistent storage and suggest installing the PWA"]
```

### 3.2 Daily use
```mermaid
flowchart TD
    A["Open the app and unlock with the passphrase<br/>(then fast, uses local data)"] --> B["Check Drive for updates in the background"]
    A --> C["Add a transaction"]
    C --> D["Enter date, amount, category, note"]
    D --> E["Save: screen updates at once"]
    E --> F["Sync in the background, status: synced"]
    B --> G{"Remote changes?"}
    G -->|Yes| H["Merge and refresh the screen"]
    G -->|No| I["Keep working"]
```

### 3.3 Import a bank statement (PDF)
```mermaid
flowchart TD
    A["Pick a PDF"] --> B{"Needs a password?"}
    B -->|Yes| C["Enter password (kept in memory only)"]
    B -->|No| D["Read the file in the browser"]
    C --> D
    D --> E{"Transactions found?"}
    E -->|No text layer| X1["Message: scanned PDF not supported<br/>(optional AI, user must turn it on)"]
    E -->|Reader failed| X2["Message: bank format not supported or layout changed"]
    E -->|Yes| F["Balance check"]
    F -->|Fails| G["Show the difference.<br/>User can fix rows or cancel."]
    F -->|Passes| DUP{"Same file? Same hash, or same first and last transaction?"}
    DUP -->|Yes| X3["Mark as duplicate. Do not save. Log the upload."]
    DUP -->|No| H["Show preview table<br/>and mark repeated rows"]
    G --> H
    H --> I["User changes categories and removes rows"]
    I --> J["User confirms"]
    J --> K["Save import log (hash only) and sync"]
```

### 3.4 Warranty from add to clean-up (separate from statement import)
```mermaid
flowchart TD
    A["Open the Warranty screen"] --> B["Add a warranty:<br/>product, purchase date, months"]
    B --> C["App calculates the end date"]
    C --> D{"Upload a receipt?"}
    D -->|Yes| E["Pick any file (PDF or image)<br/>and mark it as a warranty receipt"]
    E --> F["Save to Drive warranty-receipts/<br/>name: purchase date, product, end date"]
    D -->|No| G["Save details only"]
    F --> H["Add a row to the warranty table"]
    G --> H
    H --> I["Create reminders<br/>(Calendar event, .ics file, in-app)"]
    I --> J["Reminders 90, 30 and 7 days before the end"]
    J --> K["Next app open after the end date"]
    K --> L["Show the ended items"]
    L --> M{"Remove the receipt file?"}
    M -->|Yes| N["Remove from Google Drive<br/>(trash by default, or Delete forever)<br/>Warranty becomes archived"]
    M -->|No| O["Keep it. Ask again later."]
```

### 3.5 Backup and restore
```mermaid
flowchart TD
    A["Settings: Backup"] --> B["Press Back up now"]
    B --> C["Pack data into a ZIP file"]
    C --> D{"Where to save?"}
    D -->|Download| E["Save on this device"]
    D -->|Drive| F["Save in backups/date/"]

    R["Settings: Restore"] --> S["Pick a ZIP or backup folder"]
    S --> T["Check schema version and checksum"]
    T --> U["Make a snapshot of current data"]
    U --> V{"Restore mode"}
    V -->|Merge| W["Merge by record"]
    V -->|Replace| X["Clear and import"]
    W --> Y["Done, then sync to Drive"]
    X --> Y
```

## 4. Key sequences

### 4.1 Offline changes, then back online
```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant A as App
    participant DB as IndexedDB
    participant D as Drive

    Note over U,D: User is offline
    U->>A: add 3 transactions
    A->>DB: save and queue in outbox
    A-->>U: show "3 changes not synced"
    Note over U,D: Network is back
    A->>D: check remote version
    D-->>A: remote has changes
    A->>A: merge (last write wins, tombstones)
    A->>D: upload merged data
    A->>DB: clear outbox
    A-->>U: show "synced"
```

### 4.2 Two devices change data
```mermaid
sequenceDiagram
    autonumber
    participant P as Computer
    participant D as Drive
    participant M as Phone

    P->>D: sync (transaction X amount changed)
    M->>M: offline: edit note on transaction Y
    M->>D: back online, sees newer remote file
    D-->>M: download latest monthly JSON
    M->>M: merge: X from remote, Y from local
    M->>D: upload merged result
    Note over M: If both sides changed the same record,<br/>the newer updatedAt wins and a conflict log entry is saved
```

### 4.3 Which MVVM part does what (import screen)
```mermaid
sequenceDiagram
    autonumber
    participant V as ImportView
    participant VM as useImportViewModel
    participant UC as ImportStatementUseCase
    participant P as StatementParser (adapter)
    participant R as TransactionRepository

    V->>VM: user picks a file
    VM->>UC: execute(file, password)
    UC->>P: parse(file)
    P-->>UC: raw rows
    UC->>UC: balance check and duplicate check (domain rules)
    UC-->>VM: Result with preview
    VM-->>V: show preview table
    V->>VM: user presses Confirm
    VM->>UC: commit(preview)
    UC->>R: save transactions
    UC-->>VM: Result.ok
    VM-->>V: show success message
```

## 5. Screen list (for UI design)

| Screen | Main content | ViewModel |
|---|---|---|
| Sign in and intro | Google sign-in, PWA install hint | `useAuthViewModel` |
| Unlock | Passphrase entry, auto-lock | `useUnlockViewModel` |
| Dashboard | This month's money in and out (grouped by currency), category split, warranties ending soon, sync status | `useDashboardViewModel` |
| Transactions | Filter, search, add, edit | `useTransactionListViewModel` |
| Import | File pick, password, preview, check result, confirm | `useImportViewModel` |
| Reports | Monthly trend, category analysis | `useReportViewModel` |
| Warranty | List by end date, details, receipt, reminders, clean-up | `useWarrantyViewModel` |
| Settings | Accounts (with currency), categories, backup and restore, AI options, sign out and clear data | `useSettingsViewModel` |
| Sync status | Unsynced items, conflict log, retry | `useSyncStatusViewModel` |

## 6. Decisions and open questions

**Decided:** one person and one Drive folder; one currency per account (NZD and HKD for the tests); ANZ and Hang Seng Bank (Hong Kong) first; encrypted local data; no budget feature for now.

**Open:**
1. Which reports are needed? (Monthly, yearly, by category, by account.)
