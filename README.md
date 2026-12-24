# Enterprise Resource Planning (P001)

A self-hosted ERP for small businesses covering inventory, sales, purchasing, finance and HR.
Built with Next.js and TypeScript for the web app, with MySQL as the data store.

**Who it is for:** small trading and service companies that need orders, stock, money and
staff records in one place, with approvals.

## Features
- Finance, Sales, Purchasing, Inventory, HR (employees and leave) and a dashboard
- Draft, Pending, Approved or Rejected, recording who decided and when
- Delivery and receipt move stock and book the income or expense
- Roles: Owner, Department Manager, Staff, Auditor; read grants between departments
- Two-step sign-in (PIN or SMS code), lockout, audit log
- Create an account, approved by the Owner
- AI Analysis: forecasts, unusual entries, stock-out risk, top sellers, late approvals
- Optional AI assistant using your own OpenAI-compatible model
- Search, filters, pagination, CSV export, audit log, light and dark mode, 3D interface effects
- Company name, currency and time zone are settings (defaults: USD, UTC; choose from USD, EUR, GBP, BDT and more in Settings).
- Installable web app on Windows, macOS, iOS and Android, plus Android APK source

## Screenshots
| Dashboard | Finance |
|---|---|
| ![Dashboard](docs/screenshots/1-dashboard.png) | ![Finance](docs/screenshots/2-finance.png) |
| ![Sales order](docs/screenshots/3-sales-order.png) | ![Inventory](docs/screenshots/4-inventory.png) |
| ![Employees](docs/screenshots/5-hr-employees.png) | ![Dark mode](docs/screenshots/6-dashboard-dark.png) |

![Create an account](docs/screenshots/create-account.png)

## Quick start
See [HowToSetup.md](HowToSetup.md). The initial administrator is `admin@example.com`,
password `Admin123`, PIN `123456`; the app makes you replace the password and PIN at first sign-in.

## Limitations
Not an accounting system: no general ledger, tax/VAT, payroll or invoices. English only,
one company per installation, needs a server connection. More in [docs/listing.md](docs/listing.md).

## Licence
See [LICENSE-NOTE.md](LICENSE-NOTE.md).
