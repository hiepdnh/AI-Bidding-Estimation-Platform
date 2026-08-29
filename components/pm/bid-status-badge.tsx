import { Badge } from '@/components/ui/badge';

export function BidStatusBadge({ status }: { status: 'draft' | 'approved' }) {
  if (status === 'approved') {
    return <Badge variant="success">Đã duyệt</Badge>;
  }
  return <Badge variant="secondary">Nháp</Badge>;
}
