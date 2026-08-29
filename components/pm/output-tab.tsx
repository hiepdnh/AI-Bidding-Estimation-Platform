'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { approveBid } from '@/actions/approval';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import type { OutputLanguage } from '@/lib/ai/types';
import type { BidWithRelations } from '@/lib/queries/bid';

const LANGUAGE_LABELS: Record<OutputLanguage, string> = { vi: 'Tiếng Việt', en: 'English', ja: '日本語' };

function downloadMarkdown(fileName: string, markdown: string) {
  const blob = new Blob([markdown], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function OutputTab({ bid }: { bid: BidWithRelations }) {
  const router = useRouter();
  const [language, setLanguage] = useState<OutputLanguage>('vi');
  const [approving, setApproving] = useState(false);
  const [previewMarkdown, setPreviewMarkdown] = useState<string | null>(null);
  const [previewLabel, setPreviewLabel] = useState<string | null>(null);
  const [previewVersionNumber, setPreviewVersionNumber] = useState<number | null>(null);

  const reviewCount = bid.estimationDetail?.lineItems.filter((item) => item.reviewFlag).length ?? 0;
  const canApprove = bid.status !== 'approved' && !!bid.estimationDetail && !approving;

  async function handleApprove() {
    setApproving(true);
    try {
      const nextVersionNumber = bid.versions.reduce((max, version) => Math.max(max, version.versionNumber), 0) + 1;
      const markdown = await approveBid(bid.id, language);
      setPreviewMarkdown(markdown);
      setPreviewVersionNumber(nextVersionNumber);
      setPreviewLabel(`Bản duyệt mới — version ${nextVersionNumber} (${LANGUAGE_LABELS[language]})`);
      router.refresh();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Duyệt bid thất bại');
    } finally {
      setApproving(false);
    }
  }

  function handleView(version: BidWithRelations['versions'][number]) {
    setPreviewVersionNumber(version.versionNumber);
    setPreviewMarkdown(version.markdownOutput ?? '');
    setPreviewLabel(`Version ${version.versionNumber} (${LANGUAGE_LABELS[(version.outputLanguage as OutputLanguage) ?? 'vi']})`);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end gap-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium" htmlFor="output-language">
            Ngôn ngữ đầu ra
          </label>
          <Select
            id="output-language"
            value={language}
            disabled={bid.status === 'approved'}
            onChange={(e) => setLanguage(e.target.value as OutputLanguage)}
            className="w-40"
          >
            {Object.entries(LANGUAGE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <Button type="button" disabled={!canApprove} onClick={handleApprove}>
          {approving ? 'Đang duyệt...' : 'Approve & Generate Markdown'}
        </Button>
        {bid.status === 'approved' && <Badge variant="success">Bid đã được duyệt</Badge>}
        {!bid.estimationDetail && (
          <span className="text-sm text-muted-foreground">Cần có Estimation Detail trước khi approve.</span>
        )}
      </div>

      {reviewCount > 0 && (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Có {reviewCount} dòng cần review — vẫn có thể approve.
        </div>
      )}

      <div>
        <h3 className="mb-2 text-sm font-semibold">Lịch sử phiên bản</h3>
        {bid.versions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có phiên bản nào được duyệt.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version</TableHead>
                <TableHead>Ngày duyệt</TableHead>
                <TableHead>Ngôn ngữ</TableHead>
                <TableHead className="w-48" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {bid.versions.map((version) => (
                <TableRow key={version.id}>
                  <TableCell>{version.versionNumber}</TableCell>
                  <TableCell>{version.approvedAt}</TableCell>
                  <TableCell>{LANGUAGE_LABELS[(version.outputLanguage as OutputLanguage) ?? 'vi']}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => handleView(version)}>
                        Xem
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={!version.markdownOutput}
                        onClick={() =>
                          downloadMarkdown(`${bid.documentCode || bid.id}-v${version.versionNumber}.md`, version.markdownOutput ?? '')
                        }
                      >
                        Tải .md
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {previewMarkdown !== null && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{previewLabel}</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => downloadMarkdown(`${bid.documentCode || bid.id}-v${previewVersionNumber ?? 1}.md`, previewMarkdown)}
            >
              Tải .md
            </Button>
          </div>
          <Textarea readOnly value={previewMarkdown} className="min-h-[400px] font-mono text-xs" />
        </div>
      )}
    </div>
  );
}
