# Screen: PM Create New Bid

**Route/URL**: `/pm/bids/new`
**Feature**: PM Bid Creation & Upload (AIBID-001, US-006)
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

## Mô tả

Form tạo bid mới với metadata. **Chỉ thu thập metadata** — không có upload tài liệu ở đây (upload nằm ở tab Documents của bid workspace, sau khi bid đã tồn tại). Trang tĩnh, không đọc DB.

## Điều kiện truy cập

- **Role yêu cầu**: PM
- **Authentication**: None
- **Pre-condition**: Không có

## Layout & Components

### Form

| Field | Type | Required | Validation | Default |
|-------|------|----------|-----------|---------|
| Tên bid (title) | text | Yes | không rỗng (server throw nếu thiếu) | — |
| Document Code | text | No | — | `''` |
| Version | text | No | — | `'1.0'` |
| Effective Date | date | No | — | `''` |
| PIC | text | No | — | `''` |
| Reviewer | text | No | — | `''` |

## Business Rules (màn hình này)

| ID | Rule |
|----|------|
| AC-005 | Tạo bid thành công → bid mới ở trạng thái `draft`, xuất hiện trong bid list |

## User Actions

| Action | Trigger | Result |
|--------|---------|--------|
| Submit form | Click "Tạo Bid" | `createBid(formData)` insert bid → redirect thẳng `/pm/bids/[id]` (không qua lại bid list) |

## Validation Messages

| Field | Condition | Message |
|-------|-----------|---------|
| Tên bid | rỗng | Server action throw `Error` (browser hiện lỗi runtime mặc định — MVP chưa có inline error UI riêng cho form này) |

## States

Không có loading/empty/error state UI riêng.

## API Calls

| Action | Method | Endpoint | Docs |
|--------|--------|----------|------|
| Tạo bid | Server Action | `createBid(formData)` | `docs/api/bid.md` |

## Ghi chú

Sau khi tạo, PM upload tài liệu và chạy AI pipeline ở tab **Documents** của `pm-bid-workspace.md`, không phải ở trang này.
