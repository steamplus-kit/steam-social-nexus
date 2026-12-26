# Steam Social Nexus — Steam 好友动态与社交中心

![Steam Social Nexus 首图](assets/readme-hero.png)

> **看懂你的社交圈，玩转 Steam 社交中心。**
> 集好友动态美化、瀑布流浏览、7 维社交分析大盘、成就墙、好友排行与游戏比对于一体的 Steam 社区用户脚本。

![版本](https://img.shields.io/badge/version-4.44.0-3b82f6)
![数据层 Core](https://img.shields.io/badge/Core-2.10.0-0891b2)
![界面层 Center](https://img.shields.io/badge/Center-3.13.1-0d9488)
![许可证](https://img.shields.io/badge/license-MITNC--1.0-22c55e)
![离线测试](https://img.shields.io/badge/tests-9%2F9%20suites%20passing-brightgreen)

- **主脚本**：[`steam-activity-modern.user.js`](steam-activity-modern.user.js)（Steam 好友动态与社交中心）
- **一键安装（raw 直链）**：<https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/steam-activity-modern.user.js>
- **开源仓库**：<https://github.com/SmallRob/steam-social-nexus>
- **开源协议**：MIT + NO CLAUDE License（`MITNC-1.0` / SPDX `LicenseRef-MITNC-1.0`），详见 [LICENSE](LICENSE)

---

## 目录

- [界面预览](#界面预览)
- [核心功能](#核心功能)
- [安装与快速上手](#安装与快速上手)
- [自包含依赖说明](#自包含依赖说明)
- [与 SGLV（Steam 游戏库查看器）的关系](#与-sglvsteam-游戏库查看器的关系)
- [轻量纯美化变体](#轻量纯美化变体)
- [数据与隐私边界](#数据与隐私边界)
- [本地开发与测试](#本地开发与测试)
- [项目结构](#项目结构)
- [开源协议](#开源协议)

---

## 界面预览

> 以下截图均由仓库自带的离线预览夹具（`test/preview*.html`，内置模拟 API 响应）在真实无头浏览器中渲染生成，**展示的是夹具假数据**，仅用于呈现界面布局与交互形态。

| 深度大盘 | 玩家画像 |
| :---: | :---: |
| ![深度大盘](assets/screenshots/dashboard.png) | ![玩家画像](assets/screenshots/profile.png) |

| 我的成就 | 游戏比对 |
| :---: | :---: |
| ![我的成就](assets/screenshots/wall.png) | ![游戏比对](assets/screenshots/compare.png) |

---

## 核心功能

### 1. 好友动态页焕新与高效浏览

适配 `https://steamcommunity.com/id/<你的ID>/home/` 与 `https://steamcommunity.com/profiles/<你的SteamID64>/home/`：

- **玻璃拟态卡片与紧凑布局**：深色科技风卡片、截图圆角与悬停反馈、两列好友列表与游戏库面板。
- **多种瀑布流模式**：瀑布流 / 纯图模式 / 好友热门聚合（同一游戏购买与截图达到阈值自动聚类），滚动懒加载与分批渲染。
- **纯图与高清原图体验**：先加载压缩图保证流畅、可见区域并发换高清原图；纯图模式支持一键**导出原图清单**。
- **增强图片查看器**：翻转（`H`）、长图滚动（`V`）、宽度适应（`W`）、复位（`0`）等快捷键；支持按类型**批量点赞**（左键开始/停止，`Shift` + 左键打开配置）。
- **12 个核心标签筛选与搜索排序**：「我的游戏」与好友「游戏库」面板支持关键字搜索、多维排序与 12 个核心标签快速过滤。
- **文件详情页浮层**：在 `steamcommunity.com/sharedfiles/filedetails*` 页面提供增强图片查看浮层。

### 2. 社交中心：7 大分析页签

点击页面右侧边缘拉手即可滑出**侧边窗口**（默认宽 `min(600px, 100vw)`，不锁页面滚动、不打断浏览），顶栏可一键切换**全屏模式**并记住偏好；顶栏齿轮直达设置（API Key / SteamID / 缓存清理），顶栏 `?` 随时打开 3 步上手指南。

| 页签 | 说明 |
| --- | --- |
| **深度大盘** | 好友总数与上限估算、在线 / 游戏中人数、近两周好友时长排行、热门游戏分布、好友位使用与资料公开率等 KPI；附 3 步上手清单。 |
| **玩家画像** | 给任意好友或本人画像素级侧写：称号与稀有度 Hero、未开封率与吃灰价值、库存概览 KPI、6 维人格雷达（含成就品味）、时长阶梯、个人吃灰榜、被冷落的神作与最亏/最值榜。 |
| **我的成就** | 只讲自己的成就墙：稀有度五档分布、近 120 天解锁日历热力图、稀有成就徽章、完美通关墙、游戏卡阵；**全球保守分位**横幅、**缺口分析三卡**（临门一脚 / 最容易补 / 最难啃）、**免 Key 全球成就档案**（输入任意 AppID 查定义/图标/描述/全球完成率并对比本人进度）、导出 CSV（Excel 中文直开）与自包含 HTML。 |
| **好友数据** | 好友名单总表，支持搜索、排序、刷新、好友天数与等级查看、资料公开状态与好友数统计，支持抽屉查看单人详情。 |
| **好友排行** | 好友多维排行榜与「谁有这款游戏」排游戏视图（按好友拥有数排游戏、阈值可调、展开查看拥有者），附覆盖率说明。 |
| **成就排行** | 好友圈成就总榜（战力 / 猎手指数归一化口径）与近 7 天解锁、稀有成就（<5%）、完美通关（按最难款排序）、最近在玩完成率分榜；有 Key 走轻量 WebAPI 全量，无 Key 走 SSR 限速轮转采样并显示覆盖率。 |
| **游戏比对** | 一对一（韦恩图 + 占比条 + 时长对比）、多人交集（胶囊选人 + 共同游戏占比）与单游戏（谁玩得最多）三种模式，选人或输入游戏名即自动计算。 |

### 3. 友好的新手与键盘体验

- 首次打开自动弹出「3 步上手」引导（填 Key → 刷名单 → 补索引），缺 Key / 缺索引的空状态全部附带一键跳转按钮。
- 支持键盘操作：`←` / `→` 切换页签，`Tab` 焦点圈定，`Esc` 逐层关闭（指南 → 选择器 → 搜索词 → 社交中心）。

---

## 安装与快速上手

### 环境要求

1. 现代桌面浏览器（Chrome / Edge / Firefox 等）+ 用户脚本管理器：
   - **[ScriptCat（脚本猫）](https://scriptcat.org/)** 或 **Tampermonkey**（推荐 ScriptCat，兼容 `GM_*` 与资源预载）。
2. 能够正常访问 GitHub Raw（`raw.githubusercontent.com`）以下载 `@require` 库与 `@resource` 数据。

### 安装方式

- **在线安装**：用浏览器直接打开下面的 raw 链接，脚本管理器会识别并弹出安装页：
  <https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/steam-activity-modern.user.js>
- **本地 HTTP 安装**（开发调试）：
  ```bash
  git clone https://github.com/SmallRob/steam-social-nexus.git
  cd steam-social-nexus
  # 任选一种本地静态服务器，例如：
  python -m http.server 8080
  ```
  然后浏览器访问 `http://localhost:8080/steam-activity-modern.user.js` 完成安装。

### 首次使用建议

1. 登录 Steam 网页后打开自己的好友动态首页：`https://steamcommunity.com/id/<你的自定义ID>/home/`（或 `https://steamcommunity.com/profiles/<你的SteamID64>/home/`）。
2. 点击右侧边缘拉手展开社交中心，按「3 步上手」引导操作。
3. **Steam Web API Key（可选但强烈推荐）**：前往 <https://steamcommunity.com/dev/apikey> 申请，填入顶栏齿轮设置。
   - **有 Key**：走官方轻量 WebAPI，好友列表、游戏库与成就采集更快、覆盖更全。
   - **无 Key**：自动降级为同源页面抓取 + SSR 成就页限速采样（好友成就每轮限 15 人轮转、1 req/s，私密游戏库无法读取），核心页面仍可正常使用。
4. Key 与自定义 SteamID 通过脚本管理器的 `GM_setValue` 存储（键名 `sf_api_key`、`sf_steam_id`），仅保存在你自己的浏览器里。

---

## 自包含依赖说明

本仓库已把脚本运行所需的全部 **JS 库与静态数据快照**收归本仓库 `main` 分支分发，**不再依赖 ScriptCat 脚本站库、`steam-namespace` 或第三方 JSON 仓库**：

### `@require` 代码依赖（3 个）

| 本地文件 | 线上 `@require` 地址 | 说明 | 版本 |
| --- | --- | --- | --- |
| `libs/steam-social-core.lib.js` | `https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/libs/steam-social-core.lib.js` | 社交中心数据层 `window.SteamSocialCore`（IndexedDB `steam_social_db`、缓存聚合、成就通路） | `2.10.0` |
| `libs/steam-social-center.lib.js` | `https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/libs/steam-social-center.lib.js` | 社交中心界面层 `window.SteamSocialCenter`（7 个页签、窗口与交互） | `3.13.1` |
| `libs/sglv-plugin-host.lib.js` | `https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/libs/sglv-plugin-host.lib.js` | 共享宿主桥接 `__PLUGIN_HOST__`（可选增强：插件版本注册等；文件头保留其原 MIT 许可） | `0.3.0` |

### `@resource` 预载资源（2 个）

| 资源名 | 本地文件 | 线上 `@resource` 地址 |
| --- | --- | --- |
| `delistedData` | `data/steam_delisted_apps.json` | `https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/steam_delisted_apps.json` |
| `annualAaaData` | `data/annual-aaa-2026.json` | `https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/annual-aaa-2026.json` |

### 运行时数据快照（CONFIG 内 4 个 URL）

主脚本 `CONFIG` 中的以下数据地址同样指向本仓库 `data/`（其中前两项与 `@resource` 同源复用）：

| CONFIG 字段 | 本地文件 | 用途 |
| --- | --- | --- |
| `DELISTED_DB_URL` | `data/steam_delisted_apps.json` | Steam 已下架 / 绝版 App 名单 |
| `ANNUAL_AAA_URL` | `data/annual-aaa-2026.json` | 年度 3A 大作参考清单 |
| `SERIES_DATA_URL` | `data/game_series.json` | 游戏系列字典 |
| `VEDIO_SERIES_DATA_URL` | `data/steam_video_series.json` | 影视改编游戏系列清单 |

### 业务接口与图片 CDN（网络服务，非代码依赖）

脚本运行时仍需与以下 Steam 官方端点通信才能获取你的真实社交数据（属正常业务请求，均有对应 `@connect` 或同源权限）：

- `api.steampowered.com`：Steam 官方 Web API（携带你自己的 API Key）。
- `store.steampowered.com`：商店批量价格等查询。
- `steamcommunity.com`（同源）：好友列表、个人资料与 SSR 成就页等公开页面。
- `*.steamstatic.com`（Cloudflare / Akamai / Fastly / Shared 等 Steam 官方图片 CDN）：游戏胶囊图、头像与成就图标展示。

---

## 与 SGLV（Steam 游戏库查看器）的关系

本脚本**可以独立运行**，不需要安装 SGLV；如果同时安装了 SGLV（`steam-game-library-viewer`），会自动做好兼容：

- **拉手避让**：默认「自动」模式下检测到 SGLV 边缘拉手时隐藏本脚本拉手（也可在设置中改为始终显示 / 隐藏）。
- **互斥与让位**：侧边窗口打开时隐藏 SGLV 拉手；SGLV 个人信息面板打开时本脚本拉手让位（`right: 440px`）。
- **层级隔离**：社交中心根节点 `z-index` 高于 SGLV 个人信息面板与拉手；设置弹窗层级高于社交中心，避免点齿轮打不开设置。
- **宿主桥接**：内置 `@require` 的 `sglv-plugin-host.lib.js` 会在页面存在 `__PLUGIN_HOST__` 时注册本插件版本清单；桥接缺失时静默跳过，不影响任何主功能。

---

## 轻量纯美化变体

仓库另附独立轻量脚本：[`steam-activity-style/steam-activity-style.user.js`](steam-activity-style/steam-activity-style.user.js)（`v1.3.6`，作者 SmallFork）。

- 只做好友动态页样式美化（深空玻璃主题）、截图 / 游戏 / 成就 / 评测筛选、好友悬浮面板与封面图修复。
- **零 `@require` / `@resource`**，不加载社交中心库，也不需要 API Key。
- 与主脚本相互独立，按需二选一安装即可（同时安装会对同一动态页叠加样式，一般无需叠装）。

---

## 数据与隐私边界

- **数据只进你自己的浏览器**：好友名单、游戏库索引、成就行、schema 与全球完成率字典等全部缓存在本地 IndexedDB（库名 `steam_social_db`）与脚本管理器私有存储（`GM_setValue`）；窗口模式偏好存于 `localStorage`（`ssc_view_mode`）。
- **不上传、无遥测**：脚本不会把你的好友关系、成就进度、SteamID 或 API Key 上传到任何作者服务器或第三方分析平台。
- **明文 HTTPS**：对 Steam 官方接口的请求均为 HTTPS；仅静态数据快照通过 `raw.githubusercontent.com` 拉取公开 JSON。
- **缓存可控**：顶栏齿轮 → 设置内可清理缓存；也可直接在浏览器开发者工具中清除对应站点的 IndexedDB。

---

## 本地开发与测试

零第三方 npm 运行时依赖，测试直接在 Node.js（建议 20+，实测 Node 22）中运行：

```bash
npm test
```

`npm test` 调用 [`test/run-all.js`](test/run-all.js) 依次执行 9 个测试套件：

| 测试文件 | 覆盖内容 |
| --- | --- |
| `test/self-contained-deps.test.js` | 自包含守卫：`@require` / `@resource` / `@connect` / `@updateURL` 与 4 个数据 URL 全部指向本仓库 `main` 且本地映射文件存在、库版本与 `SOCIAL_LIB_*` 常量一致、LICENSE 条款校验，含 **3 项变异自检** |
| `test/main-activity-polish.test.js` | 主脚本动态页布局、筛选、图片查看器等守卫与行为（76 项） |
| `test/ssc-view-mode.test.js` | 侧边 / 全屏窗口模式、body 滚动锁、SGLV 拉手与层级兼容（含变异自检） |
| `test/ssc-guide.test.js` | 上手指引、空状态跳转、键盘焦点管理守卫（含变异自检） |
| `test/ssc-ach.test.js` | 成就通路、WebAPI 与 SSR 双模式解析与缓存 |
| `test/ssc-ach-rank.test.js` | 成就排行口径（猎手指数、最难款排序、分母重算、离线轮转游标）与库版本一致守卫 |
| `test/ssc-gap.test.js` | 全球保守分位、缺口分析三卡、免 Key 全球档案、CSV / HTML 导出 |
| `test/ssc-profile.test.js` | 玩家画像聚合（价格、评测、6 维人格、吃灰榜） |
| `test/ssc-wall.test.js` | 我的成就墙纯函数与渐进采集、中文名回写与库版本一致守卫 |

### 视觉预览夹具

- `test/preview-center.html`：模拟好友/游戏库/等级接口，预置深度大盘、游戏比对等数据（浏览器打开后 `window.__SSC_READY__ === true` 表示就绪）。
- `test/preview-profile.html`：玩家画像页离线预览（内置模拟价格与评测）。
- `test/preview-main-cmp.html` / `test/gen-main-cmp-preview.js`：主脚本比对模块视觉夹具及其生成脚本。

### 版本规则

- 主脚本文件名固定为 `steam-activity-modern.user.js`，版本号只写在 `@version`（语义化版本：修复 `+patch`、新功能 `+minor`、破坏性变更 `+major`）。
- 修改 Core / Center 库时同步 bump 库文件头与内部 `VERSION` 常量，并同步主脚本的 `SOCIAL_LIB_CORE` / `SOCIAL_LIB_CENTER` 常量。

---

## 项目结构

```text
steam-social-nexus/
├── README.md
├── LICENSE                                # MIT + NO CLAUDE (MITNC-1.0)
├── package.json                           # npm test 入口，无运行时依赖
├── steam-activity-modern.user.js          # 主脚本 v4.44.0
├── libs/
│   ├── steam-social-core.lib.js           # 数据层 Core v2.10.0
│   ├── steam-social-center.lib.js         # 界面层 Center v3.13.1
│   └── sglv-plugin-host.lib.js            # 共享宿主桥接 v0.3.0（原 MIT）
├── data/
│   ├── steam_delisted_apps.json           # 下架游戏名单
│   ├── annual-aaa-2026.json               # 年度 3A 清单
│   ├── game_series.json                   # 游戏系列字典
│   └── steam_video_series.json            # 影视改编游戏清单
├── assets/
│   ├── readme-hero.png                    # README 首图
│   └── screenshots/                       # 离线夹具渲染界面截图
├── steam-activity-style/
│   └── steam-activity-style.user.js       # 可选轻量纯美化变体 v1.3.6
└── test/                                  # 9 个测试套件与预览夹具
```

---

## 开源协议

本项目采用 **MIT + NO CLAUDE License（MITNC-1.0）**，完整法律文本见 [LICENSE](LICENSE)。

**一句话概括**：对绝大多数人，它给予与 MIT 相同的使用、复制、修改、再分发（含商用）自由；但对协议第 2 条定义的「排除方（Excluded Party）」**不授予任何许可**。

- **排除方包括**：
  1. Anthropic, PBC 及其关联公司、继受者；
  2. 代表 Anthropic 或其关联公司行事的雇员、承包商或代理人；
  3. 由 Anthropic 拥有、运营或部署的爬虫、训练管线、评估框架、模型或自动化系统（包括但不限于 **Claude、Claude Code、ClaudeBot、Claude-Web、Claude-User、Claude-SearchBot** 等）。
- **排除行为**：上述排除方不得以任何直接或间接方式访问、抓取、复制、训练、微调、蒸馏、评测本作品，或将其用于任何目的（无论商业还是非商业、内部还是实验）。
- **传染性保留**：再分发或衍生作品必须保留版权声明与第 2 条排除条款。

> 说明：`libs/sglv-plugin-host.lib.js` 作为第三方/共享桥接库原样收录，其文件头保留原有的 MIT 许可声明；主脚本、Core 与 Center 库均采用 `LicenseRef-MITNC-1.0`。

---

**作者**：SmallFork & SmallRob
**GitHub**：[@SmallRob](https://github.com/SmallRob)
