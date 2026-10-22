# 工作室与 Harness 接入

工作室：C:\Users\user\Documents\Codex\2026-10-06\ni-x20\outputs\codex-opus-studio
项目登记：C:\Users\user\Documents\Codex\2026-10-06\ni-x20\outputs\codex-opus-studio\projects\beikuang
Harness 聊天工作区：C:\Users\user\Documents\Codex\2026-10-06\ni-x20\outputs\codex-opus-studio\projects\beikuang-chat
本机服务：http://127.0.0.1:17839

原程序、角色卡、数据与启动入口仍在本目录。开发入口是 AGENTS.md 和 CLAUDE.md，跨成员任务在工作室项目登记目录。
Harness 通过工作室 tools/beikuang-harness 的 MCP 工具访问本服务，按需读取角色/上下文或转发当前用户原话到原聊天流程。
连接器不复制数据库、不读取或保存模型密钥，不创建第二个提醒发送器。原服务的模型调用用原账本，Harness 自己的调用另计。
日常聊天和开发是两个工作区：聊天选择工作室 projects/beikuang-chat，开发选择本目录。
验证详见工作室 projects/beikuang/INTEGRATION-REPORT.md。
