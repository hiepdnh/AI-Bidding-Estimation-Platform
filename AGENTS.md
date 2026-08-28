# AGENTS.md

Compact guidance for OpenCode sessions in this repository.

## Repo shape

- This checkout is the Agentic Development Lifecycle framework assets, not an application: no root `package.json`, README, CI workflow, or test runner is present here.
- The verified source tree here is `.opencode/skills/` (32 Markdown files), `templates/`, and `docs/`; do not assume referenced `.claude/`, `.cursor/`, `bin/`, `packages/`, or `tests/` paths exist unless you see them in this checkout.
- `.opencode/skills/<role-name>/SKILL.md` — one file per skill. When adding a skill, create a folder named `<role-name>` (lowercase hyphen-separated) with a single `SKILL.md`. Frontmatter `name:` must match the folder name.
- `templates/` is the shared skeleton library; skills should reference templates rather than duplicating long artifact formats inline.

## OpenCode skill conventions

- OpenCode skill files use header `# /role:command`, `task(subagent_type: "explorer"|"oracle"|...)` for subagents, and `question(...)` for gates.
- Multi-choice gates must use the `question` tool, not plain numbered Markdown options.
- Every workflow skill should include at least one human gate and stop at its documented handoff; do not auto-chain the whole SDLC unless the user explicitly asks.
- Pass minimal context to subagents and summarize their output before passing it onward.

## Development workflow rules encoded by the framework

- Classify risk before dev work using `docs/risk-classifier.md`; include the classification block at the top of `analysis.md` and the first `/dev:implement` gate when applicable.
- Risk lanes: Tiny = direct patch/self-test; Normal = full flow; High-risk = stop for senior/tech-lead confirmation before implementation.
- Required normal dev order from `docs/workflows/role-guide.md`: `/dev:analyze` → review `analysis.md` → `/dev:implement` → report test results → `/dev:review` → `/dev:pr`.
- Hard high-risk triggers include auth/authz changes, data-loss model changes, payment integrations, crypto changes, new PII/health data storage, and removing/bypassing validation or safety checks.
- Record repeated friction or missing framework guidance in `docs/improvement-backlog.md`; installer docs treat this file as user-mutable and never-overwrite.

## Install behavior to preserve

- `.opencode/skills/install/SKILL.md` is the executable source for manual OpenCode install behavior in this checkout.
- The install skill copies skills, agents, templates, workflow docs, selected docs, analysis docs, empty doc dirs, and `CLAUDE.md` into a target project, but skips existing files.
- Never overwrite an existing target file during the OpenCode install flow; especially never overwrite `docs/improvement-backlog.md`.
- The install skill says not to use shell for manual copy steps; use Glob/Read/Write-style operations and report `[OK]`/`[SKIP]`.

## Documentation/artifact layout

- Task docs are ephemeral under `docs/tasks/[TASK-ID]/`: `requirements.md`, `analysis.md`, `test-plan.md`, `verification.md`, `audit.md`.
- Baseline/living docs are under `docs/screens/`, `docs/api/`, and `docs/decisions/`.
- Audit entries should include user input verbatim, JST ISO timestamp, skill name/stage, decision, and artifact reference.
- Store repo-living artifacts as Markdown. Use HTML companions only for one-shot interactive review/delivery artifacts such as `/dev:analyze`, `/qa:testplan`, `/qa:regression`, `/pm:status`, and `/be:bridge`.

## Verification reality

- There are no executable validation scripts in this checkout. If docs mention `npm run ...`, `bash tests/...`, or GitHub Actions, verify those files exist before relying on them.
- For edits in this repo, the practical verification is file-level review plus consistency checks across the affected skill variants/templates/docs.
