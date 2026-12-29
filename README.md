# Whitecap Teams portal 

Private development repository for Maxx’s independent [Whitecap portal build](https://tasks.hubstaff.com/app/t/20136944).

## Persistent Supabase test portal

Use Node 24. Stop the demo with Ctrl+C. From the existing project directory on the feature branch run

```sh
git pull --ff-only
npm ci
npm run setup:portal
npm run portal
```

At the hidden prompt paste only the 64-character value generated for maxx_portal in the private Supabase SQL results. Never use the shared database password. The setup checks the connected role over TLS, saves the restricted secret in ignored .env.local, enrolls the two synthetic accounts once and prints their separate passwords once. Save them privately immediately. It then checks authentication and workspace reads for both roles and revokes the check sessions. Reruns preserve existing accounts. Do not paste secrets into chat, tickets or screenshots.

Open http://127.0.0.1:3000 and sign in with client@example.test or employee@example.test. To verify persistence, mark the brief reviewed, restart npm run portal and reload. Sessions expire after 30 minutes. Signing out revokes the session. Five failed password attempts lock that account for five minutes. Data remains in maxx after a restart. The database service credential is server-only and trusted to assert user identity. Never distribute it to customers or client-side code.

The dedicated maxx_portal role connects through the Supabase session pooler. The portal does not use the shared Supabase Auth directory or expose a schema through the Data API. Portal account password hashes use salted scrypt and only token digests are stored for sessions. Only fictional data is authorized for this test. Production needs access review, recovery and rotation procedures, and hosted testing.

## CAP with OpenAI

In the project root, add one line to the existing ignored `.env.local` file. Replace the placeholder locally and keep MAXX_DB_PASSWORD unchanged.

```dotenv
OPENAI_API_KEY=replace_with_your_project_key
```

Restart `npm run portal`. In Ask CAP, check **Use OpenAI for my questions**. Use synthetic questions only. A client can ask “What stage is hiring at and who can I contact?” An employee can ask “When is my kickoff and what training is pending?” Look for **OpenAI matched · Workspace answer**. **Local guide** means the local matcher handled the question. This can happen when the option is off, the request is filtered, the provider is unavailable or the rate limit is reached.

Only the current typed question goes to OpenAI with fixed instructions and a topic list. Never enter confidential information. The filter cannot detect every sensitive input. The [Responses API](https://developers.openai.com/api/docs/guides/structured-outputs/) uses gpt-4.1-mini with store disabled. This setting does not guarantee zero provider retention. No conversation history, credentials from the database, or retrieved records are added to the question. The browser receives local answers and links, never model-generated SQL, URLs or commands. API usage may incur charges. Turn off the checkbox for local matching, or remove the key and restart to disable the option for everyone.

## Disposable local demo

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

- **Demo only.** The two browser sessions share a disposable PostgreSQL database until the process exits. A simulator on 127.0.0.1 validates credentials and creates short-lived sessions. The browser uses an HttpOnly cookie. The server checks the session and active membership again on every operation. A production build refuses demo sign-in.
- All portal tables are in maxx. The local harness substitutes maxx.uid() for the hosted identity helper and uses a transaction-local user ID. All application queries run as the restricted test role. Only the setup process seeds the database. Auth and application records stay local.
- **No cloud setup commands.** Files 001 and 002 record the previously applied foundation and read policies. File 005 is the already applied hosted migration and includes the private tables described in 004. Do not run either again. File 003 is exclusively for the disposable local harness. It depends on its local identity function. Do not run the demo SQL on Supabase. No hosted settings or shared accounts are needed. The live path above is separate from this demo.
- **Navigation** uses separate URLs for hiring, team and documents for clients, assignment, training and resources for employees, and messages for both. The server checks membership and permitted routes before loading the workspace. On small or short screens the header menu replaces the sidebar.
- **CAP** matches questions on the server against example phrases and selects a fixed response using current tasks, seats, contact or permitted articles. Answers link to relevant pages. The last five questions stay in component memory until cleared or the page changes. The disposable demo always uses the local matcher. The persistent portal supports optional AI topic selection as described above. CAP cannot change records or grant permission to use client data.

[Requirements, limitations and test evidence](VERIFICATION.md)

## Development

Create short-lived branches from main and open pull requests back to main. Run `npm test`, `npm run check` and `npm run build` before merging. Tests cover configuration, membership revocation and isolation across six tables.

Keep local credentials in .env.local. Use .env.example as a template. Keep the OpenAI key server-side. Never commit private records, credentials or database exports. Confirm the approved test environment before making database changes.

[Meeting transcript](https://docs.google.com/document/d/1hUeu8tLJXxTDMEpJMIu2zcATmGt6dbS7cHcYGzL8fFk/edit?tab=t.4ovz1fhe5xx) · [Company reference](https://whitecapteams.com/company-reference) · [Hiring process](https://whitecapteams.com/how-it-works)

## Private Vercel review

Use an authorized company team and the dedicated whitecap-portal-maxx project. Use the feat/portal-dashboards branch for a protected Preview. Keep Preview authentication enabled and limit access to approved reviewers. Do not merge or promote for this test.

Set MAXX_DB_PASSWORD and OPENAI_API_KEY as sensitive, server-only Preview variables scoped to the reviewed branch. Use only the maxx_portal credential. Never import the entire environment file, the shared database password or a service-role key. Start a fresh Preview build after adding variables. The Vercel production environment disables the fictional database logins. The server uses Node 24 and the bundled Supabase certificate. No hosted migrations or seed commands run at build time.

See [Step 2.7 validation](VERIFICATION.md) for test evidence and pending checks.
