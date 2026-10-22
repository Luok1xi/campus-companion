# legacy（历史遗留模块）

这些文件来自 2026-10-06 生成的原项目，当前主链（`src/` 与网站 fork）**0 引用**，仅作历史参考，不要在新代码里依赖它们。

| 文件 | 用途（历史） | 现状 |
|---|---|---|
| `src/lexicon.mjs` | 词汇表/术语状态（`ensureLexicon`） | 未接入当前会话/学习流程 |
| `src/tutor.mjs` | 辅导计划状态（`ensureTutor`） | 未接入当前课程/学习流程 |
| `src/uptime.mjs` | 运行时长统计（`Uptime`） | 未接入当前服务 |

若未来要恢复其中能力：先在本项目 `src/` 内重新实现并接入，补测试，再更新 `MODULES.md` / `CHANGELOG.md`；不要直接把文件移回 `src/`。
