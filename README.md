# Whitecap Teams portal

Private development repository for Maxx’s independent [Whitecap portal build](https://tasks.hubstaff.com/app/t/20136944).

**Step 2.2** — Interactive client and employee UI using fictional records. The preview toggle switches roles and clears local state. Messages stay in memory. CAP uses canned answers. Authentication, database policies, delivery and live AI are pending. Never enable this role toggle for real records.

## Run locally

Use Node.js 24 and npm. From a new terminal run

```sh
git clone https://github.com/maxx-devz/whitecap-portal-maxx.git
cd whitecap-portal-maxx
npm ci
npm run dev
```

Open http://localhost:3000. The preview works without environment variables.

## Next session

1. The maxx schema is private. Confirm test accounts and establish membership and assignment policies before connecting any data.
2. Check the client workflow with Sarah and the employee training materials with Diana.
3. Start with separate sign-in experiences and verify that unrelated client accounts cannot see each other’s records. Verify employee access against assignments.
4. Connect the team view, onboarding and messaging. Limit CAP to authorized records and approved Whitecap information.
5. Test with isolated accounts before preparing the Vercel review deployment.

## Development

Create short-lived branches from main and open pull requests back to main. Run `npm test`, `npm run check` and `npm run build` before merging. Setup tests cover the starter configuration only.

Keep local credentials in .env.local. Use .env.example as a template. Keep the OpenAI key server-side. Never commit private records, credentials or database exports. Confirm the approved test environment before making database changes.

[Meeting transcript](https://docs.google.com/document/d/1hUeu8tLJXxTDMEpJMIu2zcATmGt6dbS7cHcYGzL8fFk/edit?tab=t.4ovz1fhe5xx) · [Company reference](https://whitecapteams.com/company-reference) · [Hiring process](https://whitecapteams.com/how-it-works)
