import { notFound } from 'next/navigation';

import { BidStatusBadge } from '@/components/pm/bid-status-badge';
import { DocumentsTab } from '@/components/pm/documents-tab';
import { EstimationDetailGrid } from '@/components/pm/estimation-detail-grid';
import { EstimationSummaryTable } from '@/components/pm/estimation-summary-table';
import { OutputTab } from '@/components/pm/output-tab';
import { ScopeEditor } from '@/components/pm/scope-editor';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getBidWithRelations } from '@/lib/queries/bid';
import { getOrCreateGlobalParameters } from '@/lib/queries/parameters';

export const dynamic = 'force-dynamic';

export default async function BidWorkspacePage({ params }: { params: { id: string } }) {
  const bid = await getBidWithRelations(params.id);
  if (!bid) notFound();

  const parameters = await getOrCreateGlobalParameters();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold">{bid.title}</h1>
          <BidStatusBadge status={bid.status} />
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm text-muted-foreground sm:grid-cols-5">
          <div>
            <dt className="font-medium text-foreground">Document Code</dt>
            <dd>{bid.documentCode || '—'}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Version</dt>
            <dd>{bid.version || '—'}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">PIC</dt>
            <dd>{bid.pic || '—'}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Reviewer</dt>
            <dd>{bid.reviewer || '—'}</dd>
          </div>
          <div>
            <dt className="font-medium text-foreground">Effective Date</dt>
            <dd>{bid.effectiveDate || '—'}</dd>
          </div>
        </dl>
      </div>

      <Tabs defaultValue="documents">
        <TabsList>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="scope">Scope</TabsTrigger>
          <TabsTrigger value="detail">Detail</TabsTrigger>
          <TabsTrigger value="summary">Summary</TabsTrigger>
          <TabsTrigger value="output">Output</TabsTrigger>
        </TabsList>
        <TabsContent value="documents">
          <DocumentsTab bidId={bid.id} status={bid.status} documents={bid.documents} hasEstimationDetail={!!bid.estimationDetail} />
        </TabsContent>
        <TabsContent value="scope">
          <ScopeEditor bid={bid} />
        </TabsContent>
        <TabsContent value="detail">
          <EstimationDetailGrid bid={bid} complexityLevels={parameters.complexityLevels} />
        </TabsContent>
        <TabsContent value="summary">
          <EstimationSummaryTable summary={bid.estimationSummary} />
        </TabsContent>
        <TabsContent value="output">
          <OutputTab bid={bid} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
