import { NextResponse } from "next/server";
import { getAdapter } from "@/lib/ai/provider-registry";
import { AIMessage } from "@/lib/ai/types";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      provider: string;
      model: string;
      messages: AIMessage[];
      stream?: boolean;
      temperature?: number;
      maxTokens?: number;
      apiKey?: string;
      baseUrl?: string;
    };

    const adapter = getAdapter(body.provider);

    if (body.stream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          try {
            for await (const chunk of adapter.chatStream({
              model: body.model,
              messages: body.messages,
              temperature: body.temperature,
              maxTokens: body.maxTokens,
              apiKey: body.apiKey,
              baseUrl: body.baseUrl,
            })) {
              controller.enqueue(encoder.encode(`${JSON.stringify(chunk)}\n`));
            }
          } catch (streamError) {
            const message = streamError instanceof Error ? streamError.message : "AI streaming failed";
            controller.enqueue(encoder.encode(`${JSON.stringify({ error: message, done: true })}\n`));
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
        },
      });
    }

    const text = await adapter.chat({
      model: body.model,
      messages: body.messages,
      temperature: body.temperature,
      maxTokens: body.maxTokens,
      apiKey: body.apiKey,
      baseUrl: body.baseUrl,
    });

    return NextResponse.json({ text });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown AI proxy error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
