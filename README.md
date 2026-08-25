# BT & Telecom Industry Digest Bot

Weekly automated digest for North Highland staff on BT Group engagements. See
the original build spec for the full rationale — this README covers what's
implemented and what you need to configure before it can run for real.

## How it works

1. `src/agent/research.ts` calls the Claude API with the web search tool to
   find and rank this week's BT/telecom news, returning structured JSON.
2. `src/guardrail/guardrail.ts` applies the "3+ verified items" rule.
3. `src/render/email.ts` renders the branded HTML email; `src/send/graph.ts`
   sends it via Microsoft Graph.
4. `src/render/archive.ts` and `src/log/log.ts` write the archive page and
   run log to disk.
5. `.github/workflows/weekly-digest.yml` runs the whole thing every Monday
   at 08:00 UK time (handles the GMT/BST switch) and commits the updated
   archive/log files back to this repo.

Currently in **hold mode** (`HOLD_MODE=true`): every run sends only to the
owner, regardless of the guardrail decision, so you can review a few weeks
of real output before it goes to the actual distribution list.

## Still stubbed — fill in before going live

- `.env` (copy from `.env.example`): `ANTHROPIC_API_KEY`, `GRAPH_TENANT_ID`,
  `GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `SENDER_MAILBOX`.
- `src/config/recipients.json`: real `btAccountTeam` / `subscribers`
  addresses (currently empty arrays).
- `src/index.ts`: `archiveUrl` and `unsubscribeUrl` are placeholders —
  update once the archive is published (e.g. GitHub Pages URL) and the
  opt-out mechanism exists.
- Azure AD app registration for Graph sending: needs `Mail.Send`
  **application** permission (not delegated) with admin consent, on an app
  whose credentials go into `GRAPH_CLIENT_ID`/`GRAPH_CLIENT_SECRET`, and a
  shared mailbox for `SENDER_MAILBOX`. This requires your IT/Azure AD admin.

## Local development

Requires Node.js LTS.

```bash
npm install
npm run typecheck
npm run run:digest
```

## GitHub Actions

The workflow needs these **Repository secrets** (Settings → Secrets and
variables → Actions → Secrets): `ANTHROPIC_API_KEY`, `GRAPH_TENANT_ID`,
`GRAPH_CLIENT_ID`, `GRAPH_CLIENT_SECRET`, `SENDER_MAILBOX`.

And these **Repository variables** (same page, Variables tab):
`ANTHROPIC_MODEL` (e.g. `claude-sonnet-5`), `HOLD_MODE` (`true`/`false`),
`OWNER_EMAIL`.

It also needs "Read and write permissions" for the default `GITHUB_TOKEN`
(Settings → Actions → General → Workflow permissions) so it can commit the
archive/log back to `main`.

Trigger a manual test run any time from the Actions tab → "Weekly BT &
Telecom Digest" → "Run workflow", without waiting for Monday.

## Rollout plan

Recommended: leave `HOLD_MODE=true` for 2-3 weeks, review the owner-only
emails, then flip the `HOLD_MODE` repository variable to `false` to switch
to the real distribution list.
