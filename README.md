# BT & Telecom Industry Digest Bot

Weekly automated digest for North Highland staff on BT Group engagements. See
the original build spec for the full rationale — this README covers what's
implemented and what you need to configure before it can run for real.

## How it works

1. `src/agent/research.ts` calls the Claude API with the web search tool to
   find and rank this week's BT/telecom news, returning structured JSON.
2. `src/guardrail/guardrail.ts` applies the "3+ verified items" rule.
3. `src/render/email.ts` renders the branded HTML email;
   `src/send/powerAutomate.ts` sends it via a Power Automate flow.
4. `src/render/archive.ts` and `src/log/log.ts` write the archive page and
   run log to disk.
5. `.github/workflows/weekly-digest.yml` runs the whole thing every Monday
   at 08:00 UK time (handles the GMT/BST switch) and commits the updated
   archive/log files back to this repo.

Currently in **hold mode** (`HOLD_MODE=true`): every run sends only to the
owner, regardless of the guardrail decision, so you can review a few weeks
of real output before it goes to the actual distribution list.

## Still stubbed — fill in before going live

- `.env` (copy from `.env.example`): `ANTHROPIC_API_KEY`,
  `POWER_AUTOMATE_WEBHOOK_URL` (see below for how to get this).
- `src/config/recipients.json`: real `btAccountTeam` / `subscribers`
  addresses (currently empty arrays).
- `src/index.ts`: `archiveUrl` and `unsubscribeUrl` are placeholders —
  update once the archive is published (e.g. GitHub Pages URL) and the
  opt-out mechanism exists.
- `ANTHROPIC_API_KEY`: needs an Anthropic Console API account — check with
  IT/finance whether North Highland already has one for automation use
  cases before creating a new one (this is a metered, billed key, separate
  from individual Claude Code/Cowork seats).

## Setting up the Power Automate flow (no IT/admin needed)

This sends mail through your own already-connected Outlook account — no
Azure AD app registration or admin consent required.

1. Go to [make.powerautomate.com](https://make.powerautomate.com) → **My flows** → **New flow** → **Instant cloud flow**.
2. Trigger: **"When an HTTP request is received"**.
3. In the trigger, click **"Use sample payload to generate schema"** and paste:
   ```json
   { "to": ["someone@northhighland.com"], "subject": "Example", "htmlBody": "<p>Example</p>" }
   ```
4. Add a step: **Office 365 Outlook → Send an email (V2)**.
   - **To**: `join(triggerBody()?['to'], ';')` (switch that field to expression/dynamic-content mode).
   - **Subject**: dynamic content → `subject`.
   - **Body**: dynamic content → `htmlBody`.
   - Under "Show advanced options", set **Is HTML** to **Yes**.
5. Save the flow. Open the trigger step again — it now shows an **HTTP POST URL**. Copy it.
6. That URL is `POWER_AUTOMATE_WEBHOOK_URL` — put it in your local `.env` and in the GitHub repo secret of the same name (see below). Treat it like a password: anyone with the URL can trigger an email send through your account.

## Local development

Requires Node.js LTS.

```bash
npm install
npm run typecheck
npm run run:digest
```

## GitHub Actions

The workflow needs these **Repository secrets** (Settings → Secrets and
variables → Actions → Secrets): `ANTHROPIC_API_KEY`,
`POWER_AUTOMATE_WEBHOOK_URL`.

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
