# Food Spin 部署教程（Debian 13）

本文涵盖：服务器环境准备 → 后端 / H5 / 管理端部署 → Nginx + HTTPS → Android 打包。

架构一览：

```
用户浏览器/App ──HTTPS──> Nginx ──静态文件──> h5/dist（用户端）
                            │            └─> admin/dist（管理端，独立子域）
                            └──反代 /api──> Node 后端 (127.0.0.1:3000) ──> MySQL 8 (Docker)
```

## 一、服务器环境准备

以下命令均以 root（或加 `sudo`）在 Debian 13 上执行。

### 1. 系统更新与基础工具

```bash
apt update && apt upgrade -y
apt install -y curl git ufw
```

### 2. 安装 Node.js 20（NodeSource 源）

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
node -v   # v20.x
```

### 3. 安装 Docker（用于运行 MySQL 8）

Debian 13 官方源只有 MariaDB，本项目按 MySQL 8 开发，建议直接用 Docker 跑官方 `mysql:8` 镜像（项目自带 `docker-compose.yml`，会自动执行 `server/sql/schema.sql` 建表）。

```bash
# Docker 官方 apt 源
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
  https://download.docker.com/linux/debian $(. /etc/os-release && echo $VERSION_CODENAME) stable" \
  > /etc/apt/sources.list.d/docker.list
apt update
apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
docker compose version
```

> 已有 MySQL 8 实例（或坚持用 MariaDB 10.11+）可跳过此步，手动执行 `server/sql/schema.sql` 建表即可。

### 4. 安装 Nginx 并配置防火墙

```bash
apt install -y nginx
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
```

注意：**不要**对外放通 3306。建议把 `docker-compose.yml` 的端口映射改为仅本机：

```yaml
ports:
  - "127.0.0.1:3306:3306"
```

## 二、获取代码

```bash
mkdir -p /opt && cd /opt
git clone <你的仓库地址> food-spin
cd food-spin
# 或者用 rsync/scp 从本机上传整个项目目录（不要传 node_modules）
```

## 三、部署后端（server）

```bash
cd /opt/food-spin/server
cp .env.example .env
nano .env
```

`.env` 必改项：

| 变量 | 说明 |
|------|------|
| `JWT_SECRET` | 生产必须换成足够长的随机串 |
| `DB_*` | 与 docker-compose 一致（默认 `foodspin / foodspin123 / food_spin`），生产请改密码并同步修改 `docker-compose.yml` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 初始管理员账号，仅在 admins 表为空时播种；首次登录后请在后台改密 |
| `GOOGLE_PLACES_API_KEY` | 不填则餐厅接口返回 mock 数据 |
| `ADS_CLIENT` / `ADS_SLOT` | 不填则客户端不渲染广告 |

启动数据库并验证表已建好：

```bash
cd /opt/food-spin
docker compose up -d
docker exec food-spin-mysql mysql -ufoodspin -pfoodspin123 food_spin -e "show tables;"
```

安装依赖、构建：

```bash
cd /opt/food-spin/server
npm ci
npm run build        # 产出 dist/
```

用 systemd 托管（比 pm2 更省事，无需额外依赖）：

```bash
cat > /etc/systemd/system/foodspin.service <<'EOF'
[Unit]
Description=Food Spin API server
After=network.target docker.service
Wants=docker.service

[Service]
WorkingDirectory=/opt/food-spin/server
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production
# 建议用普通用户运行（先 useradd -r foodspin 并 chown -R foodspin /opt/food-spin）
# User=foodspin

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now foodspin
curl http://127.0.0.1:3000/api/health   # 期望返回 {"ok":true,...}
```

排错看日志：`journalctl -u foodspin -f`

## 四、构建并部署前端（h5 + admin）

### 1. 用户端 H5

`VITE_API_URL` 会在构建时被打进静态文件，**构建前**必须指向线上地址：

```bash
cd /opt/food-spin/h5
cp .env.example .env
nano .env
```

```dotenv
# 与 Nginx 站点同域，走反代
VITE_API_URL=https://spin.example.com/api
VITE_GOOGLE_MAP_KEY=你的地图key（可留空，显示占位图）
```

```bash
npm ci
npm run build        # 产出 h5/dist
```

### 2. 管理端 admin

管理端请求 `/api` 用的是相对路径（同源），无需改配置，直接构建：

```bash
cd /opt/food-spin/admin
npm ci
npm run build        # 产出 admin/dist
```

### 3. Nginx 站点配置

管理端使用 history 路由且 base 为 `/`，**不要挂子路径**，用独立子域（如 `admin.example.com`）最省事。先解析好两个域名再写配置：

```bash
cat > /etc/nginx/sites-available/foodspin <<'EOF'
# 用户端 H5
server {
    listen 80;
    server_name spin.example.com;
    root /opt/food-spin/h5/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;   # history 路由回退
    }
}

# 管理端
server {
    listen 80;
    server_name admin.example.com;
    root /opt/food-spin/admin/dist;
    index index.html;

    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
EOF

ln -s /etc/nginx/sites-available/foodspin /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
```

### 4. HTTPS（Certbot）

App 内 WebView 默认禁止明文 HTTP，**上线必须配 HTTPS**：

```bash
apt install -y certbot python3-certbot-nginx
certbot --nginx -d spin.example.com -d admin.example.com
# 证书会自动续期，可用 certbot renew --dry-run 验证
```

配好后把 `h5/.env` 的 `VITE_API_URL` 确认为 `https://...`，若改过需重新 `npm run build`。

## 五、验证

```bash
curl https://spin.example.com/api/health          # 后端 + 反代
curl -I https://spin.example.com/                 # H5 页面
curl -I https://admin.example.com/                # 管理端
systemctl status foodspin                         # 服务状态
```

浏览器打开 `https://admin.example.com`，用 `admin / admin123`（或你设置的账号）登录，登录后立即在「修改密码」中改密。

## 六、Android 打包（在开发机上操作，Windows）

打包在你自己的电脑上做，不需要在服务器上装 Android 环境。

### 1. 环境准备

- 安装 **Android Studio**（含 Android SDK、SDK Platform、SDK Build-Tools；安装向导默认勾选项即可）。
- JDK 17：Android Studio 自带（`Android Studio/jbr`），Gradle 会自动用它，无需单独安装。

### 2. 指向线上后端

App 内的 API 地址在**构建时**固化，打包前改 `h5/.env`：

```dotenv
VITE_API_URL=https://spin.example.com/api
```

> 必须是 HTTPS。若临时用 HTTP 调试，WebView 会拦截明文请求，需要额外配 `networkSecurityConfig`，测试环境不建议。

### 3. 构建 Web 资源并同步到 Android 工程

```bash
cd h5
npm ci
npm run build
npx cap sync android      # 首次使用先 npx cap add android（仓库已初始化过则跳过）
```

### 4. 打 Debug APK（快速真机测试）

命令行方式（无需打开 Android Studio）：

```bash
cd android
gradlew assembleDebug
# 产物：h5/android/app/build/outputs/apk/debug/app-debug.apk
```

或 `npx cap open android` 打开 Android Studio，菜单 **Build > Build App Bundle(s)/APK(s) > Build APK(s)**。

把 APK 传到手机安装即可（手机需允许安装未知来源应用）。

### 5. 打 Release 包（正式发布）

1. 生成签名密钥（只需一次，**妥善保管 keystore 和密码**，丢失将无法更新已发布的应用）：

   ```bash
   keytool -genkey -v -keystore foodspin.keystore -alias foodspin -keyalg RSA -keysize 2048 -validity 10000
   ```

2. `npx cap open android` 打开 Android Studio，菜单 **Build > Generate Signed App Bundle / APK**：
   - 上架 Google Play 选 **Android App Bundle (.aab)**；侧载分发选 **APK**。
   - 选择刚生成的 `foodspin.keystore`，输入密码，选 `release`，Finish。
3. 产物在 `h5/android/app/release/` 下。

### 6. 改代码后的更新流程

```bash
cd h5
npm run build && npx cap sync android
# 再重复第 4 或第 5 步；发版时记得在 android/app/build.gradle 里递增 versionCode
```

## 七、日常运维速查

```bash
# 后端
systemctl restart foodspin
journalctl -u foodspin -n 100 --no-pager

# 数据库
docker compose -f /opt/food-spin/docker-compose.yml ps
docker exec -it food-spin-mysql mysql -ufoodspin -p food_spin

# 代码更新后重新部署
cd /opt/food-spin && git pull
(cd server && npm ci && npm run build) && systemctl restart foodspin
(cd h5 && npm ci && npm run build)        # 改了 h5 才需要
(cd admin && npm ci && npm run build)     # 改了 admin 才需要
nginx -t && systemctl reload nginx
```

## 常见问题

- **`curl /api/health` 不通**：`journalctl -u foodspin` 看后端日志，多为数据库未启动或 `.env` 的 DB 配置与 compose 不一致。
- **页面 502**：后端没起来，或 Nginx `proxy_pass` 端口不对。
- **App 能开但接口全失败**：`VITE_API_URL` 打进去的是旧地址（改 `.env` 后必须重新 `npm run build && npx cap sync android`），或用了 HTTP 明文被拦截。
- **管理端刷新 404**：`try_files ... /index.html` 没配，或把 admin 挂到了子路径下（应使用独立子域）。
