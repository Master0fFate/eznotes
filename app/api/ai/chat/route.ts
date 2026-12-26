import { getAdapter } from "@/lib/ai/provider-registry";
import { allowed } from "@/lib/ai/server";
import type { AIRequestOptions } from "@/lib/ai/types";
import type { ProviderRequest } from "@/lib/ai/models";

export async function POST(request: Request) {
  try {
    const body = await request.json() as ProviderRequest & AIRequestOptions;
    const provider = allowed(request, body);
    if (!provider || !Array.isArray(body.messages) || !body.model) {
      return Response.json({ error: "Invalid provider or request." }, { status: 400 });
    }
    const adapter = getAdapter(provider.id);
    const options = { ...body, signal: request.signal, baseUrl: provider.defaultBaseUrl };
    if (!body.stream) return Response.json({ text: await adapter.chat(options) });
    const chunks = adapter.chatStream(options);
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async pull(controller) {
        try {
          const chunk = await chunks.next();
          if (chunk.done) return controller.close();
          controller.enqueue(encoder.encode(JSON.stringify(chunk.value) + "\n"));
        } catch (error) {
          const message = error instanceof Error ? error.message : "The request stopped.";
          controller.enqueue(encoder.encode(JSON.stringify({ error: message }) + "\n"));
          controller.close();
        }
      },
      async cancel() { await chunks.return(undefined); },
    });
    return new Response(stream, {
      headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store, no-transform" },
    });
  } catch {
    return Response.json({ error: "Could not complete the request." }, { status: 502 });
  }
}
