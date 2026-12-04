// Agent registry. Keys mirror the `ai_agents.key` values seeded by the backend.
// Phase 1 defines the catalogue; each agent's worker is implemented in later phases.

export interface AgentDefinition {
  key: string;
  name: string;
  phase: number;
  description: string;
}

export const AGENTS: AgentDefinition[] = [
  { key: 'orchestrator', name: 'Orchestrator', phase: 2, description: 'Creates and manages daily workflows, dependencies, retries and run status.' },
  { key: 'research', name: 'Research', phase: 2, description: 'Discovers candidate stories via AI web-search grounding and captures source evidence.' },
  { key: 'verification', name: 'Verification', phase: 2, description: 'Checks claims, corroboration, source reliability and conflicts.' },
  { key: 'story_selection', name: 'Story Selection', phase: 2, description: 'Ranks eligible stories; one per active category or skip.' },
  { key: 'writing', name: 'Writing', phase: 2, description: 'Creates original article drafts from verified evidence.' },
  { key: 'quality_control', name: 'Quality Control', phase: 2, description: 'Checks originality, factual support, grammar, policy and completeness.' },
  { key: 'translation', name: 'Translation', phase: 3, description: 'Creates EN/HI/TE versions and checks consistency.' },
  { key: 'seo', name: 'SEO', phase: 3, description: 'Produces slugs, metadata, structured data and internal links.' },
  { key: 'image', name: 'Image', phase: 3, description: 'Generates or selects permitted images and writes alt text.' },
  { key: 'publishing', name: 'Publishing', phase: 3, description: 'Publishes approved content, invalidates caches and updates feeds/sitemaps.' },
  { key: 'financial_data', name: 'Financial Data', phase: 4, description: 'Fetches licensed market data and validates timestamps and quality.' },
  { key: 'market_calendar', name: 'Market Calendar', phase: 4, description: 'Resolves exchange sessions, holidays, timezones and last completed session.' },
  { key: 'technical_analysis', name: 'Technical Analysis', phase: 4, description: 'Calls deterministic indicator calculations and validates outputs.' },
  { key: 'financial_report', name: 'Financial Report', phase: 4, description: 'Writes market reports only from validated calculations and source data.' },
  { key: 'financial_validation', name: 'Financial Validation', phase: 4, description: 'Validates every number, timestamp, symbol, unit and disclaimer before publication.' },
  { key: 'analytics', name: 'Analytics', phase: 5, description: 'Monitors article performance, agent quality, publishing success and AI costs.' },
];
