import { eq, isNull } from 'drizzle-orm';

import { db } from '@/lib/db';
import { complexityLevels, effortDistributionItems, estimationParameters, onsiteOffshoreItems } from '@/lib/db/schema';
import {
  DEFAULT_ADJUSTMENT_RATE,
  DEFAULT_CODING_PRODUCTIVITY,
  DEFAULT_COMPLEXITY_LEVELS,
  DEFAULT_ONSITE_OFFSHORE,
  EFFORT_PROCESSES,
} from '@/lib/estimation/constants';

export interface ParameterSet {
  id: string;
  bidId: string | null;
  adjustmentRate: number;
  codingProductivity: number;
  complexityLevels: Array<{ id: string; index: number; name: string; wbsPoint: number }>;
  effortDistributionItems: Array<{ id: string; index: number; process: string; percentage: number }>;
  onsiteOffshoreItems: Array<{ id: string; index: number; site: string; value: number; remarks: string | null }>;
}

async function loadParameterSet(parameterId: string): Promise<ParameterSet> {
  const [parameter, levels, distribution, onsiteOffshore] = await Promise.all([
    db.select().from(estimationParameters).where(eq(estimationParameters.id, parameterId)).get(),
    db
      .select()
      .from(complexityLevels)
      .where(eq(complexityLevels.parameterId, parameterId))
      .orderBy(complexityLevels.index)
      .all(),
    db
      .select()
      .from(effortDistributionItems)
      .where(eq(effortDistributionItems.parameterId, parameterId))
      .orderBy(effortDistributionItems.index)
      .all(),
    db
      .select()
      .from(onsiteOffshoreItems)
      .where(eq(onsiteOffshoreItems.parameterId, parameterId))
      .orderBy(onsiteOffshoreItems.index)
      .all(),
  ]);
  if (!parameter) throw new Error(`Parameter set ${parameterId} not found`);
  return { ...parameter, complexityLevels: levels, effortDistributionItems: distribution, onsiteOffshoreItems: onsiteOffshore };
}

async function seedGlobalParameters(): Promise<string> {
  const [created] = await db
    .insert(estimationParameters)
    .values({ bidId: null, adjustmentRate: DEFAULT_ADJUSTMENT_RATE, codingProductivity: DEFAULT_CODING_PRODUCTIVITY })
    .returning();

  await db
    .insert(complexityLevels)
    .values(DEFAULT_COMPLEXITY_LEVELS.map((level) => ({ ...level, parameterId: created.id })));
  await db.insert(effortDistributionItems).values(
    EFFORT_PROCESSES.map(({ index, process, defaultPercentage }) => ({
      index,
      process,
      percentage: defaultPercentage,
      parameterId: created.id,
    }))
  );
  await db
    .insert(onsiteOffshoreItems)
    .values(DEFAULT_ONSITE_OFFSHORE.map((item) => ({ ...item, parameterId: created.id })));

  return created.id;
}

/** Global baseline parameters (bidId IS NULL); seeded with VTI defaults on first access (US-017, requirements.md Phụ lục B). */
export async function getOrCreateGlobalParameters(): Promise<ParameterSet> {
  const existing = await db
    .select()
    .from(estimationParameters)
    .where(isNull(estimationParameters.bidId))
    .get();
  const parameterId = existing?.id ?? (await seedGlobalParameters());
  return loadParameterSet(parameterId);
}

export async function getBidParameters(bidId: string): Promise<ParameterSet | null> {
  const existing = await db
    .select()
    .from(estimationParameters)
    .where(eq(estimationParameters.bidId, bidId))
    .get();
  if (!existing) return null;
  return loadParameterSet(existing.id);
}
