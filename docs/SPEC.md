# P001 Enterprise Resource Planning — Specification

## Stack
Next.js 16 (App Router), TypeScript, Prisma 7, **MySQL 8** (the original brief said
PostgreSQL; the product owner asked for MySQL). No paid service is required.

## Roles
| Action | Owner | Department Manager | Staff | Auditor |
|---|---|---|---|---|
| See records | all | own department + grants | own department + grants (leave: own requests) | all |
| Create / edit | all | own department | own records, own department; no Finance or Employees | none |
| Approve / reject / complete | all | own department, not own entries | none | none |
| Delete (unapproved only) | all | own department | none | none |
| CSV export | yes | what they see | what they see | yes |
| Users, settings | yes | no | no | no |
| Audit log | yes | no | no | yes |

A grant gives a user **read** access to one module of another department.

## Screens
Login, create account, first sign-in change, 2FA verify, dashboard, list / create / view / edit for 6 record types,
users, settings, audit log, my account, offline page.

## Tables
Department, User, Grant, Session, SmsOutbox, AuditLog, Setting, FinanceEntry,
Product, StockMovement, SalesOrder, SalesLine, PurchaseOrder, PurchaseLine,
Employee, LeaveRequest.

## AI
`/insights`: analysis calculated on the server, limited to the user's read access.
Optional assistant (`AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY`): read-only, no tools,
10 questions per user per 10 minutes, each logged.

## Routes
`/login`, `/register`, `/first-login`, `/verify`, `/`, `/m/{finance|sales|purchasing|inventory|hr|leave}`
(+ `/new`, `/{id}`, `/{id}/edit`), `/api/export/{type}`, `/admin/users`,
`/admin/settings`, `/admin/audit`, `/account`.

## Workflows
- Draft -> Pending -> Approved or Rejected. Who decided and when is stored.
- Sales: Approved -> Delivered. Stock goes down, an income entry is created.
- Purchasing: Approved -> Received. Stock goes up, an expense entry is created.
- 2FA: password, then a PIN or an SMS code. Five wrong tries lock for 15 minutes.

## Out of scope
General ledger / double entry, tax/VAT engine, payroll, multiple warehouses,
customer and supplier master records, partial deliveries, offline data entry,
native desktop or iOS binaries (the web app is installable instead).
