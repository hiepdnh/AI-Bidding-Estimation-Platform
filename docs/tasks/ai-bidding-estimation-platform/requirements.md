---
sessionId: AIBID-20260607-1400
createdAt: 2026-06-07 14:00 JST
updatedAt: 2026-06-07 14:00 JST
commitSha: [pending]
roundCount: 1
lang: vi
---

# AI Bidding & Estimation Platform

**Task ID**: AIBID-001
**Ngày tạo**: 2026-06-07
**BA**: OpenCode BA
**Trạng thái**: Draft
**Lane**: normal
**Source of truth (formula)**: `C:\Users\Peih\Downloads\Template_Estimation.xlsx`

---

## 1. Bối cảnh & Vấn đề

AI Bidding & Estimation Platform là prototype nội bộ giúp Project Manager tạo và phê duyệt bộ hồ sơ estimate/báo giá cho dự án phát triển phần mềm, tuân theo template estimation chuẩn của công ty (VTI) gồm 10 sheet Excel.

Platform cho phép PM upload tài liệu đầu vào (PDF, DOCX, Excel) và nhờ AI phân tích để điền các sheet trong template estimation. PM chỉnh sửa kết quả AI draft rồi approve toàn bộ.

MVP là prototype nội bộ end-to-end, chạy bằng Next.js full-stack + Docker. Không cần auth thật (người dùng chọn role), dùng SQLite/local file, AI provider config qua env var.

## 2. Mục tiêu

- Tạo prototype end-to-end cho PM tạo bid, upload tài liệu, AI draft estimation, chỉnh sửa và approve.
- Chạy được với Docker chỉ bằng một command.
- Dùng SQLite/local file, không cần hạ tầng ngoài.
- AI provider config được qua env var, có adapter để đổi provider.
- Tạo estimate đủ tốt để PM tự đánh giá (nội bộ).
- Có sample RFP và sample parameters để demo.

## 2b. Ràng buộc thiết kế & triển khai

| Loại | Ràng buộc | Lý do |
|------|-----------|-------|
| Kỹ thuật | Phải dùng Next.js 14+ App Router + TypeScript + SQLite (better-sqlite3) + Drizzle ORM + Tailwind + shadcn/ui | Đã chọn stack từ architecture.md |
| Kỹ thuật | Không được đổi DB engine khỏi SQLite trong MVP | Zero setup, single file |
| Kinh doanh | Công thức estimation phải lấy từ `Template_Estimation.xlsx` làm source of truth | Đảm bảo estimate khớp template công ty |
| Kinh doanh | MVP xuất Markdown; Export Excel giữ lại data model ready nhưng triển khai Phase 3 | Giữ phạm vi MVP mỏng |
| Nhân lực | MVP do 1 team nội bộ build, không có auth/multi-tenant thật | Prototype nội bộ |
| Giao diện | AI phải hỗ trợ multi-language output (VI, EN, JP) | Yêu cầu khách hàng Nhật |

## 3. Phạm vi

### Trong phạm vi (In scope)

- Role selector (Admin | PM) — không auth thật.
- Admin quản lý baseline parameters: Complexity Level & WBS Point, Adjustment Rate, Effort Distribution by Process, Onsite/Offshore Distribution.
- PM tạo bid với metadata (document code, version, PIC, reviewer, effective date).
- Upload PDF/DOCX/XLSX, extract text per file.
- AI pipeline: summarize per file → merge → draft Scope & Assumption → draft Estimation_Detail.
- Auto-calculate derived columns từ AI draft: WBS Point, Adjusted WBS, effort by process, total MD.
- Estimation Summary tự sinh từ Estimation_Detail (split Offshore/BrSE-SE).
- PM edit grid: chỉnh function, sub-function, complexity, specific adjusted rate, notes; thêm/xóa line item.
- PM edit Scope (overview, function scope, scope of work, out-of-scope, preconditions & assumptions).
- Confidence score & review flags từ AI (missing info → flag).
- Approval flow: snapshot toàn bộ bid data, tạo BidVersion, khóa edit.
- Version history: xem danh sách version, mở read-only version cũ.
- Markdown bid package generation với tất cả section theo template.
- Docker packaging: Dockerfile + docker-compose, chạy bằng một command.
- Sample RFP + sample parameters để demo.
- AI provider config qua `.env` với adapter pattern.

### Ngoài phạm vi (Out of scope)

- Auth/multi-tenant thật.
- Quotation sheet tự động hóa hoàn toàn trong MVP (data model có sẵn).
- Master Schedule AI draft trong MVP (data model có sẵn, P2).
- Organization Chart AI draft trong MVP (data model có sẵn, P2).
- Export Excel đúng template trong Phase 1-2 (sẽ làm Phase 3; data model đã thiết kế tương thích).
- Import Excel parameters trong Phase 1-2 (sẽ làm Phase 3).
- Production hosting, CI/CD pipeline thật.

## 4. Actors & Use Cases

| Actor | Use Case | Mô tả |
|-------|----------|-------|
| Admin | Quản lý Complexity Level & WBS Point | CRUD bảng ánh xạ complexity → WBS point |
| Admin | Quản lý Effort Distribution | CRUD bảng phân phối effort theo process; validate tổng = 100% |
| Admin | Quản lý Onsite/Offshore Distribution | CRUD tỉ lệ split onsite/offshore; validate tổng = 100% |
| Admin | Quản lý Adjustment Rate | Set AR mặc định (e.g. 1.0) |
| Admin | Quản lý Quotation Rate | CRUD rate card theo role/level/years-of-experience (P2) |
| PM | Tạo bid mới | Nhập title + metadata, bid ở trạng thái draft |
| PM | Upload tài liệu đầu vào | Upload PDF/DOCX/XLSX, xem trạng thái từng file, retry file lỗi |
| PM | Chạy AI pipeline | Trigger AI phân tích tài liệu → tạo Scope + Estimation_Detail draft |
| PM | Chỉnh sửa Scope | Edit overview, function scope, scope of work, out-of-scope, assumptions |
| PM | Chỉnh sửa Estimation_Detail | Edit grid: function, sub-function, complexity, rate; thêm/xóa dòng |
| PM | Xem Estimation Summary | Xem bảng tổng hợp Offshore/BrSE-SE theo process |
| PM | Approve bid | Freeze estimate → snapshot → tạo version → bid chuyển sang approved |
| PM | Xem version history | Danh sách version, mở version read-only |
| PM | Generate Markdown | Chọn ngôn ngữ output, generate full bid package Markdown |
| AI Provider | Phân tích tài liệu | Summarize, merge, extract scope, suggest complexity/effort |
| Hệ thống | Auto-calculation | Tự động tính WBS, adjusted WBS, effort distribution, total MD, summary |

## 5. Business Rules

| ID | Rule | Ghi chú |
|----|------|---------|
| BR-001 | Source of truth công thức estimation là `Template_Estimation.xlsx` của công ty. Mọi công thức tính toán phải khớp với file Excel này. | Chốt qua gate /ba:spec Round 2 Q1 |
| BR-002 | Ánh xạ Complexity Level → WBS Point: Very Simple=1, Simple=2, Normal=3, Complex=5, Very Complex=8 | Có thể thay đổi bởi Admin qua parameter |
| BR-003 | Adjusted WBS Point = WBS Point × Adjustment Rate × Specific Adjusted Rate. Specific Adjusted Rate mặc định = 1.0, PM có thể override từng dòng | Theo template Excel |
| BR-004 | Effort per process = Adjusted WBS Point × Effort Distribution % của process đó. Total Effort MD = tổng effort các process | Theo template Excel |
| BR-005 | Effort Distribution tổng các process % phải luôn = 100%. Hệ thống phải validate khi Admin sửa. | Validation cứng |
| BR-006 | Onsite/Offshore Distribution tổng BrSE/SE + Offshore phải luôn = 100%. Hệ thống phải validate khi Admin sửa. | Validation cứng |
| BR-007 | Khi AI thiếu thông tin để estimate một function, vẫn tạo dòng estimate nhưng: reviewFlag = true, confidenceScore thấp (<50), reviewReason ghi rõ lý do thiếu. PM bắt buộc review trước khi approve. | Chốt qua gate Round 2 Q3 |
| BR-008 | Khi PM approve bid, hệ thống snapshot toàn bộ dữ liệu bid (gồm cả parameters dùng lúc đó) thành BidVersion. Bid chuyển sang status "approved" và trở thành read-only. | Không thể sửa bid đã approve |
| BR-009 | Mỗi lần approve tạo version mới với versionNumber tăng dần. Không ghi đè version cũ. | Audit trail |
| BR-010 | Khi AI tạo Estimation_Detail draft, hệ thống lưu snapshot parameter hiện tại (parametersSnapshotJson) vào estimation để trace sau này dùng bộ parameter nào. | Traceability |
| BR-011 | WBS Point, Adjusted WBS Point, effort per process, Total MD là derived fields — không được nhập tay, luôn tính tự động từ source fields (complexity level, AR, distribution). | Ngăn sai lệch thủ công |
| BR-012 | Xuất estimate ra Excel theo Template_Estimation.xlsx là MVP requirement (Phase 3). Data model đã thiết kế tương thích từ đầu. | Chốt qua gate Round 2 Q2 |
| BR-013 | AI không tự coi kết quả là chắc chắn: mọi AI output đều kèm confidence score. Low confidence items (<50) được highlight, PM phải review. | Quality gate |

## 6. Luồng nghiệp vụ chính (Happy Path)

1. **Admin cấu hình baseline**: Admin chọn role Admin → vào `/admin/parameters` → CRUD Complexity Levels, Effort Distribution, Onsite/Offshore Distribution, Adjustment Rate. Hệ thống validate tổng %.
2. **PM tạo bid**: PM chọn role PM → vào `/pm/bids` → click "Create New" → nhập title, metadata (document code, version, PIC, reviewer, date) → bid được tạo với status "draft".
3. **PM upload tài liệu**: PM vào bid mới → upload PDF/DOCX/XLSX → hệ thống lưu file, extract text, hiển thị trạng thái từng file.
4. **PM trigger AI processing**: PM click "Process with AI" → hệ thống chạy pipeline:
   - Summarize từng file (AI call 1..N).
   - Merge summaries (AI call N+1).
   - AI draft Scope & Assumption → lưu vào DB.
   - AI draft Estimation_Detail với function/sub-function, complexity gợi ý → lưu line items.
   - Auto-calculate derived columns (WBS, adjusted WBS, effort, total MD).
   - Lưu parameter snapshot.
5. **PM review & chỉnh sửa**: PM xem Scope, edit nếu cần. PM xem Estimation_Detail grid, chỉnh complexity, sub-function, rate, notes. Hệ thống tự tính lại derived fields sau mỗi thay đổi. PM xem Estimation Summary.
6. **PM approve**: PM review toàn bộ → click "Approve" → hệ thống snapshot toàn bộ bid data → tạo BidVersion → bid status → "approved" → read-only.
7. **PM xuất output**: PM chọn ngôn ngữ output → click "Generate Markdown" → hệ thống generate full Markdown bid package → PM copy hoặc download file `.md`.

## 7. Luồng thay thế & Exception

| Trường hợp | Xử lý |
|-----------|-------|
| File upload sai định dạng (không phải PDF/DOCX/XLSX) | Từ chối upload, báo lỗi rõ ràng |
| File bị corrupt, không extract được text | File status → "failed", hiển thị errorMessage, PM có thể retry |
| AI call timeout hoặc lỗi | Báo lỗi rõ, cho PM retry toàn bộ pipeline hoặc từng step |
| AI pipeline đang chạy, PM refresh trang | Hiển thị trạng thái pipeline, không chạy trùng lặp |
| Effort Distribution tổng ≠ 100% khi Admin save | Từ chối save, highlight dòng cần sửa |
| PM xóa line item có confidence cao | Confirm dialog, recalculate summary |
| PM approve khi còn item reviewFlag = true | Cảnh báo, nhưng vẫn cho phép approve |
| PM cố sửa bid đã approved | UI disable edit, hiển thị "Bid đã approved, không thể sửa" |
| AI output không parse được JSON | Retry với prompt sửa lỗi format; sau 2 lần fail → báo lỗi cho PM |
| Không có AI provider config trong `.env` | Báo lỗi rõ khi PM trigger AI, hướng dẫn cấu hình |

## 8. Acceptance Criteria

### AC-001: Role Selector
- **Given** user vào landing page `/`, **When** user chọn "Admin" hoặc "PM", **Then** user được redirect đến layout tương ứng và role hiển thị rõ ràng.
- Không cần email/password.

### AC-002: Admin quản lý Complexity Levels
- **Given** Admin ở `/admin/parameters`, **When** thêm/sửa/xóa complexity level, **Then** dữ liệu persist sau refresh.
- Validate WBS Point > 0.

### AC-003: Admin quản lý Effort Distribution
- **Given** Admin sửa Effort Distribution, **When** tổng % ≠ 100%, **Then** hệ thống từ chối save và báo lỗi.

### AC-004: Admin quản lý Onsite/Offshore Distribution
- **Given** Admin sửa Onsite/Offshore Distribution, **When** tổng BrSE/SE + Offshore ≠ 100%, **Then** hệ thống từ chối save và báo lỗi.

### AC-005: Tạo bid
- **Given** PM ở `/pm/bids`, **When** click "Create New", nhập title + metadata và submit, **Then** bid mới xuất hiện trong bid list với status "draft".

### AC-006: Upload documents
- **Given** PM trong bid workspace, **When** chọn nhiều file PDF/DOCX/XLSX để upload, **Then** từng file hiển thị trạng thái: uploaded → extracting → summarizing → completed/failed. File lỗi không ảnh hưởng file khác. PM có thể retry file lỗi.

### AC-007: AI draft Scope
- **Given** PM đã upload tài liệu và trigger AI pipeline, **When** pipeline hoàn thành, **Then** Scope & Assumption được tạo với overview, functionScope (danh sách bullet), scope of work items (bảng index + item + description), outOfScope, preconditionsAndAssumptions. PM có thể edit tất cả.

### AC-008: AI draft Estimation_Detail
- **Given** PM trigger AI pipeline, **When** hoàn thành, **Then** danh sách line item được tạo với function, sub-function, complexityLevel (kèm rationale), WBS Point (auto-mapped từ parameter), Adjusted WBS Point (tính BR-003), effort per process (tính BR-004), Total MD, confidence score.

### AC-009: Auto-calculation trên edit
- **Given** PM thay đổi complexity level của một line item, **When** save, **Then** WBS Point, Adjusted WBS Point, effort per process, Total MD, và Estimation Summary tự động cập nhật.

### AC-010: AI missing info → review flag
- **Given** AI không đủ thông tin để xác định complexity của một function, **When** tạo line item, **Then** reviewFlag = true, confidenceScore < 50, reviewReason ghi rõ lý do. Item được highlight trong UI.

### AC-011: PM edit Estimation_Detail
- **Given** PM xem Estimate grid, **When** chỉnh bất kỳ field editable nào (function, sub-function, complexity, specificAdjustedRate, RC, notes), thêm dòng mới, hoặc xóa dòng, **Then** tất cả derived fields recalculate, summary cập nhật.

### AC-012: Estimation Summary
- **Given** Estimation_Detail có line items, **When** PM xem tab Summary, **Then** bảng hiển thị tổng effort theo process, split Offshore/BrSE-SE theo onsite-offshore parameter, tổng Offshore và BrSE-SE.

### AC-013: Approve bid
- **Given** PM review xong bid, **When** click "Approve", **Then** hệ thống snapshot toàn bộ bid data (Scope, Estimation_Detail, Summary, parameters) → tạo BidVersion với versionNumber mới → bid status → "approved" → toàn bộ bid read-only.

### AC-014: Version history
- **Given** bid đã có ít nhất 1 version approved, **When** PM xem tab Versions, **Then** danh sách version hiển thị với version number, approved date, output language. PM có thể mở version bất kỳ ở chế độ read-only.

### AC-015: Markdown generation
- **Given** bid đã approved, **When** PM chọn output language và click "Generate Markdown", **Then** Markdown được tạo với đầy đủ sections: Cover, Record of Change, Scope & Assumption, Estimation Detail, Estimation Summary, Quotation Summary, Master Schedule, Organization Chart. PM có thể copy hoặc download file `.md`.

### AC-016: Parameter snapshot
- **Given** AI tạo Estimation_Detail draft, **When** save, **Then** parametersSnapshotJson chứa đầy đủ complexity levels, AR, effort distribution, onsite-offshore distribution đã dùng.

### AC-017: Docker
- **Given** developer clone repo và có Docker, **When** chạy `docker compose up`, **Then** app hoạt động tại `http://localhost:3000`, SQLite hoạt động, env vars được truyền vào container.

## 9. Non-functional Requirements

| NFR-ID | Loại | Tiêu chí | Độ ưu tiên |
|--------|------|----------|------------|
| NFR-001 | Performance | Grid editor xử lý được ≥30 line items không lag | Must Have |
| NFR-002 | Performance | Upload nhiều file (≥5) không treo UI; hiển thị progress từng file | Must Have |
| NFR-003 | Security | API key không được commit; file upload trong thư mục controlled (`data/uploads/`); validate file type và size | Must Have |
| NFR-004 | Security | README cảnh báo về việc gửi dữ liệu lên cloud AI | Must Have |
| NFR-005 | Reliability | AI call lỗi → báo lỗi rõ và cho retry; file lỗi không fail toàn bộ batch | Must Have |
| NFR-006 | Reliability | Draft lưu được, refresh trang không mất dữ liệu | Must Have |
| NFR-007 | Usability | Grid estimate editor dễ chỉnh (inline edit); navigation giữa các tab rõ ràng | Should Have |
| NFR-008 | Usability | Flag cần review (reviewFlag = true) dễ thấy (màu sắc/biểu tượng); Markdown output dễ copy | Should Have |
| NFR-009 | Compatibility | Hỗ trợ Chrome ≥90, Firefox ≥88; parse được PDF, DOCX, XLSX | Must Have |
| NFR-010 | Maintainability | AI provider có adapter pattern, config qua env var, có thể đổi provider không cần code | Should Have |

## 10. User Stories

### Tổng quan

| ID | Epic | Tên | Priority | Estimate | Dependencies |
|----|------|-----|----------|----------|-------------|
| US-001 | Admin Baseline Setup | Admin quản lý Complexity Levels | P1 | 2h | — |
| US-002 | Admin Baseline Setup | Admin quản lý Effort Distribution | P1 | 1.5h | US-001 |
| US-003 | Admin Baseline Setup | Admin quản lý Onsite/Offshore Distribution | P1 | 1h | US-001 |
| US-004 | Phase 3 Extensions | Admin quản lý Quotation Rates | P2 | 1h | US-001 |
| US-005 | Phase 3 Extensions | Admin import Parameters từ Excel | P2 | 2h | US-001, US-002, US-003 |
| US-006 | PM Bid Creation & Upload | PM tạo Bid mới | P1 | 1.5h | — |
| US-007 | PM Bid Creation & Upload | PM upload Documents | P1 | 3h | US-006 |
| US-008 | AI Draft Generation | AI draft Scope & Assumption | P1 | 3h | US-007 |
| US-009 | AI Draft Generation | AI draft Estimation Detail | P1 | 4h | US-001, US-002, US-008 |
| US-010 | Estimation Review & Calculation | PM chỉnh sửa Estimation Detail | P1 | 4h | US-009 |
| US-011 | Estimation Review & Calculation | PM xem Estimation Summary | P1 | 1h | US-003, US-010 |
| US-012 | Approval, Versioning & Output | PM Approve Bid | P1 | 2h | US-011 |
| US-013 | Approval, Versioning & Output | PM xem Version History | P1 | 1h | US-012 |
| US-014 | Approval, Versioning & Output | PM generate Markdown Output | P1 | 3h | US-012 |
| US-015 | Phase 3 Extensions | PM xuất Estimate ra Excel | P2 | 3h | US-012 |
| US-016 | Platform & Demo Readiness | Docker packaging | P1 | 1h | Foundation code |
| US-017 | Platform & Demo Readiness | Sample data seed | P1 | 1h | US-001, US-006 |

---

### US-001: Admin quản lý Complexity Levels

**Epic**: Admin Baseline Setup | **Priority**: P1 | **Estimate**: 2h | **Dependencies**: —

> **Với tư cách là** Admin,
> **Tôi muốn** thêm/sửa/xóa các cấp độ phức tạp (complexity level) và ánh xạ WBS Point,
> **để** hệ thống có baseline chính xác cho việc tính toán effort tự động.

**Acceptance Criteria**:
- AC-001: **Given** Admin ở `/admin/parameters` → tab Complexity, **When** thêm một complexity mới (name + WBS Point), **Then** hiển thị trong bảng và persist sau refresh.
- AC-002: **Given** Admin chỉnh sửa complexity hiện có, **When** sửa WBS Point, **Then** giá trị mới được lưu và các bid mới dùng mapping mới.
- AC-003: **Given** Admin xóa complexity, **When** confirm xóa, **Then** dòng bị xóa khỏi bảng và DB.
- AC-004: **Given** Admin nhập WBS Point ≤ 0, **When** submit, **Then** hệ thống từ chối và báo lỗi xác thực.

**Business Rules**: BR-002, BR-011

**Định nghĩa Hoàn thành**:
- [ ] CRUD hoạt động qua server actions.
- [ ] Validate WBS Point > 0.
- [ ] UI phản hồi ngay sau thao tác (optimistic update hoặc revalidate).
- [ ] Không ảnh hưởng các bid đã approved.

---

### US-002: Admin quản lý Effort Distribution

**Epic**: Admin Baseline Setup | **Priority**: P1 | **Estimate**: 1.5h | **Dependencies**: US-001

> **Với tư cách là** Admin,
> **Tôi muốn** cấu hình tỉ lệ phần trăm effort cho từng process (Requirement, Design, Coding, Testing, Deployment, UAT, Management),
> **để** hệ thống phân phối effort chính xác khi tính toán estimate.

**Acceptance Criteria**:
- AC-001: **Given** Admin ở tab Effort Distribution, **When** thêm/sửa/xóa process item, **Then** bảng cập nhật tương ứng.
- AC-002: **Given** Admin sửa percentage các process, **When** tổng ≠ 100%, **Then** hệ thống từ chối save, highlight dòng lỗi.
- AC-003: **Given** tổng = 100%, **When** Admin save, **Then** dữ liệu persist và validation pass.

**Business Rules**: BR-004, BR-005

**Định nghĩa Hoàn thành**:
- [ ] CRUD hoạt động.
- [ ] Validation tổng = 100% cứng, hiển thị lỗi trực quan.
- [ ] Các bid hiện tại không bị ảnh hưởng (snapshot parameter khi AI draft).

---

### US-003: Admin quản lý Onsite/Offshore Distribution

**Epic**: Admin Baseline Setup | **Priority**: P1 | **Estimate**: 1h | **Dependencies**: US-001

> **Với tư cách là** Admin,
> **Tôi muốn** cấu hình tỉ lệ split BrSE/SE và Offshore,
> **để** Estimation Summary tự động phân bổ effort chính xác giữa onsite và offshore.

**Acceptance Criteria**:
- AC-001: **Given** Admin ở tab Onsite/Offshore, **When** sửa giá trị BrSE/SE và Offshore, **Then** validation trigger.
- AC-002: **Given** tổng BrSE/SE + Offshore ≠ 100%, **When** Admin save, **Then** hệ thống từ chối và báo lỗi.
- AC-003: **Given** tổng = 100%, **When** Admin save, **Then** giá trị mới được lưu và dùng cho các bid mới.

**Business Rules**: BR-006

**Định nghĩa Hoàn thành**:
- [ ] CRUD 2 dòng (BrSE/SE, Offshore) với validation tổng = 100%.
- [ ] Remarks field editable.

---

### US-004: Admin quản lý Quotation Rates (P2)

**Epic**: Phase 3 Extensions | **Priority**: P2 | **Estimate**: 1h | **Dependencies**: US-001

> **Với tư cách là** Admin,
> **Tôi muốn** quản lý bảng giá (unit price) theo role, level, years of experience và stage,
> **để** báo giá được tính toán chính xác theo rate card công ty.

**Acceptance Criteria**:
- AC-001: **Given** Admin ở tab Quotation Rates, **When** thêm/sửa/xóa headcount rate item (role, level, YoE, amount, currency), **Then** bảng cập nhật.
- AC-002: **Given** Admin ở tab Stage Prices, **When** cấu hình unit price theo stage (Development_Offshore, Development_Onsite), **Then** giá được lưu.

**Business Rules**: — (tham khảo data model Section 5.7)

**Định nghĩa Hoàn thành**:
- [ ] CRUD hoạt động.
- [ ] Data model đã có sẵn, UI chỉ là CRUD form đơn giản.

---

### US-005: Admin import Parameters từ Excel (P2)

**Epic**: Phase 3 Extensions | **Priority**: P2 | **Estimate**: 2h | **Dependencies**: US-001, US-002, US-003

> **Với tư cách là** Admin,
> **Tôi muốn** upload file `Template_Estimation.xlsx` và tự động parse ra parameter baseline,
> **để** không phải nhập tay từng complexity level và distribution.

**Acceptance Criteria**:
- AC-001: **Given** Admin upload Template_Estimation.xlsx, **When** hệ thống parse, **Then** Complexity Levels, Effort Distribution, Onsite/Offshore Distribution được extract tự động.
- AC-002: **Given** kết quả parse hiển thị dưới dạng preview, **When** Admin review và confirm save, **Then** parameters được lưu vào DB.
- AC-003: **Given** file Excel sai format, **When** upload, **Then** báo lỗi rõ "Sheet không đúng format, cần sheet Parameter trong Template_Estimation.xlsx".

**Business Rules**: BR-001, BR-012

**Định nghĩa Hoàn thành**:
- [ ] Parse được sheet "Parameter" từ Template_Estimation.xlsx.
- [ ] Preview trước khi save.
- [ ] Không ghi đè tự động — Admin phải confirm.

---

### US-006: PM tạo Bid mới

**Epic**: PM Bid Creation & Upload | **Priority**: P1 | **Estimate**: 1.5h | **Dependencies**: —

> **Với tư cách là** Project Manager,
> **Tôi muốn** tạo một bid mới với title và metadata (document code, version, PIC, reviewer, effective date),
> **để** bắt đầu quy trình estimate cho dự án.

**Acceptance Criteria**:
- AC-001: **Given** PM ở `/pm/bids`, **When** click "Create New", nhập title và metadata, **Then** bid được tạo với status "draft" và xuất hiện trong bid list.
- AC-002: **Given** PM bỏ trống title, **When** submit, **Then** hệ thống từ chối và hiển thị validation error.
- AC-003: **Given** bid đã tạo, **When** PM click vào bid trong list, **Then** navigate đến `/pm/bids/[id]` workspace.

**Business Rules**: — (bid lifecycle)

**Định nghĩa Hoàn thành**:
- [ ] Bid creation form với server action.
- [ ] Validation title required.
- [ ] Bid xuất hiện trong list ngay sau tạo.
- [ ] Các metadata fields optional.

---

### US-007: PM upload Documents

**Epic**: PM Bid Creation & Upload | **Priority**: P1 | **Estimate**: 3h | **Dependencies**: US-006

> **Với tư cách là** Project Manager,
> **Tôi muốn** upload nhiều file PDF/DOCX/XLSX vào bid và xem trạng thái extract text từng file,
> **để** AI có đủ ngữ cảnh để phân tích và tạo estimate.

**Acceptance Criteria**:
- AC-001: **Given** PM ở bid workspace → tab Documents, **When** chọn nhiều file (PDF, DOCX, XLSX), **Then** tất cả file được upload và hiển thị trong danh sách với trạng thái "uploaded".
- AC-002: **Given** file được upload, **When** hệ thống extract text, **Then** trạng thái chuyển: uploaded → extracting → summarizing → completed.
- AC-003: **Given** file extract thất bại (corrupt, sai format thực tế), **When** lỗi xảy ra, **Then** status → "failed", hiển thị errorMessage, PM có nút retry.
- AC-004: **Given** PM upload file không đúng định dạng, **When** chọn file, **Then** UI từ chối trước khi upload.
- AC-005: **Given** 1 file lỗi trong batch, **When** batch xử lý, **Then** các file khác vẫn tiếp tục, không fail toàn bộ.

**Business Rules**: NFR-005

**Định nghĩa Hoàn thành**:
- [ ] Drag & drop hoặc file picker hỗ trợ nhiều file.
- [ ] Progress/status per file hiển thị real-time.
- [ ] File lưu trong `data/uploads/[bidId]/`, DB ghi record.
- [ ] Text extraction cho PDF (pdf-parse), DOCX (mammoth), XLSX (xlsx).

---

### US-008: AI draft Scope & Assumption

**Epic**: AI Draft Generation | **Priority**: P1 | **Estimate**: 3h | **Dependencies**: US-007

> **Với tư cách là** Project Manager,
> **Tôi muốn** AI tự động phân tích tài liệu đã upload và tạo draft Scope & Assumption (overview, function scope, scope of work, out-of-scope, preconditions),
> **để** tiết kiệm thời gian viết scope thủ công.

**Acceptance Criteria**:
- AC-001: **Given** ít nhất 1 file đã extract text, **When** PM trigger "Process with AI", **Then** AI summarize từng file, merge summaries, rồi generate Scope & Assumption.
- AC-002: **Given** AI hoàn thành, **When** PM mở tab Scope, **Then** hiển thị: overview (2-3 paragraphs), functionScope (bullet list), scopeOfWorkItems (bảng index + item + description), outOfScope (text), preconditionsAndAssumptions (text).
- AC-003: **Given** AI output, **When** PM edit bất kỳ field nào và save, **Then** thay đổi persist.
- AC-004: **Given** AI không thể xác định một mục, **When** generate, **Then** AI flag item đó là không chắc chắn (confidence thấp).

**Business Rules**: BR-007, BR-013

**Định nghĩa Hoàn thành**:
- [ ] AI pipeline: summarize per file → merge → draft scope (Prompt: Scope & Assumption Prompt trong prompt-design.md).
- [ ] Output parse được JSON, map vào DB schema.
- [ ] Scope editor UI cho phép PM chỉnh tất cả các section.

---

### US-009: AI draft Estimation Detail

**Epic**: AI Draft Generation | **Priority**: P1 | **Estimate**: 4h | **Dependencies**: US-001, US-002, US-008

> **Với tư cách là** Project Manager,
> **Tôi muốn** AI tạo danh sách function/sub-function với gợi ý complexity và hệ thống tự tính toán effort,
> **để** có bản estimate sơ bộ nhanh chóng từ tài liệu đầu vào.

**Acceptance Criteria**:
- AC-001: **Given** scope đã có, **When** AI generate Estimation_Detail, **Then** danh sách line item được tạo với: function, sub-function, RC gợi ý, complexityLevel (kèm rationale), confidenceScore.
- AC-002: **Given** line items được tạo, **When** save, **Then** WBS Point auto-map từ complexity level (theo parameter baseline ac-003: lưu snapshot parameter).
- AC-003: **Given** WBS Point đã map, **When** tính toán, **Then** Adjusted WBS Point = WBS Point × AR × Specific Adjusted Rate (BR-003), effort per process = Adjusted WBS × distribution % (BR-004), Total MD = sum efforts.
- AC-004: **Given** AI thiếu thông tin cho một function, **When** tạo line item, **Then** reviewFlag = true, confidenceScore < 50, reviewReason mô tả lý do (BR-007).

**Business Rules**: BR-001, BR-002, BR-003, BR-004, BR-007, BR-010, BR-011, BR-013

**Định nghĩa Hoàn thành**:
- [ ] AI pipeline: Estimation Detail Prompt (prompt-design.md) → parse JSON → save line items.
- [ ] Auto-calculate tất cả derived fields (calculator.ts).
- [ ] Parameter snapshot (parametersSnapshotJson) lưu kèm estimation detail.
- [ ] Confidence score và review flag hiển thị trong grid.

---

### US-010: PM chỉnh sửa Estimation Detail

**Epic**: Estimation Review & Calculation | **Priority**: P1 | **Estimate**: 4h | **Dependencies**: US-009

> **Với tư cách là** Project Manager,
> **Tôi muốn** chỉnh sửa trực tiếp từng dòng trong bảng Estimation_Detail (function, sub-function, complexity, rate, notes),
> **để** tinh chỉnh kết quả AI cho khớp với thực tế dự án.

**Acceptance Criteria**:
- AC-001: **Given** PM mở tab Estimate Detail, **When** xem grid, **Then** hiển thị bảng với đầy đủ cột: index, function, sub-function, RC, note1, complexity (dropdown), WBS Point (derived), Adjusted WBS Point (derived), Specific Adjusted Rate (editable), note2, effort per process (derived), Total MD (derived), confidence/review flag.
- AC-002: **Given** PM thay đổi complexity level, **When** save, **Then** WBS Point → Adjusted WBS → effort per process → Total MD tự động recalculate và update.
- AC-003: **Given** PM thay đổi specificAdjustedRate, **When** save, **Then** Adjusted WBS Point và các cột derived recalculate.
- AC-004: **Given** PM thêm dòng mới (click "Add Row"), **When** nhập function + sub-function + complexity, **Then** dòng mới được thêm với derived fields tính tự động.
- AC-005: **Given** PM xóa dòng, **When** confirm, **Then** dòng bị xóa và summary recalculate.
- AC-006: **Given** PM thay đổi bất kỳ field nào và refresh trang, **When** load lại, **Then** dữ liệu đã lưu không bị mất.

**Business Rules**: BR-003, BR-011

**Định nghĩa Hoàn thành**:
- [ ] Editable grid component (inline edit hoặc cell click-to-edit).
- [ ] Complexity dropdown với 5 levels.
- [ ] Derived fields auto-update, không cho phép nhập tay.
- [ ] Add/delete rows với confirm cho delete.
- [ ] Server action lưu từng thay đổi (auto-save hoặc explicit save).

---

### US-011: PM xem Estimation Summary

**Epic**: Estimation Review & Calculation | **Priority**: P1 | **Estimate**: 1h | **Dependencies**: US-003, US-010

> **Với tư cách là** Project Manager,
> **Tôi muốn** xem bảng tổng hợp estimate theo process, split Offshore và BrSE-SE,
> **để** có cái nhìn tổng quan về effort trước khi approve.

**Acceptance Criteria**:
- AC-001: **Given** Estimation_Detail có line items, **When** PM mở tab Summary, **Then** bảng hiển thị: mỗi process một dòng (Requirement, Design, Coding, Testing, Deployment, UAT, Management), cột effort Offshore (MM), cột effort BrSE-SE (MM), cột note.
- AC-002: **Given** parameter onsite-offshore = 85/15, **When** tính summary, **Then** Offshore = tổng effort × 85%, BrSE-SE = tổng effort × 15%.
- AC-003: **Given** tổng hàng, **When** hiển thị, **Then** footer row hiển thị subtotal Offshore và subtotal BrSE-SE.

**Business Rules**: BR-006

**Định nghĩa Hoàn thành**:
- [ ] Summary table read-only, auto-generated từ Estimation_Detail + onsite-offshore parameter.
- [ ] Footer tổng Offshore và BrSE-SE rõ ràng.
- [ ] Note cột có thể pre-fill hoặc để trống.

---

### US-012: PM Approve Bid

**Epic**: Approval, Versioning & Output | **Priority**: P1 | **Estimate**: 2h | **Dependencies**: US-011

> **Với tư cách là** Project Manager,
> **Tôi muốn** approve toàn bộ bid để khóa estimate và tạo version snapshot,
> **để** estimate được chính thức hóa và không bị thay đổi ngoài ý muốn.

**Acceptance Criteria**:
- AC-001: **Given** PM review xong tất cả các tab của bid, **When** click "Approve", **Then** hệ thống snapshot toàn bộ dữ liệu bid (Bid metadata, ScopeAssumption + items, EstimationLineItems, parametersSnapshotJson, EstimationSummary) thành BidVersion với versionNumber = 1 (hoặc tăng dần).
- AC-002: **Given** bid đã approve, **When** trạng thái chuyển sang "approved", **Then** tất cả các trường edit bị disable, UI hiển thị "Bid đã approved".
- AC-003: **Given** bid có item reviewFlag = true, **When** PM click Approve, **Then** hệ thống hiển thị cảnh báo "Còn N item cần review", nhưng vẫn cho phép approve.

**Business Rules**: BR-008, BR-009

**Định nghĩa Hoàn thành**:
- [ ] Server action approve: snapshot → tạo BidVersion → update bid status → trả về version.
- [ ] UI disable edit mode sau approve.
- [ ] Rollback không cần trong MVP (không unapprove).

---

### US-013: PM xem Version History

**Epic**: Approval, Versioning & Output | **Priority**: P1 | **Estimate**: 1h | **Dependencies**: US-012

> **Với tư cách là** Project Manager,
> **Tôi muốn** xem danh sách các version đã approve và mở lại version cũ ở chế độ read-only,
> **để** so sánh hoặc tham khảo estimate các lần trước.

**Acceptance Criteria**:
- AC-001: **Given** bid có ít nhất 1 version, **When** PM mở tab Versions, **Then** danh sách hiển thị: version number, approved date, output language.
- AC-002: **Given** PM chọn một version, **When** click "View", **Then** mở giao diện read-only hiển thị toàn bộ dữ liệu snapshot của version đó.

**Business Rules**: BR-009

**Định nghĩa Hoàn thành**:
- [ ] Version list UI.
- [ ] Version viewer: parse BidVersion.snapshotJson → render read-only.

---

### US-014: PM generate Markdown Output

**Epic**: Approval, Versioning & Output | **Priority**: P1 | **Estimate**: 3h | **Dependencies**: US-012

> **Với tư cách là** Project Manager,
> **Tôi muốn** generate file Markdown bid package đầy đủ từ approved version với lựa chọn ngôn ngữ output,
> **để** gửi bộ hồ sơ estimate cho stakeholder hoặc khách hàng.

**Acceptance Criteria**:
- AC-001: **Given** bid đã approved, **When** PM chọn ngôn ngữ output (VI/EN/JP) và click "Generate Markdown", **Then** Markdown được tạo với đầy đủ sections: Cover (metadata), Record of Change (version history), Scope & Assumption (overview + scope + out-of-scope + assumptions), Estimation Detail (bảng line items), Estimation Summary (bảng Offshore/BrSE-SE), Quotation Summary, Master Schedule, Organization Chart.
- AC-002: **Given** Markdown đã generate, **When** PM xem preview hoặc click "Copy"/"Download .md", **Then** nội dung khớp với snapshot approved.
- AC-003: **Given** Markdown đã generate, **When** save, **Then** markdownOutput được lưu vào BidVersion.

**Business Rules**: — (FR-012, Section 8 AC-015)

**Định nghĩa Hoàn thành**:
- [ ] Markdown template engine (markdown/generator.ts) render từ BidVersion.snapshotJson.
- [ ] Language selector truyền vào template để AI/format điều chỉnh.
- [ ] Copy to clipboard + download file `.md`.
- [ ] Cover page, Record of Change, ước lượng sections đầy đủ.

---

### US-015: PM xuất Estimate ra Excel (P2)

**Epic**: Phase 3 Extensions | **Priority**: P2 | **Estimate**: 3h | **Dependencies**: US-012

> **Với tư cách là** Project Manager,
> **Tôi muốn** xuất estimate ra file Excel theo đúng format Template_Estimation.xlsx của công ty,
> **để** nộp hồ sơ estimate cho khách hàng theo chuẩn VTI.

**Acceptance Criteria**:
- AC-001: **Given** bid đã approved, **When** PM click "Export Excel", **Then** file `.xlsx` được tạo với các sheet khớp Template_Estimation.xlsx.
- AC-002: **Given** file Excel được tạo, **When** PM mở bằng Excel, **Then** các cột derived (WBS Point, Adjusted WBS, effort), summary, và split onsite/offshore khớp với dữ liệu approved.

**Business Rules**: BR-001, BR-012

**Định nghĩa Hoàn thành**:
- [ ] Excel writer dùng thư viện xlsx.
- [ ] Mapping Estimation_Detail → sheet "Estimation_Detail", EstimationSummary → sheet "Estimation".
- [ ] Data model đã thiết kế tương thích, không cần migrate DB.

---

### US-016: Docker packaging

**Epic**: Platform & Demo Readiness | **Priority**: P1 | **Estimate**: 1h | **Dependencies**: Foundation code

> **Với tư cách là** Developer/PM,
> **Tôi muốn** chạy toàn bộ platform bằng một lệnh `docker compose up`,
> **để** dễ dàng demo và không phải cài đặt thủ công Node.js, SQLite, dependencies.

**Acceptance Criteria**:
- AC-001: **Given** developer clone repo và có Docker, **When** chạy `docker compose up`, **Then** app load tại `http://localhost:3000`.
- AC-002: **Given** SQLite data file, **When** container restart, **Then** dữ liệu persist qua volume mount.
- AC-003: **Given** file `.env` hoặc env vars, **When** container chạy, **Then** AI_PROVIDER, API key được đọc từ environment.

**Business Rules**: NFR-009

**Định nghĩa Hoàn thành**:
- [ ] Dockerfile multi-stage build (pnpm install → build → run).
- [ ] docker-compose.yml với volume mount `./data/`.
- [ ] `.env.example` đi kèm, README hướng dẫn.

---

### US-017: Sample data seed

**Epic**: Platform & Demo Readiness | **Priority**: P1 | **Estimate**: 1h | **Dependencies**: US-001, US-006

> **Với tư cách là** PM/Developer,
> **Tôi muốn** có sẵn sample RFP và sample parameters trong repo,
> **để** demo end-to-end ngay sau khi chạy Docker mà không cần cấu hình thủ công.

**Acceptance Criteria**:
- AC-001: **Given** app chạy lần đầu, **When** DB empty, **Then** hệ thống tự seed baseline parameters (complexity levels, effort distribution, onsite-offshore).
- AC-002: **Given** PM muốn demo, **When** tạo bid và upload sample RFP từ thư mục `seed/`, **Then** AI pipeline chạy và tạo estimate hoàn chỉnh.
- AC-003: **Given** README, **When** developer đọc, **Then** có hướng dẫn từng bước từ `docker compose up` đến khi generate Markdown output.

**Business Rules**: — (FR-014)

**Định nghĩa Hoàn thành**:
- [ ] File `seed/sample-rfp.md` (hoặc PDF) mô tả dự án mẫu.
- [ ] File `seed/sample-parameters.json` ánh xạ với data model.
- [ ] Seed script (Drizzle seed) chạy tự động khi DB empty.
- [ ] README có section "Demo Walkthrough" chi tiết.

---

### Đề xuất thứ tự implement

| Thứ tự | US | Lý do |
|--------|----|-------|
| 1 | US-016 | Cần môi trường chạy trước khi code feature |
| 2 | US-001 | Parameter baseline là nền cho mọi estimation |
| 3 | US-002 | Effort distribution cần cho tính toán effort |
| 4 | US-003 | Onsite/Offshore cần cho split summary |
| 5 | US-006 | PM cần tạo bid trước khi làm gì khác |
| 6 | US-007 | Upload documents cung cấp input cho AI |
| 7 | US-008 | AI scope cần document đã extract |
| 8 | US-009 | AI estimation detail cần scope + parameters |
| 9 | US-010 | PM edit grid cần có AI draft trước |
| 10 | US-011 | Summary cần detail + onsite-offshore |
| 11 | US-012 | Approve cần estimate hoàn chỉnh |
| 12 | US-013 | Version history cần có version từ approve |
| 13 | US-014 | Markdown output cần approved version |
| 14 | US-017 | Sample data để demo end-to-end |
| 15-17 | US-004, US-005, US-015 | Phase 3 — defer sau MVP core |

## 11. Câu hỏi mở (Open Questions)

| ID | Câu hỏi | Người trả lời | Deadline | Status |
|----|---------|---------------|----------|--------|
| Q-001 | AI provider cuối cùng là OpenAI hay Claude? | Tech Lead | Trước Sprint 4 | Open |
| Q-002 | Ngôn ngữ output mặc định là gì? (Đề xuất: Tiếng Việt + English) | PM/Stakeholder | Trước Sprint 8 | Open |
| Q-003 | Đơn vị tiền tệ chính cho quotation? | Admin | Trước Phase 3 | Open |
| Q-004 | MVP có cần giữ nguyên tên process tiếng Anh không? (Đề xuất: giữ theo template) | Bridge Engineer | Trước Sprint 2 | Open |
| Q-005 | Có cần mapping thật với Template_Estimation.xlsx cho import ngay từ MVP không? | PM | Trước Sprint 2 | Open |
| Q-006 | Công thức productivity (codingProductivity) từ Excel có ảnh hưởng đến effort calculation không? | Admin + Excel SME | Trước Sprint 5 | Open |

## 12. Harness Delta

- [x] Không có friction phát hiện trong task này
- [ ] [Mô tả friction nếu có → thêm vào `docs/improvement-backlog.md`]

## 13. Q&A History

### Round 1 — 2026-06-07 14:00 JST

**Q1**: Trước khi soạn spec, business rule nào cần làm rõ nhất?
**Options**: A: Đã rõ / B: Approval/versioning / C: Estimation formula / D: AI review rules
**Suggested**: A
**Answer**: C — Estimation formula
**Impact**: BR-001, BR-002, BR-003, BR-004, BR-011 được thêm/xác nhận; Section 5 (Business Rules) ưu tiên công thức từ Template_Estimation.xlsx

**Q2**: Edge case hoặc exception nào cần ưu tiên đưa vào spec?
**Options**: A: Không có / B: Upload/parsing fail / C: Invalid parameters / D: Incomplete RFP
**Suggested**: —
**Answer**: A — Không có (dùng edge cases hiện có trong tài liệu)
**Impact**: Section 7 (Luồng thay thế & Exception) giữ nguyên các case đã có từ PRD v2

**Q3**: Có tích hợp với hệ thống khác không?
**Options**: A: Không / B: AI provider only / C: Excel import/export / D: Khác
**Suggested**: —
**Answer**: C — Excel import/export
**Impact**: BR-012 thêm vào spec; FR-002, FR-012 AC bổ sung reference đến Excel compatibility

**Q4**: Công thức estimation MVP nên dùng quy tắc nào làm nguồn đúng?
**Options**: A: Theo template Excel / B: Theo PRD hiện tại / C: Kết hợp
**Suggested**: —
**Answer**: A — Template_Estimation.xlsx là source of truth
**Impact**: BR-001 củng cố; Section 2b (Ràng buộc) thêm ràng buộc kinh doanh về source of truth; frontmatter thêm source-of-truth field

**Q5**: Excel import/export trong MVP cần ở mức nào?
**Options**: A: Import parameters / B: Export estimate Excel / C: Import và export / D: Mapping later
**Suggested**: —
**Answer**: B — Export estimate ra Excel theo template công ty
**Impact**: BR-012 làm rõ scope là export; US-015 thêm vào skeleton; scope xác nhận export trong Phase 3, import parameters trong Phase 3, data model đã tương thích

**Q6**: Khi AI thiếu thông tin để estimate một function thì hệ thống xử lý thế nào?
**Options**: A: Flag review / B: Không tạo dòng / C: PM quyết định
**Suggested**: —
**Answer**: A — Tạo dòng estimate nhưng reviewFlag = true, confidence thấp, ghi lý do
**Impact**: BR-007, BR-013 thêm vào spec; AC-010 mới; Section 7 bổ sung exception về approve khi còn flag

---

## Phụ lục A: Template Alignment Matrix

Template công ty gồm 10 sheet. Platform MVP phải tương thích từng sheet như sau:

| # | Template Sheet | Mục đích | Platform Feature | MVP Priority |
|---:|---|---|---|---|
| 1 | Cover | Metadata tài liệu | Bid metadata editor | P1 |
| 2 | Record of Change | Lịch sử version | Bid versioning (BR-008, BR-009) | P1 |
| 3 | Quotation_stage | Báo giá theo stage | Quotation summary auto-generated | P2 |
| 4 | Quotation_HC | Rate card theo role/level | Admin rate/quotation management | P2 |
| 5 | Scope・Assumption | Scope of work, assumptions | AI draft + PM edit | P1 |
| 6 | Estimation | Summary estimate theo process | Auto-summary từ Estimation_Detail | P1 |
| 7 | Estimation_Detail | Core: function, complexity, WBS, effort | Core estimate editor | P1 |
| 8 | Parameter | Baseline: complexity↔WBS, distribution | Admin parameter management | P1 |
| 9 | Master Schedule | Schedule + milestones | AI draft milestone + PM edit | P2 |
| 10 | Organization_chart | Team structure | AI draft + PM edit | P2 |

## Phụ lục B: Core Estimation Methodology

```
Document Analysis
  → Extract Function/Sub-function
  → Assign Complexity Level (Very Simple → Very Complex)
  → Map Complexity → WBS Point (BR-002)
  → Apply Adjusted Rate (AR) → Adjusted WBS Point (BR-003)
  → Optionally apply Specific Adjusted Rate (BR-003)
  → Distribute effort across Process (Requirement, Design, Coding, Testing, Deployment, UAT, Management) (BR-004)
  → Sum per-function effort → Total MD (BR-004)
  → Sum across functions → Estimation Summary
  → Split Onsite/Offshore theo tỉ lệ (BR-006)
  → Calculate cost from unit price (P2/Phase 3)
```

### Complexity Level & WBS Point

| # | Complexity Level | WBS Point |
|---:|---|---|
| 1 | Very Simple | 1 |
| 2 | Simple | 2 |
| 3 | Normal | 3 |
| 4 | Complex | 5 |
| 5 | Very Complex | 8 |

### Effort Distribution by Process (default)

| # | Process | % |
|---:|---|---|
| 1 | Requirement | 10% |
| 2 | Design | 20% |
| 3 | Coding | 30% |
| 4 | Testing | 20% |
| 5 | Deployment | 5% |
| 6 | UAT Support & Golive Support | 5% |
| 7 | Management & Communication | 10% |

### Onsite/Offshore Distribution (default)

| # | Site | Value | Remarks |
|---:|---:|---|---|
| 1 | BrSE/SE | 15% | Support Offshore when development |
| 2 | Offshore | 85% | Development, test, deployment, UAT, management |

## Phụ lục C: MVP Success Criteria

MVP is successful when a user can:

1. Run platform via Docker (`docker compose up`).
2. Admin configure: complexity levels, effort distribution, onsite-offshore distribution.
3. PM create new bid with metadata.
4. PM upload PDF/DOCX/Excel.
5. AI draft scope (overview, work items, out-of-scope, assumptions).
6. AI draft Estimation_Detail with function/sub-function, complexity, auto-calculated effort.
7. PM edit line items; derived fields auto-recalculate.
8. PM view Estimation Summary với split Offshore/BrSE-SE.
9. PM review items có confidence thấp.
10. PM approve bid (version snapshot saved, bid locked).
11. PM view version history và mở version read-only.
12. PM generate Markdown bid package với đầy đủ sections.
13. PM evaluate estimate as useful enough for internal workflow.
