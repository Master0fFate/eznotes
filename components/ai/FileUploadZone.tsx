"use client";

import type { AIMessage } from "@/lib/ai/types";

export async function attachment(file: File, text: string, vision: boolean): Promise<AIMessage["content"]> {
  if (/\.(md|txt|csv)$/i.test(file.name)) {
    if (file.size > 256 * 1024) throw new Error("Choose a text file under 256 KiB.");
    return text + "\n\n" + file.name + "\n" + await file.text();
  }
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("Attach a text, Markdown, CSV, PNG, JPEG or WebP file.");
  if (!vision) throw new Error("Choose a provider with image support first.");
  if (file.size > 3 * 1024 * 1024) throw new Error("Choose an image under 3 MiB.");
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
  return [{ type: "text", text }, { type: "image_url", image_url: { url } }];
}
