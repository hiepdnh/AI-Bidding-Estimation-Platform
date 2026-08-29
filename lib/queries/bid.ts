import { desc, eq, type InferSelectModel } from 'drizzle-orm';

import { db } from '@/lib/db';
import {
  bids,
  bidVersions,
  deliveryMilestones,
  estimationDetails,
  estimationLineItems,
  estimationSummaries,
  estimationSummaryItems,
  headcountRateItems,
  masterSchedules,
  organizationCharts,
  organizationEntries,
  quotations,
  quotationStageItems,
  schedulePhases,
  scopeAssumptions,
  scopeOfWorkItems,
  uploadedDocuments,
} from '@/lib/db/schema';

export interface BidWithRelations extends InferSelectModel<typeof bids> {
  documents: InferSelectModel<typeof uploadedDocuments>[];
  scopeAssumption:
    | (InferSelectModel<typeof scopeAssumptions> & { scopeOfWorkItems: InferSelectModel<typeof scopeOfWorkItems>[] })
    | undefined;
  estimationDetail:
    | (InferSelectModel<typeof estimationDetails> & { lineItems: InferSelectModel<typeof estimationLineItems>[] })
    | undefined;
  estimationSummary:
    | (InferSelectModel<typeof estimationSummaries> & { items: InferSelectModel<typeof estimationSummaryItems>[] })
    | undefined;
  quotation:
    | (InferSelectModel<typeof quotations> & {
        stageItems: InferSelectModel<typeof quotationStageItems>[];
        headcountRateItems: InferSelectModel<typeof headcountRateItems>[];
      })
    | undefined;
  masterSchedule:
    | (InferSelectModel<typeof masterSchedules> & {
        phases: InferSelectModel<typeof schedulePhases>[];
        milestones: InferSelectModel<typeof deliveryMilestones>[];
      })
    | undefined;
  organizationChart:
    | (InferSelectModel<typeof organizationCharts> & { entries: InferSelectModel<typeof organizationEntries>[] })
    | undefined;
  versions: InferSelectModel<typeof bidVersions>[];
}

export async function listBids(): Promise<InferSelectModel<typeof bids>[]> {
  return db.select().from(bids).orderBy(desc(bids.createdAt)).all();
}

/** Full bid aggregate for the workspace page and markdown snapshot — every 1:1/1:N relation, ordered. */
export async function getBidWithRelations(bidId: string): Promise<BidWithRelations | null> {
  const result = await db.query.bids.findFirst({
    where: eq(bids.id, bidId),
    with: {
      documents: { orderBy: (t, { asc }) => asc(t.createdAt) },
      scopeAssumption: { with: { scopeOfWorkItems: { orderBy: (t, { asc }) => asc(t.index) } } },
      estimationDetail: { with: { lineItems: { orderBy: (t, { asc }) => asc(t.index) } } },
      estimationSummary: { with: { items: { orderBy: (t, { asc }) => asc(t.index) } } },
      quotation: { with: { stageItems: true, headcountRateItems: true } },
      masterSchedule: {
        with: { phases: { orderBy: (t, { asc }) => asc(t.index) }, milestones: { orderBy: (t, { asc }) => asc(t.index) } },
      },
      organizationChart: { with: { entries: { orderBy: (t, { asc }) => asc(t.index) } } },
      versions: { orderBy: (t, { desc: descOrder }) => descOrder(t.versionNumber) },
    },
  });
  return (result as BidWithRelations | undefined) ?? null;
}
