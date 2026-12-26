import { BaseAdapter, lines, send } from "../provider-adapter";
import type { AIRequestOptions } from "../types";

export class OllamaAdapter extends BaseAdapter {
  async *chatStream(options: AIRequestOptions) {
    const base = (options.baseUrl ?? "http://localhost:11434").replace(/\/v1$/, "");
    const response = await send(base + "/api/chat", {
      model: options.model, messages: options.messages, stream: true,
    }, {}, options.signal);
    for await (const line of lines(response)) {
      const event = JSON.parse(line);
      if (event.error) throw new Error("Ollama could not complete the request. Check the installed model.");
      if (event.message?.content) yield { text: String(event.message.content), done: false };
      if (event.done) break;
    }
    yield { text: "", done: true };
  }
}
