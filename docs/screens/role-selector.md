# Screen: Role Selector

**Route/URL**: `/`
**Feature**: Role Selection (AIBID-001)
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

## Mô tả

Landing page duy nhất của app. PM/Admin chọn vai trò để vào layout tương ứng. Không có auth thật trong MVP (AC-001).

## Điều kiện truy cập

- **Role yêu cầu**: Không (public, mọi người vào được)
- **Authentication**: None
- **Pre-condition**: Không có

## Layout & Components

### Role cards

| Component | Type | Required | Mô tả |
|-----------|------|----------|-------|
| Admin card | Card + Button | Yes | Set cookie `role=admin`, redirect `/admin/parameters` |
| PM card | Card + Button | Yes | Set cookie `role=pm`, redirect `/pm/bids` |

## Business Rules (màn hình này)

| ID | Rule |
|----|------|
| — | Không cần email/password (AC-001) |

## User Actions

| Action | Trigger | Result |
|--------|---------|--------|
| Chọn Admin | Click "Vào với vai trò Admin" | Set cookie `role=admin` (path `/`, `sameSite=lax`), redirect `/admin/parameters` |
| Chọn PM | Click "Vào với vai trò PM" | Set cookie `role=pm`, redirect `/pm/bids` |

## States

Không có loading/empty/error state — trang tĩnh, không đọc DB.

## API Calls

| Action | Method | Endpoint | Docs |
|--------|--------|----------|------|
| Chọn role | Server Action | `selectRole(formData)` | `docs/api/role.md` |

## Ghi chú

Cookie `role` chỉ dùng để hiển thị UI (label "Vai trò: Admin/PM" trên `AppShell`) và điều hướng ban đầu — không có middleware chặn truy cập trái role (ví dụ PM vẫn gõ URL `/admin/parameters` được). Đây là giới hạn đã biết của MVP, phù hợp với constraint "không auth thật" trong `requirements.md`.
