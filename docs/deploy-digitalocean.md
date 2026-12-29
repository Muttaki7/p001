# Deploy on DigitalOcean App Platform (cloud)
Paid service. Check current prices and menu names; this guide has not been run against a live account.

1. Push the project to your own private Git repository.
2. Create a Managed MySQL 8 database.
3. Create an App from the repository; set the source directory to `/` (the repository root); it detects the `Dockerfile`. HTTP port: 3000.
4. Environment variables (encrypt the secret ones):
   - `DATABASE_URL` = `mysql://USER:PASSWORD@HOST:PORT/DATABASE` from the database page
   - `DATABASE_CA_CERT` = contents of the database CA certificate
   - `APP_URL` = the app's https address
   - `SMS_PROVIDER`, `SMS_HTTP_URL`, `SMS_HTTP_TOKEN`
5. Deploy. Migrations run when the container starts (run one instance).
6. In the app console run `npm run create-owner` and sign in at once to replace the initial password and PIN.
