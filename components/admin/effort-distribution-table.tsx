'use client';

import { useRef, useState, type FormEvent } from 'react';

import { addEffortDistributionItem, deleteEffortDistributionItem, updateEffortDistributionItem } from '@/actions/parameter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface EffortDistributionRow {
  id: string;
  index: number;
  process: string;
  percentage: number;
}

export function EffortDistributionTable({ items }: { items: EffortDistributionRow[] }) {
  const [error, setError] = useState<string | null>(null);
  const addFormRef = useRef<HTMLFormElement>(null);
  const sum = items.reduce((total, item) => total + item.percentage, 0);

  async function handleUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    setError(null);
    try {
      await updateEffortDistributionItem(id, new FormData(event.currentTarget));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await addEffortDistributionItem(new FormData(event.currentTarget));
      addFormRef.current?.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Xóa dòng phân bổ effort này?')) return;
    setError(null);
    try {
      await deleteEffortDistributionItem(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Phần trăm effort theo từng process (Requirement, Design, Coding, ...), phải luôn cộng lại bằng 100% (BR-005).
        </p>
        <Badge variant={Math.abs(sum - 100) <= 0.01 ? 'success' : 'destructive'}>Tổng: {sum}%</Badge>
      </div>
      {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Process</TableHead>
            <TableHead className="w-40">Tỷ lệ (%)</TableHead>
            <TableHead className="w-40" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell colSpan={3} className="p-0">
                <form onSubmit={(event) => handleUpdate(event, item.id)} className="flex items-center gap-2 p-2">
                  <Input name="process" defaultValue={item.process} required className="flex-1" />
                  <Input name="percentage" type="number" step="any" defaultValue={item.percentage} required className="w-32" />
                  <Button type="submit" size="sm" variant="outline">
                    Lưu
                  </Button>
                  <Button type="button" size="sm" variant="destructive" onClick={() => handleDelete(item.id)}>
                    Xóa
                  </Button>
                </form>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <form ref={addFormRef} onSubmit={handleAdd} className="flex items-center gap-2 rounded-md border border-dashed p-2">
        <Input name="process" placeholder="Tên process mới" required className="flex-1" />
        <Input name="percentage" type="number" step="any" placeholder="Tỷ lệ (%)" required className="w-32" />
        <Button type="submit" size="sm">
          Thêm dòng
        </Button>
      </form>
    </div>
  );
}
