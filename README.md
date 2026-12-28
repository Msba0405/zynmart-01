# ZYNMART Campaign — Cloudflare Pages

This repository is scoped only to the ZYNMART campaign project.

## Included
- Arabic, mobile-first public registration page.
- Cloudflare Pages Functions API.
- D1-backed participant records and unique Pi wallet constraint.
- Database-enforced hard limit of 1,000 registrations.
- Unique registration receipt code.
- Password-protected admin session (12 hours, HttpOnly/Secure/SameSite cookie).
- Manual review workflow and manual reward tracking (0.5 Pi; no automatic Pi transfer).
- CSV export from the admin panel.

## Cloudflare Pages deployment
Connect this repository to the existing Pages project **zynmart-01**. Use:
- Production branch: `main`
- Build command: leave blank (no build step required)
- Build output directory: `public`
- Root directory: `/`

The project is static-first. The page can be served before database setup, but registration and administration remain unavailable until D1 and the secret are configured.

## Required D1 binding
1. Create a Cloudflare D1 database for this campaign only (suggested name: `zynmart-campaign-db`).
2. In the **zynmart-01** Pages project, add a D1 database binding:
   - Variable name: `DB`
   - Database: the new campaign database.
3. Apply `migrations/0001_init.sql` to that D1 database (Cloudflare D1 Console, or Wrangler):
   ```sh
   npx wrangler d1 execute zynmart-campaign-db --remote --file=migrations/0001_init.sql
   ```
   If you choose another database name, replace it in the command.
4. Set a Pages production secret named `ADMIN_PASSWORD` to a strong, unique password. Do not put it in this repository or send it in chat.
5. Redeploy the Pages project after adding the binding and secret.

## Admin
Open `https://zynmart-01.pages.dev/#admin`. Sign in with the value stored in the Pages secret `ADMIN_PASSWORD`.

## Important behavior
- Pi wallet address is validated as a public Stellar/Pi address (G + 55 Base32 characters); private keys and passphrases are never requested.
- A wallet can register once.
- The database trigger prevents more than 1,000 total registrations, including concurrent requests.
- New registrations are pending. Admin approval is manual.
- The 0.5 Pi reward is not sent by the app. Any payout is performed manually outside the app and should only be marked paid after it has actually been sent.
- Proof is stored as text and an optional external URL. This version does not upload files to R2.
- Do not advertise registration as active until D1 binding, migration, and the admin secret are configured and tested.

## API routes
- `GET /api/stats`
- `POST /api/register`
- `POST /api/admin/login`
- `GET /api/admin/participants`
- `POST /api/admin/update`
- `POST /api/admin/logout`
