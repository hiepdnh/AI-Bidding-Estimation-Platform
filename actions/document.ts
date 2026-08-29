'use server';

import { revalidatePath } from 'next/cache';

import { eq } from 'drizzle-orm';

import { aiComplete, createAIProvider, parseAIJson } from '@/lib/ai/adapter';
import { buildEstimationDetailPrompt, type EstimationDetailDraftItem } from '@/lib/ai/prompts/estimation-detail';
import { type FileSummary, buildFileSummaryPrompt } from '@/lib/ai/prompts/file-summary';
import { buildMergeSummariesPrompt, type MergedUnderstanding } from '@/lib/ai/prompts/merge-summaries';
import { buildScopePrompt, type ScopeDraft } from '@/lib/ai/prompts/scope';
import { db } from '@/lib/db';
import {
  estimationDetails,
  estimationLineItems,
  estimationSummaries,
  estimationSummaryItems,
  scopeAssumptions,
  scopeOfWorkItems,
  uploadedDocuments,
} from '@/lib/db/schema';
import { detectFileType, extractText, type SupportedFileType } from '@/lib/documents/parser';
import { readUploadedFile, saveUploadedFile } from '@/lib/documents/storage';
import { calculateLineItemEffort, buildSummary, sumTotalMd } from '@/lib/estimation/calculator';
import { getOrCreateGlobalParameters } from '@/lib/queries/parameters';

/**
 * Runs extract → summarize for one uploaded document, updating its status at every step.
 * Never throws — any failure lands the row in `failed` with `errorMessage` so a bad file
 * cannot block the rest of the pipeline (AC: "File lỗi không ảnh hưởng file khác").
 */
async function runExtractionPipeline(documentId: string, fileType: SupportedFileType, buffer: Buffer): Promise<void> {
  await db.update(uploadedDocuments).set({ status: 'extracting' }).where(eq(uploadedDocuments.id, documentId));
  try {
    const extractedText = await extractText(fileType, buffer);
    await db
      .update(uploadedDocuments)
      .set({ extractedText, status: 'summarizing' })
      .where(eq(uploadedDocuments.id, documentId));

    const provider = createAIProvider();
    const { system, user } = buildFileSummaryPrompt(extractedText, 'vi');
    const raw = await aiComplete(provider, { systemPrompt: system, userPrompt: user, responseFormat: 'json' });
    const summary = parseAIJson<FileSummary>(raw);

    await db
      .update(uploadedDocuments)
      .set({ summary: JSON.stringify(summary), status: 'completed', errorMessage: null })
      .where(eq(uploadedDocuments.id, documentId));
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi xử lý file';
    await db.update(uploadedDocuments).set({ status: 'failed', errorMessage: message }).where(eq(uploadedDocuments.id, documentId));
  }
}

/** US-007/AC-006: upload one file, then immediately run it through extraction + AI summary. */
export async function uploadDocument(bidId: string, formData: FormData): Promise<void> {
  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) throw new Error('Chưa chọn file');

  const fileType = detectFileType(file.name);
  if (!fileType) throw new Error('Định dạng file không được hỗ trợ (chỉ PDF/DOCX/XLSX/XLS)');

  const buffer = Buffer.from(await file.arrayBuffer());
  const filePath = await saveUploadedFile(bidId, file.name, buffer);

  const [created] = await db
    .insert(uploadedDocuments)
    .values({ bidId, fileName: file.name, fileType, filePath, status: 'uploaded' })
    .returning();

  await runExtractionPipeline(created.id, fileType, buffer);
  revalidatePath(`/pm/bids/${bidId}`);
}

/** AC: PM can retry a failed file without re-uploading. */
export async function retryDocument(documentId: string): Promise<void> {
  const doc = await db.select().from(uploadedDocuments).where(eq(uploadedDocuments.id, documentId)).get();
  if (!doc) throw new Error('Không tìm thấy tài liệu');

  const buffer = await readUploadedFile(doc.filePath);
  await runExtractionPipeline(doc.id, doc.fileType, buffer);
  revalidatePath(`/pm/bids/${doc.bidId}`);
}

/**
 * Sprint 4 / US-008-009: merges every completed document's summary, drafts Scope & Assumption
 * and the Estimation Detail line items via AI, then computes derived effort columns from the
 * CURRENT global baseline parameters (BR-002/BR-003/BR-004/BR-011). Idempotent: safe to re-run
 * after a failure or to intentionally regenerate a draft (delete + recreate child rows).
 */
export async function processDocuments(bidId: string): Promise<void> {
  try {
    const docs = await db.select().from(uploadedDocuments).where(eq(uploadedDocuments.bidId, bidId)).all();
    if (docs.length === 0) throw new Error('Chưa có tài liệu nào được upload');
    if (docs.some((doc) => doc.status !== 'completed')) {
      throw new Error('Còn tài liệu chưa xử lý xong hoặc bị lỗi — vui lòng đợi hoặc retry trước khi chạy AI');
    }

    const provider = createAIProvider();

    const fileSummaries = docs.map((doc) => ({
      fileName: doc.fileName,
      summary: JSON.parse(doc.summary ?? '{}') as FileSummary,
    }));
    const mergePrompt = buildMergeSummariesPrompt(fileSummaries, 'vi');
    const mergedRaw = await aiComplete(provider, {
      systemPrompt: mergePrompt.system,
      userPrompt: mergePrompt.user,
      responseFormat: 'json',
    });
    const understanding = parseAIJson<MergedUnderstanding>(mergedRaw);

    const scopePrompt = buildScopePrompt(understanding, 'vi');
    const scopeRaw = await aiComplete(provider, {
      systemPrompt: scopePrompt.system,
      userPrompt: scopePrompt.user,
      responseFormat: 'json',
    });
    const scopeDraft = parseAIJson<ScopeDraft>(scopeRaw);

    const detailPrompt = buildEstimationDetailPrompt(understanding, 'vi');
    const detailRaw = await aiComplete(provider, {
      systemPrompt: detailPrompt.system,
      userPrompt: detailPrompt.user,
      responseFormat: 'json',
    });
    const detailDraft = parseAIJson<{ items: EstimationDetailDraftItem[] }>(detailRaw);

    const globalParams = await getOrCreateGlobalParameters();

    // --- Scope & Assumption (upsert: delete+recreate child items to stay idempotent) ---
    const existingScope = await db.select().from(scopeAssumptions).where(eq(scopeAssumptions.bidId, bidId)).get();
    const scopeAssumptionId = existingScope
      ? existingScope.id
      : (
          await db
            .insert(scopeAssumptions)
            .values({ bidId, overview: '', functionScope: '', outOfScope: '', preconditionsAndAssumptions: '' })
            .returning()
        )[0].id;
    await db
      .update(scopeAssumptions)
      .set({
        overview: scopeDraft.overview,
        functionScope: scopeDraft.functionScope,
        outOfScope: scopeDraft.outOfScope,
        preconditionsAndAssumptions: scopeDraft.preconditionsAndAssumptions,
      })
      .where(eq(scopeAssumptions.id, scopeAssumptionId));
    await db.delete(scopeOfWorkItems).where(eq(scopeOfWorkItems.scopeAssumptionId, scopeAssumptionId));
    if (scopeDraft.scopeOfWorkItems.length > 0) {
      await db.insert(scopeOfWorkItems).values(
        scopeDraft.scopeOfWorkItems.map((item) => ({
          scopeAssumptionId,
          index: item.index,
          item: item.item,
          description: item.description,
        }))
      );
    }

    // --- Estimation Detail line items (BR-002/BR-003/BR-004/BR-011: derived from fresh global params) ---
    const computedItems = detailDraft.items.map((draft, position) => ({
      index: position + 1,
      draft,
      effort: calculateLineItemEffort(
        { complexityLevel: draft.complexityLevel, specificAdjustedRate: draft.specificAdjustedRate },
        {
          adjustmentRate: globalParams.adjustmentRate,
          codingProductivity: globalParams.codingProductivity,
          complexityLevels: globalParams.complexityLevels,
          effortDistribution: globalParams.effortDistributionItems,
        }
      ),
    }));

    const totalMd = sumTotalMd(computedItems.map((computed) => computed.effort));
    const summaryRows = buildSummary(
      computedItems.map((computed) => computed.effort),
      globalParams.onsiteOffshoreItems
    );
    const subtotalOffshore = summaryRows.reduce((sum, row) => sum + row.effortOffshoreMM, 0);
    const subtotalBrseSE = summaryRows.reduce((sum, row) => sum + row.effortBrseSEMM, 0);

    const existingDetail = await db.select().from(estimationDetails).where(eq(estimationDetails.bidId, bidId)).get();
    const estimationDetailId = existingDetail
      ? existingDetail.id
      : (await db.insert(estimationDetails).values({ bidId }).returning())[0].id;
    await db
      .update(estimationDetails)
      .set({
        parametersSnapshotJson: JSON.stringify(globalParams),
        totalMd,
        offshoreMd: subtotalOffshore,
        brseSeMd: subtotalBrseSE,
      })
      .where(eq(estimationDetails.id, estimationDetailId));
    await db.delete(estimationLineItems).where(eq(estimationLineItems.estimationDetailId, estimationDetailId));
    await db.insert(estimationLineItems).values(
      computedItems.map(({ index, draft, effort }) => ({
        estimationDetailId,
        index,
        functionName: draft.functionName,
        subFunction: draft.subFunction,
        rc: draft.rc,
        note1: draft.note1,
        complexityLevel: draft.complexityLevel,
        complexityRationale: draft.complexityRationale,
        wbsPoint: effort.wbsPoint,
        adjustedWbsPoint: effort.adjustedWbsPoint,
        specificAdjustedRate: draft.specificAdjustedRate,
        note2: draft.note2,
        totalEffortMd: effort.totalEffortMd,
        effortRequirement: effort.effortRequirement,
        effortDesign: effort.effortDesign,
        effortCoding: effort.effortCoding,
        effortTesting: effort.effortTesting,
        effortDeployment: effort.effortDeployment,
        effortUatSupport: effort.effortUatSupport,
        effortManagement: effort.effortManagement,
        confidenceScore: draft.confidenceScore,
        reviewFlag: draft.reviewFlag,
        reviewReason: draft.reviewReason,
        riskLevel: draft.riskLevel,
      }))
    );

    // --- Estimation Summary (auto-generated from line items + onsite/offshore split) ---
    const existingSummary = await db.select().from(estimationSummaries).where(eq(estimationSummaries.bidId, bidId)).get();
    const estimationSummaryId = existingSummary
      ? existingSummary.id
      : (await db.insert(estimationSummaries).values({ bidId }).returning())[0].id;
    await db
      .update(estimationSummaries)
      .set({ subtotalOffshore, subtotalBrseSE })
      .where(eq(estimationSummaries.id, estimationSummaryId));
    await db.delete(estimationSummaryItems).where(eq(estimationSummaryItems.summaryId, estimationSummaryId));
    await db.insert(estimationSummaryItems).values(
      summaryRows.map((row, position) => ({
        summaryId: estimationSummaryId,
        index: position + 1,
        work: row.work,
        effortOffshoreMM: row.effortOffshoreMM,
        effortBrseSEMM: row.effortBrseSEMM,
      }))
    );

    revalidatePath(`/pm/bids/${bidId}`);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Lỗi không xác định khi AI xử lý tài liệu';
    throw new Error(message);
  }
}
