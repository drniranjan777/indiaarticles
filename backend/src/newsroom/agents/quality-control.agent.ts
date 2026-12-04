import { WrittenArticle } from '../schemas';
import { QualityCheckDetail, QualityResult, VerifiedItem } from '../pipeline-types';
import { textSimilarity } from '../util/text';

/** Max allowed similarity between the draft body and its source reference text. */
const ORIGINALITY_MAX = 0.6;
const KEY_POINT_MATCH = 0.5;
const MIN_BODY_CHARS = 200;

/**
 * Gates a draft on originality, factual support, traceability and completeness.
 * A failing draft is routed to human review (never silently discarded).
 */
export class QualityControlAgent {
  readonly key = 'quality_control';

  check(article: WrittenArticle, item: VerifiedItem): QualityResult {
    const c = item.candidate;
    const checks: QualityCheckDetail[] = [];

    checks.push({
      key: 'has_sources',
      passed: c.sources.length >= 1,
      detail: `${c.sources.length} source(s)`,
    });

    const claimsSupported = c.claims.every((cl) => cl.sourceUrls.length >= 1);
    checks.push({
      key: 'claims_supported',
      passed: claimsSupported,
      detail: claimsSupported ? 'all claims cite a source' : 'an unsupported claim was found',
    });

    const traceable = article.keyPoints.every((kp) =>
      c.claims.some((cl) => textSimilarity(kp, cl.text) >= KEY_POINT_MATCH),
    );
    checks.push({
      key: 'key_points_traceable',
      passed: traceable,
      detail: traceable ? 'key points trace to claims' : 'a key point has no matching claim',
    });

    const reference = [c.summary ?? '', ...c.claims.map((cl) => cl.text)].join(' ');
    const similarity = textSimilarity(article.body, reference);
    checks.push({
      key: 'originality',
      passed: similarity < ORIGINALITY_MAX,
      detail: `body/source similarity ${similarity.toFixed(2)} (max ${ORIGINALITY_MAX})`,
    });

    checks.push({
      key: 'length',
      passed: article.body.length >= MIN_BODY_CHARS,
      detail: `${article.body.length} chars`,
    });

    const passedCount = checks.filter((c2) => c2.passed).length;
    const score = passedCount / checks.length;
    const passed = checks.every((c2) => c2.passed);
    return { passed, score, checks };
  }
}
