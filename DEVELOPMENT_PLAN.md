# Food Spin 后续开发方案书

| 项目 | 内容 |
|------|------|
| 项目名称 | Food Spin（美食转转） |
| 文档版本 | v1.0 |
| 编写日期 | 2026-06-21 |
| 适用范围 | 前端（Expo / React Native）+ 后端（Express / TypeScript） |

---

## 1. 项目背景与目标

### 1.1 产品定位

Food Spin 是一款帮助用户**随机决定吃什么**的移动端应用。核心流程：

1. 用户登录并授权定位
2. 搜索附近餐厅，按菜系分组展示（Explore）
3. 转盘随机抽取一个菜系（Spin）
4. 选择 **Dine In（堂食）** 或 **Delivery（外卖）**，跳转 Yelp / DoorDash 并自动带上英文菜系关键词

界面语言：**全英文**（含转盘文案）。

### 1.2 当前阶段定位

项目已完成 **MVP 可演示版本**：前后端联调、Google 登录、转盘流程、外部 App 跳转、Android APK（EAS preview）均已打通。

### 1.3 下一阶段总目标

| 目标 | 说明 |
|------|------|
| **可稳定真机使用** | 不依赖开发者本机局域网 IP；后端可公网访问 |
| **可对外分发** | 正式图标、生产构建、Play Store 或内测分发就绪 |
| **体验可交付** | 错误提示、空状态、加载态、网络异常有清晰反馈 |
| **代码可维护** | 清理死代码、统一配置、补齐文档与基础 CI |

---

## 2. 现状总结（已完成）

### 2.1 功能清单

| 模块 | 状态 | 说明 |
|------|------|------|
| 邮箱注册 / 登录 | ✅ | Firebase Auth |
| Google 登录 | ✅ | expo-auth-session |
| 定位与权限 | ✅ | expo-location |
| 附近餐厅搜索 | ✅ | 后端 Google Places + 菜系分类 |
| Explore 地图/列表 | ✅ | 距离筛选、菜系分组 |
| 转盘随机选菜系 | ✅ | SVG + Reanimated 动画 |
| Dine In → Yelp | ✅ | 浏览器 / App deep link |
| Delivery → DoorDash | ✅ | 浏览器 / App deep link |
| Firebase Admin 鉴权 | ✅ | 后端 Token 校验（凭证齐全时） |
| Android APK 构建 | ✅ | EAS preview profile |
| 开发文档 | ✅ | 根目录 `AGENTS.md` |

### 2.2 技术栈（不变）

- **前端**：Expo SDK 52、React Native 0.76.9、expo-router 4、TypeScript strict
- **后端**：Node.js、Express 4、TypeScript、firebase-admin、axios
- **外部依赖**：Google Places、Yelp Fusion、DoorDash API、Firebase Auth

### 2.3 构建与产物

- EAS 项目：`@cysfire/food-spin-app`
- Preview APK 已生成（约 88 MB），本地副本：`frontend/food-spin-preview.apk`
- `eas.json` 中 `preview` / `production` 的 `EXPO_PUBLIC_API_URL` 仍为局域网地址 `http://192.168.1.2:3000/api`

---

## 3. 已知问题与技术债

### 3.1 阻塞 / 高优先级

| 问题 | 影响 | 根因 |
|------|------|------|
| API 仅局域网可访问 | 离开同一 Wi-Fi 后 App 无法请求后端 | 后端未部署；EAS 环境变量写死 LAN IP |
| Google Places 超时 | Explore 无餐厅数据 | 网络无法访问 Google API（如国内环境 `ETIMEDOUT`） |
| 占位图标 | 品牌形象差；非商店级 | `assets/` 为脚本生成的纯色 PNG |

### 3.2 中优先级

| 问题 | 说明 |
|------|------|
| `results.tsx` 仍存在但 Tab 已隐藏 | 死代码；与「跳转外部 App」产品方向不一致，应删除或归档 |
| Yelp / DoorDash 仅用 Web URL | 未尝试 `yelp://`、`doordash://` 等原生 scheme，体验可优化 |
| `wheel.tsx` 与 `useSpin` 双重随机 | 页面内 `Math.random` 选 index，`useSpin` 内部再次 random，逻辑重复且可能不一致 |
| `eas.json` 含 Firebase 公钥类配置 | 可接受（客户端公开），但 API URL 应分环境管理 |
| 无 iOS 构建验证 | 仅 Android APK 已验证 |
| 无自动化测试 / CI | 回归依赖手工 |

### 3.3 低优先级

| 问题 | 说明 |
|------|------|
| `app.json` 定位权限文案可能重复 | prebuild 后需核对 AndroidManifest |
| 后端 Yelp / DoorDash 路由 | 前端已改走外部 App，后端对应路由使用场景变少 |
| Git 远程与分支策略 | 需确认是否 push 到 GitHub/GitLab 及 PR 流程 |

---

## 4. 开发阶段规划

建议分 **四个阶段**，可按人力并行微调。

```
Phase 1 ──► Phase 2 ──► Phase 3 ──► Phase 4
 基础稳定      体验打磨      生产发布      增强迭代
 (1–2 周)     (1–2 周)      (1 周)       (持续)
```

---

## 5. Phase 1：基础稳定（P0）

**目标**：任意网络环境下，已安装 APK 的用户能完成「登录 → 搜餐厅 → 转盘 → 跳转」全流程。

### 5.1 后端部署

| 任务 | 方案建议 | 验收 |
|------|----------|------|
| 选择托管平台 | Railway / Render / Fly.io / 自有 VPS（任选其一） | `GET /api/health` 公网 200 |
| HTTPS | 平台自带或 Nginx + Let's Encrypt | 前端仅使用 `https://` |
| 环境变量 | 生产 `.env`：Places、Firebase Admin、Yelp、DoorDash | 鉴权非 dev 降级 |
| CORS | 允许 Expo 客户端来源（或 `*` 开发期） | 真机 API 无 CORS 错误 |

### 5.2 前端 API 地址分环境

| 环境 | `EXPO_PUBLIC_API_URL` |
|------|------------------------|
| 本地开发 | `http://<LAN_IP>:3000/api` |
| EAS preview |  staging 后端 HTTPS |
| EAS production | 生产后端 HTTPS |

修改 `eas.json`：preview / production 使用不同 URL；本地仍用 `.env`。

### 5.3 网络与 API 容错

| 任务 | 说明 |
|------|------|
| Explore 错误态 | Google Places 失败时展示英文提示 + Retry |
| 超时配置 | 后端 axios 合理 timeout；返回结构化错误码 |
| 可选：Places 代理 | 若目标用户常处受限网络，评估后端代理或备用数据源（Yelp-only 降级） |

### 5.4 代码清理（小步）

- 删除或移出 `results.tsx` 及相关路由引用
- 统一转盘随机逻辑：仅 `useSpin` 或仅页面层一处 random
- 确认 `npx tsc --noEmit` 前后端均通过

**Phase 1 完成标准**：生产 APK + 公网后端，非开发者 Wi-Fi 下完整跑通主流程。

---

## 6. Phase 2：体验打磨（P1）

**目标**：达到「可给外部用户试用」的体验质量。

### 6.1 视觉与品牌

| 任务 | 说明 |
|------|------|
| 应用图标 | 设计并替换 `icon.png`、`adaptive-icon.png`、`splash-icon.png` |
| Splash / 启动屏 | 与品牌一致 |
| 转盘与 Explore UI | 间距、字体、空状态插画（可选） |

替换图标后执行：`npx expo prebuild --platform android --clean`，再 EAS 构建。

### 6.2 外部 App 跳转增强

| 任务 | 说明 |
|------|------|
| Yelp / DoorDash deep link | 优先尝试 App scheme，失败 fallback Web URL |
| 无 App 提示 | 引导安装或使用浏览器 |

文件：`frontend/services/externalApps.ts`

### 6.3 认证与账户

| 任务 | 说明 |
|------|------|
| 登出入口 | Settings 或 Profile Tab（当前可能缺失） |
| Google 登录错误文案 | 统一英文错误提示 |
| 会话过期 | API 401 时跳转登录 |

### 6.4 转盘与交互

| 任务 | 说明 |
|------|------|
| 动画与结果一致 | 修复双重 random，指针停处 = 选中菜系 |
| 无菜系空态 | Explore 无数据时 Spin 页禁用并提示 |
| DiningModeSheet | 确认 accessibility / 关闭手势 |

**Phase 2 完成标准**：UI 非占位、跳转可靠、主路径无明显逻辑 bug。

---

## 7. Phase 3：生产发布（P1）

**目标**：可重复构建、可版本管理、可内测或上架。

### 7.1 EAS 与签名

| 任务 | 说明 |
|------|------|
| production profile | 更新 API URL、版本号策略 |
| Play App Signing | EAS 管理 keystore 或上传自有 |
| 版本号 | `app.json` version + android versionCode 递增规则 |

### 7.2 配置与安全

| 任务 | 说明 |
|------|------|
| 密钥不进仓库 | 确认 `.env`、`google-services.json` 私钥仅在 EAS Secrets / 托管平台 |
| Firebase | 生产 SHA-1 填入 Firebase Console（Google 登录） |
| 后端 | 关闭 auth 开发降级；限制 CORS |

### 7.3 仓库与协作

| 任务 | 说明 |
|------|------|
| 远程仓库 | push 到 GitHub/GitLab |
| README | 新人 10 分钟启动指南（可精简引用 `AGENTS.md`） |
| 可选 CI | PR 时跑 `tsc` + `expo export` 校验 |

### 7.4 分发

| 渠道 | 说明 |
|------|------|
| Internal testing | EAS 链接 / APK 直装 |
| Google Play | 需隐私政策、商店截图、内容分级 |

**Phase 3 完成标准**：production APK/AAB 可重复构建；至少一种对外分发渠道可用。

---

## 8. Phase 4：增强迭代（P2，按需）

以下为产品增强，不阻塞 MVP 发布。

| 功能 | 价值 | 复杂度 |
|------|------|--------|
| 转盘权重 / 排除菜系 | 个性化 | 中 |
| 历史记录 / 收藏 | 留存 | 中 |
| 多语言（中/英切换） | 扩大用户 | 中 |
| iOS 构建与 TestFlight | 平台覆盖 | 中 |
| 地图选点（非仅 GPS） | 场景扩展 | 中 |
| 后端缓存 Places 结果 | 降 API 成本、提速 | 高 |
| 推送通知（促销/提醒） | 运营 | 高 |

---

## 9. 功能优先级总表

| 优先级 | 功能 / 任务 | 阶段 |
|--------|-------------|------|
| P0 | 后端公网部署 + HTTPS | Phase 1 |
| P0 | EAS 生产 API URL | Phase 1 |
| P0 | API / Places 失败用户可见错误 | Phase 1 |
| P0 | 转盘 random 逻辑统一 | Phase 1 |
| P0 | 删除 dead code（results） | Phase 1 |
| P1 | 正式应用图标 | Phase 2 |
| P1 | Yelp/DoorDash deep link | Phase 2 |
| P1 | 登出与 401 处理 | Phase 2 |
| P1 | production 构建与签名 | Phase 3 |
| P1 | Git 远程 + 基础 CI | Phase 3 |
| P2 | iOS | Phase 4 |
| P2 | 历史 / 权重 / 多语言 | Phase 4 |

---

## 10. 技术方案要点

### 10.1 架构（保持现状）

```
[Expo App] ──HTTPS──► [Express API] ──► Google Places
                │              ├──► Yelp Fusion（可选）
                │              └──► DoorDash API（可选）
                └──► Firebase Auth（客户端）
[Express] ──► Firebase Admin（Token 验证）
[Spin 结果] ──► Linking ──► Yelp / DoorDash（客户端）
```

### 10.2 菜系关键词一致性

- 前端：`frontend/utils/categories.ts`
- 后端：`backend/src/services/categorizer.ts`
- 跳转：`CategoryInfo.name` / `nameEn` → Yelp / DoorDash 搜索词

**任何菜系改名必须两端同步。**

### 10.3 真机调试 checklist

1. 电脑与手机同一 Wi-Fi（仅本地开发）
2. `backend/` 运行 `npm run dev`
3. `frontend/.env` 中 `EXPO_PUBLIC_API_URL` 为电脑局域网 IP
4. 防火墙放行 3000 端口
5. Google Places 需可访问 Google 的网络

### 10.4 构建命令速查

```bash
# 后端
cd backend && npm run dev

# 前端
cd frontend && npm start

# 类型检查
cd frontend && npx tsc --noEmit
cd backend && npx tsc --noEmit

# Android APK（云端）
cd frontend && npx eas-cli build --platform android --profile preview
```

---

## 11. 风险与依赖

| 风险 | 等级 | 缓解措施 |
|------|------|----------|
| Google Places 在目标市场不可用 | 高 | 后端降级 Yelp-only；或部署在可访问 Google 的区域 |
| API 费用超支 | 中 | Places 分页限制、结果缓存、监控调用量 |
| Firebase / Google OAuth 配置错误 | 中 | 按环境分离；SHA-1 与 package name 严格对齐 |
| DoorDash / Yelp 深链变更 | 低 | Web fallback 始终保留 |
| EAS 构建失败 | 低 | 本地 `expo export` 预检；锁定依赖版本 |

---

## 12. 里程碑建议（参考排期）

| 里程碑 | 内容 | 建议时间 |
|--------|------|----------|
| M1 | 后端上线 + preview APK 指向公网 API | 第 1–2 周 |
| M2 | 体验修复 + 正式图标 + deep link | 第 3–4 周 |
| M3 | production 构建 + 内测分发 | 第 5 周 |
| M4 | Play Store 或持续 P2 迭代 | 第 6 周起 |

*以上为单人/part-time 估算；全职可压缩至 2–3 周完成 M1–M3。*

---

## 13. 验收标准（Release Criteria）

发布 preview / production 前需满足：

- [ ] 新用户可完成：注册或 Google 登录 → 授权定位 → 看到餐厅列表 → 转盘 → 选择 Dine In/Delivery → 外部 App 打开且关键词正确
- [ ] 后端 `GET /api/health` 正常；受保护接口无 Token 返回 401
- [ ] 前端、后端 `tsc --noEmit` 无错误
- [ ] EAS Android 构建成功
- [ ] 无占位图标（production）
- [ ] `.env` 与私钥未提交 git
- [ ] 主流程英文文案完整、无中文泄漏（除开发文档）

---

## 14. 附录

### A. 关键路径

| 路径 | 用途 |
|------|------|
| `frontend/app/(tabs)/map.tsx` | Explore |
| `frontend/app/(tabs)/wheel.tsx` | 转盘 |
| `frontend/services/externalApps.ts` | 外部跳转 |
| `frontend/services/auth.ts` | 认证 |
| `backend/src/routes/restaurants.ts` | 餐厅 API |
| `backend/src/middleware/auth.ts` | 鉴权 |
| `frontend/eas.json` | 构建环境变量 |
| `AGENTS.md` | AI / 开发者速查 |

### B. 环境变量清单

**前端**（`frontend/.env` / EAS env）  
`EXPO_PUBLIC_FIREBASE_*`、`EXPO_PUBLIC_API_URL`、`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`

**后端**（`backend/.env`）  
`PORT`、`GOOGLE_PLACES_API_KEY`、`YELP_API_KEY`、`DOORDASH_*`、`FIREBASE_PROJECT_ID`、`FIREBASE_CLIENT_EMAIL`、`FIREBASE_PRIVATE_KEY`

### C. 文档维护

- 架构或 API 变更时同步更新 `AGENTS.md`
- 阶段完成后更新本方案书「现状总结」与优先级表
- 版本号：v1.1、v1.2… 于文首表格记录

---

*本文档供 Food Spin 后续迭代使用；实施顺序可根据业务优先级调整，但建议优先完成 Phase 1 再扩大功能范围。*
