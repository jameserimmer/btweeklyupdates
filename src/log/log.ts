import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import type { SendDecision } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const logDir = join(__dirname, "..", "..", "logs");
const logPath = join(logDir, "run-log.csv");
const HEADER = "date,items_found,verified,flagged,decision,reason\n";

export interface LogEntry {
  date: string;
  itemsFound: number;
  verified: number;
  flagged: number;
  decision: SendDecision;
  reason: string;
}

function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function appendLogEntry(entry: LogEntry): void {
  mkdirSync(logDir, { recursive: true });
  if (!existsSync(logPath)) writeFileSync(logPath, HEADER, "utf-8");

  const row = [
    entry.date,
    entry.itemsFound,
    entry.verified,
    entry.flagged,
    entry.decision,
    csvEscape(entry.reason),
  ].join(",");

  appendFileSync(logPath, row + "\n", "utf-8");
}
