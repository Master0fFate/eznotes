export type Model = { id: string; name: string };
export type ProviderRequest = { provider: string; baseUrl: string; apiKey?: string };

export async function listModels({ provider, baseUrl, apiKey }: ProviderRequest, signal?: AbortSignal) {
  let url = baseUrl + "/models";
  const headers: Record<string, string> = {};
  if (provider === "ollama") {
    url = baseUrl.replace(/\/v1$/, "") + "/api/tags";
  } else if (provider === "anthropic") {
    headers["anthropic-version"] = "2023-06-01";
    headers["x-api-key"] = apiKey ?? "";
    if (typeof window !== "undefined") headers["anthropic-dangerous-direct-browser-access"] = "true";
  } else if (apiKey) headers.Authorization = "Bearer " + apiKey;

  const response = await fetch(url, { signal, headers, cache: "no-store", redirect: "error" });
  if (!response.ok) throw new Error("Model list unavailable (" + response.status + ").");
  const data = await response.json();
  const raw = Array.isArray(data) ? data : data.data ?? data.models;
  if (!Array.isArray(raw)) throw new Error("Unexpected model list.");
  const models: Model[] = [];
  for (const model of raw) {
    const id = model?.id ?? model?.name;
    if (typeof id !== "string" || !id.trim()) continue;
    const name = model.display_name ?? model.displayName ?? model.name ?? id;
    models.push({ id: id.replace(/^models\//, ""), name: String(name) });
  }
  return models;
}
