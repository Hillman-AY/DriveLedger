# ADLC — Documents for DriveLedger

ADLC means **Agent Development Lifecycle**. These documents record the plan, design and decisions of the project. They are written in Simple English.

## Reading order

| # | File | Phase | What it covers |
|---|---|---|---|
| 1 | [STATUS.md](STATUS.md) | All | Current milestone, done work, next steps, open questions |
| 2 | [ADLC-01 Project Charter](ADLC-01-DriveLedger-Project-Charter.md) | 1 Feasibility | Goals, feasibility, risks, glossary |
| 3 | [ADLC-02 Scope and Plan](ADLC-02-DriveLedger-Scope-Revision-and-Plan.md) | 2 Requirements | Scope changes, milestones M0–M6 |
| 4 | [ADLC-03 Architecture](ADLC-03-DriveLedger-Architecture-Plan.md) | 3 Design | MVVM layers, sync, import, security, ADR table |
| 5 | [ADLC-03a ER Diagram](ADLC-03a-ER-Diagram.md) | 3 Design | Data model and data dictionary |
| 6 | [ADLC-03b User Diagrams](ADLC-03b-User-Diagrams.md) | 3 Design | Use cases, user flows, screens |
| 7 | [ADLC-04 Deployment Runbook](ADLC-04-Deployment-Runbook.md) | 6 Deploy | How to build and publish |
| 8 | [ADLC-05 Bank Statement Findings](ADLC-05-Bank-Statement-Findings.md) | 3 Design | How ANZ and Hang Seng statements are laid out, and how to read them |

## ADLC phases

| Phase | Output |
|---|---|
| 1. Ideation and Feasibility | ADLC-01 |
| 2. Requirements | ADLC-02 |
| 3. Design | ADLC-03, 03a, 03b |
| 4. Build | Code and pull requests |
| 5. Evaluate | Test reports (one per milestone) |
| 6. Deploy | ADLC-04 and releases |
| 7. Monitor and Improve | Notes in STATUS.md |

## Short glossary

| Word | Meaning |
|---|---|
| PWA | A website that can be installed like an app |
| IndexedDB | A database inside the web browser |
| OAuth | The safe way to sign in with Google |
| Tombstone | A mark that says "this record was deleted" |
| MVVM | Code split into View, ViewModel and Model |
| ADR | Architecture Decision Record |
| Bank profile | A small JSON file that tells the PDF reader how one bank's statement looks |

## Rules for these documents

- Keep them in Simple English.
- Change a document when a decision changes. Do not leave old and new plans side by side.
- Update [STATUS.md](STATUS.md) at the end of each work session.
