# ZYNMART Campaign — Cloudflare Pages

This repository is scoped only to the ZYNMART campaign project.

## Campaign flow
- Mobile-first Arabic campaign page.
- Participant enters only their full name and public Pi wallet address.
- Cloudflare Pages Function issues a signed, tamper-evident participation code.
- Participant copies the code and posts it to the official Telegram campaign group.
- Organizers verify the code signature and expiry, then manually check duplicate wallets and campaign eligibility.
- Approved reward: 0.5 Pi, paid manually outside the website.

## Cloudflare Pages deployment
Use the existing Pages project **zynmart-01**:
- Production branch: `main`
- Build command: blank
- Build output directory: `public`
- Root directory: `/`

## Required secret (no database required)
In **zynmart-01 → Settings → Environment variables → Production**, add a secret:
- Variable name: `CAMPAIGN_SIGNING_SECRET`
- Value: a randomly generated secret of at least 32 characters (prefer 64 random bytes encoded as hex).
- Mark it as a secret, not a public variable.
Then trigger a new production deployment.

Do not commit the secret to this repository or put it in browser JavaScript. The same secret must be present for both code creation and verification. If it is rotated, previously issued codes will no longer verify.

## Verification
- Public page: `/`
- Create signed code: `POST /api/register` with JSON `{"name":"...","wallet":"G..."}`
- Verify code: `POST /api/verify` with JSON `{"code":"..."}`
- Status: `GET /api/stats`

Codes contain the participant's name, public wallet, issue time, 30-day expiry, and unique nonce. The HMAC signature prevents editing the embedded data without detection. The signature does not provide duplicate prevention: organizers must keep their own Telegram/spreadsheet record and manually check each wallet before approving a reward.

## Important limitations
- No D1 database, account system, automatic participant counter, or automatic Pi payout is used.
- A valid signature proves the code was issued by this campaign server and has not been altered; it does not prove the person completed an external task or deserves a reward.
- Do not request private keys, passphrases, or recovery phrases.
- Keep participant codes in the designated private/moderated Telegram group because each code includes the participant's name and public wallet address.
