import { NextResponse } from "next/server";

type RequestBody = {
  provider: string;
  apiKey?: string;
  baseUrl?: string;
};

type ModelRecord = {
  id: string;
  name: string;
};

function withProtocol(url: string) {
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

function normalizeBaseUrl(baseUrl?: string) {
  if (!baseUrl) return "";
  return withProtocol(baseUrl).replace(/\/+$/, "");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as RequestBody;
    const provider = body.provider;
    const baseUrl = normalizeBaseUrl(body.baseUrl);
    const apiKey = body.apiKey?.trim();

    if (!provider) {
      return NextResponse.json({ models: [] }, { status: 400 });
    }

    if (provider === "ollama") {
      const endpoint = `${baseUrl.replace(/\/v1$/, "")}/api/tags`;
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) {
        return NextResponse.json({ models: [] }, { status: res.status });
      }
      const data = (await res.json()) as { models?: Array<{ name?: string }> };
      const models: ModelRecord[] = (data.models ?? [])
        .map((model) => model.name)
        .filter((name): name is string => Boolean(name))
        .map((name) => ({ id: name, name }));
      return NextResponse.json({ models });
    }

    if (!apiKey) {
      return NextResponse.json({ models: [] }, { status: 400 });
    }

    if (provider === "anthropic") {
      const endpoint = `${baseUrl}/models`;
      const res = await fetch(endpoint, {
        cache: "no-store",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
      });
      if (!res.ok) {
        return NextResponse.json({ models: [] }, { status: res.status });
      }
      const data = (await res.json()) as {
        data?: Array<{ id?: string; display_name?: string }>;
      };
      const models: ModelRecord[] = (data.data ?? [])
        .filter((model): model is { id: string; display_name?: string } => Boolean(model.id))
        .map((model) => ({ id: model.id, name: model.display_name ?? model.id }));
      return NextResponse.json({ models });
    }

    if (provider === "gemini") {
      const endpoint = `${baseUrl}/models?key=${apiKey}`;
      const res = await fetch(endpoint, { cache: "no-store" });
      if (!res.ok) return NextResponse.json({ models: [] }, { status: res.status });
      
      const data = await res.json();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rawModels = data.models || data.data || [];
      const models: ModelRecord[] = rawModels
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .filter((m: any) => Boolean(m?.name))
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .map((m: any) => ({
          id: m.name.replace("models/", ""), 
          name: m.displayName || m.name.replace("models/", "")
        }));
      return NextResponse.json({ models });
    }

    const endpoint = `${baseUrl}/models`;
    const res = await fetch(endpoint, {
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": "https://eznotes.app", // required by OpenRouter
        "X-Title": "EzNotes",
      },
    });

    if (!res.ok) {
      return NextResponse.json({ models: [] }, { status: res.status });
    }

    const data = await res.json();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rawModels: any[] = Array.isArray(data)
      ? data
      : Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.models)
      ? data.models
      : [];

    const models: ModelRecord[] = rawModels
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .filter((model: any) => Boolean(model?.id))
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((model: any) => ({ 
        id: model.id, 
        name: model.name || model.display_name || model.id 
      }));

    return NextResponse.json({ models });
  } catch (error) {
    console.error("[models] Error fetching models:", error);
    return NextResponse.json({ models: [] }, { status: 500 });
  }
}
