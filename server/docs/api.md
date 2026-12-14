# 非遗数字馆 · 接口文档（v1）

- 前缀：`/api/v1`（下文省略）
- 鉴权：登录后在请求头带 `Authorization: Bearer <token>`
- 响应统一结构：

```json
{ "code": 0, "message": "ok", "data": {}, "requestId": "8f1c…" }
```

- 分页参数：`page`（默认 1）、`pageSize`（默认 10，上限 50）
- 分页响应：`{ "list": [], "total": 0, "page": 1, "pageSize": 10 }`

## 一、接口总表（39 个）

| 模块 | 编号 | 方法 | 路径 | 说明 | 权限 |
|---|---|---|---|---|---|
| 认证 | A01 | POST | /auth/register | 注册，用户名 4-20 位，密码 8-20 位含字母数字 | 公开（限流 5/分） |
| 认证 | A02 | POST | /auth/login | 登录，返回 token 与用户信息 | 公开（限流 5/分） |
| 认证 | A03 | GET | /auth/me | 当前用户信息（手机号脱敏、权限码） | 登录 |
| 认证 | A04 | POST | /auth/logout | 退出（语义接口，前端清本地令牌） | 登录 |
| 项目 | H01 | GET | /heritage-items | 项目列表，支持 keyword、category | 公开 |
| 项目 | H02 | GET | /heritage-items/:id | 项目详情（含是否已收藏/点赞） | 公开（带令牌更完整） |
| 项目 | H03 | GET | /heritage-items/:id/timeline | 时间轴节点 | 公开 |
| 项目 | H04 | GET | /heritage-items/:id/media | 封面、图集、音频、数字人视频 | 公开 |
| 项目 | H05 | GET | /admin/heritage-items | 后台列表（含草稿、下架） | 管理员 |
| 项目 | H06 | POST | /admin/heritage-items | 新建项目（默认草稿） | 管理员 |
| 项目 | H07 | PUT | /admin/heritage-items/:id | 编辑项目 | 管理员 |
| 项目 | H08 | PATCH | /admin/heritage-items/:id/status | 上下架 | 管理员 |
| 项目 | H09 | DELETE | /admin/heritage-items/:id | 软删除 | 管理员 |
| 时间轴 | T01 | GET | /admin/heritage-items/:id/timeline | 后台时间轴 | 管理员 |
| 时间轴 | T02 | POST | /admin/heritage-items/:id/timeline | 新增节点 | 管理员 |
| 时间轴 | T03 | PUT | /admin/timeline-nodes/:id | 编辑节点 | 管理员 |
| 时间轴 | T04 | DELETE | /admin/timeline-nodes/:id | 删除节点 | 管理员 |
| 时间轴 | T05 | PATCH | /admin/heritage-items/:id/timeline/sort | 拖拽后整体提交顺序 | 管理员 |
| 素材 | M01 | GET | /admin/media-assets | 素材列表（按项目/角色筛选） | 管理员 |
| 素材 | M02 | POST | /admin/media-assets | 素材登记（AI 素材必须填 prompt_id） | 管理员 |
| 素材 | M03 | PUT | /admin/media-assets/:id | 修改素材元信息 | 管理员 |
| 素材 | M04 | DELETE | /admin/media-assets/:id | 删除素材记录 | 管理员 |
| 素材 | M05 | POST | /admin/uploads | 上传文件（jpg/png/webp/mp3/mp4，≤20MB） | 管理员 |
| 收藏 | F01 | POST | /heritage-items/:id/favorite | 收藏（幂等） | 登录 |
| 收藏 | F02 | DELETE | /heritage-items/:id/favorite | 取消收藏 | 登录 |
| 收藏 | F03 | GET | /me/favorites | 我的收藏 | 登录 |
| 收藏 | F04 | POST | /heritage-items/:id/like | 点赞（幂等） | 登录 |
| 收藏 | F05 | DELETE | /heritage-items/:id/like | 取消点赞 | 登录 |
| 评论 | C01 | POST | /heritage-items/:id/comments | 提交评论（入库即待审） | 登录 |
| 评论 | C02 | GET | /heritage-items/:id/comments | 已通过评论列表 | 公开 |
| 评论 | C03 | GET | /me/comments | 我的评论（含状态与驳回原因） | 登录 |
| 评论 | C04 | DELETE | /me/comments/:id | 删除自己的评论 | 登录 |
| 审核 | R01 | GET | /admin/comments?status=0 | 审核队列，默认待审 | 管理员 |
| 审核 | R02 | PATCH | /admin/comments/:id/audit | 通过 / 驳回（驳回必须填原因） | 管理员 |
| 审核 | R03 | GET | /admin/audit-logs | 操作日志 | 管理员 |
| 浏览 | V01 | POST | /heritage-items/:id/view | 记录浏览（同天同类只计一次） | 登录 |
| 浏览 | V02 | GET | /me/recent-views | 最近浏览（最多 20 条） | 登录 |
| 统计 | S01 | GET | /admin/stats/overview | 总览计数 | 管理员 |
| 统计 | S02 | GET | /admin/stats/trend?days=7 | 近 7/30 天趋势 | 管理员 |

## 二、关键接口示例

### A02 登录

```http
POST /api/v1/auth/login
Content-Type: application/json

{ "username": "demo", "password": "Demo@2026" }
```

```json
{
  "code": 0,
  "message": "登录成功",
  "data": {
    "token": "eyJhbGciOi…",
    "user": {
      "id": 2, "username": "demo", "nickname": "演示用户",
      "role": "user", "phone": "", "permissions": ["favorite:write", "comment:write"]
    }
  },
  "requestId": "…"
}
```

错误：密码错 → `401 / 1005 用户名或密码错误`；锁定 → `403 / 1007`；6 次/分 → `429 / 1008`。

### H01 项目列表

```http
GET /api/v1/heritage-items?page=1&pageSize=10&keyword=菊花&category=民俗
```

```json
{
  "code": 0,
  "data": {
    "list": [{
      "id": 2, "item_code": "H002", "title": "小榄菊花会", "category": "民俗",
      "level": "国家级", "region": "广东中山",
      "summary": "以艺菊栽培与造景为核心的民间花会……",
      "cover_path": "H002/封面.jpg", "cover_url": "/uploads/heritage/H002/封面.jpg",
      "view_count": 0, "favorite_count": 0, "like_count": 0, "comment_count": 0,
      "sort_no": 20
    }],
    "total": 1, "page": 1, "pageSize": 10, "pageSizeLimit": 50
  }
}
```

`pageSize` 超过 50 时按 50 返回；`keyword` 最长 32 字。

### H04 素材列表（AI 标识的依据）

```json
{
  "code": 0,
  "data": {
    "itemId": 1,
    "list": [
      { "id": 1, "file_path": "H001/封面.jpg", "file_type": "image", "media_role": "cover",
        "is_ai": 1, "ai_platform": "Seedream 5.5", "url": "/uploads/heritage/H001/封面.jpg", "aiLabel": "AI 生成" },
      { "id": 6, "file_path": "H001/音频/讲解.mp3", "file_type": "audio", "media_role": "narration",
        "is_ai": 1, "duration": "约 55s", "url": "/uploads/heritage/H001/音频/讲解.mp3", "aiLabel": "AI 生成" }
    ]
  }
}
```

前端直接用 `aiLabel` 渲染角标，不要靠文件名判断。

### C01 提交评论

```http
POST /api/v1/heritage-items/1/comments
Authorization: Bearer <token>

{ "content": "时间轴做得很清楚，孩子看懂了。" }
```

```json
{ "code": 0, "message": "评论已提交，审核通过后展示", "data": { "id": 12, "status": 0 } }
```

预检失败：`6001` 内容为空或超 300 字；`6002` 含链接、联系方式或敏感词。

### R02 审核评论

```http
PATCH /api/v1/admin/comments/12/audit
{ "status": 1, "remark": "内容正常" }
```

- `status=1` 通过：`comment_count + 1`，前台立刻可见
- `status=2` 驳回：`remark` 至少 2 个字，否则 `6004`
- 重复审核：`6003 该评论已审核`

### T05 时间轴排序

```http
PATCH /api/v1/admin/heritage-items/1/timeline/sort

{ "ids": [101, 102, 103, 104, 105, 106] }
```

按数组顺序把 `sort_no` 写成 10、20、30…，一个事务内完成。

## 三、错误码

| code | HTTP | 含义 | 前端处理 |
|---|---|---|---|
| 0 | 200 | 成功 | — |
| 1001 | 400 | 参数不合法 | 按 message 提示具体字段 |
| 1002 | 401 | 未登录 / 缺令牌 | 跳登录页 |
| 1003 | 401 | 令牌无效或过期 | 清本地状态后跳登录 |
| 1004 | 403 | 权限不足 | 提示“无权限”，管理员入口隐藏 |
| 1005 | 401 | 用户名或密码错误 | 表单下方提示，不区分是哪个错 |
| 1006 | 409 | 用户名已被占用 | 注册表单提示 |
| 1007 | 403 | 账号被禁用 | 提示联系管理员 |
| 1008 | 429 | 请求过于频繁 | 提示稍后重试，禁用按钮 60 秒 |
| 1009 | 400 | 分页参数越界 | 重置为第 1 页 |
| 2001 | 404 | 资源不存在或已下架 | 显示空态 |
| 2002 | 409 | 数据重复 | 提示已存在 |
| 6001 | 400 | 评论内容不合规 | 按提示改写 |
| 6002 | 400 | 评论含链接或敏感词 | 提示去掉链接 |
| 6003 | 409 | 评论已审核 | 刷新审核队列 |
| 6004 | 400 | 驳回未填原因 | 弹出原因输入框 |
| 9001 | 415 | 上传类型不支持 | 提示允许格式 |
| 9002 | 413 | 文件过大 | 提示 ≤20MB |
| 5000 | 500 | 服务器异常 | 提示稍后重试，可把 requestId 提供给开发 |

## 四、curl 速查

```bash
# 健康检查
curl http://localhost:3000/health

# 登录并取令牌（Windows 用 PowerShell 时把 \ 续行去掉）
curl -X POST http://localhost:3000/api/v1/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"username\":\"admin\",\"password\":\"Admin@2026\"}"

# 带令牌访问后台
curl http://localhost:3000/api/v1/admin/comments?status=0 ^
  -H "Authorization: Bearer <token>"

# 上传素材
curl -X POST http://localhost:3000/api/v1/admin/uploads ^
  -H "Authorization: Bearer <token>" ^
  -F "itemCode=H001" -F "file=@D:\sucai\01_醉龙\封面.jpg"
```
