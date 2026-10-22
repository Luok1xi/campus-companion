# 北矿娘项目 · AI 协作入口

本项目是北矿娘「小煤渣」的**唯一权威项目**。最高优先级规则见 `BOUNDARY.md`，冲突时以 `BOUNDARY.md` 为准。

## 必须遵守

- **只在本目录开发/更新**。不得把本项目代码、角色卡、记忆数据库复制到 `luokixi` 网站、`codex-opus-studio` 工作室、TeamHub、小车项目或 DSH。
- 其他项目需要北矿娘的能力时，**通过接口调用**：HTTP 17839 / bridge 17862/17864 / MCP `beikuang_status|identity|context|chat`（详见 `BOUNDARY.md` 第 2 节）。
- 网站内的 `campus/companion` 是**已冻结的旧副本**（`FROZEN_VENDOR.md`），只读；不要在那里修 bug 或加功能。
- 数据与凭据只留本机；不读/不写 `.env`、bridge token、聊天正文到仓库或对话里。
- 合并前的原项目与旧数据在 `_archive\companion-original-20261022-*`，只作回滚/溯源。

## 开工前读什么

1. `BOUNDARY.md` — 边界与接口（最高优先级）
2. `MODULES.md` — 模块/接口清单（改代码前定位）
3. `CHANGELOG.md` + `VERSION` — 当前版本与最近变更
4. `data/README.md` — 数据归属与迁移状态（当前数据仍由网站实例持有）

## 改完必须做

- `node --check` 全部 `.mjs`；`npm test` 必须通过
- 更新 `VERSION` + `CHANGELOG.md`
- 涉及接口时同步更新 `BOUNDARY.md` / `MODULES.md` / `STATUS.json`

## 历史材料

- `docs/history/studio-integration-20261010/`：2026-10-10 工作室接入的历史文档（**已不再有效**，只作记录）。
- `legacy/`：原项目遗留模块（当前主链未引用），只作参考，不要新代码依赖。

## 角色

北矿娘「小煤渣」；与原 Miku、墨玉是连续身份，不新建第二份关系或记忆。角色卡由 `export-character.mjs` 从 `src/character-card.mjs` 生成到 `roles/小煤渣.md`。
