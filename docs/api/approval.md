# API: Server Action `actions/approval.ts#approveBid`

**Endpoint**: `Server Action` `actions/approval.ts#approveBid`
**Domain**: Approval, Versioning & Markdown Output
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

> Server Action, không phải REST.

## Mô tả

Đóng băng toàn bộ dữ liệu bid hiện tại thành 1 `bid_versions` record bất biến, render Markdown, và khoá bid (`status='approved'`) — AC-013/AC-015, BR-008/009/010.

## Authentication

- **Required**: No — **Type**: None — **Permission**: Không

## `approveBid(bidId: string, outputLanguage: 'vi' | 'en' | 'ja'): Promise<string>`

### Request

| Param | Type | Required | Validation |
|-------|------|----------|-----------|
| `bidId` | string | Yes | Bid phải tồn tại |
| `outputLanguage` | `'vi' \| 'en' \| 'ja'` | Yes | — |

### Behavior

1. `getBidWithRelations(bidId)` — throw nếu không tìm thấy hoặc `bid.status === 'approved'` (**MVP không hỗ trợ approve lại / tạo version mới sau khi đã approve** — khác với diễn giải rộng hơn của BR-009 trong `data-model.md`; đây là quyết định thiết kế có chủ đích cho MVP, xem `docs/tasks/ai-bidding-estimation-platform/verification.md`)
2. `versionNumber = max(bid.versions.versionNumber, 0) + 1` (luôn `1` trong MVP vì không cho approve lần 2)
3. Build `BidSnapshot` (object đầy đủ, xem `lib/markdown/generator.ts`) từ toàn bộ relations đã load — copy phẳng, không giữ id nội bộ, mọi field `null`/`undefined` được default hoá (`?? ''`, `?? 0`, `!!`)
4. `generateMarkdown(snapshot, outputLanguage, approvedAt)` — thuần template string, không gọi AI
5. `INSERT bid_versions` (`snapshotJson = JSON.stringify(snapshot)`, `markdownOutput` = kết quả bước 4)
6. `UPDATE bids SET status='approved'`
7. `revalidatePath` cả `/pm/bids/{bidId}` và `/pm/bids`
8. **Return** chuỗi Markdown (để UI hiện preview ngay không cần chờ revalidate)

### Response

```ts
type Response = string; // full Markdown content
```

### Lỗi

| Trường hợp | Message |
|--------|-------|
| `bidId` không tồn tại | `"Bid not found"` |
| Bid đã `approved` | `"Bid đã được duyệt, không thể duyệt lại (BR-008)"` |

## Business Rules

| ID | Rule |
|----|------|
| BR-008 | Approve xong → `status='approved'`, mọi UI mutate bị khoá |
| BR-009 | Version tăng dần — MVP giới hạn tối đa 1 version/bid (xem Behavior bước 1) |
| BR-010 | Snapshot bao gồm state estimation tại thời điểm approve (không phải baseline riêng — baseline nằm trong `estimation_details.parametersSnapshotJson`, không lặp lại ở đây) |
| AC-015 | `outputLanguage` chỉ đổi **heading/label** của Markdown (`SECTION_TITLES` trong `generateMarkdown`) — nội dung tự do (overview, function scope...) giữ nguyên ngôn ngữ AI đã draft (cố định `vi`, xem `docs/api/document.md`) |

## Ghi chú

`quotation`/`schedule`/`orgChart` trong snapshot luôn `null` ở MVP vì không có UI tạo dữ liệu cho 3 domain này (P2 theo `implementation-plan.md`) — `generateMarkdown` render section rỗng (`| | | | |`) thay vì ẩn hẳn section, để giữ đúng cấu trúc template đầy đủ trong `prompt-design.md` §7.
