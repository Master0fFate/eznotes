import { listModels, type ProviderRequest } from "@/lib/ai/models";
import { allowed } from "@/lib/ai/server";

export async function POST(request: Request) {
  try {
    const body = await request.json() as ProviderRequest;
    const provider = allowed(request, body);
    if (!provider) return Response.json({ models: [] }, { status: 400 });
    const models = await listModels({ ...body, baseUrl: provider.defaultBaseUrl }, request.signal);
    return Response.json({ models });
  } catch {
    return Response.json({ error: "Could not fetch models." }, { status: 502 });
  }
}
