# ADLC-03a: DriveLedger — ER Diagram and Data Dictionary

> **Status:** Draft v0.2 · **Date:** 2026-12-01 · **Part of:** [ADLC-03 Architecture Plan](ADLC-03-DriveLedger-Architecture-Plan.md)

Data is stored as **JSON files on Drive** and in **IndexedDB**. It is not a relational database. This ER diagram is a **logical model**. It defines the entities, fields and links. Links use `id` values.

## 1. ER diagram (synced data)

```mermaid
erDiagram
    CONFIG ||--o{ ACCOUNT : defines
    CONFIG ||--o{ CATEGORY : defines
    CATEGORY |o--o{ CATEGORY : "parent of"
    ACCOUNT ||--o{ TRANSACTION : has
    CATEGORY |o--o{ TRANSACTION : classifies
    IMPORT_RECORD |o--o{ TRANSACTION : produced
    ACCOUNT ||--o{ IMPORT_RECORD : "imported into"
    TRANSACTION |o--o{ WARRANTY : "linked purchase"
    WARRANTY ||--o{ REMINDER : schedules
    WARRANTY |o--o| RECEIPT_FILE : "optional receipt"

    CONFIG {
        string id PK "fixed value: config"
        int schemaVersion
        string defaultCurrency "default for new accounts"
        string locale
        string timezone
        datetime updatedAt
    }

    ACCOUNT {
        string id PK
        string name
        string type "bank, credit_card, cash, ewallet"
        string currency "ISO 4217 code, for example NZD or HKD"
        string bankProfileId "which bank profile reads its PDFs"
        boolean archived
        datetime createdAt
        datetime updatedAt
        datetime deletedAt "tombstone"
    }

    CATEGORY {
        string id PK
        string parentId FK "can be empty"
        string name
        string kind "expense, income, transfer"
        string colorHex
        boolean archived
        datetime updatedAt
        datetime deletedAt "tombstone"
    }

    TRANSACTION {
        string id PK
        string accountId FK
        string categoryId FK "can be empty"
        string importId FK "can be empty"
        date date "posting date"
        date originalDate "date on the card, if the bank shows it"
        string month "YYYY-MM, chooses the Drive file"
        int amountMinor "signed integer, expense is negative"
        string description
        string merchant
        string notes
        string source "manual, pdf, csv"
        string typeCode "bank code such as VT or EP, if shown"
        int balanceAfterMinor "balance after this row, if the statement shows it"
        string dedupeKey "hash of date, amount, text, balance after (if shown) and the count of same rows that day"
        datetime createdAt
        datetime updatedAt
        datetime deletedAt "tombstone"
        int rev
    }

    IMPORT_RECORD {
        string id PK
        string accountId FK
        string fileHash "SHA-256; the file is not saved"
        string fileName "name of the uploaded PDF"
        string firstTxKey "dedupeKey of the first transaction"
        string lastTxKey "dedupeKey of the last transaction"
        string status "imported or duplicate_blocked"
        string duplicateOfImportId "set when blocked"
        date periodStart
        date periodEnd
        int openingBalanceMinor
        int closingBalanceMinor
        int txCount
        string parserVersion
        string bankProfileId
        string validationStatus "passed, forced_by_user"
        datetime importedAt
    }

    WARRANTY {
        string id PK
        string transactionId FK "can be empty"
        string productName
        string merchant
        date purchaseDate
        int warrantyMonths
        date expiryDate "calculated by the app"
        int amountMinor
        string currency "ISO 4217 code of the purchase"
        string serialNo
        string notes
        string status "active, expired, claimed, archived"
        int_array reminderDaysBefore "for example 90, 30, 7"
        datetime createdAt
        datetime updatedAt
        datetime deletedAt "tombstone"
    }

    REMINDER {
        string id PK
        string warrantyId FK
        date remindOn
        string channel "in_app, calendar, ics"
        string calendarEventId "can be empty"
        string state "pending, created, dismissed, done"
        datetime updatedAt
    }

    RECEIPT_FILE {
        string id PK
        string warrantyId FK
        string driveFileId
        string fileName "purchase date_product_ends-end date.ext"
        string mimeType
        int sizeBytes
        string sha256
        datetime uploadedAt
        datetime trashedAt "can be empty"
    }

    BACKUP_MANIFEST {
        string id PK
        int schemaVersion
        datetime createdAt
        string location "download or drive"
        int txCount
        int warrantyCount
        string checksum
    }
```

`BACKUP_MANIFEST` stands alone. It has no links to other entities.

## 2. Local-only entities (not sent to Drive)

```mermaid
erDiagram
    OUTBOX_ITEM {
        int seq PK "auto number"
        string entity "transactions, warranties, ..."
        string entityId
        string op "upsert or delete"
        datetime queuedAt
        int attempts
        string lastError
    }

    SYNC_META {
        string key PK "for example file:transactions/2026-11.json"
        string driveFileId
        string headRevisionId
        datetime lastSyncedAt
        string changesPageToken
    }

    CONFLICT_LOG {
        string id PK
        string entity
        string entityId
        string resolution "local_won or remote_won"
        string snapshotLocal
        string snapshotRemote
        datetime detectedAt
        boolean reviewed
    }

    DEVICE_STATE {
        string key PK
        string value "device id, persistent storage status, last opened time"
    }
```

## 3. Where each entity is stored

| Entity | IndexedDB store | Drive file | Synced? |
|---|---|---|---|
| CONFIG, ACCOUNT, CATEGORY | `config`, `accounts`, `categories` | `config.json` | Yes |
| TRANSACTION | `transactions` | `transactions/YYYY-MM.json` (by `month`) | Yes |
| IMPORT_RECORD | `imports` | `imports.json` | Yes |
| WARRANTY, REMINDER | `warranties`, `reminders` | `warranties.json` | Yes |
| RECEIPT_FILE | `receipts` (details only) | `warranty-receipts/<id>.<ext>` (the real file) | Yes (upload only) |
| BACKUP_MANIFEST | `backups` | `backups/YYYY-MM-DD/manifest.json` | Yes |
| OUTBOX_ITEM, SYNC_META, CONFLICT_LOG, DEVICE_STATE | own stores | none | No, local only |

## 4. Where each entity lives in the code (MVVM layers)

| Code part | Content | Folder |
|---|---|---|
| Domain entity | Plain typed object with business rules (for example `Transaction`) | `src/domain/entities` |
| Repository interface | `TransactionRepository`, `WarrantyRepository`, ... | `src/domain/repositories` |
| DTO and schema | JSON shape for Drive and IndexedDB, checked by `zod` | `src/data/mappers` |
| Mapper | Converts DTO ↔ entity | `src/data/mappers` |
| Repository implementation | Uses Dexie and the Drive client | `src/data/repositories` |
| View data | Display values made by a ViewModel (for example "$45.90") | `src/presentation/viewmodels` |

Keeping the entity, the stored shape and the display shape separate means a storage change does not break the screens.

## 5. Rules and indexes

### General rules
- **`id`:** UUID v4, made on the device. It works offline and does not clash.
- **Time:** ISO 8601 in UTC. **`date`** is a calendar date without a time zone (`YYYY-MM-DD`).
- **Delete:** soft delete with `deletedAt` (tombstone). Remove tombstones after about 90 days.
- **Money:** `amountMinor` is an integer in the smallest unit of the account's currency (for example cents). Expenses are negative.
- **Currency:** each account has one currency (ISO 4217). Transaction amounts and import balances are in that currency.
- **Schema version:** every Drive file has `schemaVersion`. Check it with `zod` on load and migrate if needed.
- **Local encryption:** in IndexedDB, each record is stored as `{ id, month, updatedAt, iv, ciphertext }`. Only these plain fields are indexed. All other fields are inside the ciphertext (see ADLC-03 section 6.1). The Drive JSON stays plain in version 1.

### Constraints and indexes
| Entity | Rules | Indexes |
|---|---|---|
| TRANSACTION | `month` equals the month of `date`; `accountId` must exist; `dedupeKey` is unique inside one account (checked on import) | `[month]`, `[accountId+date]`, `[categoryId]`, `[dedupeKey]` |
| IMPORT_RECORD | `fileHash` is unique among rows with `status = imported`. A file whose first and last transaction match an earlier import is saved only as a log row with `status = duplicate_blocked` and no transactions. | `[fileHash]`, `[firstTxKey+lastTxKey]`, `[accountId+periodEnd]` |
| WARRANTY | `expiryDate` = `purchaseDate` + `warrantyMonths` (if the day does not exist, use the last day of that month); `warrantyMonths` > 0 | `[expiryDate]`, `[status]` |
| REMINDER | `remindOn` is on or before the warranty `expiryDate` | `[warrantyId]`, `[state+remindOn]` |
| CATEGORY | `kind` matches the parent; no loops | `[parentId]` |

### Example: `transactions/2026-11.json`
```json
{
  "schemaVersion": 1,
  "month": "2026-11",
  "updatedAt": "2026-12-01T01:45:00Z",
  "records": [
    {
      "id": "7b0f9c52-3a7e-4f0a-9d6b-1c2f0a1e4a11",
      "accountId": "acc-main",
      "categoryId": "cat-groceries",
      "importId": "imp-2026-11-main",
      "date": "2026-11-05",
      "month": "2026-11",
      "amountMinor": -4590,
      "description": "SUPERMARKET 1234",
      "merchant": "Supermarket",
      "source": "pdf",
      "dedupeKey": "a9f3...",
      "createdAt": "2026-12-01T01:40:00Z",
      "updatedAt": "2026-12-01T01:40:00Z",
      "deletedAt": null,
      "rev": 1
    }
  ]
}
```
The amount and merchant are sample values only.

## 6. Design notes

1. **Month is not an entity.** It is only a file key made from `date`.
2. **Transfers between accounts:** version 1 uses two transactions (one out, one in) with a `transfer` category. A `linkedTransactionId` can be added later.
3. **One currency per account:** a transaction uses the currency of its account. Transactions have no currency field. Reports group totals by currency and never add different currencies together.
4. **One Drive folder is one ledger.** There is no multi-user permission model yet.
