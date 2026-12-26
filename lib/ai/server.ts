import { providers } from "./provider-registry";
import type { ProviderRequest } from "./models";

// The proxy accepts only the configured built-in endpoints. A user-specified
// endpoint is contacted directly by the browser that owns the setting.
export function allowed(request: Request, body: ProviderRequest) {
  const provider = providers.find((p) => p.id === body?.provider);
  if (!provider || (body.baseUrl && body.baseUrl !== provider.defaultBaseUrl)) return false;
  if (!request.headers.get("content-type")?.startsWith("application/json")) return false;
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return false;
  if (provider.id === "ollama" && !["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname)) return false;
  return provider;
}
