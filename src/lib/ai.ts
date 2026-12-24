/**
 * Optional language model, any OpenAI-compatible chat API (for example a local Ollama).
 * Off unless AI_BASE_URL and AI_MODEL are set.
 */
import { AppError } from "./errors";

export const aiEnabled = () => !!(process.env.AI_BASE_URL && process.env.AI_MODEL);

export async function chat(system: string, question: string): Promise<string> {
  if (!aiEnabled()) throw new AppError("The AI assistant is not configured.");
  const unavailable = new AppError("The AI service did not answer. Try again later.");
  let response: Response;
  try {
    response = await fetch(`${process.env.AI_BASE_URL!.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(process.env.AI_API_KEY && { authorization: `Bearer ${process.env.AI_API_KEY}` }),
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL,
        messages: [{ role: "system", content: system }, { role: "user", content: question }],
      }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw unavailable;
  }
  if (!response.ok) {
    console.error("AI service returned", response.status);
    throw unavailable;
  }
  const data = (await response.json().catch(() => null)) as { choices?: { message?: { content?: string } }[] } | null;
  const answer = data?.choices?.[0]?.message?.content?.trim();
  if (!answer) throw unavailable;
  return answer.slice(0, 4000);
}
