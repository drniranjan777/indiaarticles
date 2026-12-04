/** Lightweight, deterministic text utilities used by verification and QC. */

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokens(text: string): string[] {
  const n = normalize(text);
  return n.length ? n.split(' ') : [];
}

/** Word-level k-shingles (default trigrams). */
export function shingles(text: string, k = 3): Set<string> {
  const words = tokens(text);
  const set = new Set<string>();
  if (words.length < k) {
    if (words.length) set.add(words.join(' '));
    return set;
  }
  for (let i = 0; i <= words.length - k; i++) {
    set.add(words.slice(i, i + k).join(' '));
  }
  return set;
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 0;
  let intersection = 0;
  for (const item of a) {
    if (b.has(item)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/** Shingle-based similarity of two texts, in [0, 1]. */
export function textSimilarity(a: string, b: string, k = 3): number {
  return jaccard(shingles(a, k), shingles(b, k));
}

/** Token overlap of `text` against a keyword set, in [0, 1]. */
export function keywordOverlap(text: string, keywords: string[]): number {
  if (keywords.length === 0) return 0;
  const set = new Set(tokens(text));
  let hits = 0;
  for (const kw of keywords) {
    if (set.has(normalize(kw))) hits++;
  }
  return hits / keywords.length;
}

export function slugify(text: string): string {
  return normalize(text).replace(/\s+/g, '-').slice(0, 80).replace(/-+$/g, '');
}

export function readingTimeMinutes(body: string): number {
  const words = tokens(body).length;
  return Math.max(1, Math.round(words / 200));
}
