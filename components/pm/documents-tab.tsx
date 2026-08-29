'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { processDocuments, retryDocument, uploadDocument } from '@/actions/document';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

function documentBadgeVariant(status: string): 'success' | 'destructive' | 'secondary' {
  if (status === 'completed') return 'success';
  if (status === 'failed') return 'destructive';
  return 'secondary';
}

export function DocumentsTab(props: {
  bidId: string;
  status: 'draft' | 'approved';
  documents: Array<{ id: string; fileName: string; fileType: string; status: string; errorMessage: string | null; summary: string | null }>;
  hasEstimationDetail: boolean;
}) {
  const { bidId, status, documents, hasEstimationDetail } = props;
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [isUploading, startUpload] = useTransition();
  const [isProcessing, startProcessing] = useTransition();
  const [isRetrying, startRetry] = useTransition();

  const readOnly = status === 'approved';

  function handleUpload() {
    const files = fileInputRef.current?.files;
    if (!files || files.length === 0) return;
    setError(null);
    startUpload(async () => {
      try {
        for (const file of Array.from(files)) {
          const formData = new FormData();
          formData.set('file', file);
          await uploadDocument(bidId, formData);
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload thất bại');
      }
    });
  }

  function handleRetry(documentId: string) {
    setError(null);
    setRetryingId(documentId);
    startRetry(async () => {
      try {
        await retryDocument(documentId);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Retry thất bại');
      } finally {
        setRetryingId(null);
      }
    });
  }

  function handleProcess() {
    setError(null);
    startProcessing(async () => {
      try {
        await processDocuments(bidId);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Xử lý AI thất bại');
      }
    });
  }

  const allCompleted = documents.length > 0 && documents.every((doc) => doc.status === 'completed');
  const processDisabled = readOnly || documents.length === 0 || !allCompleted || isProcessing;

  return (
    <div className="flex flex-col gap-4">
      {!readOnly && (
        <div className="flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.docx,.xlsx,.xls"
            className="text-sm"
            disabled={isUploading}
          />
          <Button type="button" size="sm" onClick={handleUpload} disabled={isUploading}>
            {isUploading ? 'Đang upload...' : 'Upload'}
          </Button>
        </div>
      )}

      {documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có tài liệu nào được upload.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>File</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Lỗi</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((doc) => (
              <TableRow key={doc.id}>
                <TableCell className="font-medium">{doc.fileName}</TableCell>
                <TableCell className="uppercase">{doc.fileType}</TableCell>
                <TableCell>
                  <Badge variant={documentBadgeVariant(doc.status)}>{doc.status}</Badge>
                </TableCell>
                <TableCell className="text-sm text-destructive">{doc.errorMessage}</TableCell>
                <TableCell>
                  {doc.status === 'failed' && !readOnly && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isRetrying && retryingId === doc.id}
                      onClick={() => handleRetry(doc.id)}
                    >
                      {isRetrying && retryingId === doc.id ? 'Đang retry...' : 'Retry'}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <div className="flex flex-col gap-2">
        {hasEstimationDetail && <p className="text-sm text-muted-foreground">Đã có bản draft — chạy lại sẽ ghi đè.</p>}
        <Button type="button" onClick={handleProcess} disabled={processDisabled} className="w-fit">
          {isProcessing ? 'Đang xử lý...' : 'Process with AI'}
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
