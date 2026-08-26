# Food Spin（美食转转）— H5 版

帮助用户**随机决定吃什么**的应用。H5 用户端（Vue 3）+ Express 后端（MySQL）+ 管理端（Vue 3），可通过 Capacitor 打包为 Android App。

## 目录

| 目录 | 说明 |
|------|------|
| `h5/` | 用户端 H5（Vue 3 + Vite + Vant + Capacitor），中文界面 |
| `server/` | 后端 API（Express + TypeScript + MySQL） |
| `admin/` | 管理端（Vue 3 + Element Plus + ECharts），中文界面 |
| `docker-compose.yml` | 开发用 MySQL 8 |

## 快速启动（开发）

前置：Node.js 18+，Docker（或自有 MySQL 8）。

```bash
# 1. 启动 MySQL（自动执行 server/sql/schema.sql 建表）
#    没有 Docker 时，可使用任意 MySQL 8 实例：手动执行 server/sql/schema.sql，
#    并在 server/.env 中配置对应的 DB_HOST/DB_USER/DB_PASSWORD
docker compose up -d

# 2. 后端（默认 http://localhost:3000）
cd server
cp .env.example .env      # 按需填写 Google/广告 key；不填则餐厅走 mock 数据
npm install
npm run dev

# 3. 用户端 H5（默认 http://localhost:5173）
cd h5
cp .env.example .env
npm install
npm run dev

# 4. 管理端（默认 http://localhost:5174）
cd admin
npm install
npm run dev
```

默认管理员账号：`admin / admin123`（可用 `server/.env` 中 `ADMIN_USERNAME` / `ADMIN_PASSWORD` 覆盖，仅在 admins 表为空时初始化）。登录后可在管理后台侧边栏「修改密码」中更改密码。

## 打包 Android APK（Capacitor）

前置：安装 Android Studio（含 SDK）。

```bash
cd h5
npm run build
npx cap sync android
npx cap open android   # 在 Android Studio 中 Build > Build APK
```

首次使用需先 `npx cap add android`（已初始化过则跳过）。App 内访问的后端地址由 `h5/.env` 的 `VITE_API_URL` 决定，打包前改为公网 HTTPS 地址。

> 服务器（Debian）完整部署与 Android 签名打包流程见 [DEPLOYMENT.md](DEPLOYMENT.md)。

## 第三方接口配置（server/.env）

| 变量 | 用途 | 未配置时行为 |
|------|------|--------------|
| `GOOGLE_PLACES_API_KEY` | Google Places 附近餐厅（结果按 zh-CN 返回） | 自动降级 mock |
| `ADS_CLIENT` / `ADS_SLOT` | Google Ad（adsbygoogle） | 广告位不渲染，接口保留 |

H5 端地图 SDK key 在 `h5/.env`（`VITE_GOOGLE_MAP_KEY`），未配置时地图区域显示纯 CSS 占位图。

## 界面语言

- H5 界面固定为中文（zh-CN），Google Places 结果也按中文请求。
- 菜系展示名使用中文（披萨、寿司等），但上报统计与 Yelp/DoorDash 外链关键词始终使用英文名。

## 验证

```bash
cd server && npm run typecheck
cd h5 && npm run typecheck && npm run build
cd admin && npm run typecheck && npm run build
curl http://localhost:3000/api/health
```

## 注意事项

- 本机用户级 `~/.npmrc` 若配置了 `global=...` 会导致 `npm install` 变成全局安装；三个子目录已内置 `.npmrc`（`global=false`）规避，正常 `npm install` 即可。
- 管理端为独立前端工程，开发时通过 vite proxy 将 `/api` 转发到 `http://localhost:3000`；生产部署时将 `admin/dist` 交给任意静态服务器并反代 `/api`。

详细架构见 `DEVELOPMENT_PLAN.md` 与各子目录 `.env.example` 注释。
