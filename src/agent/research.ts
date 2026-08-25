import Anthropic from "@anthropic-ai/sdk";
import { ANTHROPIC_MODEL } from "../config/constants.js";
import { SYSTEM_PROMPT, buildUserPrompt } from "../config/systemPrompt.js";
import { DigestOutputSchema, type DigestOutput } from "../types.js";

const client = new Anthropic();

function extractText(message: Anthropic.Message): string {
  return message.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}

function stripCodeFence(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return fenced ? fenced[1].trim() : text.trim();
}

const MAX_PAUSE_CONTINUATIONS = 10;

/**
 * Runs the research/drafting step. web_search executes server-side, but a
 * long multi-category search can still return stop_reason "pause_turn" —
 * handled below by resubmitting the paused assistant message.
 */

export async function runResearch(runDateISO: string): Promise<DigestOutput> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: buildUserPrompt(runDateISO) }];
  const tools = [
    {
      type: "web_search_20250305",
      name: "web_search",
      max_uses: 25,
    } as Anthropic.Tool,
  ];

  let response = await client.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: 8000,
    system: SYSTEM_PROMPT,
    tools,
    messages,
  });

  // A long, multi-category search can pause mid-turn; resubmit the paused
  // assistant message to let Anthropic continue it, per the web search docs.
  let continuations = 0;
  while (response.stop_reason === "pause_turn" && continuations < MAX_PAUSE_CONTINUATIONS) {
    messages.push({ role: "assistant", content: response.content });
    response = await client.messages.create({
      model: ANTHROPIC_MODEL,
      max_tokens: 8000,
      system: SYSTEM_PROMPT,
      tools,
      messages,
    });
    continuations += 1;
  }

  const raw = stripCodeFence(extractText(response));

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Research step returned invalid JSON: ${(err as Error).message}\n---\n${raw}`);
  }

  const result = DigestOutputSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Research step JSON did not match schema: ${result.error.message}`);
  }

  return result.data;
}
