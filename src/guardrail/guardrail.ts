import { MIN_VERIFIED_ITEMS, RECENCY_WINDOW_DAYS } from "../config/constants.js";
import type { DigestItem, DigestOutput, GuardrailResult } from "../types.js";

function daysBetween(a: Date, b: Date): number {
  return Math.abs(a.getTime() - b.getTime()) / (1000 * 60 * 60 * 24);
}

/** Defensive re-check of the recency window; the agent already filters this. */
function isWithinRecencyWindow(item: DigestItem, runDate: Date): boolean {
  const published = new Date(item.published_date);
  if (Number.isNaN(published.getTime())) return false;
  return daysBetween(runDate, published) <= RECENCY_WINDOW_DAYS;
}

export function evaluate(output: DigestOutput): GuardrailResult {
  const runDate = new Date(output.run_date);
  const inWindow = output.items.filter((item) => isWithinRecencyWindow(item, runDate));

  const verified = inWindow.filter((item) => item.confidence === "verified");
  const flagged = inWindow.filter((item) => item.confidence === "flagged");

  if (verified.length < MIN_VERIFIED_ITEMS) {
    return {
      verified,
      flagged,
      decision: "HOLD",
      reason: `Only ${verified.length} verified item(s) found; minimum is ${MIN_VERIFIED_ITEMS}.`,
    };
  }

  return { verified, flagged, decision: "SEND" };
}
