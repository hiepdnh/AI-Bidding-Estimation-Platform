'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { addEstimationItem, deleteEstimationItem, updateEstimationItem } from '@/actions/estimation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { BidWithRelations } from '@/lib/queries/bid';

function confidenceVariant(score: number): 'success' | 'warning' | 'destructive' {
  if (score >= 70) return 'success';
  if (score >= 40) return 'warning';
  return 'destructive';
}

function sumColumn<T extends object>(items: T[], key: keyof T): number {
  return items.reduce((total, item) => total + (Number(item[key]) || 0), 0);
}

export function EstimationDetailGrid({
  bid,
  complexityLevels,
}: {
  bid: BidWithRelations;
  complexityLevels: Array<{ name: string; wbsPoint: number }>;
}) {
  const router = useRouter();
  const readOnly = bid.status === 'approved';
  const detail = bid.estimationDetail;
  const [newFunctionName, setNewFunctionName] = useState('');
  const [newComplexity, setNewComplexity] = useState(complexityLevels[0]?.name ?? '');

  if (!detail) {
    return <p className="text-sm text-muted-foreground">Chưa có dữ liệu — chạy AI pipeline ở tab Documents trước.</p>;
  }

  const items = detail.lineItems;
  const estimationDetailId = detail.id;

  async function handlePatch(itemId: string, patch: Parameters<typeof updateEstimationItem>[1]) {
    await updateEstimationItem(itemId, patch);
    router.refresh();
  }

  async function handleDelete(itemId: string) {
    if (!window.confirm('Xoá dòng ước lượng này?')) return;
    await deleteEstimationItem(itemId, bid.id);
    router.refresh();
  }

  async function handleAdd() {
    if (!newFunctionName.trim() || !newComplexity) return;
    await addEstimationItem(estimationDetailId, bid.id, { functionName: newFunctionName.trim(), complexityLevel: newComplexity });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>#</TableHead>
            <TableHead>Function</TableHead>
            <TableHead>Sub-function</TableHead>
            <TableHead>RC</TableHead>
            <TableHead>Complexity</TableHead>
            <TableHead>Adj. Rate</TableHead>
            <TableHead>WBS</TableHead>
            <TableHead>Adj. WBS</TableHead>
            <TableHead>Req</TableHead>
            <TableHead>Design</TableHead>
            <TableHead>Coding</TableHead>
            <TableHead>Testing</TableHead>
            <TableHead>Deploy</TableHead>
            <TableHead>UAT</TableHead>
            <TableHead>Mgmt</TableHead>
            <TableHead>Total MD</TableHead>
            <TableHead>Confidence</TableHead>
            <TableHead className="w-16" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell>{item.index}</TableCell>
              <TableCell>
                <Input
                  defaultValue={item.functionName}
                  disabled={readOnly}
                  className="min-w-[10rem]"
                  onBlur={(e) => {
                    if (e.target.value !== item.functionName) handlePatch(item.id, { functionName: e.target.value });
                  }}
                />
              </TableCell>
              <TableCell>
                <Input
                  defaultValue={item.subFunction ?? ''}
                  disabled={readOnly}
                  className="min-w-[10rem]"
                  onBlur={(e) => {
                    if (e.target.value !== item.subFunction) handlePatch(item.id, { subFunction: e.target.value });
                  }}
                />
              </TableCell>
              <TableCell>
                <Input
                  defaultValue={item.rc ?? ''}
                  disabled={readOnly}
                  className="w-16"
                  onBlur={(e) => {
                    if (e.target.value !== item.rc) handlePatch(item.id, { rc: e.target.value });
                  }}
                />
              </TableCell>
              <TableCell>
                <Select
                  defaultValue={item.complexityLevel}
                  disabled={readOnly}
                  className="min-w-[9rem]"
                  onChange={(e) => handlePatch(item.id, { complexityLevel: e.target.value })}
                >
                  {complexityLevels.map((level) => (
                    <option key={level.name} value={level.name}>
                      {level.name}
                    </option>
                  ))}
                </Select>
              </TableCell>
              <TableCell>
                <Input
                  type="number"
                  step="0.1"
                  defaultValue={item.specificAdjustedRate}
                  disabled={readOnly}
                  className="w-20"
                  onBlur={(e) => {
                    const value = Number(e.target.value);
                    if (!Number.isNaN(value) && value !== item.specificAdjustedRate) {
                      handlePatch(item.id, { specificAdjustedRate: value });
                    }
                  }}
                />
              </TableCell>
              <TableCell>{item.wbsPoint}</TableCell>
              <TableCell>{item.adjustedWbsPoint}</TableCell>
              <TableCell>{item.effortRequirement}</TableCell>
              <TableCell>{item.effortDesign}</TableCell>
              <TableCell>{item.effortCoding}</TableCell>
              <TableCell>{item.effortTesting}</TableCell>
              <TableCell>{item.effortDeployment}</TableCell>
              <TableCell>{item.effortUatSupport}</TableCell>
              <TableCell>{item.effortManagement}</TableCell>
              <TableCell className="font-medium">{item.totalEffortMd}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Badge variant={confidenceVariant(item.confidenceScore ?? 50)}>{item.confidenceScore ?? 50}%</Badge>
                  {item.reviewFlag && <span title={item.reviewReason ?? 'Cần review'}>⚠️</span>}
                </div>
              </TableCell>
              <TableCell>
                <Button type="button" variant="ghost" size="sm" disabled={readOnly} onClick={() => handleDelete(item.id)}>
                  Xoá
                </Button>
              </TableCell>
            </TableRow>
          ))}
          {!readOnly && (
            <TableRow>
              <TableCell />
              <TableCell>
                <Input placeholder="Function mới" value={newFunctionName} onChange={(e) => setNewFunctionName(e.target.value)} />
              </TableCell>
              <TableCell colSpan={2} />
              <TableCell>
                <Select value={newComplexity} onChange={(e) => setNewComplexity(e.target.value)}>
                  {complexityLevels.map((level) => (
                    <option key={level.name} value={level.name}>
                      {level.name}
                    </option>
                  ))}
                </Select>
              </TableCell>
              <TableCell colSpan={12} />
              <TableCell>
                <Button type="button" size="sm" disabled={!newFunctionName.trim()} onClick={handleAdd}>
                  Thêm
                </Button>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={6}>Tổng</TableCell>
            <TableCell>{sumColumn(items, 'wbsPoint')}</TableCell>
            <TableCell>{sumColumn(items, 'adjustedWbsPoint')}</TableCell>
            <TableCell>{sumColumn(items, 'effortRequirement')}</TableCell>
            <TableCell>{sumColumn(items, 'effortDesign')}</TableCell>
            <TableCell>{sumColumn(items, 'effortCoding')}</TableCell>
            <TableCell>{sumColumn(items, 'effortTesting')}</TableCell>
            <TableCell>{sumColumn(items, 'effortDeployment')}</TableCell>
            <TableCell>{sumColumn(items, 'effortUatSupport')}</TableCell>
            <TableCell>{sumColumn(items, 'effortManagement')}</TableCell>
            <TableCell>{detail.totalMd}</TableCell>
            <TableCell colSpan={2} />
          </TableRow>
        </TableFooter>
      </Table>
      <p className="text-sm text-muted-foreground">
        Total MD: <span className="font-medium text-foreground">{detail.totalMd}</span> · Offshore:{' '}
        <span className="font-medium text-foreground">{detail.offshoreMd}</span> · BrSE/SE:{' '}
        <span className="font-medium text-foreground">{detail.brseSeMd}</span>
      </p>
    </div>
  );
}
