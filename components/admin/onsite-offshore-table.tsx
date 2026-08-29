'use client';

import { useRef, useState, type FormEvent } from 'react';

import { addOnsiteOffshoreItem, deleteOnsiteOffshoreItem, updateOnsiteOffshoreItem } from '@/actions/parameter';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface OnsiteOffshoreRow {
  id: string;
  index: number;
  site: string;
  value: number;
  remarks: string | null;
}

export function OnsiteOffshoreTable({ items }: { items: OnsiteOffshoreRow[] }) {
  const [error, setError] = useState<string | null>(null);
  const addFormRef = useRef<HTMLFormElement>(null);
  const sum = items.reduce((total, item) => total + item.value, 0);

  async function handleUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    setError(null);
    try {
      await updateOnsiteOffshoreItem(id, new FormData(event.currentTarget));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await addOnsiteOffshoreItem(new FormData(event.currentTarget));
      addFormRef.current?.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Xóa dòng onsite/offshore này?')) return;
    setError(null);
    try {
      await deleteOnsiteOffshoreItem(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Tỷ lệ phân bổ onsite/offshore (ví dụ BrSE/SE, Offshore), phải luôn cộng lại bằng 100% (BR-006).
        </p>
        <Badge variant={Math.abs(sum - 100) <= 0.01 ? 'success' : 'destructive'}>Tổng: {sum}%</Badge>
      </div>
      {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Site</TableHead>
            <TableHead className="w-32">Tỷ lệ (%)</TableHead>
            <TableHead>Ghi chú</TableHead>
            <TableHead className="w-40" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell colSpan={4} className="p-0">
                <form onSubmit={(event) => handleUpdate(event, item.id)} className="flex items-center gap-2 p-2">
                  <Input name="site" defaultValue={item.site} required className="w-40" />
                  <Input name="value" type="number" step="any" defaultValue={item.value} required className="w-28" />
                  <Input name="remarks" defaultValue={item.remarks ?? ''} placeholder="Ghi chú" className="flex-1" />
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
        <Input name="site" placeholder="Tên site mới" required className="w-40" />
        <Input name="value" type="number" step="any" placeholder="Tỷ lệ (%)" required className="w-28" />
        <Input name="remarks" placeholder="Ghi chú" className="flex-1" />
        <Button type="submit" size="sm">
          Thêm dòng
        </Button>
      </form>
    </div>
  );
}
