# UPGRADE — 给其他 AI 的升级入口

本仓库是 **北矿娘「小煤渣」的唯一权威项目**。升级/接手前按顺序读：

1. `BOUNDARY.md` — 唯一权威、接口、冻结副本、数据归属、更新/违规处理（最高优先级）
2. `AGENTS.md` — AI 协作入口（开工/改完清单）
3. `MODULES.md` — 模块与接口
4. `CHANGELOG.md` + `VERSION` — 当前版本与最近变更
5. `STATUS.json` — 机器可读状态（git、接口、数据、冻结副本、迁移阶段）

## 升级步骤（标准）

```powershell
# 1. 先提交/备份本地工作，再拉取（当前发布分支 consolidated-20261022）
git pull --ff-only origin consolidated-20261022

# 2. 依赖（首次或 package.json 变化后）
npm install

# 3. 必跑检查
node --check src/server.mjs      # 语法抽查；完整见 CHANGELOG
npm test                         # 基线 302 项
```

## 规则（违反即回滚）

- **只在本目录开发**；不得把代码/角色数据复制到网站、工作室、TeamHub、小车、DSH 等其他项目。
- 其他项目需要她 → 调用接口：`http://127.0.0.1:17839` / bridge `17862`/`17864` / MCP `beikuang_status|identity|context|chat`；不复制实现。
- 数据与凭据只留本机；**不提交** `data/`、`.env`、bridge token、聊天数据库、密钥。
- 网站 `campus/companion` 与旧快照已冻结，只读；修 bug/加功能一律在本项目做。
- 版本：patch=修复；minor=新能力（旧接口保留）；major=破坏接口，需 Owner 批准 + 调用方迁移期。
- 发布 = 本仓库发布分支 + tag `vX.Y.Z`；`Luok1xi/campus-companion` 的 `main` 是上游线，**不得擅自覆盖**；需要合并到 `main` 由 Owner 决定（可走 PR）。

## 当前发布

- 远端：`https://github.com/Luok1xi/campus-companion`
- 发布分支：`consolidated-20261022`（2026-10-22 起；`main` 保持上游线不动）
- 版本：见 `VERSION`；发布 tag：`v0.2.0`、`v0.2.1` 以及后续
- P2 数据迁移与网站切流待 Owner 批准（见 `data/README.md`、`BOUNDARY.md` 第 7 节）
