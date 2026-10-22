# 北矿娘 Harness 连接工具

将原北矿娘本地服务接到 DeepSeek Harness，原程序继续管理人格、记忆、任务、关系、聊天和提醒。工具使用官方 MCP SDK 2.3.1；不复制数据库、不读取模型密钥、不新增提醒发送器。

## 已安装的本机接入

本机 desktop profile 已新增 `beikuang-local-mcp`，使用 MCP stdio。配置保留原模型、账号及其他插件，安装器在原配置目录备份了修改前的 patch。
Harness 的实际初始化握手记录在 `projects/beikuang/runtime/connections.jsonl`，只包含时间、PID、父 PID 和 MCP 客户端名称，不记录聊天、工具参数、记忆、会话 token 或回复。

工作室的 `projects/beikuang-chat` 是聊天工作区；开发时在客户端选择原北矿娘源码目录，其入口指向 `projects/beikuang/production` 的任务与回报。

## 工具

| Harness 工具名 | 功能 | 是否变更原业务数据 |
|---|---|---|
| mcp__beikuang__beikuang_status | 原服务在线、角色和模型配置状态 | 否 |
| mcp__beikuang__beikuang_identity | 读取原角色卡 | 否 |
| mcp__beikuang__beikuang_context | 按范围和关键词查询有限状态 | 否 |
| mcp__beikuang__beikuang_chat | 转发用户原话到原完整聊天流程 | 是，原聊天历史及用户要求的操作 |

日常聊天默认沿用原模型、原预算与原历史，返回原角色的回复。Harness 自己的模型用量另计。
不要为了测试向原服务发送虚构任务或记忆。首次只读检查使用 status、identity、context；聊天测试已在原程序的内存数据库中验证，没有调用付费模型。
超时或连接中断时不自动重发 POST。用户确实重试同一消息时沿用 requestId；原程序继续负责去重和提议确认。

## 维护

```text
node doctor.mjs
node live-mcp-check.mjs
node --test test/bridge.test.mjs
node install-profile.mjs
node install-profile.mjs --apply
```

doctor 和 live-mcp-check 是对当前原服务的只读验证；测试使用原程序的内存数据库，后台任务关闭。
install-profile 默认只预览；apply 是用户明确运行时才注册 desktop 工具，不重启应用。
在其他电脑先安装 Node.js 24，`npm ci --ignore-scripts` 安装锁定依赖；配置 `BEIKUANG_ROOT` 为原项目源码位置、`BEIKUANG_URL` 为原本机服务地址。只允许 `http://127.0.0.1:端口`。
本机安装器默认路径为本次已核实的原项目路径；移机时先改安装器的路径与聊天入口，不能直接沿用本机注册信息。
若撤销连接，在 Harness desktop patch 中仅移除 id 为 beikuang-local-mcp 的 insert 条目；不要拿旧备份整份覆盖后来增加的其他配置。

## 官方接口依据

- [Harness MCP 配置](https://github.com/deepseek-ai/deepseek-harness/blob/master/packages/mcp/mcp-client/README.md)
- [Cordis patch 示例](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/mcp-memory.md)
- [MCP 官方 SDK](https://github.com/modelcontextprotocol/typescript-sdk)

本连接不代表对原平台消息收发、所有主动提醒、自然对话质量或断网送达做了本轮验收；各项边界见项目 INTEGRATION-REPORT.md。
