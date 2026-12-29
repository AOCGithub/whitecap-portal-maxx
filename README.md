# Whitecap Teams portal

Private development repository for Maxx’s independent [Whitecap portal build](https://tasks.hubstaff.com/app/t/20136944).

## Step 2.4 · Interactive local build

Install Node.js 24 and Git. Use a new folder for a fresh clone.

```sh
git clone -b feat/portal-dashboards https://github.com/maxx-devz/whitecap-portal-maxx.git
cd whitecap-portal-maxx
npm ci
npm run demo
```

Open http://127.0.0.1:3000 on the same computer. The terminal prints fresh passwords for client@example.test, employee@example.test and inactive@example.test. Use only these synthetic credentials. Test sign-out between roles. The inactive account and wrong passwords should fail. Stop with Ctrl+C. Restarting clears in-memory records and sessions.

Open a second private window to use both roles at once. Review the client brief, send a sample message and use **Refresh messages** on the employee side. Complete the sample training and refresh the browser to check progress. Only use fictional information.

## Scope and security

- **Local only.** The two browser sessions share a disposable PostgreSQL database until the process exits. A simulator on 127.0.0.1 validates credentials and creates short-lived sessions. The browser uses an HttpOnly cookie. The server checks the session and active membership again on every operation. A production build refuses demo sign-in.
- All portal tables are in maxx. The local harness substitutes maxx.uid() for the hosted identity helper and uses a transaction-local user ID. All application queries run as the restricted test role. Only the setup process seeds the database. Auth and application records stay local.
- **No cloud setup commands.** Files 001 and 002 record the previously applied foundation and read policies. File 003 is exclusively for the disposable local harness. It depends on its local identity function. Do not run the demo SQL on Supabase. No hosted settings or shared accounts are needed. Hosted authentication, deployment and multi-session persistence after a server restart remain outstanding.
- **CAP** retrieves local suggestions from the signed-in user’s checklist and role-visible sample articles flagged for CAP. This is a deterministic guide. No model or external service receives prompts. Do not treat its answers as authorization to process client data.

[Requirements, limitations and test evidence](VERIFICATION.md)

## Development

Create short-lived branches from main and open pull requests back to main. Run `npm test`, `npm run check` and `npm run build` before merging. Tests cover configuration, membership revocation and isolation across six tables.

Keep local credentials in .env.local. Use .env.example as a template. Keep the OpenAI key server-side. Never commit private records, credentials or database exports. Confirm the approved test environment before making database changes.

[Meeting transcript](https://docs.google.com/document/d/1hUeu8tLJXxTDMEpJMIu2zcATmGt6dbS7cHcYGzL8fFk/edit?tab=t.4ovz1fhe5xx) · [Company reference](https://whitecapteams.com/company-reference) · [Hiring process](https://whitecapteams.com/how-it-works)
