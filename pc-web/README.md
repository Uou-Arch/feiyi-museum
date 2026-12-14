# Vue 3 + Vite

This template should help get you started developing with Vue 3 in Vite. The template uses Vue 3 `<script setup>` SFCs, check out the [script setup docs](https://v3.vuejs.org/api/sfc-script-setup.html#sfc-script-setup) to learn more.

Learn more about IDE Support for Vue in the [Vue Docs Scaling up Guide](https://vuejs.org/guide/scaling-up/tooling.html#ide-support).


## 分支规范

| 分支 | 用途 | 说明 |
| --- | --- | --- |
| `main` | 主干 | 只保留可运行、可交付的版本，不接受直接提交 |
| `develop` | 集成分支 | 日常联调与集成，功能完成后合入此处 |
| `feature-xxx` | 功能分支 | 从 develop 切出，命名如 feature-item-list，完成后合入 develop |
| `hotfix-xxx` | 紧急修复 | 从 main 切出，修复后同时合回 main 与 develop |

## 提交信息格式

采用 Conventional Commits 约定：`<类型>: <简述>`，简述使用中文，不超过 50 字。

| 类型 | 含义 | 示例 |
| --- | --- | --- |
| feat | 新增功能 | feat: 新增非遗项目列表接口 |
| fix | 修复缺陷 | fix: 修复登录接口重复触发限流的问题 |
| docs | 文档变更 | docs: 补充分支规范与提交信息约定 |
| style | 格式调整 | style: 统一缩进与分号风格 |
| refactor | 重构 | refactor: 抽取统一响应封装 |
| perf | 性能优化 | perf: 列表查询增加分页索引 |
| test | 测试相关 | test: 补充越权访问用例 |
| chore | 构建与杂项 | chore: 初始化仓库并纳入工程源码 |
