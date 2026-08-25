import { CATEGORY_ORDER } from "../config/constants.js";
import type { DigestItem } from "../types.js";

const NAVY = "#132E53";
const TEAL = "#039FB8";

export function formatSubjectDate(runDate: Date): string {
  const day = runDate.toLocaleDateString("en-GB", { day: "numeric", timeZone: "Europe/London" });
  const month = runDate.toLocaleDateString("en-GB", { month: "long", timeZone: "Europe/London" });
  return `${day} ${month}`;
}

export function digestSubject(runDate: Date): string {
  return `BT & Telecom Digest — ${formatSubjectDate(runDate)}`;
}

function groupByCategory(items: DigestItem[]): Map<string, DigestItem[]> {
  const grouped = new Map<string, DigestItem[]>();
  for (const category of CATEGORY_ORDER) grouped.set(category, []);
  for (const item of items) grouped.get(item.category)?.push(item);
  return grouped;
}

function itemHtml(item: DigestItem): string {
  return `
    <tr>
      <td style="padding: 12px 0; border-bottom: 1px solid #e5e5e5;">
        <a href="${item.source_url}" style="color: ${NAVY}; font-weight: bold; font-size: 15px; text-decoration: none;">
          ${item.headline}
        </a>
        <p style="margin: 6px 0 4px; font-size: 14px; color: #333;">${item.summary}</p>
        <p style="margin: 0; font-size: 12px; color: #777;">${item.source_name}</p>
      </td>
    </tr>`;
}

function categoryBlockHtml(category: string, items: DigestItem[]): string {
  if (items.length === 0) return "";
  return `
    <tr>
      <td style="padding: 20px 0 4px;">
        <span style="display:inline-block; background:${TEAL}; color:#fff; font-size:11px; font-weight:bold; letter-spacing:0.05em; text-transform:uppercase; padding:3px 10px; border-radius:3px;">
          ${category}
        </span>
      </td>
    </tr>
    <tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items
      .map(itemHtml)
      .join("")}</table></td></tr>`;
}

export function renderPublicDigestHtml(
  runDate: Date,
  soWhatIntro: string,
  verifiedItems: DigestItem[],
  archiveUrl: string,
  unsubscribeUrl: string
): string {
  const grouped = groupByCategory(verifiedItems);
  const body = CATEGORY_ORDER.map((category) => categoryBlockHtml(category, grouped.get(category) ?? [])).join("");

  return `<!DOCTYPE html>
<html>
<body style="margin:0; padding:0; background:#f4f4f4; font-family: 'DIN Pro', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f4;">
    <tr><td align="center" style="padding: 24px 16px;">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="background:#fff; max-width:600px;">
        <tr><td style="background:${NAVY}; padding:20px 24px;">
          <span style="color:#fff; font-size:18px; font-weight:bold;">BT &amp; Telecom Industry Digest</span>
          <div style="color:${TEAL}; font-size:13px; margin-top:2px;">${formatSubjectDate(runDate)}</div>
        </td></tr>
        <tr><td style="padding: 20px 24px 4px;">
          <p style="font-size:14px; color:#333; line-height:1.5; margin:0;">${soWhatIntro}</p>
        </td></tr>
        <tr><td style="padding: 0 24px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>
        </td></tr>
        <tr><td style="padding: 20px 24px; border-top:1px solid #e5e5e5; font-size:11px; color:#888;">
          This is North Highland's weekly automated digest of BT Group and telecom industry news.
          <a href="${archiveUrl}" style="color:${TEAL};">View the archive</a> ·
          <a href="${unsubscribeUrl}" style="color:${TEAL};">Unsubscribe</a>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export function renderPlainTextFallback(soWhatIntro: string, verifiedItems: DigestItem[]): string {
  const grouped = groupByCategory(verifiedItems);
  const lines = [soWhatIntro, ""];
  for (const category of CATEGORY_ORDER) {
    const items = grouped.get(category) ?? [];
    if (items.length === 0) continue;
    lines.push(category.toUpperCase());
    for (const item of items) {
      lines.push(`- ${item.headline}`);
      lines.push(`  ${item.summary}`);
      lines.push(`  ${item.source_name}: ${item.source_url}`);
    }
    lines.push("");
  }
  return lines.join("\n");
}

export function renderFlaggedNoteHtml(flaggedItems: DigestItem[]): string {
  if (flaggedItems.length === 0) return "<p>No flagged items this week.</p>";
  const rows = flaggedItems
    .map(
      (item) => `<li><a href="${item.source_url}">${item.headline}</a> — ${item.summary} (${item.source_name})</li>`
    )
    .join("");
  return `<p>Items that didn't meet the bar for the public digest this week, in case any are worth a manual follow-up:</p><ul>${rows}</ul>`;
}

export function renderHoldNoticeHtml(reason: string, verified: DigestItem[], flagged: DigestItem[]): string {
  return `<p><strong>Digest was held, not sent automatically.</strong></p>
<p>Reason: ${reason}</p>
<h4>Verified (${verified.length})</h4>${renderFlaggedNoteHtml(verified)}
<h4>Flagged (${flagged.length})</h4>${renderFlaggedNoteHtml(flagged)}`;
}

export function renderFailureAlertHtml(reason: string): string {
  return `<p><strong>Digest run failed.</strong></p><p>Reason: ${reason}</p>`;
}
