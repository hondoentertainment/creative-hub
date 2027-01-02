/** About a long novella. Browsers keep roughly five million characters for a whole site. */
export const MAX_TEXT = 300_000;

/** Keeps indents and blank lines, which carry meaning in poems and scripts. */
export function cleanText(value: unknown): string | undefined {
  if (typeof value !== "string" || !value.trim()) return undefined;
  return value
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/^(?:[ \t]*\n)+/, "")
    .trimEnd()
    .slice(0, MAX_TEXT);
}

export function countWords(text: string): number {
  return text.match(/\S+/g)?.length ?? 0;
}

export function readingTime(text: string): string {
  return `${Math.max(1, Math.round(countWords(text) / 230))} min read`;
}
