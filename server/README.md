# 非遗数字馆 · 服务端（Express + MySQL）

课程《网页前端技术综合大作业》选题的服务端实现。PC 管理端（Vue3 + Element Plus）与移动端（uni-app）共用这一套接口。

## 一、技术栈与约定

| 项 | 选择 |
|---|---|
| 运行环境 | Node.js ≥ 18（实测 22.23.2） |
| 框架 | Express 4 |
| 数据库 | MySQL 8.0，utf8mb4，InnoDB |
| 鉴权 | JWT（Bearer），有效期 7 天，载荷只放 id / role / name |
| 密码 | bcrypt 哈希（cost 10），禁止明文与可逆加密 |
| 查询 | 全量参数化（`?` 占位符），业务代码不允许拼接 SQL |
| 响应 | `{ code, message, data, requestId }`，`code=0` 为成功 |
| 分页 | `page` + `pageSize`，`pageSize` 上限 50，超出按 50 截断 |
| 限流 | 全局 300 次/分/IP；登录与注册 5 次/分/IP |

## 二、本机环境（已配置好，可直接跑）

| 项 | 值 |
|---|---|
| MySQL | 8.4.9，程序目录 `C:\Program Files\MySQL\MySQL Server 8.4` |
| 数据目录 | `C:\Users\ASUS\mysql\data`，配置 `C:\Users\ASUS\mysql\my.ini` |
| 监听 | 127.0.0.1:3306（只监听本机，外网访问不到） |
| 应用账号 | `feiyi` / `Feiyi@2026`（只授权 `feiyi` 库） |
| root 账号 | `root` / `Feiyi@2026` |
| 后端账号 | 管理员 `admin / Admin@2026`、普通用户 `demo / Demo@2026` |
| 库内数据 | 5 个项目、29 个时间轴节点、40 条素材、40 条提示词、2 个用户 |
| 素材 | 41 个文件已拷到 `uploads/heritage/H001—H005`（约 99MB） |

**启动方式**（推荐双击 `启动.cmd`）：

```bat
启动.cmd            :: 自动检查 MySQL → 启动 Express
```

或分两步：

```bash
# 1. 起数据库（MySQL 未注册为 Windows 服务，重启电脑后需手动启动）
"C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --defaults-file="C:\Users\ASUS\mysql\my.ini"

# 2. 起后端
npm start
```

> 想让 MySQL 开机自启：用**管理员** PowerShell 执行
> `& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --install MySQL84 --defaults-file="C:\Users\ASUS\mysql\my.ini"`，
> 之后 `net start MySQL84`。当前环境没有管理员权限，所以先用手动启动。

**冒烟测试**（23 项，覆盖鉴权、分页、注入、审核、幂等等）：

```bash
pwsh scripts/smoke-test.ps1        # 服务启动后执行，最后一行“失败项：0”即全通
```

## 三、手动从零搭建（重装环境时用）

```bash
cd server
npm install                 # 装依赖
copy .env.example .env      # 填数据库密码、JWT_SECRET、IP_SALT
npm run db:init             # 建库建表 + 种子数据 + admin/demo 账号
npm start
```

## 三、素材放置

素材包（桌面 `sucai`）里的文件按下面的路径拷到 `server/uploads/heritage/`，`seed.sql` 里的 `file_path` 就是按这个规则写的：

```
uploads/heritage/
├─ H001/封面.jpg  图集/01_龙首特写.jpg …  音频/讲解.mp3  数字人/首帧.png  数字人/讲解.mp4
├─ H002/ …  H005/
```

启动后静态访问：`http://localhost:3000/uploads/heritage/H001/封面.jpg`。

## 四、目录结构

```
server/
├─ .env.example
├─ db/
│  ├─ schema.sql          9 张表 + 索引 + 外键
│  └─ seed.sql            5 个项目、40 条素材登记、29 个时间轴节点、提示词台账
├─ scripts/init-db.js     一键建库 + 导入 + 建管理员
├─ docs/api.md            接口清单与示例
├─ src/
│  ├─ app.js / server.js
│  ├─ config/             index.js（配置）  db.js（连接池与事务）
│  ├─ middlewares/        auth  error  rateLimit  upload  requestId
│  ├─ utils/              jwt  mask  validate  response  audit
│  ├─ controllers/        auth  item  media  interaction  admin
│  └─ routes/             index  auth  item  me  admin
└─ uploads/heritage/      静态素材目录
```

## 五、与“实验六”的对应关系

实验六做的是前端 Pinia 持久化认证，这里的服务端把那套设计落到真实接口上，两边的字段和语义保持一致，前端可以直接接。

| 实验六的做法 | 服务端的对应实现 |
|---|---|
| `login(account)` 写 token 与 userInfo | `POST /auth/login` 返回 `token` + `user`（含 role、permissions） |
| `getters.isLogin / isAdmin` | 前端据 `token` 与 `user.role` 判断；服务端在 `requireAdmin` 里同样只认 `role` |
| `permissions` 数组不持久化、每次拉取 | `GET /auth/me` 每次返回最新 `permissions`，前端刷新时重新拉 |
| `loginTime` + 30 分钟过期 | 服务端签名里带 `exp`（7 天），过期由 `jwt.verify` 直接判定，回 1003 |
| `checkExpired()` 三种非法情形 | 服务端对应：无令牌 401/1002、令牌损坏或过期 401/1003、用户被禁用 403/1007 |
| AES 加密后落盘 | 服务端不再落盘令牌；密码用 bcrypt 单向哈希，IP 只存加盐 SHA-256 |
| 手机号脱敏 `maskPhone` | `GET /auth/me` 里统一脱敏后返回（138****1234） |

## 六、安全自测六项（对应评分表）

| # | 要验证的点 | 怎么验 |
|---|---|---|
| 1 | 参数化查询 | 在 `title` 搜索框输入 `' OR 1=1 --`，应返回空列表而非全部数据 |
| 2 | 错误不外泄 | 故意断开数据库，接口只回 `5000 服务器开小差了`，响应里没有 SQL 与堆栈 |
| 3 | 鉴权 | 不带令牌访问 `/admin/heritage-items` 得 401；用 demo 账号的令牌访问得 403 |
| 4 | 分页上限 | 请求 `?pageSize=999`，返回 `pageSize=50`，`list.length ≤ 50` |
| 5 | 登录限流 | 连续 6 次错误密码，第 6 次返回 `429 / 1008` |
| 6 | 先审后发 | 提交评论后，`GET /heritage-items/:id/comments` 查不到；审核通过后才出现 |

## 七、前端对接要点

1. 令牌存 Pinia（persist 只放 `token`、`userInfo`、`loginTime`），请求头 `Authorization: Bearer <token>`。
2. 统一拦截 `code`：`1002/1003` 清状态跳登录；`1004` 提示无权限；`1008` 提示稍后再试。
3. 任何展示 AI 素材的位置（列表、详情、播放器、海报）都要显示“AI 生成 / AI 配音”，数据里有 `is_ai` 与 `aiLabel` 可直接用。
4. 评论提交成功后不要本地插入列表，只提示“已提交，审核通过后展示”。

## 八、待办

- [x] 5 条数字人讲解视频已生成、落盘并登记（`avatar_video`，720×1280，8 秒）
- [ ] 生产部署时把 `CORS_ORIGIN` 收窄到真实域名，`JWT_SECRET` 与 `IP_SALT` 换成新的 32 位随机串
- [ ] `uploads/` 建议用 Nginx 直出，Node 只负责鉴权与 API
- [ ] MySQL 注册为 Windows 服务（需管理员权限，命令见第二节）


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
