'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { addScopeOfWorkItem, deleteScopeOfWorkItem, updateScope, updateScopeOfWorkItem } from '@/actions/estimation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import type { BidWithRelations } from '@/lib/queries/bid';

type ScopeFieldKey = 'overview' | 'functionScope' | 'outOfScope' | 'preconditionsAndAssumptions';

const SCOPE_FIELDS: Array<{ key: ScopeFieldKey; label: string }> = [
  { key: 'overview', label: 'Tổng quan (Overview)' },
  { key: 'functionScope', label: 'Phạm vi chức năng (Function Scope)' },
  { key: 'outOfScope', label: 'Ngoài phạm vi (Out of Scope)' },
  { key: 'preconditionsAndAssumptions', label: 'Điều kiện & giả định (Preconditions & Assumptions)' },
];

export function ScopeEditor({ bid }: { bid: BidWithRelations }) {
  const router = useRouter();
  const readOnly = bid.status === 'approved';
  const scope = bid.scopeAssumption;
  const textareaRefs = useRef<Partial<Record<ScopeFieldKey, HTMLTextAreaElement | null>>>({});
  const [savingField, setSavingField] = useState<ScopeFieldKey | null>(null);
  const [newItem, setNewItem] = useState('');
  const [newDescription, setNewDescription] = useState('');

  async function handleSaveField(field: ScopeFieldKey) {
    const value = textareaRefs.current[field]?.value ?? '';
    setSavingField(field);
    try {
      switch (field) {
        case 'overview':
          await updateScope(bid.id, { overview: value });
          break;
        case 'functionScope':
          await updateScope(bid.id, { functionScope: value });
          break;
        case 'outOfScope':
          await updateScope(bid.id, { outOfScope: value });
          break;
        case 'preconditionsAndAssumptions':
          await updateScope(bid.id, { preconditionsAndAssumptions: value });
          break;
      }
      router.refresh();
    } finally {
      setSavingField(null);
    }
  }

  async function handleAddItem() {
    if (!scope || !newItem.trim()) return;
    await addScopeOfWorkItem(scope.id, newItem.trim(), newDescription.trim());
    setNewItem('');
    setNewDescription('');
    router.refresh();
  }

  async function handleUpdateItem(id: string, patch: { item?: string; description?: string }) {
    await updateScopeOfWorkItem(id, patch);
    router.refresh();
  }

  async function handleDeleteItem(id: string) {
    if (!window.confirm('Xoá hạng mục công việc này?')) return;
    await deleteScopeOfWorkItem(id);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      {SCOPE_FIELDS.map(({ key, label }) => (
        <div key={key} className="flex flex-col gap-2">
          <Label htmlFor={`scope-${key}`}>{label}</Label>
          <Textarea
            id={`scope-${key}`}
            ref={(node) => {
              textareaRefs.current[key] = node;
            }}
            defaultValue={scope?.[key] ?? ''}
            disabled={readOnly}
            rows={4}
          />
          <Button
            type="button"
            size="sm"
            className="self-end"
            disabled={readOnly || savingField === key}
            onClick={() => handleSaveField(key)}
          >
            {savingField === key ? 'Đang lưu...' : 'Lưu'}
          </Button>
        </div>
      ))}

      <div className="flex flex-col gap-2">
        <Label>Hạng mục công việc (Scope of Work)</Label>
        {!scope && <p className="text-sm text-muted-foreground">Lưu Tổng quan trước khi thêm hạng mục công việc.</p>}
        {scope && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">#</TableHead>
                <TableHead>Hạng mục</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead className="w-16" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {scope.scopeOfWorkItems.map((soItem) => (
                <TableRow key={soItem.id}>
                  <TableCell>{soItem.index}</TableCell>
                  <TableCell>
                    <Input
                      defaultValue={soItem.item}
                      disabled={readOnly}
                      onBlur={(e) => {
                        if (e.target.value !== soItem.item) handleUpdateItem(soItem.id, { item: e.target.value });
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      defaultValue={soItem.description ?? ''}
                      disabled={readOnly}
                      onBlur={(e) => {
                        if (e.target.value !== soItem.description) handleUpdateItem(soItem.id, { description: e.target.value });
                      }}
                    />
                  </TableCell>
                  <TableCell>
                    <Button type="button" variant="ghost" size="sm" disabled={readOnly} onClick={() => handleDeleteItem(soItem.id)}>
                      Xoá
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!readOnly && (
                <TableRow>
                  <TableCell />
                  <TableCell>
                    <Input placeholder="Hạng mục mới" value={newItem} onChange={(e) => setNewItem(e.target.value)} />
                  </TableCell>
                  <TableCell>
                    <Input placeholder="Mô tả" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} />
                  </TableCell>
                  <TableCell>
                    <Button type="button" size="sm" disabled={!newItem.trim()} onClick={handleAddItem}>
                      Thêm
                    </Button>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
