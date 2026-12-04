export interface TranslationIssue {
  kind: 'number' | 'quote';
  value: string;
}

export interface TranslationCheckResult {
  valid: boolean;
  issues: TranslationIssue[];
}

interface TextTriplet {
  headline: string;
  summary: string;
  body: string;
}

/**
 * Validates that a translation preserved the factual anchors of the source:
 * every number and every quoted string must survive into the target. Catches
 * the most dangerous translation errors (changed figures, dropped quotes)
 * without needing a second model.
 */
export function checkTranslation(source: TextTriplet, target: TextTriplet): TranslationCheckResult {
  const srcText = `${source.headline} ${source.summary} ${source.body}`;
  const tgtText = `${target.headline} ${target.summary} ${target.body}`;
  const issues: TranslationIssue[] = [];

  const numbers = srcText.match(/\d+(?:[.,]\d+)?/g) ?? [];
  const targetNumbers = new Set(tgtText.match(/\d+(?:[.,]\d+)?/g) ?? []);
  for (const n of new Set(numbers)) {
    if (!targetNumbers.has(n)) {
      issues.push({ kind: 'number', value: n });
    }
  }

  const quotes = srcText.match(/"([^"]+)"/g) ?? [];
  for (const q of new Set(quotes)) {
    if (!tgtText.includes(q)) {
      issues.push({ kind: 'quote', value: q });
    }
  }

  return { valid: issues.length === 0, issues };
}
