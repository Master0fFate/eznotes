export function extractTags(markdown: string): string[] {
  const matches = markdown.match(/(^|\s)#([a-zA-Z0-9_-]+)/g) ?? [];
  const tags = matches.map((m) => m.replace(/(^|\s)#/, "").trim());
  return Array.from(new Set(tags));
}

export function wordCount(markdown: string): number {
  return markdown
    .replace(/[`*_#>\-\[\]]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
}

export function internalLinks(markdown: string): string[] {
  const links = markdown.match(/\[\[([^\]]+)\]\]/g) ?? [];
  return links.map((link) => link.slice(2, -2));
}
