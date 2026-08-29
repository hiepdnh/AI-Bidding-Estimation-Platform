# Screen: PM Bid Workspace

**Route/URL**: `/pm/bids/[id]`
**Feature**: Bid Workspace — Documents/Scope/Detail/Summary/Output (AIBID-001, US-007~014)
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

## Mô tả

Màn hình chính của PM — toàn bộ vòng đời 1 bid: upload tài liệu, chạy AI draft, chỉnh sửa scope/estimation, xem summary, approve và xuất Markdown. `dynamic = 'force-dynamic'`; `notFound()` nếu `id` không tồn tại.

## Điều kiện truy cập

- **Role yêu cầu**: PM
- **Authentication**: None
- **Pre-condition**: Bid phải tồn tại (`getBidWithRelations(id)`)

## Layout & Components

### Header

| Component | Type | Required | Mô tả |
|-----------|------|----------|-------|
| Title + `BidStatusBadge` | Text + Badge | Yes | Tên bid, trạng thái Nháp/Đã duyệt |
| Metadata list | dl | Yes | Document Code, Version, PIC, Reviewer, Effective Date |

### Tab: Documents (`DocumentsTab`)

| Component | Type | Required | Mô tả |
|-----------|------|----------|-------|
| File input + Upload | input[file] + Button | Yes (trừ khi bid approved) | Chấp nhận nhiều file cùng lúc, mỗi file gọi `uploadDocument` riêng |
| Bảng documents | Table | No | Cột: File, Loại, Trạng thái (badge màu theo status), Lỗi, nút Retry (chỉ hiện khi `status=failed`) |
| "Process with AI" | Button | Yes | Disabled khi: chưa có file, có file chưa `completed`, hoặc bid đã approved |

### Tab: Scope (`ScopeEditor`)

| Field | Type | Required | Validation | Default |
|-------|------|----------|-----------|---------|
| Overview / Function Scope / Out of Scope / Preconditions & Assumptions | Textarea | No | — | `''` |
| Scope of Work items | Table (item + description, add/delete) | No | — | — |

### Tab: Detail (`EstimationDetailGrid`)

| Field | Type | Required | Validation | Default |
|-------|------|----------|-----------|---------|
| Function name / Sub-function / RC | text (inline) | function name required khi thêm dòng mới | — | — |
| Complexity | Select (5 giá trị từ baseline hiện tại) | Yes | — | dòng đầu tiên trong danh sách |
| Specific Adjusted Rate | number input | No | — | `1.0` |
| WBS/Adjusted WBS/7 cột effort/Total MD | read-only, tính tự động | — | — | — |
| Confidence | Badge màu theo score (`>=70` success / `40-69` warning / `<40` destructive) + ⚠️ nếu `reviewFlag` | — | — | — |

### Tab: Summary (`EstimationSummaryTable`)

Read-only, 7 dòng process + subtotal Offshore/BrSE-SE.

### Tab: Output (`OutputTab`)

| Component | Type | Required | Mô tả |
|-----------|------|----------|-------|
| Ngôn ngữ đầu ra | Select (vi/en/ja) | Yes | Mặc định `vi` |
| "Approve & Generate Markdown" | Button | Yes | Disabled nếu đã approved hoặc chưa có estimation detail |
| Cảnh báo review | Banner | No | Hiện khi có dòng `reviewFlag=true`, không chặn approve |
| Bảng lịch sử version | Table | No | Version, ngày duyệt, ngôn ngữ, nút Xem/Tải `.md` |
| Preview markdown | `<textarea readOnly>` | No | Hiện sau khi approve hoặc bấm "Xem" 1 version cũ |

## Business Rules (màn hình này)

| ID | Rule |
|----|------|
| BR-002/003/004/011 | Mọi cột derived trong Detail luôn tính lại từ baseline hiện tại — không cho nhập tay |
| BR-005/006 | Kế thừa từ Admin baseline, không validate lại ở đây |
| BR-007 | AI thiếu info → `reviewFlag=true`, `confidenceScore<50`, có `reviewReason` — hiển thị badge cảnh báo |
| BR-008 | Bid `approved` → toàn bộ input/nút mutate bị `disabled` ở cả 5 tab |
| BR-009 | Mỗi lần approve tạo `versionNumber` mới — MVP hiện tại **không cho approve lại** sau khi đã `approved` (xem `docs/api/approval.md`) |
| BR-010 | `parametersSnapshotJson` lưu 1 lần lúc AI draft, chỉ để audit |
| BR-013 | Mọi item AI draft có `confidenceScore`; `<40` luôn kèm `reviewFlag=true` |

## User Actions

| Action | Trigger | Result |
|--------|---------|--------|
| Upload file | Chọn file + Upload | `uploadDocument` — nếu sai định dạng → báo lỗi, không tạo row |
| Retry file lỗi | Click "Retry" trên dòng `failed` | `retryDocument` chạy lại extract+summarize |
| Chạy AI | Click "Process with AI" | `processDocuments` — merge summary → AI draft Scope + Estimation Detail → tính effort → ghi DB (idempotent, chạy lại sẽ ghi đè) |
| Sửa Scope | Sửa textarea, click "Lưu" | `updateScope` |
| Thêm/sửa/xóa Scope of Work | Form/inline/confirm | `addScopeOfWorkItem` / `updateScopeOfWorkItem` / `deleteScopeOfWorkItem` |
| Sửa dòng Detail | Đổi complexity/rate/tên, blur/change | `updateEstimationItem` → recalculate toàn bộ dòng + tổng + summary (AC-009/AC-011) |
| Thêm dòng Detail | Nhập tên + chọn complexity, "Thêm" | `addEstimationItem` |
| Xóa dòng Detail | Click "Xoá", confirm | `deleteEstimationItem` |
| Approve | Chọn ngôn ngữ, click Approve | `approveBid` — snapshot, tạo version, generate markdown, khoá bid |
| Tải markdown | Click "Tải .md" | Download client-side qua Blob, tên file `{documentCode|id}-v{versionNumber}.md` |

## Validation Messages

| Field | Condition | Message |
|-------|-----------|---------|
| Upload | Extension không phải PDF/DOCX/XLSX/XLS | "Định dạng file không được hỗ trợ (chỉ PDF/DOCX/XLSX/XLS)" |
| Process with AI | File chưa `completed` hết | Lỗi rõ yêu cầu chờ/hoàn tất từng file trước |
| Approve | Bid đã `approved` | Server action throw, nút đã bị disable từ trước nên hiếm khi chạm |

## States

| State | Mô tả | Hiển thị |
|-------|-------|---------|
| Loading (upload/retry/process/approve) | Đang chờ server action | Nút disable + text "Đang xử lý..." (`useTransition`) |
| Error | Server action throw | Khối text đỏ trong tab tương ứng |
| Empty (Detail/Summary) | Chưa chạy AI pipeline | "Chưa có dữ liệu — chạy AI pipeline ở tab Documents trước." |
| Approved (mọi tab) | `bid.status==='approved'` | Toàn bộ input/button liên quan mutate bị `disabled` |

## API Calls

| Action | Method | Endpoint | Docs |
|--------|--------|----------|------|
| Load bid + relations | Server Component fetch | `getBidWithRelations(id)` | `docs/api/bid.md` |
| Load baseline (cho dropdown complexity) | Server Component fetch | `getOrCreateGlobalParameters()` | `docs/api/parameter.md` |
| Document actions | Server Action | `uploadDocument` / `retryDocument` / `processDocuments` | `docs/api/document.md` |
| Estimation actions | Server Action | `updateScope`, `add/update/deleteScopeOfWorkItem`, `update/add/deleteEstimationItem` | `docs/api/estimation.md` |
| Approval | Server Action | `approveBid` | `docs/api/approval.md` |

## Ghi chú

- Tabs dùng component nội bộ `components/ui/tabs.tsx` (React state, không phải Radix) — chuyển tab không đổi URL, mất state nếu reload trang.
- `EstimationDetailGrid`/`ScopeEditor`/`DocumentsTab`/`OutputTab` đều `router.refresh()` sau mỗi mutation để lấy dữ liệu Server Component mới nhất, không tự quản lý state phía client ngoài input đang gõ dở.
