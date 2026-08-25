import "dotenv/config";
import { runResearch } from "./agent/research.js";
import { evaluate } from "./guardrail/guardrail.js";
import { loadRecipients } from "./data/recipients.js";
import { appendLogEntry } from "./log/log.js";
import { appendToArchive } from "./render/archive.js";
import {
  digestSubject,
  renderFailureAlertHtml,
  renderFlaggedNoteHtml,
  renderHoldNoticeHtml,
  renderPublicDigestHtml,
} from "./render/email.js";
import { sendMail } from "./send/powerAutomate.js";
import { HOLD_MODE, OWNER_EMAIL } from "./config/constants.js";

async function main(): Promise<void> {
  const runDate = new Date();
  const runDateISO = runDate.toISOString().slice(0, 10);
  const recipients = loadRecipients();

  let output;
  try {
    output = await runResearch(runDateISO);
  } catch (err) {
    const reason = (err as Error).message;
    console.error("Research step failed:", reason);
    await sendMail({
      to: [OWNER_EMAIL],
      subject: `Digest run failed — ${runDateISO}`,
      html: renderFailureAlertHtml(reason),
    });
    appendLogEntry({ date: runDateISO, itemsFound: 0, verified: 0, flagged: 0, decision: "FAILED", reason });
    process.exitCode = 1;
    return;
  }

  const { verified, flagged, decision, reason } = evaluate(output);

  if (decision === "HOLD") {
    await sendMail({
      to: [OWNER_EMAIL],
      subject: `Digest held for review — ${runDateISO}`,
      html: renderHoldNoticeHtml(reason ?? "Below verified-item threshold.", verified, flagged),
    });
    appendLogEntry({
      date: runDateISO,
      itemsFound: output.items.length,
      verified: verified.length,
      flagged: flagged.length,
      decision: "HELD",
      reason: reason ?? "",
    });
    console.log("Digest held:", reason);
    return;
  }

  const archiveUrl = "https://github.com/"; // placeholder until GitHub Pages / repo URL is confirmed
  const unsubscribeUrl = "https://forms.office.com/"; // placeholder until the opt-out form/list is wired up
  const html = renderPublicDigestHtml(runDate, output.so_what_intro, verified, archiveUrl, unsubscribeUrl);
  const subject = digestSubject(runDate);

  const publicRecipients = HOLD_MODE ? [OWNER_EMAIL] : [...recipients.btAccountTeam, ...recipients.subscribers];

  await sendMail({ to: publicRecipients, subject, html });

  if (flagged.length > 0) {
    await sendMail({
      to: [OWNER_EMAIL],
      subject: `Flagged items not sent — ${runDateISO}`,
      html: renderFlaggedNoteHtml(flagged),
    });
  }

  appendToArchive(runDate, output.so_what_intro, verified);

  appendLogEntry({
    date: runDateISO,
    itemsFound: output.items.length,
    verified: verified.length,
    flagged: flagged.length,
    decision: "SENT",
    reason: HOLD_MODE ? "Sent in hold mode (owner-only)." : "",
  });

  console.log(`Digest sent to ${publicRecipients.length} recipient(s) (hold mode: ${HOLD_MODE}).`);
}

main().catch((err) => {
  console.error("Unhandled error in digest run:", err);
  process.exitCode = 1;
});
