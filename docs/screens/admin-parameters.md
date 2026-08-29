# Screen: Admin Baseline Parameters

**Route/URL**: `/admin/parameters`
**Feature**: Admin Baseline Setup (AIBID-001, US-001/002/003)
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

## Mô tả

Admin quản lý bộ tham số baseline (global, `bidId IS NULL`) dùng để tự động tính effort cho mọi bid mới: Complexity Levels, Effort Distribution, Onsite/Offshore Distribution. `export const dynamic = 'force-dynamic'` — không prerender tĩnh vì đọc DB (bắt buộc, vì DB chưa tồn tại lúc `docker build`).

## Điều kiện truy cập

- **Role yêu cầu**: Admin (chỉ hiển thị UI, không chặn kỹ thuật — xem Ghi chú ở `role-selector.md`)
- **Authentication**: None
- **Pre-condition**: Không có — `getOrCreateGlobalParameters()` tự seed default VTI (`lib/estimation/constants.ts`) nếu chưa tồn tại

## Layout & Components

### Tabs

| Component | Type | Required | Mô tả |
|-----------|------|----------|-------|
| Complexity Levels | Tab | Yes | `ComplexityTable` |
| Effort Distribution | Tab | Yes | `EffortDistributionTable` |
| Onsite/Offshore | Tab | Yes | `OnsiteOffshoreTable` |

### Mỗi bảng (3 tab đều theo mẫu này)

| Field | Type | Required | Validation | Default |
|-------|------|----------|-----------|---------|
| Tên/Process/Site | text | Yes | không rỗng | — |
| WBS Point / % / Value | number | Yes | WBS Point > 0 (BR-002); tổng % của cả bảng phải = 100 (BR-005/BR-006) | — |

## Business Rules (màn hình này)

| ID | Rule |
|----|------|
| BR-002 | Complexity Level → WBS Point mapping, Admin chỉnh được |
| BR-005 | Tổng Effort Distribution % phải luôn = 100%, validate cứng khi save |
| BR-006 | Tổng Onsite/Offshore % phải luôn = 100%, validate cứng khi save |
| BR-011 | Các giá trị này luôn được đọc lại mới nhất mỗi khi AI draft hoặc PM sửa estimation — không snapshot cứng trừ `parametersSnapshotJson` (audit only) |

## User Actions

| Action | Trigger | Result |
|--------|---------|--------|
| Thêm dòng | Submit form "Thêm..." cuối bảng | Insert row mới, `index` = max+1 |
| Sửa dòng | Click "Lưu" trên dòng | Update row; nếu vi phạm validation → hiện lỗi đỏ, không lưu |
| Xóa dòng | Click "Xóa" | `window.confirm(...)` → nếu OK, xóa row |

## Validation Messages

| Field | Condition | Message |
|-------|-----------|---------|
| WBS Point | ≤ 0 | Lỗi ném từ server action, hiển thị nguyên văn trong khối text đỏ dưới bảng |
| Effort Distribution / Onsite-Offshore % | tổng ≠ 100 sau khi đổi | Lỗi ném từ server action (`sumsTo100`), hiển thị nguyên văn |

## States

| State | Mô tả | Hiển thị |
|-------|-------|---------|
| Tổng % hợp lệ | sum = 100 | `Badge variant="success"` "Tổng: 100%" |
| Tổng % không hợp lệ (tạm thời, trước khi user sửa) | sum ≠ 100 | `Badge variant="destructive"` |
| Error | server action throw | Khối text đỏ dưới bảng liên quan |

## API Calls

| Action | Method | Endpoint | Docs |
|--------|--------|----------|------|
| Load parameters | Server Component fetch | `getOrCreateGlobalParameters()` | `docs/api/parameter.md` |
| CRUD Complexity | Server Action | `addComplexityLevel` / `updateComplexityLevel` / `deleteComplexityLevel` | `docs/api/parameter.md` |
| CRUD Effort Distribution | Server Action | `addEffortDistributionItem` / `updateEffortDistributionItem` / `deleteEffortDistributionItem` | `docs/api/parameter.md` |
| CRUD Onsite/Offshore | Server Action | `addOnsiteOffshoreItem` / `updateOnsiteOffshoreItem` / `deleteOnsiteOffshoreItem` | `docs/api/parameter.md` |

## Ghi chú

Chỉnh sửa ở đây **không ảnh hưởng bid đã approved** (snapshot đã đóng băng trong `bid_versions.snapshotJson`), nhưng **ảnh hưởng ngay** các bid draft đang mở — lần recalculate tiếp theo (edit 1 dòng bất kỳ trong Estimation Detail) sẽ dùng baseline mới.
