import { FinancialFactsheet } from '../newsroom/provider/ai-provider';
import { FinancialReportDraft } from '../newsroom/schemas';

export interface FinancialValidationIssue {
  key: string;
  detail: string;
}

export interface FinancialValidationResult {
  valid: boolean;
  issues: FinancialValidationIssue[];
}

const REQUIRED_PROVENANCE: Array<keyof FinancialFactsheet> = [
  'exchange',
  'symbol',
  'currency',
  'timeframe',
  'asOf',
  'dataStatus',
  'provider',
];

/**
 * Financial Validation Agent. The report narrative must be purely qualitative —
 * it must not introduce any figure (every number comes from the deterministic
 * engine and is injected separately). Also checks provenance completeness and
 * that mock data is never labelled live.
 */
export class FinancialValidationService {
  private stripInstrument(text: string, fs: FinancialFactsheet): string {
    const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text
      .replace(new RegExp(escape(fs.symbol), 'gi'), ' ')
      .replace(new RegExp(escape(fs.exchange), 'gi'), ' ');
  }

  validate(report: FinancialReportDraft, fs: FinancialFactsheet): FinancialValidationResult {
    const issues: FinancialValidationIssue[] = [];

    const fields: Array<[string, string]> = [
      ['headline', report.headline],
      ['summary', report.summary],
      ['narrative', report.narrative],
    ];
    for (const [key, text] of fields) {
      if (/\d/.test(this.stripInstrument(text, fs))) {
        issues.push({
          key: 'contains_numbers',
          detail: `${key} contains a figure the model must not introduce`,
        });
      }
    }

    for (const field of REQUIRED_PROVENANCE) {
      const value = fs[field];
      if (value === undefined || value === null || value === '') {
        issues.push({ key: 'missing_provenance', detail: `missing ${field}` });
      }
    }

    if (fs.isMock && fs.dataStatus === 'live') {
      issues.push({ key: 'mislabel', detail: 'mock data must not be labelled live' });
    }

    return { valid: issues.length === 0, issues };
  }
}
