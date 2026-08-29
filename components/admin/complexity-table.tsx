'use client';

import { useRef, useState, type FormEvent } from 'react';

import { addComplexityLevel, deleteComplexityLevel, updateComplexityLevel } from '@/actions/parameter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface ComplexityLevelRow {
  id: string;
  index: number;
  name: string;
  wbsPoint: number;
}

export function ComplexityTable({ items }: { items: ComplexityLevelRow[] }) {
  const [error, setError] = useState<string | null>(null);
  const addFormRef = useRef<HTMLFormElement>(null);

  async function handleUpdate(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    setError(null);
    try {
      await updateComplexityLevel(id, new FormData(event.currentTarget));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      await addComplexityLevel(new FormData(event.currentTarget));
      addFormRef.current?.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Xóa mức độ phức tạp này?')) return;
    setError(null);
    try {
      await deleteComplexityLevel(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra, vui lòng thử lại');
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Mức độ phức tạp và WBS Point tương ứng, dùng để tính Adjusted WBS Point cho mọi dòng estimation (BR-002).
      </p>
      {error && <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive">{error}</p>}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tên mức độ</TableHead>
            <TableHead className="w-40">WBS Point</TableHead>
            <TableHead className="w-40" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell colSpan={3} className="p-0">
                <form onSubmit={(event) => handleUpdate(event, item.id)} className="flex items-center gap-2 p-2">
                  <Input name="name" defaultValue={item.name} required className="flex-1" />
                  <Input name="wbsPoint" type="number" step="any" defaultValue={item.wbsPoint} required className="w-32" />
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
        <Input name="name" placeholder="Tên mức độ mới" required className="flex-1" />
        <Input name="wbsPoint" type="number" step="any" placeholder="WBS Point" required className="w-32" />
        <Button type="submit" size="sm">
          Thêm mức độ
        </Button>
      </form>
    </div>
  );
}
