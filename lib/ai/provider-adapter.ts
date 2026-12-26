import type { AIRequestOptions, AIStreamChunk } from "./types";

export abstract class BaseAdapter {
  abstract chatStream(options: AIRequestOptions): AsyncGenerator<AIStreamChunk>;

  async chat(options: AIRequestOptions) {
    let text = "";
    for await (const chunk of this.chatStream(options)) text += chunk.text;
    return text;
  }
}

// Handles both SSE data lines and newline-delimited JSON. A UTF-8 character,
// an event, or the final newline can straddle read boundaries.
export async function* lines(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) throw new Error("The provider returned an empty response.");
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const parts = buffer.split("\n");
      buffer = parts.pop() ?? "";
      for (const part of parts) if (part.trim()) yield part.trim();
      if (done) break;
    }
    if (buffer.trim()) yield buffer.trim();
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

export async function* events(response: Response) {
  for await (const line of lines(response)) {
    if (!line.startsWith("data:")) continue;
    const value = line.slice(5).trim();
    if (value === "[DONE]") break;
    if (value) yield JSON.parse(value);
  }
}

export async function send(url: string, body: unknown, headers: Record<string, string>, signal?: AbortSignal) {
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body), signal, redirect: "error", cache: "no-store",
  });
  if (!response.ok) throw new Error("Provider request failed (" + response.status + "). Check your model and credentials.");
  return response;
}
