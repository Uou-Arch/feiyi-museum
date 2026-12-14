# 非遗数字馆 · 香山遗韵

AIGC 驱动的本地非遗跨平台展示与讲解系统。围绕中山 5 个非遗项目（醉龙、小榄菊花会、崖口飘色、咀香园杏仁饼、沙溪凉茶），实现"后端统一供数 + PC 端展示 + 移动端（H5 / 微信小程序）讲解"的三端一体方案。

## 仓库结构

```
docs/       需求与设计说明书（详细版 / 简版）、接口文档、接口自测报告、
            测试报告、素材来源与授权清单、AI 使用声明、源代码全集
server/     后端：Node.js 24 + Express + MySQL，接口前缀 /api/v1，共 39 个接口
pc-web/     PC 端：Vue 3 + Vite，开发端口 5173，预览端口 4173
mobile/     移动端：uni-app（Vue 3），可编译 H5 与微信小程序
```

## 技术要点

- 统一响应体与 9 类错误码（`utils/response.js`），分页上限 50、LIKE 通配转义（`utils/validate.js`）
- JWT 鉴权，`requireAuth` 每次回查用户表以支持即时禁用（`middlewares/auth.js`）
- 全局 300 次/分、登录 5 次/分限流，超出返回 429 + 1008（`middlewares/rateLimit.js`）
- 错误中间件对非预期异常只回 5000，不泄露堆栈（`middlewares/error.js`）
- 讲解音频 / 数字人视频 + 时间轴数据，实现"边播边切章节"的 AI 讲解
- PC 端 dev 与 preview 共用 `/api`、`/uploads` 代理；移动端按环境切换接口源

## 快速开始

```bash
# 后端
cd server && npm install && npm run db:init && npm start   # http://127.0.0.1:3000

# PC 端
cd pc-web && npm install && npm run dev                    # http://localhost:5173

# 移动端：用 HBuilderX 打开 mobile/，运行到浏览器或微信开发者工具
```

测试账号：`admin / Admin@2026`（管理员）、`demo / Demo@2026`（普通用户）。

## 说明

- 仓库不含 `node_modules`、`unpackage`、`server/uploads` 素材与构建产物，需按上表自行安装生成；素材见交付素材包。
- 文档中的 AIGC 生成素材均已在《素材来源与授权清单》与《AI 使用声明》中逐条登记。
