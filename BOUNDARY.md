# 北矿娘项目边界声明（Project Boundary Declaration）· v2

- 生效日期：2026-10-22（Owner 签署后生效）
- 适用范围：本目录 `C:\Users\user\Documents\ChatGPT\New project\companion`
- 状态：**唯一权威项目（Single Source of Truth）**
- 版本：见 `VERSION` / `CHANGELOG.md`（当前 **0.2.1**）
- 依据：`.integration-20261022/module-boundaries.md`（跨项目架构设计稿）与 `beikuang-merge-report.md`（P1 执行记录）

## 1. 唯一权威项目

自本声明起，北矿娘「小煤渣」（含前身 Miku / 墨玉）的全部**源码、人格卡、提示词、技能、角色素材、测试、构建脚本、接口定义与记忆结构**只在本项目维护与更新。

- 本项目是 Single Source of Truth。
- 其他任何项目——`luokixi` 网站、`codex-opus-studio` 协作工作室、`F:\TeamHub`、`CRAZY-CIRCUIT`/`TC264` 小车、DSH（DeepSeek Harness）及后续新项目——**不得复制、fork、内嵌、旁路修改**本项目的代码、角色数据或数据库。
- 需要她的能力时，只能调用第 2 节接口；不得在调用方重新实现人格/记忆/对话。
- 上游 `https://github.com/Luok1xi/campus-companion`（commit `d5ca8d3` 线）与历史快照仅作**溯源参考**（`UPSTREAM.json`）：**先改本项目、再发布**，禁止用上游反向覆盖本项目。

## 2. 只通过接口调用（Call, don't copy）

| 接口 | 入口 | 端口/形式 | 鉴权 / 限额 | 用途 |
|---|---|---|---|---|
| 独立 HTTP | `src/server.mjs`（`start.ps1`） | `127.0.0.1:17839`（`MIKU_PORT`），`/health` → `app=miku-local` | 会话 cookie + `X-Miku-Token`；同源校验；SSE 长连接 | 控制台、API、SSE、本机调试 |
| 网站 bridge（beikuang 席） | `website-host.mjs` | bridge `127.0.0.1:17862` + 控制台 `17839` | `Bearer <token>`（`timingSafeEqual`）；**带 `Origin` 一律 403**；请求体 ≤1 MiB；长任务走 `/jobs` 异步 | `/health`、`/status`、`/voice`、`/jobs`、`/jobs/:id`、`/tools`、`/cancel` |
| 网站 bridge（codex 席） | `website-host.mjs --codex` | bridge `17864` + 控制台 `17840` | 同上，独立 token/seat | 同上 |
| Hub 反向通道 | 网站 `campus/hub/companion_bridge.py` | `POST 127.0.0.1:17861/api/hub/companion-bridge` | 仅 loopback + JSON + Bearer；body ≤12 MiB；op 白名单 | `reserve`/`settle`/`voice`/`tool`/`work-state`/`work-action`/`content-progress`/`continuity`/`delivery`/`maintenance`/`codex-model` |
| MCP 工具（stdio） | `tools/beikuang-harness/server.mjs` | MCP 工具 `beikuang_status` / `beikuang_identity` / `beikuang_context` / `beikuang_chat`；地址仅允许 `http://127.0.0.1:<端口>` | 本机子进程，无 token；DSH 超时 240s | DSH 等 AI 宿主：只读优先；写入须用户明确意图 |
| 素材导出 | `export-character.mjs`、`export-stickers.mjs` | 本机文件 | — | 网站启动时导出角色卡/贴纸；失败须阻止网站启动 |

**调用约束（全部调用方）**：
1. 只读优先（状态/身份/上下文可自取）；写对话、记忆、任务、主动消息必须由用户明确意图触发，由本服务执行，调用方不得自行落库。
2. 不复制数据：禁止复制 `miku.sqlite`、bridge token、`.env`、登录凭据；需要历史时调 `/status`、`/api/state` 或 op `continuity`/`work-state`。
3. 幂等：聊天用调用方唯一 `requestId`（重试沿用原值）；`delivery`/`content-progress` 用稳定 id 去重；超时/断连**不得自动重发**不确定是否完成的 POST。
4. 失败即失败：不得把异常包装成成功或假数据兜底；调用方把 `error` 呈现给用户或回报。
5. 超时：bridge 单请求 ≤300s；Hub 默认 8s、长操作 300s；超时后只回查，不重发。

## 3. 已冻结 / 只读副本

| 副本 | 处理 |
|---|---|
| `luokixi\campus\companion` | 自本声明起**只读冻结**（`FROZEN_VENDOR.md`）：不修 bug、不加功能、不升依赖；P2 切流验收并由 Owner 批准后于 P3 删除 |
| `New project\_archive\companion-original-20261022-183427` | 合并前整包归档（含旧数据），只读，仅作回滚/溯源 |
| `luokixi\campus\vendor\opus-codex-studio` | 第三方模板只读快照（`PROVENANCE.json`），不得扩写为运行实现 |
| `UPSTREAM.json` 记录的上游快照 | 仅溯源；不作开发入口 |
| DSH 旧 studio 快照里的 `beikuang-harness` | **已迁移**到本项目 `tools\beikuang-harness`（2026-10-22）；DSH patch 只引用新位置 |

## 3.1 GitHub 发布

- 远端：`https://github.com/Luok1xi/campus-companion`
- **发布分支**：`consolidated-20261022`（2026-10-22 起；含本项目完整历史与 tags `v0.2.0`、`v0.2.1`、`v0.2.2`）
- `main` 保持上游线不动；是否把 consolidated 分支合并进 `main` 由 Owner 决定（可走 PR）。
- 禁止 force push / 覆盖 `main`；网站内冻结副本 `luokixi\campus\companion` 不推送。
- 其他 AI 升级按 `UPGRADE.md`：`git pull --ff-only origin consolidated-20261022` → `npm install` → `npm test`。

## 4. 数据与凭据归属

- 记忆/聊天数据库、`.env`、模型密钥、bridge token、登录凭据：**只存本机私有位置**，不上传仓库/公开 GitHub、不复制到其他项目、不写入对话。
- P2 前真实运行数据由网站实例持有：`luokixi\campus\.data\companion`（beikuang 席）、`...\.data\codex-companion`（codex 席）；本项目 `data\` 为占位（`data\README.md`）。
- P2 迁移后，运行库归本项目 `data\`（或 `MIKU_DATA` 指向）；任何项目不得再复制、fork 或另建一份记忆库。
- 网站自有数据（社区库/资料库/上传媒资/secret.key）归网站项目，本项目不读取、不复制。
- 工作室 `.studio-runtime\studio.sqlite3`、`bridge.local.json` 与 TeamHub `projects\<CODE>\teamhub.db` 归各自项目；本项目最多通过 TeamHub CLI 读写 `BEIKUANG` 库记录，不直接改库文件。
- 迁移必须可回滚：先备份（含 `-wal`/`-shm`）+ 记 SHA-256，再移动，后校验；禁止边跑边拷。

## 5. 更新流程（版本 + CHANGELOG + 验收）

1. 只在本项目修改；先读 `BOUNDARY.md` → `MODULES.md` → `CHANGELOG.md`/`VERSION`。
2. 分级：patch（内部修复）/ minor（新增能力，旧接口保留）/ major（破坏性接口变更，Owner 批准 + 通知全部调用方 + 迁移期）。
3. 每次发布必须：`node --check` 全部 `.mjs` → `npm test` 全通过（P1 基线 **302** 例）→ 更新 `VERSION` + `CHANGELOG.md` → 回写 `STATUS.json`。
4. 接口变更：先改本文档第 2 节与 `MODULES.md`，再通知网站/DSH/工作室，给 ≥2 个发布周期迁移窗口；删除旧接口前 `git grep` 确认无调用方。
5. 数据/凭据变更单独评审，不随代码 PR 混提。

## 6. 违规处理

发现其他项目出现本项目副本或旁路修改：
1. 立即冻结该副本（加 `FROZEN` 标记）；
2. 以本项目为准回滚/替换，删除复制来的数据（不得合并两边记忆）；
3. 在 `CHANGELOG.md` 记录事件、影响与修复；
4. 通知 Owner；涉及数据/凭据时同步轮换 token；
5. 逾期未删除的 vendored 快照视为违规，按第 3 节期限强制清理。

## 7. 迁移时间表（与网站解耦）

| 阶段 | 内容 | 完成标志 | 回滚点 |
|---|---|---|---|
| **P1** | 合并为单一权威项目 + 冻结旧副本 + 本声明 + VERSION/CHANGELOG/STATUS + git 首提交/tag | **2026-10-22 完成**：`main` 首提交 + tag `v0.2.0`；302 测试通过；17939 冒烟通过；MCP 适配器迁入 | `_archive\companion-original-20261022-183427`；`git reset --hard <tag>` |
| **P2** | 停服窗口：备份两个 `miku.sqlite` → 迁移/指向本项目 `data\` → 改网站 `campus/start.ps1`、`prepare_codex_companion.py`、bridge JSON 指向本项目 → 验收 17839/17862/17864/17861 | 健康接口、身份/记忆/历史条数一致；双席各一次只读验收；一次用户授权的聊天 | 恢复旧 `start.ps1` 两行 + 数据备份还原 + 旧 bridge json（网站副本未删） |
| **P3** | 删除网站 `campus\companion`、移除 `test:companion` 脚本、更新网站文档、清理重复副本/worktree | `git grep` 无运行引用；网站全检查通过；17839 无网站进程监听 | `git revert` + `_archive` |

P2 需 Owner 决定：停服窗口；运行库"移动 vs `MIKU_DATA` 指向"；codex 席是否同迁；bridge token 生成点；git 远端与发布策略。

## 8. 附：兼容基线与签署

- 兼容基线：Node.js ≥24；bridge `bridgeVersion 29`；Hub 健康 `version 2.0` + 子版本；MCP 4 工具名不变；`/health` 返回 `app=miku-local`。
- 本声明优先于本项目内任何历史集成文档（含 `docs/history/`）。
- Owner 签署：____________　日期：____________
- 监督：任何 AI/子代理在本项目开工前必须先读本文档；违反第 2/3/6 节的操作一律停止并上报 Owner。
