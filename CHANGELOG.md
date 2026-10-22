# Changelog

## 0.2.0 — 2026-10-22 — 合并为唯一权威项目

### 合入

- 以**网站内最新 fork 为主体**建立本项目：上游 `Luok1xi/campus-companion` commit `d5ca8d3`（2026-10-07 功能代）+ 网站适配层（`bridgeVersion 29`，LangGraph 工作流、双席位）+ 2026-10-13 维护改动。
- 合入原项目独有内容：
  - `tools/qq-reader/start.ps1`（2026-10-19 版，较网站副本新）
  - `research/core-2026-09-22/`（29 个上游研究快照文件，原项目独有）
  - `legacy/src/{lexicon,tutor,uptime}.mjs`（原项目遗留模块，当前主链未引用）
  - `docs/history/studio-integration-20261010/`（原项目 `AGENTS.md` / `CLAUDE.md` / `STUDIO-INTEGRATION.md`，历史记录，不再有效）
- 网站适配层中 `website-host.mjs` 的素材导入从 `../stage-catalog.js` 改为 `./stage-catalog.js`，并把 `stage-catalog.js` 纳入本项目（使适配层可脱离网站目录解析）。
- `src/tts.mjs` 原依赖网站的 `campus/shared/speech-text.mjs`（`../../shared/`）；现把该文件纳入本项目 `shared/speech-text.mjs`，导入改为 `../shared/speech-text.mjs`，使本项目可独立测试/运行。
- 本项目初始化 git 并提交 v0.2.0（node_modules/data/test-output 按 `.gitignore` 排除）。

### 新增

- `BOUNDARY.md`：唯一权威项目 + 只通过接口调用 + 冻结旧副本 + 数据归属 + 更新/违规处理/迁移计划。
- `AGENTS.md`：AI 协作入口（最高优先级指向 `BOUNDARY.md`）。
- `MODULES.md`：模块分层与接口契约。
- `VERSION`、`STATUS.json`、`data/README.md`、`legacy/README.md`、`docs/INTEGRATION.md`。

### 冻结 / 归档

- `luokixi\campus\companion`：冻结为只读 vendored 快照（`FROZEN_VENDOR.md`）。
- 原项目整包归档：`_archive\companion-original-20261022-183427`（含旧数据，只作回滚/溯源）。
- 本次合并**未**复制运行中的数据：数据仍由网站实例持有（见 `data/README.md`，P2 迁移）。

### 未做 / 待办

- 网站切流（P2）：网站改为调用本服务；停服窗口 + 数据迁移 + 备份 + 验收。
- P3：删除网站 vendored 副本与其余重复副本。
- 本项目尚未初始化 git（建议随后 `git init` + 首次提交 + 打 `v0.2.0` tag）。
- 根 `package.json` 版本已改为 0.2.0；`src/server.mjs` 健康接口自报 0.1.0（运行时版本字段后续统一）。

## 0.2.1 — 2026-10-22 — 边界声明 v2 + MCP 适配器迁入

- `BOUNDARY.md` 升级 v2：补全 5 类接口的鉴权/限额/幂等/失败语义、调用约束、冻结清单（含网站 vendor 快照）、数据归属、升级与违规处理、P2 验收与回滚点、Owner 签署区。
- 迁移 DSH MCP 适配器到本项目 `tools/beikuang-harness`（原居旧工作室快照 `Codex\2026-10-06\ni-x20\...\tools\beikuang-harness`）；验证：doctor PASS、7 项测试通过、live-mcp-check PASS（只读，未发聊天/未写数据）。
- DSH desktop profile `cordis.patch.yml` 的 MCP 启动路径/诊断路径改指本项目。
- `.runtime/` 加入 `.gitignore`（MCP 诊断元数据）。
- 本次为 patch：不改任何运行时接口（17839/17862/17864/bridgeVersion 29 不变）。
## 0.2.2 — 2026-10-22 — GitHub 发布 + 其他 AI 升级入口

- 新增 `UPGRADE.md`：给其他 AI 的标准升级流程（读 BOUNDARY/AGENTS/MODULES/CHANGELOG/STATUS → ff-only 拉取 `consolidated-20261022` → `npm test` 302 基线）。
- 发布到 GitHub：`Luok1xi/campus-companion` 新分支 `consolidated-20261022` + tags `v0.2.0`/`v0.2.1`/`v0.2.2`；`main` 保持上游线不动（合并 main 由 Owner 决定）。
- `BOUNDARY.md` 增加 §3.1 GitHub 发布规则（禁止 force push/覆盖 main）。
- 本次只加管理文档，不改运行代码与接口。