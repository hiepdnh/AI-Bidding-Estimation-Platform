# API: Server Action `selectRole`

**Endpoint**: `Server Action` `actions/role.ts#selectRole`
**Domain**: Role
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

> Ghi chú kỹ thuật: App dùng Next.js **Server Actions** (`'use server'`), không có REST endpoint (`/api/*`). Mẫu tài liệu này được điều chỉnh từ `templates/baseline-api.md` cho phù hợp: "Request" = tham số hàm gọi trực tiếp từ Server/Client Component, "Response" = giá trị trả về hoặc `redirect()`.

## Mô tả

Ghi nhận vai trò người dùng chọn (Admin/PM) vào cookie, không có auth thật (AC-001).

## Authentication

- **Required**: No
- **Type**: None (cookie `role`, không mã hoá, không verify)
- **Permission**: Không

## Request

```ts
selectRole(formData: FormData): Promise<never> // luôn redirect, không return
```

| Field (trong FormData) | Type | Required | Validation | Mô tả |
|-------|------|----------|-----------|-------|
| `role` | `'admin' \| 'pm'` | Yes | phải đúng 1 trong 2 giá trị (`isRole()`), khác đi → throw | Vai trò được chọn |

## Response

### Thành công

Không trả JSON — gọi `cookies().set('role', role, { path: '/', sameSite: 'lax' })` rồi `redirect('/admin/parameters')` hoặc `redirect('/pm/bids')`.

### Lỗi

| Trường hợp | Kết quả |
|--------|-------|
| `role` thiếu hoặc không hợp lệ | Throw `Error('Invalid role')` — Next.js hiển thị error boundary mặc định |

## Business Rules

| ID | Rule |
|----|------|
| — | Không có validation nghiệp vụ khác ngoài enum role |

## Ghi chú

Cookie không `httpOnly` (đọc được từ client nếu cần sau này), không có expiry riêng (session cookie mặc định trình duyệt).
