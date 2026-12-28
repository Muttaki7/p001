# Listing

**Title:** BusinessERP: Finance, Sales, Purchasing, Inventory and HR (Next.js + MySQL)

**Summary:** A self-hosted ERP for small businesses with approvals, department-level
access, two-step sign-in and BDT / Asia/Dhaka defaults.

## Features
- Six areas: Finance, Sales, Purchasing, Inventory, HR (employees and leave), dashboard
- Order lines; delivery and receipt update stock and book income or expense
- Approval workflow with decider and time; managers cannot approve their own entries
- Owner, Department Manager, Staff and read-only Auditor roles; read grants between departments
- Password plus PIN or SMS code, lockout, audit log
- Create-account page with Owner approval
- AI Analysis page (statistical forecasts and alerts, no paid service)
- Optional AI assistant: connect your own OpenAI-compatible model
- Search, filters, pagination, CSV export
- Installable web app (Windows, macOS, iOS, Android) and Android APK source
- 3D interface effects (web and APK)
- Light and dark mode, phone layout, Docker files, tests

## Requirements
Node.js 22.12+, MySQL 8. An SMS gateway only if you use SMS codes.

## Size
34 screens, 16 database tables.

## Limitations
- Not an accounting system: no general ledger, tax/VAT, payroll or bank reconciliation
- Customers and suppliers are names on orders, not separate records
- One stock quantity per product (no warehouses or batches); no manual stock adjustment,
  so opening stock is entered by receiving a purchase order
- No partial delivery, returns, invoices or printing
- Forecasts are a straight-line trend; they ignore seasons. The assistant needs a model you
  provide and can give wrong answers
- English only; one company per installation
- Needs a server connection; no offline mode; no native iOS or desktop binaries
- SMS delivery needs your own gateway; the generic HTTP format may need adapting

## Hosting estimate
A 2 GB VPS is typically about US$6-15 a month, plus SMS charges. Managed cloud costs more.
These are estimates; check current provider prices.

## Suggested price
US$99
