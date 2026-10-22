# 北矿娘项目边界声明（Project Boundary Declaration）

- 生效日期：2026-10-22
- 适用范围：本目录 `C:\Users\user\Documents\ChatGPT\New project\companion`
- 状态：**唯一权威项目（Single Source of Truth）**
- 版本：见 `VERSION` / `CHANGELOG.md`

## 1. 唯一权威项目

自本声明起，北矿娘「小煤渣」的全部**源码、角色卡、技能、提示词、测试、构建脚本和接口定义**只在本项目维护与更新。

任何其他项目（`luokixi` 网站、`codex-opus-studio` 协作工作室、`F:\TeamHub`、`CRAZY-CIRCUIT` 小车、DSH 桌面端等）**不得复制、fork、内嵌或旁路修改**本项目的代码和角色数据；其他项目需要她的能力时，只能调用第 2 节的接口。

## 2. 只通过接口调用（Call, don't copy）

| 接口 | 入口 | 端口/形式 | 用途与鉴权 |
|---|---|---|---|
| 独立 HTTP 服务 | `src/server.mjs`（`start.ps1` 启动） | `http://127.0.0.1:17839`（`MIKU_PORT`） | 控制台、API、SSE；本机回环，默认无外部鉴权 |
| 网站 bridge（beikuang 席） | `website-host.mjs` | bridge `127.0.0.1:17862` + 控制台 `17839` | `/health`、`/status`、`/voice`、`/jobs`、`/jobs/:id`、`/tools`、`/cancel`；`Authorization: Bearer <token>`，token 只在本机 bridge json |
| 网站 bridge（codex 席） | `website-host.mjs --codex` | bridge `17864` + 控制台 `17840` | 同协议，`seat=codex` |
| Hub 反向调用 | 网站 `campus/hub/companion_bridge.py` | `POST http://127.0.0.1:17861/api/hub/companion-bridge` | Hub→companion 的 `op` 协议（reserve/settle/voice/tool 等）；仅 loopback + JSON + Bearer |
| AI/MCP 工具 | 工作室 `tools/beikuang-harness/server.mjs`（stdio） | MCP 工具 `beikuang_status` / `beikuang_identity` / `beikuang_context` / `beikuang_chat` | DSH 等宿主 AI 调用；连接 `127.0.0.1:17839` |
| 命令行 | 暂无（`node src/server.mjs` 可用于本机调试） | — | 后续如有 CLI，在此登记后再对外 |

调用方默认只允许只读（状态/身份/上下文）；写入对话、记忆、任务必须来自用户对原服务的明确意图，且由本服务执行，不允许调用方自行复制数据库。

## 3. 已冻结的旧副本

| 副本 | 处理 |
|---|---|
| `C:\Users\user\Documents\GitHub\luokixi\campus\companion` | 自本声明起**冻结为只读 vendored 快照**（`FROZEN_VENDOR.md`），不再接受任何修改；网站完成切流后按 P3 删除 |
| `C:\Users\user\Documents\ChatGPT\New project\_archive\companion-original-20261022-*` | 合并前的原项目整包归档（含旧数据），只读，仅作回滚/溯源 |
| 上游快照（Codex research 目录，commit `d5ca8d3` / `55c91bd`） | 仅作溯源参考，不参与开发 |
| `UPSTREAM.json` | 记录本项目的上游仓库/commit 与改动清单；**同步上游只能"先改本项目、再发布"**，禁止用上游反向覆盖本项目 |

## 4. 数据与凭据

- 角色记忆 / 聊天数据库、`.env`、登录凭据、模型密钥只存在于本机私有位置，**不上传仓库、不进公开 GitHub、不复制到其他项目**。
- 当前运行中的数据仍由网站实例持有：`C:\Users\user\Documents\GitHub\luokixi\campus\.data\companion`（beikuang 席）与 `...\.data\codex-companion`（codex 席）。详见 `data\README.md`。
- P2 迁移前，任何项目都不得复制、分叉这份数据；迁移必须停服务 + 备份 + 校验后进行。

## 5. 更新流程（升级可管理）

1. 在本项目修改代码/角色/技能。
2. 更新 `VERSION` 与 `CHANGELOG.md`（语义化：major 破坏接口、minor 新能力、patch 修复）。
3. 必跑检查：`node --check`（全部 `.mjs`）、`npm test`（测试失败不得发布）。
4. 涉及接口变更时：先更新本文档第 2 节与 `MODULES.md`，再通知所有调用方（网站、DSH、工作室）并给迁移期。
5. 数据/凭据变更单独评审，不随代码 PR 混提。
6. 发布后回写 `STATUS.json`。

## 6. 违规处理

若发现其他项目出现本项目代码副本或旁路修改：

1. 立即冻结该副本（加 `FROZEN` 标记，禁止继续修改）；
2. 以本项目为准回滚/替换；
3. 在 `CHANGELOG.md` 记录事件与影响；
4. 通知 Owner（用户）确认。

## 7. 迁移计划（与网站解耦）

| 阶段 | 内容 | 状态 | 回滚点 |
|---|---|---|---|
| **P1** | 合并为单一权威项目 + 冻结旧副本 + 本声明 | **2026-10-22 完成** | `_archive\companion-original-20261022-*` |
| **P2** | 网站从 vendored 副本切到调用权威服务（停服窗口：迁移数据、改 `campus/start.ps1`/`companion_bridge.py` 指向本服务、验收 17839/17862/17861） | 待 Owner 批准 | 网站旧副本 + 数据备份 |
| **P3** | 删除网站 `campus/companion`、清理其余重复副本 | 待 P2 稳定后 | P2 备份 |

> 本声明优先于本目录内任何旧文档（包括 `docs/history/studio-integration-20261010/` 里的历史接入说明）。历史文档只作记录，不再有效。
