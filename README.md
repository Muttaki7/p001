# Enterprise Resource Planning (P001)

Finance, Sales, Purchasing, Inventory, HR and a role-based dashboard in one web app.
Next.js 16, TypeScript, Prisma 7, MySQL 8.

- Sign-in: password, then a 6-digit PIN or SMS code. Lockout after 5 failures.
- Roles: Owner, Department Manager, Staff, Auditor. Departments see their own records unless granted.
- Draft -> Pending -> Approved/Rejected, recording who decided and when.
- Delivery and receipt move stock and book the income or expense.
- 3D look: tilting cards, raised buttons, extruded chart bars, rotating cubes at sign-in
  (motion is off when the device asks for reduced motion). The APK shows the same effects.
- AI Analysis: forecasts, unusual entries, stock-out risk, top sellers, late approvals
- Optional AI assistant for questions, using a local or hosted model you configure
- Search, filters, pagination, CSV export, audit log, light and dark mode.
- Company name, currency and time zone are settings (defaults: USD, UTC (changeable in Settings)).

## Devices
| Device | How |
|---|---|
| Windows, macOS | Open in Chrome or Edge and choose "Install app" (Safari on macOS: File > Add to Dock) |
| iPhone, iPad | Safari > Share > Add to Home Screen |
| Android | Chrome > Install app, or the APK from `npm run apk` |

Installing from a browser needs HTTPS (or localhost). APK files run on Android only.
The app needs a connection to your server; it does not work offline.

See [HowToSetup.md](HowToSetup.md), [docs/deploy-cloudflare.md](docs/deploy-cloudflare.md),
[docs/](docs), [LISTING.md](LISTING.md).

## Layout
`src/modules` record definitions, `src/services` rules and database work,
`src/lib` shared helpers, `src/app` screens, `prisma` schema and SQL, `android` APK shell.

## Third-party licences
Run `npm run licenses`. Most are MIT, Apache-2.0, ISC or BSD. The MariaDB/MySQL
connector (`mariadb`) is LGPL-2.1+, and Next's optional image library (libvips) is
LGPL-3.0+. Both are used unmodified, installed by npm and replaceable; keep their
licence files when you distribute.
