import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { BidWithRelations } from '@/lib/queries/bid';

export function EstimationSummaryTable({ summary }: { summary: BidWithRelations['estimationSummary'] }) {
  if (!summary) {
    return <p className="text-sm text-muted-foreground">Chưa có dữ liệu tổng hợp — cần có Estimation Detail trước.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>#</TableHead>
          <TableHead>Công việc (Work)</TableHead>
          <TableHead>Offshore (MM)</TableHead>
          <TableHead>BrSE/SE (MM)</TableHead>
          <TableHead>Ghi chú</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {summary.items.map((item) => (
          <TableRow key={item.id}>
            <TableCell>{item.index}</TableCell>
            <TableCell>{item.work}</TableCell>
            <TableCell>{item.effortOffshoreMM}</TableCell>
            <TableCell>{item.effortBrseSEMM}</TableCell>
            <TableCell>{item.note}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={2}>Subtotal</TableCell>
          <TableCell>{summary.subtotalOffshore}</TableCell>
          <TableCell>{summary.subtotalBrseSE}</TableCell>
          <TableCell />
        </TableRow>
      </TableFooter>
    </Table>
  );
}
