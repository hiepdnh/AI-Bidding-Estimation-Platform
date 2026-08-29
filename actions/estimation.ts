'use server';

import { revalidatePath } from 'next/cache';

import { eq } from 'drizzle-orm';

import { db } from '@/lib/db';
import {
  estimationDetails,
  estimationLineItems,
  estimationSummaries,
  estimationSummaryItems,
  scopeAssumptions,
  scopeOfWorkItems,
} from '@/lib/db/schema';
import { buildSummary, calculateLineItemEffort, sumTotalMd } from '@/lib/estimation/calculator';
import { getOrCreateGlobalParameters, type ParameterSet } from '@/lib/queries/parameters';

function nextIndex(items: Array<{ index: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.index), 0) + 1;
}

// ---------------------------------------------------------------------------
// Scope & Assumption (US-011)
// ---------------------------------------------------------------------------

export async function updateScope(
  bidId: string,
  patch: {
    overview?: string;
    functionScope?: string;
    outOfScope?: string;
    preconditionsAndAssumptions?: string;
  }
): Promise<void> {
  const existing = await db.select().from(scopeAssumptions).where(eq(scopeAssumptions.bidId, bidId)).get();
  if (existing) {
    await db.update(scopeAssumptions).set(patch).where(eq(scopeAssumptions.bidId, bidId));
  } else {
    await db.insert(scopeAssumptions).values({
      bidId,
      overview: patch.overview ?? '',
      functionScope: patch.functionScope ?? '',
      outOfScope: patch.outOfScope ?? '',
      preconditionsAndAssumptions: patch.preconditionsAndAssumptions ?? '',
    });
  }
  revalidatePath(`/pm/bids/${bidId}`);
}

export async function addScopeOfWorkItem(scopeAssumptionId: string, item: string, description: string): Promise<void> {
  const existingItems = await db
    .select()
    .from(scopeOfWorkItems)
    .where(eq(scopeOfWorkItems.scopeAssumptionId, scopeAssumptionId))
    .all();

  await db.insert(scopeOfWorkItems).values({
    scopeAssumptionId,
    index: nextIndex(existingItems),
    item,
    description,
  });
  revalidatePath('/pm/bids', 'layout');
}

export async function updateScopeOfWorkItem(id: string, patch: { item?: string; description?: string }): Promise<void> {
  await db.update(scopeOfWorkItems).set(patch).where(eq(scopeOfWorkItems.id, id));
  revalidatePath('/pm/bids', 'layout');
}

export async function deleteScopeOfWorkItem(id: string): Promise<void> {
  await db.delete(scopeOfWorkItems).where(eq(scopeOfWorkItems.id, id));
  revalidatePath('/pm/bids', 'layout');
}

// ---------------------------------------------------------------------------
// Estimation line items (US-012/US-013 — BR-002/BR-003/BR-004/BR-011: derived
// effort columns always come from the CURRENT global baseline, read fresh here)
// ---------------------------------------------------------------------------

function recalculateLineItem(input: { complexityLevel: string; specificAdjustedRate: number }, params: ParameterSet) {
  return calculateLineItemEffort(input, {
    adjustmentRate: params.adjustmentRate,
    codingProductivity: params.codingProductivity,
    complexityLevels: params.complexityLevels,
    effortDistribution: params.effortDistributionItems,
  });
}

/** Recomputes estimation_details totals and rebuilds estimation_summary/-items from every current line item (AC-009/AC-011). */
async function recomputeDetailTotals(estimationDetailId: string, params: ParameterSet): Promise<string> {
  const items = await db
    .select()
    .from(estimationLineItems)
    .where(eq(estimationLineItems.estimationDetailId, estimationDetailId))
    .orderBy(estimationLineItems.index)
    .all();

  const totalMd = sumTotalMd(items);
  const summaryRows = buildSummary(items, params.onsiteOffshoreItems);
  const offshoreMd = summaryRows.reduce((sum, row) => sum + row.effortOffshoreMM, 0);
  const brseSeMd = summaryRows.reduce((sum, row) => sum + row.effortBrseSEMM, 0);

  const detail = await db.select().from(estimationDetails).where(eq(estimationDetails.id, estimationDetailId)).get();
  if (!detail) throw new Error('Estimation detail not found');

  await db.update(estimationDetails).set({ totalMd, offshoreMd, brseSeMd }).where(eq(estimationDetails.id, estimationDetailId));

  const existingSummary = await db.select().from(estimationSummaries).where(eq(estimationSummaries.bidId, detail.bidId)).get();
  const summaryId = existingSummary
    ? existingSummary.id
    : (await db.insert(estimationSummaries).values({ bidId: detail.bidId }).returning())[0].id;
  await db
    .update(estimationSummaries)
    .set({ subtotalOffshore: offshoreMd, subtotalBrseSE: brseSeMd })
    .where(eq(estimationSummaries.id, summaryId));

  await db.delete(estimationSummaryItems).where(eq(estimationSummaryItems.summaryId, summaryId));
  await db.insert(estimationSummaryItems).values(
    summaryRows.map((row, position) => ({
      summaryId,
      index: position + 1,
      work: row.work,
      effortOffshoreMM: row.effortOffshoreMM,
      effortBrseSEMM: row.effortBrseSEMM,
    }))
  );

  return detail.bidId;
}

export async function updateEstimationItem(
  itemId: string,
  patch: {
    functionName?: string;
    subFunction?: string;
    rc?: string;
    note1?: string;
    complexityLevel?: string;
    specificAdjustedRate?: number;
    note2?: string;
  }
): Promise<void> {
  const current = await db.select().from(estimationLineItems).where(eq(estimationLineItems.id, itemId)).get();
  if (!current) throw new Error('Line item not found');

  const params = await getOrCreateGlobalParameters();
  const effort = recalculateLineItem(
    {
      complexityLevel: patch.complexityLevel ?? current.complexityLevel,
      specificAdjustedRate: patch.specificAdjustedRate ?? current.specificAdjustedRate,
    },
    params
  );

  await db
    .update(estimationLineItems)
    .set({ ...patch, ...effort })
    .where(eq(estimationLineItems.id, itemId));

  const bidId = await recomputeDetailTotals(current.estimationDetailId, params);
  revalidatePath(`/pm/bids/${bidId}`);
}

export async function addEstimationItem(
  estimationDetailId: string,
  bidId: string,
  initial: { functionName: string; subFunction?: string; complexityLevel: string }
): Promise<void> {
  const params = await getOrCreateGlobalParameters();
  const effort = recalculateLineItem({ complexityLevel: initial.complexityLevel, specificAdjustedRate: 1.0 }, params);

  const existingItems = await db
    .select()
    .from(estimationLineItems)
    .where(eq(estimationLineItems.estimationDetailId, estimationDetailId))
    .all();

  await db.insert(estimationLineItems).values({
    estimationDetailId,
    index: nextIndex(existingItems),
    functionName: initial.functionName,
    subFunction: initial.subFunction ?? '',
    complexityLevel: initial.complexityLevel,
    specificAdjustedRate: 1.0,
    ...effort,
  });

  await recomputeDetailTotals(estimationDetailId, params);
  revalidatePath(`/pm/bids/${bidId}`);
}

export async function deleteEstimationItem(itemId: string, bidId: string): Promise<void> {
  const current = await db.select().from(estimationLineItems).where(eq(estimationLineItems.id, itemId)).get();
  if (!current) return;

  await db.delete(estimationLineItems).where(eq(estimationLineItems.id, itemId));

  const params = await getOrCreateGlobalParameters();
  await recomputeDetailTotals(current.estimationDetailId, params);
  revalidatePath(`/pm/bids/${bidId}`);
}
