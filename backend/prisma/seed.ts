import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ROLES = [
  { name: 'super_admin', description: 'Full platform access' },
  { name: 'admin', description: 'Administration and configuration' },
  { name: 'editor', description: 'Editorial content' },
  { name: 'financial_editor', description: 'Financial editorial content' },
  { name: 'reviewer', description: 'Content review' },
  { name: 'analyst', description: 'Analytics (read-only)' },
];

const PERMISSIONS = [
  'article:read',
  'article:write',
  'article:publish',
  'automation:control',
  'source:manage',
  'ai:configure',
  'market:read',
  'market:manage',
  'user:manage',
  'settings:manage',
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: PERMISSIONS,
  admin: [
    'article:read',
    'article:write',
    'article:publish',
    'automation:control',
    'source:manage',
    'ai:configure',
    'user:manage',
    'settings:manage',
    'market:read',
  ],
  editor: ['article:read', 'article:write', 'article:publish'],
  financial_editor: ['article:read', 'article:write', 'article:publish', 'market:read', 'market:manage'],
  reviewer: ['article:read', 'article:write'],
  analyst: ['article:read', 'market:read'],
};

const AI_AGENTS: Array<{ key: string; name: string; description: string; prompt: string }> = [
  { key: 'orchestrator', name: 'Orchestrator', description: 'Manages daily workflows, dependencies and retries.', prompt: 'Coordinate the daily newsroom workflow across agents.' },
  { key: 'research', name: 'Research', description: 'Discovers candidate stories via AI web-search grounding.', prompt: 'Find the most important verifiable stories from the last 48 hours using web search. Return JSON with claims and real source URLs. Never invent facts or sources.' },
  { key: 'verification', name: 'Verification', description: 'Checks claims, corroboration and source reliability.', prompt: 'Verify each claim maps to a supporting source; score reliability, relevance, recency and evidence; flag duplicates.' },
  { key: 'story_selection', name: 'Story Selection', description: 'Ranks eligible stories; one per active category or skip.', prompt: 'Rank verified stories by importance; select the strongest per category or skip if none clears the threshold.' },
  { key: 'writing', name: 'Writing', description: 'Creates original drafts from verified evidence.', prompt: 'Write an original article in the platform voice using only the verified claims. Do not copy source prose.' },
  { key: 'quality_control', name: 'Quality Control', description: 'Checks originality, support, grammar and completeness.', prompt: 'Check originality, factual support, traceability and completeness before approval.' },
  { key: 'translation', name: 'Translation', description: 'Creates EN/HI/TE versions and checks consistency.', prompt: 'Translate the approved article into the enabled languages; preserve names, numbers, dates and quotations.' },
  { key: 'seo', name: 'SEO', description: 'Produces slugs, metadata, structured data and links.', prompt: 'Generate slug, title, description, tags and structured data.' },
  { key: 'image', name: 'Image', description: 'Generates/selects permitted images and alt text.', prompt: 'Select or generate a permitted image and write descriptive alt text.' },
  { key: 'publishing', name: 'Publishing', description: 'Publishes approved content and updates feeds.', prompt: 'Publish approved content, invalidate caches and update sitemaps/feeds.' },
  { key: 'analytics', name: 'Analytics', description: 'Monitors performance, quality, success and cost.', prompt: 'Summarise article performance, agent quality, publishing success and AI cost.' },
];

const CATEGORIES: Array<[string, string]> = [
  ['india-news', 'India News'],
  ['world-news', 'World News'],
  ['technology-ai', 'Technology & AI'],
  ['business-economy', 'Business & Economy'],
  ['stock-market-finance', 'Stock Market & Finance'],
  ['entertainment', 'Entertainment'],
  ['sports', 'Sports'],
  ['lifestyle', 'Lifestyle'],
  ['science-environment', 'Science & Environment'],
  ['agriculture', 'Agriculture'],
];

async function main() {
  const permMap = new Map<string, string>();
  for (const key of PERMISSIONS) {
    const p = await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
    permMap.set(key, p.id);
  }

  const roleMap = new Map<string, string>();
  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
    roleMap.set(r.name, role.id);
    for (const key of ROLE_PERMISSIONS[r.name] ?? []) {
      const permissionId = permMap.get(key);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@indiaarticles.local';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(password, 12);
  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, passwordHash, displayName: 'Super Admin' },
  });
  const superAdminRoleId = roleMap.get('super_admin');
  if (superAdminRoleId) {
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: admin.id, roleId: superAdminRoleId } },
      update: {},
      create: { userId: admin.id, roleId: superAdminRoleId },
    });
  }

  let order = 0;
  for (const [slug, name] of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { slug, name, sortOrder: order++ },
    });
  }

  // AI agents + a default active prompt (v1) for each.
  for (const a of AI_AGENTS) {
    const agent = await prisma.aiAgent.upsert({
      where: { key: a.key },
      update: { name: a.name, description: a.description },
      create: { key: a.key, name: a.name, description: a.description },
    });
    await prisma.aiPrompt.upsert({
      where: { agentId_version: { agentId: agent.id, version: 1 } },
      update: {},
      create: { agentId: agent.id, version: 1, template: a.prompt, isActive: true },
    });
  }

  // A paused daily-cycle schedule placeholder (scheduler wired in Phase 3).
  await prisma.automationSchedule.upsert({
    where: { key: 'daily_news_cycle' },
    update: {},
    create: {
      key: 'daily_news_cycle',
      name: 'Daily news cycle',
      cron: '0 1 * * *',
      timezone: 'Asia/Kolkata',
      status: 'paused',
    },
  });

  // Enabled publishing locales (runtime setting; mirrors ENABLED_LOCALES env).
  await prisma.applicationSetting.upsert({
    where: { key: 'enabled_locales' },
    update: {},
    create: { key: 'enabled_locales', value: ['en', 'hi', 'te'] },
  });

  // eslint-disable-next-line no-console
  console.log(`Seed complete. Super admin: ${email}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
