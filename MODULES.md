# 模块与接口清单（MODULES）

版本：0.2.0（2026-10-22 合并）｜权威声明见 `BOUNDARY.md`

## 1. 模块分层

| 层 | 目录/文件 | 职责 | 对外接口 |
|---|---|---|---|
| **core（核心人格/记忆/能力）** | `src/*.mjs`（66 个） | 对话、人格、情绪、记忆、学习、研究、社交阅读、语音、提醒、自主、技能/工具注册 | 无直接对外接口，由 `src/server.mjs` / `website-host.mjs` 暴露 |
| **entry（服务入口）** | `src/server.mjs`、`start.ps1`、`stop.ps1`、`启动*.cmd` | 独立运行：HTTP API + SSE + 后台调度，默认 17839 | HTTP `17839`（`MIKU_PORT`） |
| **adapters/website（网站接驳层）** | `website-host.mjs`、`website-jobs.mjs`、`website-workflow.mjs`、`website-langgraph.mjs`、`website-checkpointer.mjs`、`website-work.mjs`、`website-maintenance.mjs`、`stage-catalog.js` | 网站专用：双席位 bridge、LangGraph 工作流、任务账本、维护工具；需要网站 Hub（17861）与 stage 素材 | bridge `17862/17864` + 控制台 `17839/17840`（Bearer token） |
| **tools（外部采集器）** | `tools/crawler`（Crawlee）、`tools/qq-reader`、`tools/wechat-reader` | 网页/QQ/微信采集；运行时目录（napcat、wechat replica/upstream、.venv）**不入库**，见 `.gitignore` | 被 core 调用 |
| **assets** | `public/`（含 `public/stickers/`）、`roles/小煤渣.md`（生成物） | 角色贴纸/立绘/角色卡 | 网站 `public/art/beikuang` 为导出目标，**不是**反向源 |
| **data** | `data/`（占位） | 记忆/聊天数据库（运行时） | 当前实际数据由网站实例持有，见 `data/README.md` |
| **tests** | `test/*.test.mjs`（42 个）、`test-output/`（生成物） | node:test；`npm test` | — |
| **shared（共用纯函数）** | `shared/speech-text.mjs` | 朗读前的文本清洗（从网站 `campus/shared` 纳入，供 `src/tts.mjs` 使用） | 被 core 调用 |
| **docs** | `*.md` 根文档、`docs/history/`、`legacy/` | 架构/历史/遗留 | — |

## 2. 关键接口契约（摘要）

| 接口 | 提供方 | 调用方 | 端点/工具 | 鉴权 | 失败语义 |
|---|---|---|---|---|---|
| 独立 HTTP | `src/server.mjs` | 本机浏览器/脚本 | `http://127.0.0.1:17839`（`/health` 返回 `{app:"miku-local"}`） | 仅回环 | HTTP 状态码；日志到 `data/server*.log` |
| 网站 bridge | `website-host.mjs` | 网站 `campus/hub/companion_bridge.py`（17861） | `17862`（beikuang）/`17864`（codex）；`/health /status /voice /jobs /jobs/:id /tools /cancel` | `Bearer` token（本机 bridge json） | JSON `error` + HTTP 状态；任务 `interrupted` 可恢复 |
| Hub 回调 | 网站 Hub | bridge | `POST /api/hub/companion-bridge`，`op` 列表（reserve/settle/voice/tool/work-* 等） | loopback + JSON + Bearer | 未知 op 返回错误；budget/reserve 限额 |
| MCP 工具 | 工作室 `tools/beikuang-harness`（stdio） | DSH 等 AI 宿主 | `beikuang_status`、`beikuang_identity`、`beikuang_context`、`beikuang_chat` | 无 token（本机子进程） | 工具错误文本；不自动重发不确定的 chat |
| 素材导出 | `export-character.mjs`、`export-stickers.mjs` | 网站 `campus/start.ps1` | 写 `roles/小煤渣.md`、网站 `public/art/beikuang/stickers/` | 本机文件 | 导出失败阻止网站启动 |

## 3. 版本与依赖

- 运行时：Node.js ≥24（`engines.node`），Python 3.10+（可选语音/采集工具）。
- 依赖：根 `package-lock.json` / `pnpm-lock.yaml`；`tools/crawler` 独立 `npm ci --prefix tools/crawler --ignore-scripts`。
- 上游：`UPSTREAM.json`（`Luok1xi/campus-companion`，commit `d5ca8d3`，分支 `claude/nice-cerf-b24x36` + 20 个网站适配改动）。
- 已知未启用：`legacy/src/{lexicon,tutor,uptime}.mjs` 为原项目遗留，当前主链 0 引用。

## 4. 变更规则

- 修改 core/entry/adapters 任一层：更新本表 + `CHANGELOG.md`；破坏性接口变更升 major。
- 新增跨项目能力：先在本项目实现接口（HTTP/MCP），再在调用方接入；**禁止**在调用方内嵌实现。
- 网站 `campus/companion` 冻结；任何修复只在本项目做，再按 P2 迁移切流。
