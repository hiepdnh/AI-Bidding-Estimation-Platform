---
taskId: ISSUE-1
createdAt: 2026-06-07 22:35 JST
updatedAt: 2026-06-07 22:35 JST
selectedOption: B
lang: vi
---

# Analysis: ISSUE-1 — Khởi tạo Next.js Project + Docker Platform

**Task ID**: ISSUE-1  
**Dev**: Peih  
**Ngày tạo**: 2026-06-07  
**Trạng thái**: Confirmed  

---

## Risk Classification

**Input type**: spec-slice  
**Risk checklist**: R-06 ✅ shared config/env/Docker, R-09 ✅ chưa có test coverage/app scaffold  
**Lane**: normal  
**Lý do**: Task bootstrap app + infra config, không chạm auth/payment/data-loss.

---

## Phương án đã chọn

**Tên**: Phương án 2 — Bootstrap + Drizzle Migration Workflow  
**Lý do chọn**: Priority maintainability; cần DB lifecycle rõ ràng ngay từ đầu (migration flow `drizzle-kit` với generate/push/migrate) để dễ mở rộng schema sau này, phù hợp yêu cầu chuẩn Nhật. Vẫn kiểm soát scope vì chỉ scaffold test table ban đầu, không build full domain schema.

---

## Files cần thay đổi

| File | Loại thay đổi | Ghi chú |
|------|---------------|---------|
| `package.json` | Added | Scripts dev/build/start/db:generate/db:migrate/db:push, deps Next/React/Drizzle/shadcn/better-sqlite3 |
| `pnpm-lock.yaml` | Added | Lockfile quản lý dependency |
| `next.config.mjs` | Added | Next.js App Router config (Next 14 không hỗ trợ `next.config.ts`) |
| `tsconfig.json` | Added | TypeScript strict config |
| `app/layout.tsx` | Added | Root layout App Router |
| `app/page.tsx` | Added | Landing page, import và render Button |
| `app/globals.css` | Added | Tailwind directives |
| `tailwind.config.ts` | Added | Content paths, shadcn plugin |
| `postcss.config.mjs` | Added | PostCSS + Tailwind plugin |
| `components.json` | Added | shadcn/ui init config, New York style |
| `lib/utils.ts` | Added | cn() helper cho shadcn |
| `components/ui/button.tsx` | Added | shadcn/ui Button component |
| `drizzle.config.ts` | Added | SQLite config, schema/out paths |
| `lib/db/schema.ts` | Added | Test table `health_check` |
| `lib/db/index.ts` | Added | better-sqlite3 + Drizzle connection |
| `drizzle/` | Added | Migration output từ drizzle-kit generate |
| `.env.example` | Added | `AI_PROVIDER=mock`, `DATABASE_URL=./data/app.db` |
| `Dockerfile` | Added | Multistage: install → build → run, Node 20, pnpm |
| `docker-compose.yml` | Added | Expose 3000, mount `./data`, env_file |
| `.dockerignore` | Added | Exclude node_modules/.next/data/.git |
| `.gitignore` | Added | Exclude node_modules/.next/data/.env runtime artifacts |

**Ước tính**: 6-8 giờ

---

## Các phương án đã cân nhắc và lý do không chọn

### Phương án A: Minimal Bootstrap theo Acceptance Criteria

**Mô tả**: Bootstrap app đúng AC, chỉ 1 test table, không có drizzle-kit migration workflow.  
**Lý do không chọn**: Ưu tiên maintainability, cần DB lifecycle rõ ràng sớm thay vì patch sau.

### Phương án C: Bootstrap + Fuller Domain Schema Skeleton

**Mô tả**: Scaffold toàn bộ schema domain theo data-model.md thay vì chỉ test table.  
**Lý do không chọn**: Scope creep cho ISSUE-1; schema domain cần confirm đầy đủ, nên tách sang issue sau.

---

## Câu hỏi còn mở

- [ ] Cần migrate tự động khi Docker startup hay manual qua script riêng? (tạm thiết kế cho cả hai)
- [ ] Seed data ban đầu có cần không? (tạm không)
- [ ] Drizzle Studio có cần expose trong Docker compose không? (tạm không)

---

## Ghi chú triển khai

- `better-sqlite3` cần native build → Docker base image phải có build-essential/python3.
- Volume `./data` phải tồn tại tại runtime; Docker compose tạo tự động.
- shadcn/ui New York style cần cấu hình `components.json` đúng path alias.
- `AI_PROVIDER` là adapter config, không hardcode provider ở client/server boundaries.

---

<!-- Tạo bởi /dev:analyze. Xem analysis-compare.html để so sánh phương án có thể sort/filter. -->
