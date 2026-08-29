# API: Server Actions `actions/parameter.ts`

**Endpoint**: `Server Action` `actions/parameter.ts`
**Domain**: Admin Baseline Parameters
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

> Server Actions, không phải REST. Xem ghi chú định dạng ở `docs/api/role.md`.

## Mô tả

CRUD 3 nhóm tham số baseline global (`estimation_parameters` với `bidId IS NULL`): Complexity Levels, Effort Distribution, Onsite/Offshore. Tất cả action resolve `parameterId` qua `getOrCreateGlobalParameters()` (`lib/queries/parameters.ts`) — hàm này tự seed default VTI nếu bảng rỗng.

## Authentication

- **Required**: No — **Type**: None — **Permission**: Không

## Complexity Levels (US-001)

| Action | Params | Mô tả |
|---|---|---|
| `addComplexityLevel(formData)` | `name: string`, `wbsPoint: number` (FormData) | Insert với `index = max+1`. Throw nếu `wbsPoint <= 0` (AC-004) hoặc `name` rỗng |
| `updateComplexityLevel(id, formData)` | như trên | Update theo `id`, cùng validation |
| `deleteComplexityLevel(id)` | `id: string` | Xoá vĩnh viễn, không ảnh hưởng dòng estimation đã dùng tên complexity này (tên là free-text, không FK) |

## Effort Distribution (US-002, BR-005)

| Action | Params | Mô tả |
|---|---|---|
| `addEffortDistributionItem(formData)` | `process: string`, `percentage: number` | Tính tổng % nếu thêm dòng này vào set hiện tại — nếu ≠ 100 throw, **không insert**; hợp lệ mới `INSERT` với `index=max+1` |
| `updateEffortDistributionItem(id, formData)` | như trên | Tính tổng % nếu thay giá trị dòng này — nếu ≠ 100 throw, **không update** |
| `deleteEffortDistributionItem(id)` | `id: string` | Tính tổng % của các dòng **còn lại** (loại dòng sắp xoá) trước — nếu ≠ 100 thì throw và **không xoá**; hợp lệ mới thực sự `DELETE` |

## Onsite/Offshore (US-003, BR-006)

| Action | Params | Mô tả |
|---|---|---|
| `addOnsiteOffshoreItem(formData)` | `site: string`, `value: number` | Cùng cơ chế validate tổng=100 như Effort Distribution |
| `updateOnsiteOffshoreItem(id, formData)` | như trên | — |
| `deleteOnsiteOffshoreItem(id)` | `id: string` | — |

## Response

Tất cả action trả `Promise<void>` và gọi `revalidatePath('/admin/parameters')` khi thành công. Không có response JSON.

## Lỗi

| Trường hợp | Kết quả |
|--------|-------|
| `wbsPoint <= 0` | `throw new Error(...)` — hiển thị nguyên văn trong UI table (bọc try/catch phía client) |
| Tổng % ≠ 100 sau khi tính projected set (add/update) hoặc phần còn lại (delete) | `throw new Error(...)` (BR-005/BR-006) — validate luôn chạy **trước** khi ghi DB, nên record không hợp lệ không bao giờ được lưu |

## Business Rules

| ID | Rule |
|----|------|
| BR-002 | Complexity → WBS Point mapping |
| BR-005 | Effort Distribution phải luôn tổng = 100% |
| BR-006 | Onsite/Offshore phải luôn tổng = 100% |

## Ví dụ gọi (từ Client Component)

```ts
'use client';
import { addComplexityLevel } from '@/actions/parameter';

async function handleAdd(formData: FormData) {
  try {
    await addComplexityLevel(formData);
  } catch (err) {
    setError(err instanceof Error ? err.message : 'Lỗi không xác định');
  }
}
```

## Ghi chú

Không có global `estimationParameters` row cho từng bid (`getBidParameters(bidId)` tồn tại trong `lib/queries/parameters.ts` nhưng **không được dùng ở bất kỳ UI nào trong MVP** — data-model sẵn sàng cho tính năng "per-bid override" tương lai, chưa có action/UI implement).
