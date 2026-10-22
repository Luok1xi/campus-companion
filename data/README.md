# 数据目录说明（重要）

本项目是北矿娘的唯一**代码**权威项目，但 **P1 阶段没有复制运行中的数据**。

## 现在真实的数据在哪

| 席位 | 正在被哪个实例使用 | 数据路径 |
|---|---|---|
| beikuang（北矿娘） | 网站实例（`luokixi\campus\companion\website-host.mjs`，17839/17862） | `C:\Users\user\Documents\GitHub\luokixi\campus\.data\companion\miku.sqlite` |
| codex | 网站实例（`--codex`，17840/17864） | `C:\Users\user\Documents\GitHub\luokixi\campus\.data\codex-companion\miku.sqlite` |

- 原项目的旧数据在 `_archive\companion-original-20261022-183427\data\`（停在 2026-10-06，只作回滚）。
- 本目录的 `data/` 目前是占位；**不要把上面的运行数据库复制到这里**，否则会分叉成两份记忆。

## P2 迁移步骤（待 Owner 批准）

1. 停掉网站整套服务（17860/17861/17862/17864/17839/17840）。
2. 备份两个 `miku.sqlite`（含 `-wal`/`-shm`）到 `_archive\data-backup-<日期>\`，记录 SHA-256。
3. 把运行库**移动**到本项目 `data\`（不是复制），或用 `MIKU_DATA` 指向本项目 `data\`。
4. 网站改为调用本项目的权威服务（17839/17862），不再加载 `campus/companion`。
5. 验收：健康接口、历史聊天条数、记忆条数、一次只读对话，逐项与迁移前对比。
6. 稳定一个版本后再执行 P3 删除网站旧副本。

## 安全

- 数据库、`.env`、bridge token、登录凭据不上传仓库/公开 GitHub、不写进对话。
- 任何迁移必须可回滚：先备份、再移动、后校验。
