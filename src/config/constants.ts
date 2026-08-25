import "dotenv/config";

export const RECENCY_WINDOW_DAYS = 8;
export const MIN_VERIFIED_ITEMS = 3;
export const MAX_ITEMS = 10;
export const MIN_ITEMS_TARGET = 5;

export const TIMEZONE = "Europe/London";

export const HOLD_MODE = process.env.HOLD_MODE !== "false";
export const OWNER_EMAIL = process.env.OWNER_EMAIL || "james.rimmer@northhighland.com";

export const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5";

export const CATEGORY_ORDER = [
  "BT News",
  "Trade Press",
  "Regulation",
  "Competitors",
  "Wider Trends",
] as const;
