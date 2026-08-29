# API: Server Action `actions/bid.ts`

**Endpoint**: `Server Action` `actions/bid.ts#createBid`
**Domain**: Bid
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

> Server Actions, không phải REST. Đọc dữ liệu (list/detail) đi thẳng qua query helper trong Server Component, không qua action riêng — xem `lib/queries/bid.ts`.

## Mô tả

Tạo bid mới và điều hướng vào workspace. Đọc bid dùng trực tiếp `listBids()`/`getBidWithRelations()`.

## Authentication

- **Required**: No — **Type**: None — **Permission**: Không

## `createBid(formData: FormData): Promise<never>`

### Request (FormData)

| Field | Type | Required | Validation | Default |
|-------|------|----------|-----------|---------|
| `title` | string | Yes | trim, không rỗng | — |
| `documentCode` | string | No | — | `''` |
| `version` | string | No | — | `'1.0'` |
| `effectiveDate` | string (yyyy-mm-dd) | No | — | `''` |
| `pic` | string | No | — | `''` |
| `reviewer` | string | No | — | `''` |

### Response

Không trả JSON — `insert bids` (status mặc định `'draft'`, `id`/`createdAt`/`updatedAt` tự sinh) rồi `redirect(\`/pm/bids/\${created.id}\`)` (AC-005).

### Lỗi

| Trường hợp | Kết quả |
|--------|-------|
| `title` rỗng | `throw new Error('Tên bid là bắt buộc')` |

## `listBids(): Promise<Bid[]>` (`lib/queries/bid.ts`, không phải action)

Trả toàn bộ bid, sắp `createdAt` giảm dần. Dùng trong `app/pm/bids/page.tsx`.

## `getBidWithRelations(bidId): Promise<BidWithRelations | null>` (`lib/queries/bid.ts`)

Trả 1 bid kèm **toàn bộ quan hệ** (documents, scopeAssumption+scopeOfWorkItems, estimationDetail+lineItems, estimationSummary+items, quotation+items, masterSchedule+phases+milestones, organizationChart+entries, versions) — dùng cho `app/pm/bids/[id]/page.tsx` và làm nguồn snapshot khi approve. `undefined` cho quan hệ nào chưa có dữ liệu (chưa chạy AI pipeline / chưa approve lần nào).

## Business Rules

| ID | Rule |
|----|------|
| — | Bid mới luôn ở `status='draft'` |

## Ghi chú

Không có action `updateBidMetadata`/`deleteBid` trong MVP — metadata bid (title/documentCode/...) không sửa được sau khi tạo qua UI hiện tại.
