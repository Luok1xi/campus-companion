# campus-companion · 本地优先的校园 AI 陪伴、排程与信息助手

> 基于 Node.js 24 与 SQLite WAL 的本地多端个人助手（Web 控制台 / 飞书长连接 / 微信适配）：把语言交互留给大模型，把 **确定性 EDF 任务排程、先预留后结算的预算账本、状态机持久提醒队列** 交给严格可控的本地程序。

[![Interactive Demo](https://img.shields.io/badge/Interactive%20Demo-在线排程与账本演示-16A34A?style=flat-square)](#在线简易演示)
[![Node.js](https://img.shields.io/badge/Node.js-24%2B%20ESM-339933?style=flat-square&logo=node.js&logoColor=white)](#快速开始)
[![Database](https://img.shields.io/badge/Storage-SQLite%20WAL%20%7C%20ACID-003B57?style=flat-square&logo=sqlite&logoColor=white)](#系统架构)
[![Tests](https://img.shields.io/badge/Tests-62%20Automated%20Checks-3B82F6?style=flat-square)](#测试与验证)

---

## 在线简易演示

无需安装 Node.js 或填写任何模型密钥，仓库内置纯浏览器交互演示 [`demo/index.html`](demo/index.html)：

- 🌐 **在线体验（开启 GitHub Pages 后直达）**：[`https://luok1xi.github.io/campus-companion/demo/`](https://luok1xi.github.io/campus-companion/demo/)
- 💻 **本地直接打开**：双击 `demo/index.html` 即可在浏览器实时体验：
  - 添加不同截止期与工时的任务，查看 **确定性 EDF 排程** 如何绕开固定课表动态排布，并**诚实暴露排不下的剩余工时**；
  - 点击「今天想休息」触发弹性学习块自动顺延；
  - 模拟模型调用的 **先预留 → 按实结算 / 缺回执保守保留** 预算账本，以及提醒状态机队列。

---

## 解决什么问题

多数 AI 聊天套壳在日常学习管理里存在三个明显短板：日程规划靠大模型即兴编排，常常把根本排不下的任务塞满时间表；消息提醒与调用开销缺少硬约束，容易断网重复补发或账单失控；对话记忆与真实任务数据耦合，难以安全清理与回滚。

**campus-companion** 用事务化 SQLite 与确定性规则层接管全部业务状态，让本地助手既自然好用、又可靠可控。

---

## 系统架构

```mermaid
flowchart LR
    subgraph CH["多端统一接入"]
        WEB["本地 Web 控制台\n(127.0.0.1:17839 + CSRF)"]
        FS["飞书官方长连接\n(@larksuiteoapi/node-sdk)"]
        WX["微信私聊适配\n(iLink 协议)"]
    end

    subgraph CORE["统一事务业务核心"]
        SVC["service.mjs\n命令校验 / 确认提议 / 撤销"]
        PLAN["planner.mjs\n确定性 EDF 14天排程器"]
        REM["reminders.mjs\n持久状态机队列 / 免打扰 / 合并"]
        BUD["models.mjs\n先预留后结算预算账本"]
        RES["research.mjs & public-reader.mjs\nDNS 固定 / robots / arXiv / Crawlee"]
    end

    DB[("SQLite WAL (data/miku.sqlite)\n嵌套事务 / 命令去重 / SHA-256 清理")]

    WEB & FS & WX --> SVC
    SVC <--> PLAN & REM & BUD & RES
    SVC <--> DB
```

---

## 核心工程设计

### 1. 确定性 EDF 任务排程（`src/planner.mjs`）
- **固定约束优先**：支持起止周、单双周、单次停课、教室与课前/课后通勤缓冲，所有时间以北京时间为准。
- **诚实暴露超载**：按截止时间优先（EDF）+ 重要度拆分未来 14 天学习块，**直接标出无法排入的剩余工时**，不虚构看似可行的假日程。
- **受保护的进度与撤销**：时间流逝不会自动扣减工时，修改固定课表或截止日期需经确认提议；回滚上次排程前先核查是否已有新进度或旧时段已过。
- **多模态课表识别**：本地渲染并识别 PNG / JPEG / WebP / PDF 课表，先生成可核对草稿，缺少节次时间表时不盲猜。

### 2. 保守预留式模型成本账本（`src/models.mjs`）
- **先预留、后按实结算**：发起推理前按输入字节上界与输出上限预先冻结预算（并发在途请求同步计入）；返回完整用量回执后按实结算；若失败且缺少回执则维持保守预留，不假设免费。
- **分级上限控制**：默认月预算上限 ¥200（学习子上限 ¥10、可选顾问上限 ¥30 包含在内），预算耗尽时拦截新推理请求而不影响离线课表、任务与提醒功能。

### 3. 持久提醒状态机与断网恢复（`src/reminders.mjs`）
- 提醒全生命周期入库，明确区分 `等待 / 发送中 / 已发送 / 失败 / 过期 / 撤销 / 合并`；内置免打扰窗口（默认 `22:30–07:00`）与冷却上限。
- 断网恢复后**过期提醒绝不盲目补发**，多条有效旧提醒合并为最新计划摘要；延迟超过 2 小时的远程控制指令自动拒收。

### 4. 来源可核验检索与安全记忆清理
- **安全检索（`src/public-reader.mjs` + Crawlee）**：支持公开网页、RSS/Atom、arXiv 论文与 GitHub 仓库多步阅读，内置 DNS 固定与内网拦截（`ipaddr.js`）、`robots.txt` 遵循及正文提取，研究笔记保留 URL、时间戳与逐字引文。
- **可审计清理**：“忘记记忆”同步清理近期对话、摘要、研究衍生记录与关联剧情，并以不可逆 SHA-256 指纹保留命令去重能力。

---

## 快速开始

**环境要求**：Node.js `24+`（无需 GPU，无需公网服务器）。

```bash
npm install
npm --prefix tools/crawler ci
npm start
```

访问 **http://127.0.0.1:17839**。在设置页填入自己的模型 API Key（可选参考 [`.env.example`](.env.example)）；不填密钥也可正常使用课表、任务、确定性排程、提醒队列与 JSON 数据导出。

---

## 测试与验证

```bash
npm test
# 或：node --test test/*.test.mjs
```

- 包含 **62 项自动化测试**（内存库与临时目录隔离，不调用付费 API），覆盖 EDF 排程、撤销边界、记忆清理、提醒恢复、预算账本与状态机；并通过桌面（`1440×1000`）与移动（`390×844`）双视口浏览器检查。
- 详细接口与文档索引见 [`ARCHITECTURE.md`](ARCHITECTURE.md)、[`SKILLS-RESEARCH.md`](SKILLS-RESEARCH.md)、[`WECHAT-GUIDE.md`](WECHAT-GUIDE.md) 与 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

---

## 数据与运行边界

- 公开源码快照**不包含**个人 `data/` 数据库、聊天缓存、账号会话或密钥；本机默认仅监听 `127.0.0.1` 并启用同源检查与 `X-Miku-Token` CSRF 保护。
- 电脑关机或休眠期间本机定时提醒不会触发；飞书手机通知依赖应用发布权限与手机系统设置。
