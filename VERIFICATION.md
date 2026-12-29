# Whitecap Teams portal review

Local build tested December 29, 2026. This is an independent development demo for [Hubstaff task 20136944](https://tasks.hubstaff.com/app/t/20136944). No competition entry or approval has been submitted.

## What to review

| Requirement or reference | Demonstration | Boundary |
| --- | --- | --- |
| [Steve’s meeting notes](https://docs.google.com/document/d/1hUeu8tLJXxTDMEpJMIu2zcATmGt6dbS7cHcYGzL8fFk/edit?tab=t.4ovz1fhe5xx) and Hubstaff | Sign in as client and employee in separate browser profiles. Use the dashboard, assignments, training and messages. | Synthetic Whitecap identities only. No AOC employee data. |
| [Sarah’s client journey draft](https://docs.google.com/document/d/1comLF4c3mNzyFdDVlyIPRS0P1gvSAV5TYoEKxgQiixg/edit?tab=t.jfx0r0trxouf) | Review the AI Automation Developer role. The role remains in discovery. A different AI Digital Specialist seat is active. | Review cannot authorize sourcing, payments or contract signatures. Draft business terms remain unconfirmed. |
| [Security and AI draft](https://docs.google.com/document/d/1comLF4c3mNzyFdDVlyIPRS0P1gvSAV5TYoEKxgQiixg/edit?tab=t.9whnssidstq3) | An employee must choose to wait for approval when permission is blank. | The quiz and kickoff example are proposed illustrations. Employee training still needs validation. |
| [Whitecap company reference](https://whitecapteams.com/company-reference) and [hiring process](https://whitecapteams.com/how-it-works) | Ask CAP about daily work or choose a checklist question. | Optional OpenAI topic matching, with local answers. Business validation remains outstanding. |

## Evidence from the local run

- **Automated checks** — Node reported 20 passed, zero failed, including suite containers. Run `npm test`. [Access tests](tests/access.test.mjs) cover the two organizations, an unassigned employee, missing and inactive memberships, role changes and anonymous denial. [Workflow tests](tests/work.test.mjs) cover task ownership, training, restricted recipients, conversation visibility and revocation.
- **Two Chromium sessions** — 1440 px client and 390 px employee. Inactive login was rejected. The client reviewed a brief and refreshed. The employee tried the incorrect answer, then completed training and another task. Both changes survived page refresh. A test message reached the employee and the reply appeared after client refresh. Both roles checked CAP suggestions and signed out. Both session cookies cleared.
- **Privacy check** — After disabling development server function logging, the two test message bodies did not appear in the captured terminal log. No passwords, tokens or session logs belong in this repository.

## Earlier local demo limits

The application is restricted to the local demo service. SQL files 001–002 record the prior hosted schema and policies. This build applies the test changes only to disposable PostgreSQL. It does not test hosted Supabase sessions or change any shared project configuration. It creates no cloud users. Its synthetic database resets on process restart. The maxx schema does not isolate data from privileged shared project administrators.

A production release still requires an authorized identity and storage path consistent with the maxx-only constraint, durable data, validated business content, live AI evaluation and deployment testing. The local suite is functional evidence, not a production security certification.


## Persistent database update

[Hosted migration](database/005-hosted.sql) created a restricted PostgreSQL role, two fictional profiles, and Maxx-only tables and policies. The [live permission check](https://supabase.com/dashboard/project/xztkviobtqznxooakqiz/sql/93703005-362d-4ec4-b194-b67724186113) reported nine RLS tables, no shared authenticated read grant on portal_accounts and no accessible application tables outside maxx in the checked schemas. System and extension views were excluded. Shared project administrators remain privileged. No changes to shared Auth users or to the Data API configuration.

The new [restart test](tests/persistence.test.mjs) uses local PostgreSQL via PGlite, the hosted SQL and the restricted role. It closes and reopens the database, checks the session, saved work and messages, and tests logout and deactivation. Node reported 21 passes. The Chromium walkthrough also passed with simulated LastPass icon insertion during page load. The login fields mount after hydration. The real extension was not installed in the test browser.

Connecting from the developer's machine through the Supabase pooler still requires local setup. Do not report that connection as verified until the CLI and portal checks succeed.

## Step 2.5 — Navigation and CAP

The local Chromium walkthrough covered both dashboards and all eight role-specific page visits, including Messages for each role. Widths ranged from 320 to 1861 pixels. The visible sidebar and logo fit their containers. The client reviewed and reopened a brief with browser Back. The employee received a test message, completed training, opened the assignment and signed out. Direct client access to /training and employee access to /hiring returned 404. After sign-out, /assignment showed the login screen.

The local suite reported 24 passes. [CAP tests](tests/guide.test.mjs) cover role-specific links, completed tasks, unsupported questions and article restrictions. Server-side matching uses weighted word overlap against example questions. Ambiguous questions may match the wrong topic. CAP does not perform actions or provide generative chat. Before a live pilot, validate the sample guidance with Whitecap, review the identity and MFA requirements, and repeat the two-role walkthrough against the target environment. These tests used synthetic data locally.

## Step 2.6 — Optional OpenAI topic selection

For the client journey and employee training examples above, CAP can map a natural-language question to one or two supported topics. Answers come from the existing workspace and approved guidance. The model cannot approve work, change records or access a database. The sign-in and same-origin checks run before routing. After routing the persistent portal checks the session, organization and role again inside the restricted transaction. The CAP read path skips messages and limits articles to published, CAP-enabled records allowed by row-level security.

Local checks passed with 28 tests, TypeScript and a production build. [Provider tests](tests/cap.test.mjs) use simulated responses. [Persistent tests](tests/persistence.test.mjs) exercise the restricted role in local PostgreSQL, including revoked access, mismatched membership and resource filtering. The browser bundle did not contain the build-time test key.

Both roles subsequently returned live OpenAI topic matches in the developer’s portal. The earlier checks above describe the initial implementation. Confirm guidance with Whitecap before use with real data. The six-request per minute limit is per actor per server process. A public deployment needs shared cost and rate controls.

### Step 2.6 follow-up — business guidance and employee checks

The pre-update client session returned the current hiring stage, assigned contact and daily responsibilities. It withheld employee training details. The pre-update employee session returned the kickoff, lesson status, pending checklist and assigned contact. Asking for client hiring status returned no hiring record. These checks used fictional accounts and did not exercise all possible questions.

Two client questions about CAP’s capabilities and Whitecap’s services returned a fallback. The employee answer about independent AI use omitted the practical assessment. The revision covers these topics in both local matching and the OpenAI topic list. Shared explanations are maintained in [whitecap.mjs](app/whitecap.mjs) from Sarah’s [client journey draft](https://docs.google.com/document/d/1comLF4c3mNzyFdDVlyIPRS0P1gvSAV5TYoEKxgQiixg/edit?tab=t.41l8vo969d8) and [security and AI draft](https://docs.google.com/document/d/1comLF4c3mNzyFdDVlyIPRS0P1gvSAV5TYoEKxgQiixg/edit?tab=t.9whnssidstq3). These summaries do not establish a particular client’s contract, permissions, pricing or certification. Sarah’s validation is still outstanding.

### Step 2.6 — Live retest and recruitment clarification

On December 29, the employee session returned the revised practical assessment and permission rules in both modes. The two practice choices gave distinct feedback and the checklist stayed unchanged. The employee did not receive the client hiring status. The client session returned the correct discovery role, assigned specialist, service overview and help. CAP withheld employee training details. These are sample observations, not a security certification.

A follow-up question about authorizing a paid search also returned the existing specialist’s schedule and omitted the agreement. The local guide missed that question and the blank AI permission question. The correction prioritizes these rules over an unrelated model topic, displays the recruitment guidance on Hiring and Documents, and does not record any authorization or payment. The source is the internal draft of Sarah’s client proposal, particularly §8. The final terms and the business guidance still need Whitecap validation.

Recheck in both modes after updating the local branch. Ask “Does reviewing my role brief authorize a paid search? What do I sign before recruitment?” Expect the signed Role Requirements & Recruitment Agreement and deposit requirement with no existing seat schedule. Ask “What if the AI permission field is blank?” Expect no permission. These cases are in [the guide tests](tests/guide.test.mjs).

## Step 2.7 — Private preview checks, December 29

The live client retest confirmed both corrections. With OpenAI enabled the paid-search answer distinguished brief review from the signed recruitment agreement and deposit. The local guide confirmed blank AI permission grants no access. The Hiring and Documents pages agreed. The brief stayed unreviewed.

**Live Supabase, read-only.** The approved project showed nine Maxx tables with RLS, eleven policies for maxx_portal, one restricted portal login and two active test accounts matching their roles. The earlier authenticated role from migration 002 still had schema usage and six RLS-controlled SELECT grants. This does not demonstrate a data leak. The current persistent portal does not require those grants. [Migration 006](database/006-restrict-maxx.sql) was tested on a disposable database only. It requires separate review before any hosted change.

**Local checks.** All 36 tests passed, including both role workspaces, wrong-role task denial, lockout, expiry, logout, restart and deactivation. The disposable test verified removal of legacy grants while preserving both workspaces. The production dependency audit reported zero known vulnerabilities. TypeScript and the production build passed. All eight anonymous routes rendered sign-in without sample records, set private no-store and denied framing. Each response used a different script nonce. Both server route traces included the Supabase CA file. Test secret markers were absent from static browser assets.

**Pending hosted checks.** On an authorized team, restrict the preview to approved reviewers. Check deployment protection signed out, then test client and employee sign-in, direct links, isolation, cookie flags, logout and CAP on the preview URL. Do not promote fictional accounts or use customer data. Confirm Sarah’s draft with the business owner. For real use, review MFA, recovery, credential rotation, shared rate limiting and access logging.
