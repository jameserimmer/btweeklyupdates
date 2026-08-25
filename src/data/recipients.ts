import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import type { Recipients } from "../types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const recipientsPath = join(__dirname, "..", "config", "recipients.json");

/**
 * Reads the recipient list. Swap this for a SharePoint list / MS Form fetch
 * later — nothing else in the send/guardrail code needs to change.
 */
export function loadRecipients(): Recipients {
  const raw = JSON.parse(readFileSync(recipientsPath, "utf-8"));
  return {
    owner: raw.owner,
    btAccountTeam: raw.btAccountTeam ?? [],
    subscribers: raw.subscribers ?? [],
  };
}
