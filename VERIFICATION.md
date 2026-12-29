# Whitecap Teams portal review

Local build tested December 29, 2026. This is an independent development demo for [Hubstaff task 20136944](https://tasks.hubstaff.com/app/t/20136944). No competition entry or approval has been submitted.

## What to review

| Requirement or reference | Demonstration | Boundary |
| --- | --- | --- |
| [Steve’s meeting notes](https://docs.google.com/document/d/1hUeu8tLJXxTDMEpJMIu2zcATmGt6dbS7cHcYGzL8fFk/edit?tab=t.4ovz1fhe5xx) and Hubstaff | Sign in as client and employee in separate browser profiles. Use the dashboard, assignments, training and messages. | Synthetic Whitecap identities only. No AOC employee data. |
| [Sarah’s client journey draft](https://docs.google.com/document/d/1comLF4c3mNzyFdDVlyIPRS0P1gvSAV5TYoEKxgQiixg/edit?tab=t.jfx0r0trxouf) | Review the AI Automation Developer role. The role remains in discovery. A different AI Digital Specialist seat is active. | Review cannot authorize sourcing, payments or contract signatures. Draft business terms remain unconfirmed. |
| [Security and AI draft](https://docs.google.com/document/d/1comLF4c3mNzyFdDVlyIPRS0P1gvSAV5TYoEKxgQiixg/edit?tab=t.9whnssidstq3) | An employee must choose to wait for approval when permission is blank. | The quiz and kickoff example are proposed illustrations. Employee training still needs validation. |
| [Whitecap company reference](https://whitecapteams.com/company-reference) and [hiring process](https://whitecapteams.com/how-it-works) | Ask CAP about daily work or choose a checklist question. | Local article matching and task lookup only. A live AI assistant, approved knowledge and evaluation are outstanding. |

## Evidence from the local run

- **Automated checks** — Node reported 20 passed, zero failed, including suite containers. Run `npm test`. [Access tests](tests/access.test.mjs) cover the two organizations, an unassigned employee, missing and inactive memberships, role changes and anonymous denial. [Workflow tests](tests/work.test.mjs) cover task ownership, training, restricted recipients, conversation visibility and revocation.
- **Two Chromium sessions** — 1440 px client and 390 px employee. Inactive login was rejected. The client reviewed a brief and refreshed. The employee tried the incorrect answer, then completed training and another task. Both changes survived page refresh. A test message reached the employee and the reply appeared after client refresh. Both roles checked CAP suggestions and signed out. Both session cookies cleared.
- **Privacy check** — After disabling development server function logging, the two test message bodies did not appear in the captured terminal log. No passwords, tokens or session logs belong in this repository.

## Limits

The application is restricted to the local demo service. SQL files 001–002 record the prior hosted schema and policies. This build applies the test changes only to disposable PostgreSQL. It does not test hosted Supabase sessions or change any shared project configuration. It creates no cloud users. Its synthetic database resets on process restart. The maxx schema does not isolate data from privileged shared project administrators.

A production release still requires an authorized identity and storage path consistent with the maxx-only constraint, durable data, validated business content, live AI evaluation and deployment testing. The local suite is functional evidence, not a production security certification.
