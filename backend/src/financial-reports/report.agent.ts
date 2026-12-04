import { AiProvider, FinancialFactsheet, ProviderUsage } from '../newsroom/provider/ai-provider';
import { FinancialReportDraft, FinancialReportSchema } from '../newsroom/schemas';
import { withRetry } from '../newsroom/util/retry';

export interface FinancialReportAgentResult {
  report: FinancialReportDraft;
  usage: ProviderUsage;
}

/** Writes the qualitative market report from the validated factsheet. */
export class FinancialReportAgent {
  readonly key = 'financial_report';

  async run(fs: FinancialFactsheet, provider: AiProvider): Promise<FinancialReportAgentResult> {
    const res = await withRetry(() => provider.writeFinancialReport(fs), { attempts: 3 });
    const parsed = FinancialReportSchema.safeParse(res.report);
    if (!parsed.success) {
      throw new Error(`Financial report failed schema validation: ${parsed.error.message}`);
    }
    return { report: parsed.data, usage: res.usage };
  }
}
