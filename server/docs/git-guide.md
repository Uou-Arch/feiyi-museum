# 分支与提交规范

本文件适用于本工程全部提交，约定分支模型、命名规则、提交信息格式与合并流程。

## 一、分支规范

| 分支 | 用途 | 命名与生命周期 |
| --- | --- | --- |
| `main` | 主干，始终保持可构建、可交付 | 固定分支，只接受评审通过的合并，禁止直接提交 |
| `develop` | 集成分支，日常开发与联调的汇合点 | 固定分支，功能分支合入此处 |
| `feature-xxx` | 功能开发 | 从 `develop` 切出，如 `feature-item-list`，完成后合回 `develop` 并删除 |
| `hotfix-xxx` | 线上问题紧急修复 | 从 `main` 切出，修复后同时合回 `main` 与 `develop` |

## 二、提交信息格式

采用 Conventional Commits：`<类型>: <简述>`。简述使用中文，动宾结构，不超过 50 字，句末不加句号。

| 类型 | 含义 | 示例 |
| --- | --- | --- |
| feat | 新增功能 | feat: 新增非遗项目列表接口 |
| fix | 修复缺陷 | fix: 修复登录接口重复触发限流的问题 |
| docs | 文档变更 | docs: 补充分支规范与提交信息约定 |
| style | 代码格式调整 | style: 统一缩进与属性顺序 |
| refactor | 重构（不改变行为） | refactor: 抽取统一响应封装 |
| perf | 性能优化 | perf: 列表查询补充分页索引 |
| test | 测试相关 | test: 补充越权访问用例 |
| chore | 构建、依赖与杂项 | chore: 初始化仓库并纳入工程源码 |

## 三、日常工作流

1. 从 `develop` 切出功能分支：`git checkout develop` → `git checkout -b feature-xxx`
2. 在功能分支上小步提交，每条提交只做一件事
3. 功能完成自测后合回集成分支：`git checkout develop` → `git merge --no-ff feature-xxx -m "merge: 合入 feature-xxx 分支"`
4. 集成验证通过后合入 `main`，并在 `main` 上打版本标签
5. 功能分支合入后删除：`git branch -d feature-xxx`

## 四、提交前检查

- 不提交 `node_modules`、`dist`、`unpackage`、构建产物与本地私密配置
- 提交前执行一次构建或启动验证，保证该提交可运行
- 涉及接口变更时同步更新 `docs` 下的接口说明
