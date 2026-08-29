# API: Server Actions `actions/estimation.ts`

**Endpoint**: `Server Action` `actions/estimation.ts`
**Domain**: Scope Editing & Estimation Detail Editing
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

> Server Actions, không phải REST.

## Mô tả

CRUD Scope & Assumption (US-011) và Estimation Detail line items (US-012/013) với recalculation tự động mỗi lần sửa (AC-009/AC-011).

## Authentication

- **Required**: No — **Type**: None — **Permission**: Không

## Scope

| Action | Params | Behavior |
|---|---|---|
| `updateScope(bidId, patch)` | `patch: Partial<{overview, functionScope, outOfScope, preconditionsAndAssumptions}>` | Upsert theo `bidId` — insert nếu bid chưa có `scope_assumptions` (field thiếu mặc định `''`), update nếu đã có |
| `addScopeOfWorkItem(scopeAssumptionId, item, description)` | strings | Insert `index = max+1` |
| `updateScopeOfWorkItem(id, patch)` | `patch: Partial<{item, description}>` | Update theo id |
| `deleteScopeOfWorkItem(id)` | `id: string` | Delete theo id |

Tất cả revalidate `/pm/bids` (`'layout'` — áp dụng cho mọi route con, kể cả `[id]` đang mở) trừ `updateScope` revalidate đúng `/pm/bids/{bidId}`.

## Estimation Detail — nguyên tắc chung (BR-002/003/004/011)

Mọi hàm sửa line item đều: (1) đọc `getOrCreateGlobalParameters()` **mới nhất tại thời điểm gọi**, (2) tính lại `calculateLineItemEffort()`, (3) ghi DB, (4) gọi `recomputeDetailTotals()` — hàm nội bộ đọc lại **toàn bộ** line item của `estimationDetailId`, tính `totalMd` (`sumTotalMd`) + `offshoreMd`/`brseSeMd` (`buildSummary` × `onsiteOffshoreItems`), ghi vào `estimation_details`, rồi `DELETE`+`INSERT` lại toàn bộ `estimation_summary_items` và cập nhật `estimation_summaries.subtotalOffshore/subtotalBrseSE`.

| Action | Params | Ghi chú riêng |
|---|---|---|
| `updateEstimationItem(itemId, patch)` | `patch: Partial<{functionName, subFunction, rc, note1, complexityLevel, specificAdjustedRate, note2}>` | Throw `'Line item not found'` nếu `itemId` sai. Field không truyền trong `patch` giữ nguyên giá trị cũ khi tính lại effort (`patch.complexityLevel ?? current.complexityLevel`) |
| `addEstimationItem(estimationDetailId, bidId, initial)` | `initial: {functionName: string; subFunction?: string; complexityLevel: string}` | `specificAdjustedRate` luôn mặc định `1.0`, không nhận từ input; `index = max+1` |
| `deleteEstimationItem(itemId, bidId)` | strings | Nếu `itemId` không tồn tại → **return im lặng, không throw** (khác các action khác) |

Mọi action Estimation Detail đều `revalidatePath(\`/pm/bids/\${bidId}\`)` (chính xác route đang mở, không phải layout-wide).

## Lỗi

| Trường hợp | Kết quả |
|--------|-------|
| `updateEstimationItem` với `itemId` sai | `throw new Error('Line item not found')` |
| `deleteEstimationItem` với `itemId` sai | Không throw — action no-op |
| `recomputeDetailTotals` với `estimationDetailId` sai | `throw new Error('Estimation detail not found')` (không nên xảy ra qua UI bình thường) |

## Business Rules

| ID | Rule |
|----|------|
| BR-002/003/004/011 | Effort luôn tính lại từ baseline **hiện tại**, mọi lần sửa |
| AC-009 | Đổi complexity 1 dòng → mọi cột derived của dòng đó + tổng estimation detail + summary cập nhật |
| AC-011 | Thêm/xoá dòng → tổng và summary cập nhật đồng bộ |

## Ghi chú

Không có optimistic locking — 2 tab cùng sửa 1 line item cùng lúc sẽ ghi đè nhau (last-write-wins), chấp nhận được cho prototype nội bộ 1 PM/bid tại 1 thời điểm.
