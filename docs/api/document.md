# API: Server Actions `actions/document.ts`

**Endpoint**: `Server Action` `actions/document.ts`
**Domain**: Document Upload & AI Pipeline
**Last updated**: 2026-08-29 19:31 JST
**Updated by task**: AIBID-001
**Commit**: `8143a10` — feat: implement MVP Sprint 1-9 (AI Bidding & Estimation Platform)

---

> Server Actions, không phải REST.

## Mô tả

Upload tài liệu → extract text → AI summarize (per-file), rồi merge nhiều file → AI draft Scope + Estimation Detail → tính effort tự động. Ngôn ngữ AI draft cố định `'vi'` cho mọi prompt (chọn ngôn ngữ output chỉ áp dụng ở bước Markdown, xem `docs/api/approval.md`).

## Authentication

- **Required**: No — **Type**: None — **Permission**: Không

## `uploadDocument(bidId: string, formData: FormData): Promise<void>`

### Request

| Field | Type | Required | Validation |
|-------|------|----------|-----------|
| `bidId` | string | Yes | — |
| `formData.file` | `File` | Yes | Không rỗng; extension phải pdf/docx/xlsx/xls (`detectFileType`) |

### Behavior

1. Validate file → throw ngay nếu thiếu file hoặc sai định dạng (**không tạo DB row**)
2. `saveUploadedFile(bidId, fileName, buffer)` → lưu `data/uploads/{bidId}/{timestamp}-{fileName}`
3. Insert `uploaded_documents` (`status='uploaded'`)
4. Chạy `runExtractionPipeline` (xem dưới) — **không throw ra ngoài dù extract/AI lỗi**, chỉ set `status='failed'` + `errorMessage`
5. `revalidatePath('/pm/bids/{bidId}')`

### `runExtractionPipeline` (internal, dùng chung bởi upload + retry)

`uploaded → extracting → (extractText) → summarizing → (AI file-summary prompt) → completed`. Lỗi ở bất kỳ bước nào → `failed` + `errorMessage` (message của exception, hoặc "Lỗi không xác định khi xử lý file").

### Lỗi (throw ra UI)

| Trường hợp | Message |
|--------|-------|
| Không có file / file rỗng | "Chưa chọn file" |
| Extension không hỗ trợ | "Định dạng file không được hỗ trợ (chỉ PDF/DOCX/XLSX/XLS)" |

## `retryDocument(documentId: string): Promise<void>`

Đọc lại file gốc từ `filePath` đã lưu (`readUploadedFile`), chạy lại `runExtractionPipeline` cho đúng document đó. Throw `"Không tìm thấy tài liệu"` nếu `documentId` sai.

## `processDocuments(bidId: string): Promise<void>`

### Precondition (throw nếu không thoả)

| Điều kiện | Message |
|---|---|
| Bid chưa có document nào | "Chưa có tài liệu nào được upload" |
| Có document nào đó `status !== 'completed'` | "Còn tài liệu chưa xử lý xong hoặc bị lỗi — vui lòng đợi hoặc retry trước khi chạy AI" |

### Behavior (tuần tự, mỗi bước là 1 lệnh gọi `aiComplete` qua `createAIProvider()`)

1. Merge toàn bộ `summary` đã lưu của các document → `buildMergeSummariesPrompt` → `MergedUnderstanding`
2. `buildScopePrompt(understanding)` → `ScopeDraft`
3. `buildEstimationDetailPrompt(understanding)` → `{ items: EstimationDetailDraftItem[] }`
4. Với **mỗi item**, gọi `calculateLineItemEffort()` (đọc `getOrCreateGlobalParameters()` **mới nhất tại thời điểm chạy** — BR-002/003/004/011) để tính `wbsPoint/adjustedWbsPoint/7 cột effort/totalEffortMd`
5. Ghi kết quả — **idempotent theo kiểu upsert 1 bản ghi cha + xoá/tạo lại toàn bộ con**:
   - `scope_assumptions`: update nếu đã có (theo `bidId`), insert nếu chưa; `scope_of_work_items` luôn `DELETE` hết rồi `INSERT` lại
   - `estimation_details`: update nếu đã có, insert nếu chưa (`parametersSnapshotJson` = JSON toàn bộ baseline dùng lúc này — audit only, BR-010); `estimation_line_items` luôn `DELETE` + `INSERT` lại
   - `estimation_summaries`/`estimation_summary_items`: cùng cơ chế, tính qua `buildSummary()` + `getOrCreateGlobalParameters().onsiteOffshoreItems`
6. `revalidatePath('/pm/bids/{bidId}')`

**Chạy lại nhiều lần trên cùng 1 bid là an toàn** (ghi đè draft cũ), phù hợp cho việc retry sau lỗi hoặc chủ động regenerate.

### Lỗi

Bất kỳ lỗi nào trong toàn bộ pipeline (AI call, JSON parse, DB write) đều bị bắt và re-throw thành `Error` với message rõ ràng — **không để lại state nửa vời được commit thành công một phần rồi phần sau fail** trong cùng 1 domain con (scope hoặc estimation), nhưng vì không dùng DB transaction bao toàn bộ hàm, một lỗi xảy ra ở bước estimation (sau khi đã ghi xong scope) sẽ để lại **scope mới + estimation cũ** — chạy lại `processDocuments` sẽ tự sửa vì cả hai đều idempotent.

## Business Rules

| ID | Rule |
|----|------|
| BR-002/003/004/011 | Mọi effort column tính từ baseline **hiện tại**, không dùng giá trị cache |
| BR-007/BR-013 | `confidenceScore`, `reviewFlag`, `reviewReason` lấy nguyên từ AI, không validate lại |
| BR-010 | `parametersSnapshotJson` ghi 1 lần mỗi lần chạy pipeline, chỉ để trace |

## Ghi chú

Không có giới hạn kích thước file hay số lượng file ở tầng code (NFR-002 "upload ≥5 file không treo UI" — mỗi file gọi 1 `uploadDocument` action riêng biệt tuần tự từ client, không polling parallel).
