import { getAdapter, providers } from "./provider-registry";
import { listModels } from "./models";
import { lines } from "./provider-adapter";
import type { AIRequestOptions } from "./types";
import type { AppSettings } from "@/lib/store/app-store";

function destination(ai: AppSettings["ai"]) {
  const provider = providers.find((p) => p.id === ai.defaultProvider);
  if (!provider) throw new Error("Choose a provider in Settings.");
  const cfg = ai.providers[provider.id] ?? {};
  const apiKey = cfg.apiKey?.trim();
  if (provider.requiresKey && !apiKey) throw new Error("Add your " + provider.name + " API key in Settings first.");
  const baseUrl = (cfg.baseUrl?.trim() || provider.defaultBaseUrl).replace(/\/+$/, "");
  const url = new URL(baseUrl);
  const local = ["127.0.0.1", "localhost", "[::1]"];
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== "https:" && !(url.protocol === "http:" && local.includes(url.hostname)))) {
    throw new Error("Use an HTTPS provider URL or a local HTTP server.");
  }
  const direct = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1" || baseUrl !== provider.defaultBaseUrl ||
    (provider.id === "ollama" && !local.includes(window.location.hostname));
  return {
    direct, connection: { provider: provider.id, apiKey, baseUrl },
    model: cfg.model?.trim() || provider.models[0]?.id || ai.models.text,
  };
}

async function proxy(path: string, body: object, signal?: AbortSignal) {
  const res = await fetch("/api/ai/" + path, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal, cache: "no-store", redirect: "error",
  });
  if (!res.ok) throw new Error("Request failed (" + res.status + "). Check your connection and provider settings.");
  return res;
}

export async function availableModels(ai: AppSettings["ai"], signal?: AbortSignal) {
  const { direct, connection } = destination(ai);
  if (direct) return listModels(connection, signal);
  return (await (await proxy("models", connection, signal)).json()).models as Awaited<ReturnType<typeof listModels>>;
}

export async function* chat(ai: AppSettings["ai"], messages: AIRequestOptions["messages"], signal: AbortSignal) {
  const { direct, connection, model } = destination(ai);
  const body = { ...connection, messages, model, stream: true, temperature: 0.4 };
  if (direct) {
    yield* getAdapter(connection.provider).chatStream({ ...body, signal });
    return;
  }
  for await (const line of lines(await proxy("chat", body, signal))) {
    const chunk = JSON.parse(line);
    if (chunk.error) throw new Error(String(chunk.error));
    if (typeof chunk.text === "string") yield { text: chunk.text as string, done: Boolean(chunk.done) };
  }
}
