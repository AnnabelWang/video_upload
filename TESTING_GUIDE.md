# VideoVault 测试指南

## 前置条件

1. Docker 中运行 PostgreSQL 和 Redis：
   ```bash
   docker-compose up -d postgres redis
   ```

2. 启动后端（端口 4000）和前端（端口 3000）：
   ```bash
   cd backend && npm run dev
   cd frontend && npm run dev
   ```

3. 初始化种子数据：
   ```bash
   cd backend && npx ts-node src/scripts/seed.ts
   ```

### 测试账号

| 角色 | 邮箱 | 密码 |
|------|-------|------|
| Admin | admin@videoupload.com | Admin@123456 |
| Uploader | uploader@test.com | Test@123456 |
| Viewer | viewer@test.com | Test@123456 |

---

## 第一步：系统健康检查

浏览器访问 http://localhost:4000/health ，应返回：

```json
{ "status": "ok", "timestamp": "..." }
```

---

## 第二步：认证流程

| # | 测试项 | 操作 | 预期结果 |
|---|--------|------|----------|
| 1 | 登录 | 访问 `/login`，输入 admin 账号 | 跳转到 Dashboard，显示 "Welcome back, System Admin" |
| 2 | 注册 | 访问 `/register`，填写新用户信息 | 注册成功，跳转到登录页 |
| 3 | 登出 | Dashboard 侧栏底部点击登出 | 返回首页 |
| 4 | Token 刷新 | 登录后等待 15 分钟 | 页面自动刷新 token，不会掉线 |
| 5 | 忘记密码 | 访问 `/forgot-password`，输入邮箱 | 接口返回成功（未配 SMTP 时不会发邮件） |

---

## 第三步：角色权限（RBAC）

用三个不同角色账号分别登录，对比界面差异：

### Admin（admin@videoupload.com）
- ✅ Dashboard、Upload、Video Library
- ✅ **Admin 面板**：用户管理、视频审核、存储统计

### Uploader（uploader@test.com）
- ✅ Dashboard、Upload、Video Library
- ❌ 看不到 Admin 面板

### Viewer（viewer@test.com）
- ✅ Dashboard、Video Library（只读）
- ❌ 看不到 Upload 页面
- ❌ 看不到 Admin 面板

---

## 第四步：上传功能（需 OSS 可用）

| # | 测试项 | 操作 | 预期结果 |
|---|--------|------|----------|
| 1 | 正常上传 | Uploader 登录 → Upload → 拖拽视频文件 | 进度条正常推进，上传成功 |
| 2 | 断点续传 | 上传到一半断网或刷新 | 恢复后从断点继续上传 |
| 3 | 并发上传 | 同时拖入多个文件 | 队列展示，最多 3 个并发 |
| 4 | 大文件 | 上传 >100MB 文件 | 自动分片（5MB/片），正常完成 |
| 5 | 格式限制 | 上传非视频文件（如 .txt） | 前端拦截并提示 |

> ⚠️ OSS 凭证未配置时，上传会在初始化阶段报错，这是正常的。

---

## 第五步：API 接口测试（Postman / curl）

以下接口不依赖 OSS，可直接测试：

### 1. 登录获取 Token

```bash
curl -X POST http://localhost:4000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@videoupload.com\",\"password\":\"Admin@123456\"}"
```

响应中获取 `accessToken`，后续请求使用。

### 2. 查看当前用户

```bash
curl http://localhost:4000/api/auth/me ^
  -H "Authorization: Bearer <accessToken>"
```

### 3. 获取视频列表

```bash
curl http://localhost:4000/api/videos ^
  -H "Authorization: Bearer <accessToken>"
```

### 4. 存储统计

```bash
curl http://localhost:4000/api/videos/storage/stats ^
  -H "Authorization: Bearer <accessToken>"
```

### 5. Admin - 用户列表

```bash
curl http://localhost:4000/api/admin/users ^
  -H "Authorization: Bearer <accessToken>"
```

### 6. Admin - 修改用户角色

```bash
curl -X PATCH http://localhost:4000/api/admin/users/3/role ^
  -H "Content-Type: application/json" ^
  -H "Authorization: Bearer <accessToken>" ^
  -d "{\"role\":\"uploader\"}"
```

---

## 第六步：Admin 管理面板

以 Admin 登录后，在侧栏中依次测试：

| 页面 | 测试点 |
|------|--------|
| User Management | 查看用户列表、修改角色、停用/启用账号 |
| Video Moderation | 查看所有用户的视频列表 |
| Storage Stats | 查看全局存储使用情况 |

---

## 第七步：安全性测试

| # | 测试项 | 方法 | 预期结果 |
|---|--------|------|----------|
| 1 | 无 Token 访问 | 不带 Authorization 请求 `/api/videos` | 返回 401 Unauthorized |
| 2 | 越权访问 | 用 Viewer 的 token 请求 `/api/admin/users` | 返回 403 Forbidden |
| 3 | 速率限制 | 1 分钟内连续登录 >5 次 | 触发 429 Too Many Requests |
| 4 | 过期 Token | 使用一个过期的 token 请求 | 返回 401 |

---

## 环境信息

| 组件 | 说明 |
|------|------|
| VM（42.121.167.205） | 部署用服务器，代码中不涉及，仅用 SSH 登录部署 |
| OSS 凭证 | 写在 `backend/.env` 中，代码通过环境变量读取 |
| PostgreSQL | Docker 容器运行，密码 `postgres123` |
| Redis | Docker 容器运行，默认无密码 |
