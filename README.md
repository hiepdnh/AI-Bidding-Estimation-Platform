# AI Bidding & Estimation Platform

Prototype nội bộ giúp Project Manager tạo và duyệt hồ sơ estimate/báo giá dự án phần mềm — thay thế quy trình thủ công trên `Template_Estimation.xlsx` — bằng cách: upload tài liệu yêu cầu (PDF/DOCX/Excel), để AI phân tích và draft Scope + Estimation Detail, tự động tính effort theo công thức WBS Point × Adjustment Rate × Effort Distribution, PM chỉnh sửa và duyệt, rồi xuất báo cáo Markdown đa ngôn ngữ (VI/EN/JA).

Chi tiết đầy đủ: PRD tại [`docs/tasks/ai-bidding-estimation-platform/requirements.md`](docs/tasks/ai-bidding-estimation-platform/requirements.md), kiến trúc tại [`architecture.md`](docs/tasks/ai-bidding-estimation-platform/architecture.md), data model tại [`data-model.md`](docs/tasks/ai-bidding-estimation-platform/data-model.md).

## Tech stack

Next.js 14 (App Router) · TypeScript · Drizzle ORM + SQLite (`better-sqlite3`) · Tailwind CSS + shadcn/ui pattern · pnpm · Docker

## Quick start (local)

```bash
pnpm install
cp .env.example .env.local        # AI_PROVIDER=mock chạy được ngay, không cần API key
pnpm db:migrate                   # tạo schema SQLite
pnpm seed                         # tạo baseline parameters + 1 bid demo (không bắt buộc)
pnpm dev                          # http://localhost:3000
```

Vào `/`, chọn **Admin** để cấu hình tham số baseline, hoặc **PM** để tạo bid, upload tài liệu, và chạy AI pipeline.

## Quick start (Docker)

```bash
docker compose up --build
```

Container tự chạy `pnpm db:migrate && pnpm seed && pnpm start`, dữ liệu SQLite persist qua volume `./data`. Mở `http://localhost:3000`.

## Cấu hình AI provider

| Biến | Giá trị | Ghi chú |
|---|---|---|
| `AI_PROVIDER` | `mock` (mặc định) hoặc `openai` | `mock` trả draft giả lập, không gọi API, không tốn phí — dùng để demo/dev |
| `AI_API_KEY` | — | Bắt buộc nếu `AI_PROVIDER=openai` |
| `AI_MODEL` | `gpt-4o` (mặc định) | Chỉ áp dụng khi dùng `openai` |

> **Cảnh báo bảo mật**: khi dùng `AI_PROVIDER=openai`, nội dung tài liệu upload (có thể chứa thông tin khách hàng) sẽ được gửi lên OpenAI API. Không dùng cho tài liệu mật nếu chưa xác nhận chính sách dữ liệu phù hợp.

## Vai trò & luồng chính

**Admin** (`/admin/parameters`): cấu hình Complexity Levels (→ WBS Point), Effort Distribution (%, phải luôn tổng 100%), Onsite/Offshore Distribution (%, phải luôn tổng 100%). Baseline được seed mặc định theo chuẩn VTI.

**PM** (`/pm/bids`): tạo bid → upload tài liệu (PDF/DOCX/XLSX) → hệ thống extract text + AI tóm tắt từng file → bấm "Process with AI" để AI draft Scope & Estimation Detail → chỉnh sửa trực tiếp trên grid (tự tính lại effort mỗi khi đổi complexity/rate) → xem Summary → chọn ngôn ngữ output và Approve → tải Markdown báo giá hoàn chỉnh.

Sau khi approve, bid trở thành **read-only** (không sửa được nữa, kể cả approve lại).

## Development commands

```bash
pnpm dev / build / start / lint
pnpm db:generate      # tạo migration mới sau khi sửa lib/db/schema.ts
pnpm db:migrate       # áp dụng migration
pnpm db:push          # sync schema trực tiếp (dev convenience, bỏ qua migration)
pnpm db:studio        # UI xem DB
pnpm seed             # seed baseline params + 1 bid demo (bỏ qua nếu đã có bid)
```

## Tài liệu

- Hướng dẫn cho AI coding agent / cấu trúc project: [`AGENTS.md`](AGENTS.md)
- Baseline docs từng màn hình: [`docs/screens/`](docs/screens/)
- Baseline docs từng Server Action: [`docs/api/`](docs/api/)
- Kế hoạch & spec gốc: [`docs/tasks/ai-bidding-estimation-platform/`](docs/tasks/ai-bidding-estimation-platform/)
- Verification report (Sprint 1-9): [`docs/tasks/ai-bidding-estimation-platform/verification.md`](docs/tasks/ai-bidding-estimation-platform/verification.md)

## Giới hạn hiện tại (MVP)

- Không có auth thật — chọn role qua cookie, không chặn truy cập trái role
- Không có test suite tự động — verify qua type-check + build + browser E2E thủ công (xem `verification.md`)
- Quotation, Master Schedule, Org Chart: data model đã sẵn sàng nhưng chưa có AI-draft/UI (Phase 2, xem `implementation-plan.md`)
- Export Excel theo template gốc: chưa làm (Phase 3)
