# New Asset Management API

家庭资产管理 App 的服务端。当前 MVP 采用“一套账号对应一套数据”的模式：家庭成员可在不同设备登录同一个账号，共同查看和维护资产。

## 当前范围

- 邮箱账号登录：无密码，账号（邮箱）即唯一标识，未注册的账号在首次登录时自动创建
- 可选的邮箱密码注册（Argon2id 哈希），保留给需要显式建号的场景
- 15 分钟 Access Token
- 每台设备独立、可轮换和撤销的 Refresh Token
- 首次登录或注册时创建与 Flutter App 一致的默认资产/负债分类
- 按登录账号严格隔离的资产、人员、负债、支出和资产持仓 CRUD
- UUID 主键、精确 Decimal 金额、软删除和乐观版本控制
- PostgreSQL 迁移、Swagger、Docker 和健康检查

暂未实现 Dashboard 和快照聚合；这些将在后续迭代中复用相同的数据隔离模式。

## 本地运行

要求 Node.js 24+、npm 和 Docker。

```bash
cp .env.example .env
docker compose up -d postgres
npm install
npm run prisma:generate
npm run prisma:deploy
npm run start:dev
```

服务地址：`http://localhost:3000/api/v1`

本地 PostgreSQL 映射到宿主机 `5433`，避免与常见的本机 `5432` 实例冲突；API 容器内部仍连接 PostgreSQL 的 `5432`。

- 健康检查：`GET /api/v1/health`
- Swagger：`http://localhost:3000/api/docs`
- 注册：`POST /api/v1/auth/register`
- 登录：`POST /api/v1/auth/login`
- 刷新：`POST /api/v1/auth/refresh`
- 单设备退出：`POST /api/v1/auth/logout`
- 资产分类：`GET /api/v1/assets/types`
- 资产：`GET|POST /api/v1/assets`、`GET|PATCH|DELETE /api/v1/assets/:id`
- 人员：`GET|POST /api/v1/persons`、`GET|PATCH|DELETE /api/v1/persons/:id`
- 负债分类：`GET /api/v1/liabilities/types`
- 负债：`GET|POST /api/v1/liabilities`、`GET|PATCH|DELETE /api/v1/liabilities/:id`
- 支出：`GET|POST /api/v1/expenses`、`GET|PATCH|DELETE /api/v1/expenses/:id`
- 资产持仓：`GET|POST /api/v1/assets/:assetId/holdings`、`GET|PATCH|DELETE /api/v1/assets/:assetId/holdings/:id`

金额、价格、数量都使用字符串传输，例如 `"100000.2500"`，避免客户端与服务端之间出现浮点精度损失。更新记录必须提交最近读取到的 `version`；版本过期返回 HTTP 409。

## 验证命令

```bash
npm test
npm run typecheck
npm run prisma:validate
npm run build
docker compose config
```

## 部署到 Sealos

1. 构建并推送本仓库的 Docker 镜像。
2. 在 Sealos 创建 PostgreSQL，并使用集群内部连接地址。
3. 在应用环境变量中设置 `DATABASE_URL`、`JWT_ACCESS_SECRET`、`PORT=3000` 和 `CORS_ALLOWED_ORIGINS`。
4. 将容器端口设为 `3000`，健康检查路径设为 `/api/v1/health`。
5. 为应用启用公网域名和 HTTPS；不要公开 PostgreSQL 端口。
6. 发布前生成至少 32 字节的随机 `JWT_ACCESS_SECRET`，不要使用示例值。

容器启动时执行 `prisma migrate deploy`，成功后再启动 API。生产数据库应配置定期备份，并在正式录入资产前完成一次恢复演练。
