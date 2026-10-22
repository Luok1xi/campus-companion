# 与其他项目的接驳方式（INTEGRATION）

本项目是北矿娘的唯一权威实现。其他项目**调用**她，不复制她。

## 1. 网站（luokixi）

- 现状（P1）：网站 `campus/companion` 是冻结的旧 vendored 快照；网站 Hub 通过 `campus/hub/companion_bridge.py` → `POST http://127.0.0.1:17861/api/hub/companion-bridge` → bridge 17862/17864 与北矿娘交互。
- 目标（P2）：网站不再持有她，改为 `start.ps1` 启动本项目服务（`node src/server.mjs` 或本项目 `website-host.mjs`），Hub 直接调用本服务；网站只保留 UI/内容。
- 依赖方向：**网站 → 北矿娘服务**，单向；不允许北矿娘代码进入网站仓库。

## 2. 协作工作室（codex-opus-studio）

- 通过 MCP 薄桥 `tools/beikuang-harness` 调用（stdio）：`beikuang_status` / `beikuang_identity` / `beikuang_context` / `beikuang_chat`。
- 工作室不得复制本项目代码或数据库；任务单里需要她时，写"调用 MCP 工具"。
- 本项目**不反向**依赖工作室。

## 3. DSH（DeepSeek Harness）

- desktop profile 的 MCP 配置加载 `beikuang-harness`，连接 `127.0.0.1:17839`。
- 注意：当前 17839 实际由网站副本持有；P2 切流后应由本项目服务持有。MCP 配置里的 `BEIKUANG_ROOT` 应指向本项目根目录。

## 4. 通用规则

1. 需要新能力：在本项目实现 + 发布接口（HTTP/MCP），调用方再接。
2. 只读接口优先；写入（聊天/记忆/任务）必须由用户明确意图触发。
3. 接口变更：先改 `BOUNDARY.md` / `MODULES.md`，再通知调用方，给迁移期。
4. 禁止：复制源码、复制数据库、在调用方内嵌人格/记忆实现、用上游覆盖本地。
