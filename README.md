# Whitecap Teams portal

Private development repository for Maxx’s independent [Whitecap portal build](https://tasks.hubstaff.com/app/t/20136944).

## Step 2.3 · Local sign-in

Install Node.js 24 and Git. Use a new folder for a fresh clone.

```sh
git clone -b feat/portal-dashboards https://github.com/maxx-devz/whitecap-portal-maxx.git
cd whitecap-portal-maxx
npm ci
npm run demo
```

Open http://127.0.0.1:3000 on the same computer. The terminal prints fresh passwords for client@example.test, employee@example.test and inactive@example.test. Use only these synthetic credentials. Test sign-out between roles. The inactive account and wrong passwords should fail. Stop with Ctrl+C. Restarting clears in-memory records and sessions.

The demo uses a loopback Auth/API simulator and actual PostgreSQL policies in PGlite. No Docker, cloud credentials or hosted records are required. The dashboard still uses sample content. CAP, messages and task changes are local previews.

## Hosted sign-in prerequisites

The two SQL files in database document the existing maxx schema and read policies. They have already run on the shared project. Do not replay them there. No global settings, Auth users or other schemas were changed. The application requires the project Data API to serve maxx. Confirm with the project owner before changing project-wide settings. Do not use a service-role key to work around API access.

For an approved test environment, configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (sb_publishable_ prefix). Use npm run dev on loopback or HTTPS for production. Only designated, confirmed, non-anonymous Supabase users with a single active maxx membership are supported. MFA-enrolled accounts and ambiguous memberships are blocked until challenge and workspace selection are implemented. Assign membership manually through an authorized administrator using the verified user UUID, organization and role. Do not derive roles from email domains or editable profile fields.

Requests validate the token with Auth and look up membership with the user's own token. HttpOnly cookies last at most 30 minutes without refresh. Signing out clears the cookie and requests local-session logout. Already issued Supabase access tokens can remain valid until expiry. Disable membership to revoke RLS reads immediately. No client-side role switch or database writes. Before enabling real records, retest both roles against hosted Auth, verify API access, review shared Auth rate limits and apply access checks to each new server action. Administrators retain privileged access on shared infrastructure.

## Development

Create short-lived branches from main and open pull requests back to main. Run `npm test`, `npm run check` and `npm run build` before merging. Tests cover configuration, membership revocation and isolation across six tables.

Keep local credentials in .env.local. Use .env.example as a template. Keep the OpenAI key server-side. Never commit private records, credentials or database exports. Confirm the approved test environment before making database changes.

[Meeting transcript](https://docs.google.com/document/d/1hUeu8tLJXxTDMEpJMIu2zcATmGt6dbS7cHcYGzL8fFk/edit?tab=t.4ovz1fhe5xx) · [Company reference](https://whitecapteams.com/company-reference) · [Hiring process](https://whitecapteams.com/how-it-works)
