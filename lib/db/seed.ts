import fs from 'node:fs';
import path from 'node:path';

import { db } from '@/lib/db';
import { bids, uploadedDocuments } from '@/lib/db/schema';
import { getOrCreateGlobalParameters } from '@/lib/queries/parameters';
import { aiComplete, createAIProvider, parseAIJson } from '@/lib/ai/adapter';
import { buildFileSummaryPrompt, type FileSummary } from '@/lib/ai/prompts/file-summary';

/**
 * Sprint 9 (US-017): seeds baseline parameters + one demo bid with a pre-summarized sample RFP,
 * so a fresh `docker compose up` can walk through Admin config -> PM workspace -> "Process with AI"
 * -> edit -> approve without hunting for a real PDF to upload first.
 */
async function main() {
  await getOrCreateGlobalParameters();

  const alreadySeeded = await db.select().from(bids).limit(1).all();
  if (alreadySeeded.length > 0) {
    console.log('Seed skipped: bids already exist.');
    return;
  }

  const rfpPath = path.resolve('seed/sample-rfp.md');
  const rfpText = fs.readFileSync(rfpPath, 'utf-8');

  const provider = createAIProvider();
  const { system, user } = buildFileSummaryPrompt(rfpText, 'vi');
  const raw = await aiComplete(provider, { systemPrompt: system, userPrompt: user, responseFormat: 'json' });
  const summary = parseAIJson<FileSummary>(raw);

  const [bid] = await db
    .insert(bids)
    .values({
      title: 'Hệ thống Quản lý Đặt phòng Khách sạn Nội bộ',
      documentCode: 'AIBID-DEMO-001',
      version: '1.0',
      effectiveDate: new Date().toISOString().slice(0, 10),
      pic: 'Demo PM',
      reviewer: 'Demo Reviewer',
    })
    .returning();

  await db.insert(uploadedDocuments).values({
    bidId: bid.id,
    fileName: 'sample-rfp.md',
    fileType: 'pdf',
    filePath: rfpPath,
    status: 'completed',
    extractedText: rfpText,
    summary: JSON.stringify(summary),
  });

  console.log(`Seeded demo bid ${bid.id}.`);
  console.log(`Open http://localhost:3000, choose PM, open the bid, and click "Process with AI" on the Documents tab.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
