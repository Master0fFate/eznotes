import { AIRequestOptions, AIStreamChunk } from "./types";

export abstract class BaseAdapter {
  abstract chat(options: AIRequestOptions): Promise<string>;

  abstract chatStream(options: AIRequestOptions): AsyncGenerator<AIStreamChunk>;

  protected async *streamText(text: string): AsyncGenerator<AIStreamChunk> {
    const words = text.split(/(\s+)/);
    for (const token of words) {
      if (!token) continue;
      yield { text: token, done: false };
      await new Promise((resolve) => setTimeout(resolve, 6));
    }
    yield { text: "", done: true };
  }
}

export async function parseOpenAIStream(response: Response): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";

  const decoder = new TextDecoder();
  let buffer = "";
  let result = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.replace(/^data:\s*/, "");
      if (payload === "[DONE]") continue;

      try {
        const json = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        result += json.choices?.[0]?.delta?.content ?? "";
      } catch {
        // Ignore malformed chunks to keep streaming resilient.
      }
    }
  }

  return result;
}

export function normalizeMessageContent(content: AIRequestOptions["messages"][number]["content"]): string {
  if (typeof content === "string") return content;
  return content
    .map((part) => {
      if (part.type === "text") return part.text;
      return "[image]";
    })
    .join("\n");
}
