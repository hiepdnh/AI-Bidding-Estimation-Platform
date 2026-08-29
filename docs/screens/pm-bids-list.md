# Screen: PM Bid List

**Route/URL**: `/pm/bids`
**Feature**: PM Bid Creation & Upload (AIBID-001, US-006)
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

## Mô tả

Danh sách toàn bộ bid, mới nhất trước. Entry point để tạo bid mới hoặc mở lại bid đã có. `dynamic = 'force-dynamic'`.

## Điều kiện truy cập

- **Role yêu cầu**: PM
- **Authentication**: None
- **Pre-condition**: Không có (empty state nếu chưa có bid nào)

## Layout & Components

| Component | Type | Required | Mô tả |
|-----------|------|----------|-------|
| "+ Tạo Bid mới" | Button (Link) | Yes | Điều hướng `/pm/bids/new` |
| Bảng bid | Table | No (ẩn nếu rỗng) | Cột: Title, Document Code, PIC, Status, Created At, link "Xem" |
| Status badge | Badge | Yes | "Nháp" (secondary) / "Đã duyệt" (success) — `BidStatusBadge` |

## Business Rules (màn hình này)

Không có business rule riêng — chỉ liệt kê.

## User Actions

| Action | Trigger | Result |
|--------|---------|--------|
| Tạo bid mới | Click "+ Tạo Bid mới" | Điều hướng `/pm/bids/new` |
| Mở bid | Click "Xem" trên 1 dòng | Điều hướng `/pm/bids/[id]` |

## States

| State | Mô tả | Hiển thị |
|-------|-------|---------|
| Empty | Chưa có bid nào | `"Chưa có bid nào. Bấm "+ Tạo Bid mới" để bắt đầu."` |

## API Calls

| Action | Method | Endpoint | Docs |
|--------|--------|----------|------|
| Load bids | Server Component fetch | `listBids()` | `docs/api/bid.md` |

## Ghi chú

Không có phân trang/tìm kiếm/lọc trong MVP — danh sách load toàn bộ 1 lần.
