import { CategoryInput, VerifiedItem } from '../pipeline-types';

/**
 * Selects the strongest eligible stories for a category. Returns an empty array
 * when nothing clears the threshold — the category is then skipped, never padded
 * or invented.
 */
export class StorySelectionAgent {
  readonly key = 'story_selection';

  select(items: VerifiedItem[], category: CategoryInput, threshold: number): VerifiedItem[] {
    const eligible = items
      .filter((i) => i.status === 'verified' && i.overallScore >= threshold)
      .sort((a, b) => b.overallScore - a.overallScore);
    const target = Math.max(1, category.dailyTarget);
    return eligible.slice(0, target);
  }
}
