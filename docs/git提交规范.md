# 提交规范

## 分支

- `main`：可运行、可演示的稳定版本，只接受来自 `develop` 的合入
- `develop`：日常集成分支
- `feature/*`：单功能开发，例如 `feature/timeline-guide`

## 提交信息

采用 `类型: 一句话说明` 的格式，类型取以下几种：

| 类型 | 用途 |
| --- | --- |
| feat | 新增功能 |
| fix | 修复缺陷 |
| docs | 文档变更 |
| style | 仅样式或格式调整 |
| refactor | 重构，行为不变 |
| test | 测试相关 |
| chore | 构建、依赖、杂项 |

示例：

```
feat: 详情页支持时间轴章节跳转
fix: 修正小程序端接口基址在换网后失效
docs: 补充接口自测报告与测试报告
```

## 流程

1. 从 `develop` 拉出 `feature/xxx` 分支开发
2. 提交信息按上表编写，一次提交只做一件事
3. 自查通过后合回 `develop`，稳定后并入 `main`

## 作者身份

仓库使用本机 `git config --local` 设定，与课程提交信息一致：

```
user.name  = 罗国玉
user.email = lgy1501635114@qq.com
```
