export function normalizeWord(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[“”"‘’]/g, "")
    .replace(/^[^a-z]+|[^a-z]+$/g, "");
}

export function verseTokens(text: string): string[] {
  return text.split(/(\s+)/).filter((token) => token.length > 0);
}
