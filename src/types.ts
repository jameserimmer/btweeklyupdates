import { z } from "zod";

export const DigestItemSchema = z.object({
  headline: z.string(),
  summary: z.string(),
  category: z.enum(["BT News", "Trade Press", "Regulation", "Competitors", "Wider Trends"]),
  source_name: z.string(),
  source_url: z.string().url(),
  published_date: z.string(),
  confidence: z.enum(["verified", "flagged"]),
});

export const DigestOutputSchema = z.object({
  run_date: z.string(),
  so_what_intro: z.string(),
  items: z.array(DigestItemSchema),
});

export type DigestItem = z.infer<typeof DigestItemSchema>;
export type DigestOutput = z.infer<typeof DigestOutputSchema>;

export type SendDecision = "SENT" | "HELD" | "FAILED";

export interface GuardrailResult {
  verified: DigestItem[];
  flagged: DigestItem[];
  decision: "SEND" | "HOLD";
  reason?: string;
}

export interface Recipients {
  owner: string;
  btAccountTeam: string[];
  subscribers: string[];
}
