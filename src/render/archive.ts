import { mkdirSync, readFileSync, writeFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import type { DigestItem } from "../types.js";
import { digestSubject, renderPublicDigestHtml } from "./email.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const archiveDir = join(__dirname, "..", "..", "archive");
const indexPath = join(archiveDir, "index.html");

function issueFileName(runDate: Date): string {
  return `${runDate.toISOString().slice(0, 10)}.html`;
}

/**
 * Writes this week's full issue page and rebuilds the index of past issues.
 * Files are written locally; committing them back to the repo is handled by
 * the GitHub Actions workflow step, not by this app code.
 */
export function appendToArchive(runDate: Date, soWhatIntro: string, verifiedItems: DigestItem[]): string {
  mkdirSync(archiveDir, { recursive: true });

  const fileName = issueFileName(runDate);
  const issueHtml = renderPublicDigestHtml(runDate, soWhatIntro, verifiedItems, "./index.html", "#");
  writeFileSync(join(archiveDir, fileName), issueHtml, "utf-8");

  const entry = `<li><a href="./${fileName}">${digestSubject(runDate)}</a></li>`;
  let existingEntries = "";
  if (existsSync(indexPath)) {
    const existing = readFileSync(indexPath, "utf-8");
    const match = existing.match(/<ul id="issues">([\s\S]*?)<\/ul>/);
    if (match) existingEntries = match[1];
  }

  const indexHtml = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>BT & Telecom Digest — Archive</title></head>
<body style="font-family: Arial, sans-serif; max-width: 640px; margin: 40px auto;">
  <h1 style="color:#132E53;">BT &amp; Telecom Industry Digest — Archive</h1>
  <ul id="issues" style="line-height:1.8;">${entry}${existingEntries}</ul>
</body>
</html>`;

  writeFileSync(indexPath, indexHtml, "utf-8");
  return join(archiveDir, fileName);
}
