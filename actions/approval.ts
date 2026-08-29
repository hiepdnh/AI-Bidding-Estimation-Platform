'use server';

import { revalidatePath } from 'next/cache';

import { eq } from 'drizzle-orm';

import type { OutputLanguage } from '@/lib/ai/types';
import { db } from '@/lib/db';
import { bidVersions, bids } from '@/lib/db/schema';
import { generateMarkdown, type BidSnapshot } from '@/lib/markdown/generator';
import { getBidWithRelations } from '@/lib/queries/bid';

/** US-014/AC: builds the immutable snapshot, renders Markdown, stores the version, and locks the bid (BR-008). */
export async function approveBid(bidId: string, outputLanguage: OutputLanguage): Promise<string> {
  const bid = await getBidWithRelations(bidId);
  if (!bid) throw new Error('Bid not found');
  if (bid.status === 'approved') throw new Error('Bid đã được duyệt, không thể duyệt lại (BR-008)');

  const nextVersionNumber = bid.versions.reduce((max, version) => Math.max(max, version.versionNumber), 0) + 1;
  const approvedAt = new Date().toISOString();

  const snapshot: BidSnapshot = {
    bid: {
      documentCode: bid.documentCode ?? '',
      title: bid.title,
      version: bid.version ?? '',
      effectiveDate: bid.effectiveDate ?? '',
      pic: bid.pic ?? '',
      reviewer: bid.reviewer ?? '',
    },
    versions: [
      ...bid.versions.map((version) => ({ versionNumber: version.versionNumber, approvedAt: version.approvedAt })),
      { versionNumber: nextVersionNumber, approvedAt },
    ],
    scope: bid.scopeAssumption
      ? {
          overview: bid.scopeAssumption.overview ?? '',
          functionScope: bid.scopeAssumption.functionScope ?? '',
          outOfScope: bid.scopeAssumption.outOfScope ?? '',
          preconditionsAndAssumptions: bid.scopeAssumption.preconditionsAndAssumptions ?? '',
          scopeOfWorkItems: bid.scopeAssumption.scopeOfWorkItems.map((item) => ({
            index: item.index,
            item: item.item,
            description: item.description ?? '',
          })),
        }
      : null,
    estimation: bid.estimationDetail
      ? {
          totalMd: bid.estimationDetail.totalMd ?? 0,
          offshoreMd: bid.estimationDetail.offshoreMd ?? 0,
          brseSeMd: bid.estimationDetail.brseSeMd ?? 0,
          items: bid.estimationDetail.lineItems.map((item) => ({
            index: item.index,
            functionName: item.functionName,
            subFunction: item.subFunction ?? '',
            rc: item.rc ?? '',
            complexityLevel: item.complexityLevel,
            wbsPoint: item.wbsPoint,
            adjustedWbsPoint: item.adjustedWbsPoint,
            effortRequirement: item.effortRequirement,
            effortDesign: item.effortDesign,
            effortCoding: item.effortCoding,
            effortTesting: item.effortTesting,
            effortDeployment: item.effortDeployment,
            effortUatSupport: item.effortUatSupport,
            effortManagement: item.effortManagement,
            totalEffortMd: item.totalEffortMd,
            confidenceScore: item.confidenceScore ?? 50,
            reviewFlag: !!item.reviewFlag,
            note2: item.note2 ?? '',
          })),
        }
      : null,
    summary: bid.estimationSummary
      ? {
          items: bid.estimationSummary.items.map((item) => ({
            index: item.index,
            work: item.work,
            effortOffshoreMM: item.effortOffshoreMM,
            effortBrseSEMM: item.effortBrseSEMM,
            note: item.note ?? '',
          })),
          subtotalOffshore: bid.estimationSummary.subtotalOffshore ?? 0,
          subtotalBrseSE: bid.estimationSummary.subtotalBrseSE ?? 0,
        }
      : null,
    quotation: bid.quotation
      ? {
          stageItems: bid.quotation.stageItems.map((item) => ({
            stage: item.stage,
            effortMM: item.effortMM,
            unitPrice: item.unitPrice,
            amount: item.amount,
            note: item.note ?? '',
          })),
          headcountRateItems: bid.quotation.headcountRateItems.map((item) => ({
            role: item.role,
            level: item.level,
            yearsOfExperience: item.yearsOfExperience ?? '',
            amount: item.amount,
            note: item.note ?? '',
          })),
        }
      : null,
    schedule: bid.masterSchedule
      ? {
          milestones: bid.masterSchedule.milestones.map((milestone) => ({
            index: milestone.index,
            milestone: milestone.milestone,
            deliverables: milestone.deliverables ?? '',
            planReleaseDate: milestone.planReleaseDate ?? '',
            acceptanceCriteria: milestone.acceptanceCriteria ?? '',
          })),
        }
      : null,
    orgChart: bid.organizationChart
      ? {
          entries: bid.organizationChart.entries.map((entry) => ({
            index: entry.index,
            company: entry.company,
            role: entry.role,
            responsibility: entry.responsibility ?? '',
          })),
        }
      : null,
  };

  const markdown = generateMarkdown(snapshot, outputLanguage, approvedAt);

  await db.insert(bidVersions).values({
    bidId,
    versionNumber: nextVersionNumber,
    snapshotJson: JSON.stringify(snapshot),
    outputLanguage,
    markdownOutput: markdown,
    approvedAt,
  });

  await db.update(bids).set({ status: 'approved' }).where(eq(bids.id, bidId));

  revalidatePath(`/pm/bids/${bidId}`);
  revalidatePath('/pm/bids');

  return markdown;
}
