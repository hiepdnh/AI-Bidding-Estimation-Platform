import Link from 'next/link';

import { BidStatusBadge } from '@/components/pm/bid-status-badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { listBids } from '@/lib/queries/bid';

// DB tables don't exist yet at Docker build time (migrations run on container start) — never
// statically prerender this page.
export const dynamic = 'force-dynamic';

export default async function BidsPage() {
  const bids = await listBids();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Bids</h1>
        <Button asChild>
          <Link href="/pm/bids/new">+ Tạo Bid mới</Link>
        </Button>
      </div>

      {bids.length === 0 ? (
        <p className="text-muted-foreground">Chưa có bid nào. Bấm &quot;+ Tạo Bid mới&quot; để bắt đầu.</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Document Code</TableHead>
              <TableHead>PIC</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created At</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {bids.map((bid) => (
              <TableRow key={bid.id}>
                <TableCell className="font-medium">{bid.title}</TableCell>
                <TableCell>{bid.documentCode}</TableCell>
                <TableCell>{bid.pic}</TableCell>
                <TableCell>
                  <BidStatusBadge status={bid.status} />
                </TableCell>
                <TableCell>{new Date(bid.createdAt).toLocaleString('vi-VN')}</TableCell>
                <TableCell>
                  <Link href={`/pm/bids/${bid.id}`} className="text-primary underline-offset-4 hover:underline">
                    Xem
                  </Link>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
