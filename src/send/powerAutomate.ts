function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export interface SendMailOptions {
  to: string[];
  subject: string;
  html: string;
}

/**
 * Posts to a Power Automate "When an HTTP request is received" trigger,
 * whose flow sends the mail via the requester's own Outlook connection
 * (Send an email (V2)) — see README.md for the flow setup and expected
 * request schema (to: string[], subject: string, htmlBody: string).
 */
export async function sendMail({ to, subject, html }: SendMailOptions): Promise<void> {
  if (to.length === 0) return;

  const webhookUrl = requireEnv("POWER_AUTOMATE_WEBHOOK_URL");

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ to, subject, htmlBody: html }),
  });

  if (!response.ok) {
    throw new Error(`Power Automate webhook returned ${response.status}: ${await response.text()}`);
  }
}
