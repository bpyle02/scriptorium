export function normalizeWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[“”"‘’]/g, "")
    .replace(/^[^a-z]+|[^a-z]+$/g, "");
}

/** A comparison key for a clicked word, including Greek and Hebrew. */
export function wordKey(raw: string): string {
  const latin = normalizeWord(raw);
  if (latin) return latin;
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
}

export function verseTokens(text: string): string[] {
  return text.split(/(\s+)/).filter((token) => token.length > 0);
}
