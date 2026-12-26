// ==UserScript==
// @name         Steam Social Center
// @namespace    https://github.com/SmallRob/steam-social-nexus
// @version      3.13.1
// @description  社交中心界面。对照宿主 steam-activity-modern 4.42.0。3.13.1 SGLV 兼容：#ssc-root 的 z-index 从 100000 提到 1000010（高于 SGLV 个人信息面板 1000002 与边缘拉手 1000003），保证本脚本侧边窗口不被 SGLV 面板/拉手盖住。3.13.0 窗口化与设置入口：默认改为右侧滑入的侧边栏窗口（宽 min(600px,100vw)，页面保持可见可滚动、不锁 body 滚动；面板宽度不足时自动套用窄屏单列布局），顶栏新增「全屏 / 恢复侧边窗口」切换按钮（偏好写入 localStorage 持久化），不再默认全屏；顶栏新增设置齿轮按钮，一键经宿主 openSettings 打开设置（API Key / SteamID / 缓存）并在关闭后自动回到社交中心；指南文案补充齿轮与全屏切换说明；3 步上手第 1 步已填 Key 时也保留「设置」入口。3.12.1 交互细节修复：指南弹窗 Tab 焦点圈定 + 关闭回焦、打开/关闭社交中心焦点管理与 Tab 圈定、选择器 Tab 收回到触发器、成就墙 AppID 搜索框 Esc 先清空再关面板、指南跳页后焦点落到对应顶栏标签。3.12.0 上手指引与界面友好化：首次打开弹出「3 步上手」引导（填写 API Key → 刷新好友名单 → 补齐索引），顶栏「?」可随时重看；7 个页面各加一行页面说明 + 操作提示；深度大盘新增上手清单卡（按当前状态显示进度与下一步按钮）；缺 Key / 缺索引的空状态全部配可点击按钮（「填写 API Key」走宿主设置闭环并自动返回）；顶栏标签支持 ←/→ 键盘切换并自动滚入视口；Esc 逐层关闭（指南 → 选择器 → 搜索词 → 社交中心）；工具按钮补齐 title 说明。纯增量 UI，旧界面不受影响。3.11.0 成就展示升级（需 Core 2.10.0，旧库自动降级隐藏新卡片）：「我的成就」页新增 ① 全球分位横幅（保守下界口径，带截至日期）② 缺口分析三卡（临门一脚/最容易补/最难啃，口径对齐 SGLV S4，零新增请求）③ 全球成就档案面板（免 Key 通道 B：任意 AppID 查定义+图标+描述+全球率，7 天缓存，可对照本人进度）④「补全图标描述」按钮（用户动作触发，为墙上游戏批量拉档案）⑤ 导出 CSV（BOM+CRLF+RFC4180，中文 Excel 直开）/ 自包含 HTML；稀有徽章与缺口行挂成就图标+描述，游戏卡增「全球前 X%」chip，点游戏卡直达该款档案。纯增量 UI，旧界面不受影响。3.10.0 「我的成就」页签移到「玩家画像」之后（本人视角页连排：大盘 → 画像 → 我的成就）；游戏卡阵 / 完美墙的游戏名挂 data-sf-appid，宿主可选能力 loadGameZhNamesInContainer 批量回写中文名（采集中跳过，避免逐款触发预加载），宿主无此能力时保持 Core 基础名。纯增量 UI，旧界面不受影响。3.9.0 新增第 7 页「我的成就」：只讲本人、不与人比较的成就墙 —— 大数字 KPI、稀有度分布堆叠条、稀有成就徽章、近 120 天解锁日历热力图、完美通关墙、游戏卡阵（环形完成率）；配「采集我的成就」渐进深度采集（无 Key 走 SSR 限速，有 Key 走轻接口），墙面边采边长。纯增量 UI，旧界面不受影响。3.8.0 成就排行页口径修正：总榜副标题改为「按猎手指数排序（与采样款数无关）」；完美通关榜改按最难那款排序并显示「最难 X% · 稀有 N · N 款在采」；新增「最近通关」卡（近 30 天 · 按游戏维度，不是按人）；页脚同步说明排序口径。纯增量 UI，旧界面不受影响。3.7.0 成就排行页改版：顶部新增 6 卡 KPI 一览（我的排名/战力 + 好友圈解锁/稀有/完美/近7天总量，需 Core 2.6.0 circle/mine，旧库降级为 —）；总榜与四张分榜改左右分栏 —— 左侧近7天解锁/稀有收藏/完美通关/最近在玩完成率一眼可看，右侧好友圈总榜行区内部滚动，分栏区撑满剩余视口高度、五张榜单卡片不留底部空白（窄屏降级单列自然流），长总榜不再把其他榜顶出首屏。3.6.0 成就排行升级为好友圈排行榜：新增「好友圈成就总榜」（战力 = Σ 稀有度加权，含解锁/稀有/完美/猎手指数明细），采样与全部榜单纳入本人并高亮「我」行，覆盖率条显示「我在好友圈排第 N / M」。3.5.0 成就排行页双模式文案：有 API Key → 全量模式（好友 ≤60 × 最近在玩 Top2 + 时长最高 Top3，轻量 WebAPI，schema/pct 按游戏共享缓存）；无 key → SSR 重接口采样（15 人 × Top2，1 req/s），空态与进度文案按模式区分，覆盖率条常驻。3.4.0 成就通路（docs/achievement-plugin-upgrades.md C3/C4）：新增「成就排行」页 —— 近7天解锁 / 稀有成就(<5%) / 完美通关 / 最近在玩完成率 四榜，限量采样（每人 Top2 最近在玩、15 人/轮、12h 缓存）+ 渐进出结果 + 必须显示「已索引 X / Y 位好友」覆盖率，私密按 unknown 单列不进榜；玩家画像五维雷达升六维，新增「成就品味」维（完美主义者/猎手/观光客/弃坑王），该维不参与称号竞争。3.3.0 好友选择控件重构：玩家画像对象、游戏比对「一对一」的原生 select 与「多人交集」的胶囊墙，统一换成下拉浮窗（触发器 + fixed 面板，自动上下翻转，不出口）；面板内可搜索（名字/SteamID）、每页 12 人翻页、↑↓/Enter/Esc 键盘操作、点名字即刻应用（一键跳转）、行尾 ↗ 直接打开 Steam 资料页；多选即时生效并保留面板，已选改成可单个移除的胶囊。3.2.1 修复「排游戏」列表整页空白（只剩一排 1px 细线）：.ssc-grow 在 flex 列容器里被压成 0 高，补 flex:0 0 auto；同时只铺前 60 名并给出截断说明、行内头像限 4 张 +「+N」、索引节流刷新仅在数据指纹变化时重绘（不重置滚动与展开态）、「谁有」最多列 40 位、覆盖率文案带上「跳过 N」。3.2.0 游戏比对页重构：改为「一对一 / 多人交集 / 单游戏」三模式切换，选择即自动计算（移除冗余「开始比对」按钮）；一对一首屏为韦恩图 + 占比条形图，多人交集为头像胶囊选人 + 每人共同占比条，单游戏为真正的时长条形图。3.1.0 好友排行页新增「排游戏」视图：按好友拥有数排游戏（CS2 有多少人拥有），可展开看具体是谁、点人进抽屉；范围=好友不含本人，只统计已索引好友并给出覆盖率；阈值可调（至少 2/3/5/10 人拥有），索引进行中节流刷新。3.0.0 新增「玩家画像」页：称号+稀有度 Hero、未开封率大数字、总体库存概览 KPI、五维雷达、时长阶梯与阶梯热力格、个人吃灰排行榜、被冷落的神作、最亏/最值、清灰倒计时（三级降级）。数据全部来自 Core 纯缓存聚合，打开页面不发请求；价格与评测是用户动作触发的后台补全任务。样式前缀 .ssc-，不改主脚本 .sf- 样式。
// @author       SmallFork & SmallRob
// @license      LicenseRef-MITNC-1.0
// ==/UserScript==

/**
 * window.SteamSocialCenter.init(host) → boolean
 * 七个页：深度大盘（默认）、玩家画像、我的成就、好友数据、好友排行、成就排行、游戏比对。
 * 打开时只读 steam_social_db，不自动跑等级、游戏库或成就采样任务。
 */
(function (root) {
  'use strict';

  // ★ 与文件头 @version 保持一致（此前内部是 3.6.0 而头是 3.7.0，version 字段对外暴露会不一致）
  const VERSION = '3.13.1';
  const API_VERSION = 1;
  const ROW = 72;
  const REDUCED = typeof root.matchMedia === 'function' && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const DONUT_COLORS = ['#22d3ee', '#3b82f6', '#a78bfa', '#34d399', '#fbbf24', '#fb7185', '#f472b6', '#60a5fa'];
  const OTHER_COLOR = '#475569';

  const I = {
    chart: '<svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 16v-5"/><path d="M12 16V8"/><path d="M16 16v-8"/><path d="M20 16V6"/></svg>',
    users: '<svg viewBox="0 0 24 24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    user: '<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    venn: '<svg viewBox="0 0 24 24"><circle cx="9" cy="12" r="6.5"/><circle cx="15" cy="12" r="6.5"/></svg>',
    activity: '<svg viewBox="0 0 24 24"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    gamepad: '<svg viewBox="0 2 24 20"><rect x="1" y="3" width="22" height="18" rx="9"/><line x1="6.5" y1="12" x2="10.5" y2="12"/><line x1="8.5" y1="10" x2="8.5" y2="14"/><line x1="15.5" y1="13.2" x2="15.51" y2="13.2"/><line x1="18.5" y1="10.8" x2="18.51" y2="10.8"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24"><path d="M8 21h8"/><path d="M12 17v4"/><path d="M6 3h12v6a6 6 0 0 1-12 0V3z"/><path d="M6 5H3v2a4 4 0 0 0 4 4"/><path d="M18 5h3v2a4 4 0 0 1-4 4"/></svg>',
    flame: '<svg viewBox="0 0 24 24"><path d="M12 22c4.4 0 8-3.6 8-8 0-3.5-2.5-6.3-4.5-8.5C13.9 3.7 13 2.5 13 1c-3 2-4 4.5-4 7 0 1 .2 1.8.5 2.5C8 10 7 8.5 7 7c-1.9 1.9-3 4.4-3 7 0 4.4 3.6 8 8 8z"/></svg>',
    pie: '<svg viewBox="0 0 24 24"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
    // v3.13.0：顶栏设置齿轮 / 全屏切换 / 恢复侧边窗口
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    expand: '<svg viewBox="0 0 24 24"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',
    side: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/></svg>',
  };

  const CSS = `
/* v3.13.0：默认侧边窗口（右侧滑入，页面仍可见可滚动）；加 .ssc-full 切全屏 */
#ssc-root{position:fixed;top:0;right:0;bottom:0;left:auto;width:min(600px,100vw);max-width:100vw;z-index:1000010;display:flex;flex-direction:column;background:#0b0f16;color:#dbe4ee;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif;opacity:0;visibility:hidden;transform:translateX(100%);transition:opacity .25s ease,transform .32s cubic-bezier(.4,0,.2,1);box-shadow:-18px 0 54px rgba(0,0,0,.55);border-left:1px solid rgba(148,163,184,.14);overflow:clip}
#ssc-root.ssc-open{opacity:1;visibility:visible;transform:translateX(0)}
#ssc-root.ssc-full{left:0;width:auto;max-width:none;border-left:none;box-shadow:none;transform:none;transition:opacity .25s ease}
#ssc-root::before,#ssc-root::after{content:"";position:fixed;border-radius:50%;filter:blur(90px);pointer-events:none;z-index:0}
#ssc-root::before{width:560px;height:560px;left:-180px;top:-200px;background:radial-gradient(circle,rgba(34,211,238,.14),transparent 65%);animation:ssc-drift 26s ease-in-out infinite alternate}
#ssc-root::after{width:680px;height:680px;right:-220px;bottom:-260px;background:radial-gradient(circle,rgba(59,130,246,.12),transparent 65%);animation:ssc-drift 32s ease-in-out infinite alternate-reverse}
@keyframes ssc-drift{from{transform:translate3d(0,0,0) scale(1)}to{transform:translate3d(70px,44px,0) scale(1.18)}}
#ssc-root>*{position:relative;z-index:1}
#ssc-root>.ssc-boot{position:absolute;z-index:10}
/* ---- 顶栏 ---- */
.ssc-top{display:flex;align-items:center;gap:14px;padding:0 22px;height:58px;background:rgba(12,17,26,.85);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid rgba(148,163,184,.12);flex-shrink:0}
.ssc-brand{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:800;color:#fff;letter-spacing:.5px;white-space:nowrap}
.ssc-brand-ico{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#22d3ee,#3b82f6);box-shadow:0 0 18px rgba(34,211,238,.35);flex-shrink:0}
.ssc-brand-ico svg{width:16px;height:16px;stroke:#fff;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.ssc-tabs{display:flex;gap:4px;flex:1;min-width:0;overflow-x:auto;scrollbar-width:none}
.ssc-tabs::-webkit-scrollbar{display:none}
.ssc-tab{border:none;background:transparent;color:#93a4ba;border-radius:9px;padding:8px 14px;font-size:13px;font-weight:600;cursor:pointer;transition:all .18s ease;white-space:nowrap;flex-shrink:0}
.ssc-tab:hover{color:#e2e8f0;background:rgba(148,163,184,.09)}
.ssc-tab.ssc-on{color:#fff;background:linear-gradient(135deg,rgba(34,211,238,.22),rgba(59,130,246,.22));box-shadow:inset 0 0 0 1px rgba(34,211,238,.35),0 0 16px rgba(34,211,238,.12)}
.ssc-x{width:34px;height:34px;border-radius:9px;border:1px solid rgba(148,163,184,.18);background:rgba(148,163,184,.08);color:#e2e8f0;cursor:pointer;font-size:16px;line-height:1;flex-shrink:0;transition:all .18s ease}
.ssc-x:hover{background:rgba(244,63,94,.22);border-color:rgba(244,63,94,.4);color:#fff}
/* ---- 页面容器 ---- */
.ssc-body{flex:1;min-height:0;display:flex;flex-direction:column;padding:16px 22px 10px}
.ssc-page{flex:1;min-height:0;display:none;flex-direction:column;gap:14px}
.ssc-page.ssc-on{display:flex}
.ssc-scroll{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:rgba(34,211,238,.3) transparent;padding:2px 6px 6px 2px}
.ssc-scroll::-webkit-scrollbar{width:6px}
.ssc-scroll::-webkit-scrollbar-thumb{background:rgba(34,211,238,.28);border-radius:3px}
.ssc-scroll::-webkit-scrollbar-track{background:transparent}
/* ---- 大盘：铺满可视高度。右侧自上而下：热门游戏 / 好友数 / 热力图贴底 ---- */
.ssc-page[data-page=dash] .ssc-scroll{display:flex;flex-direction:column}
.ssc-dash-inner{flex:1 0 auto;width:100%;min-height:100%;margin:0;display:flex;flex-direction:column;gap:14px;box-sizing:border-box}
.ssc-dash-stage{flex:1 1 auto;display:grid;grid-template-columns:minmax(0,1.22fr) minmax(380px,.86fr);gap:14px;align-items:stretch;min-height:0}
.ssc-dash-main,.ssc-dash-side{display:flex;flex-direction:column;gap:14px;min-width:0;min-height:100%}
.ssc-dash-main>.ssc-card{flex:1 1 auto;min-height:0}
.ssc-dash-side>.ssc-card[data-card=hot]{flex:0 0 auto}
.ssc-dash-side>.ssc-card[data-card=fcount]{flex:1 1 auto;min-height:0}
.ssc-dash-side>.ssc-card[data-card=heat]{flex:0 0 auto;margin-top:auto}
.ssc-side-card{display:flex;flex-direction:column;min-height:0}
.ssc-side-body{flex:1;min-height:0;display:flex;flex-direction:column}
.ssc-page[data-page=dash] .ssc-tools{background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.12);border-radius:12px;padding:10px 14px}
/* ---- 通用卡片 / 工具 ---- */
.ssc-card{position:relative;background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.12);border-radius:14px;padding:14px 16px;min-width:0;overflow:hidden}
.ssc-card-hd{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.ssc-card-hd svg{width:15px;height:15px;stroke:#22d3ee;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.ssc-card-hd b{font-size:13.5px;font-weight:700;color:#f1f5f9;white-space:nowrap}
.ssc-card-hd .ssc-sub{margin-left:auto;font-size:11px;color:#7d8aa0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ssc-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;flex-shrink:0}
.ssc-tools input,.ssc-tools select,.ssc-field input,.ssc-field select{background:#131b27;color:#e2e8f0;border:1px solid rgba(148,163,184,.22);border-radius:9px;padding:7px 10px;font-size:13px;outline:none;transition:border-color .18s ease}
.ssc-tools input:focus,.ssc-field input:focus{border-color:rgba(34,211,238,.55)}
.ssc-tools input{min-width:220px;flex:1}
.ssc-btn{border:none;border-radius:9px;padding:7px 13px;font-size:12px;font-weight:700;cursor:pointer;color:#e2e8f0;background:rgba(148,163,184,.1);border:1px solid rgba(148,163,184,.16);transition:all .18s ease}
.ssc-btn:hover{background:rgba(148,163,184,.18)}
.ssc-btn.ssc-primary{background:linear-gradient(135deg,#22d3ee,#3b82f6);color:#fff;border-color:transparent;box-shadow:0 4px 14px rgba(34,211,238,.28)}
.ssc-btn.ssc-primary:hover{filter:brightness(1.12)}
.ssc-btn:disabled{opacity:.45;cursor:default}
.ssc-note{font-size:12px;color:#8fa1b8}
.ssc-banner{background:rgba(245,158,11,.1);border:1px solid rgba(245,158,11,.32);color:#fbbf24;border-radius:10px;padding:9px 12px;font-size:12px;flex-shrink:0}
.ssc-empty{margin:6px 0;text-align:center;color:#7d8aa0;padding:26px 14px;font-size:12.5px;line-height:1.7;border:1px dashed rgba(148,163,184,.16);border-radius:12px}
/* ---- 入场动画 ---- */
.ssc-anim{animation:ssc-up .55s cubic-bezier(.22,1,.36,1) backwards}
@keyframes ssc-up{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
/* ---- 启动加载动画 ---- */
.ssc-boot{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:radial-gradient(ellipse at center,rgba(14,20,32,.98),rgba(8,11,17,.995));transition:opacity .5s ease,visibility .5s}
.ssc-boot.ssc-boot-hide{opacity:0;visibility:hidden}
.ssc-boot-orbit{position:relative;width:112px;height:112px}
.ssc-boot-orbit i{position:absolute;inset:0;border-radius:50%;border:2px solid transparent}
.ssc-boot-orbit i:nth-child(1){border-top-color:#22d3ee;border-right-color:rgba(34,211,238,.22);animation:ssc-rot 1.1s linear infinite}
.ssc-boot-orbit i:nth-child(2){inset:13px;border-bottom-color:#3b82f6;border-left-color:rgba(59,130,246,.22);animation:ssc-rot 1.6s linear infinite reverse}
.ssc-boot-orbit i:nth-child(3){inset:26px;border-top-color:#a78bfa;border-bottom-color:rgba(167,139,250,.25);animation:ssc-rot .9s linear infinite}
@keyframes ssc-rot{to{transform:rotate(360deg)}}
.ssc-boot-core{position:absolute;inset:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#22d3ee,#3b82f6);box-shadow:0 0 26px rgba(34,211,238,.55);animation:ssc-pulse 1.6s ease-in-out infinite}
.ssc-boot-core svg{width:20px;height:20px;stroke:#fff;stroke-width:2;fill:none;stroke-linecap:round}
@keyframes ssc-pulse{0%,100%{transform:scale(.84);opacity:.7}50%{transform:scale(1);opacity:1}}
.ssc-boot-text{font-size:15px;font-weight:800;letter-spacing:8px;text-indent:8px;color:#e2e8f0;animation:ssc-glow 1.6s ease-in-out infinite}
@keyframes ssc-glow{0%,100%{opacity:.5;text-shadow:none}50%{opacity:1;text-shadow:0 0 20px rgba(34,211,238,.6)}}
.ssc-boot-bar{width:220px;height:3px;border-radius:2px;background:rgba(148,163,184,.12);overflow:hidden}
.ssc-boot-bar i{display:block;height:100%;width:40%;border-radius:2px;background:linear-gradient(90deg,transparent,#22d3ee,#3b82f6,transparent);animation:ssc-scan 1.15s ease-in-out infinite}
@keyframes ssc-scan{0%{transform:translateX(-110%)}100%{transform:translateX(320%)}}
/* ---- Hero 汇总 ---- */
.ssc-hero{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}
.ssc-hero-card{display:flex;align-items:center;gap:13px;padding:16px 17px;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}
.ssc-hero-card:hover{transform:translateY(-2px);border-color:rgba(34,211,238,.3);box-shadow:0 8px 24px rgba(0,0,0,.28)}
.ssc-hero-card::after{content:"";position:absolute;right:-34px;top:-34px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,var(--g1),transparent 70%);opacity:.12;pointer-events:none}
.ssc-hero-ico{width:42px;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.ssc-hero-ico svg{width:20px;height:20px;stroke:#fff;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.ssc-hero-mid{flex:1;min-width:0}
.ssc-hero-val{font-size:23px;font-weight:800;color:#fff;line-height:1.08;font-variant-numeric:tabular-nums;letter-spacing:.3px;white-space:nowrap}
.ssc-hero-val small{font-size:12px;font-weight:700;color:#8fa1b8;margin-left:2px}
.ssc-hero-lbl{font-size:11.5px;color:#c0cdde;margin-top:3px;font-weight:600}
.ssc-hero-sub{font-size:10px;color:#7d8aa0;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ssc-hero-bar{height:3px;border-radius:2px;background:rgba(148,163,184,.14);margin-top:7px;overflow:hidden}
.ssc-hero-bar i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,var(--g1),var(--g2));width:0;transition:width .9s cubic-bezier(.22,1,.36,1)}
/* ---- 仪表 ---- */
.ssc-gauges{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.ssc-gauge{display:flex;flex-direction:column;align-items:center;padding:14px 12px 16px;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}
.ssc-gauge:hover{transform:translateY(-2px);border-color:rgba(34,211,238,.28);box-shadow:0 8px 24px rgba(0,0,0,.22)}
.ssc-gauge-wrap{position:relative;width:118px;height:100px}
.ssc-gauge-wrap svg{width:118px;height:118px;margin-top:-9px}
.ssc-g-track{fill:none;stroke:rgba(148,163,184,.13);stroke-width:9;stroke-linecap:round;stroke-dasharray:75 25}
.ssc-g-val{fill:none;stroke-width:9;stroke-linecap:round;stroke-dasharray:0 100;transition:stroke-dasharray 1s cubic-bezier(.22,1,.36,1);filter:drop-shadow(0 0 5px currentColor)}
.ssc-gauge-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding-bottom:12px}
.ssc-gauge-center b{font-size:19px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums;line-height:1}
.ssc-gauge-center i{font-style:normal;font-size:10px;color:#7d8aa0;margin-top:2px}
.ssc-gauge-lbl{font-size:12px;font-weight:700;color:#dbe4ee;margin-top:2px}
.ssc-gauge-note{font-size:10px;color:#7d8aa0;margin-top:2px;text-align:center}
/* ---- 大盘网格 ---- */
.ssc-grid2{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,5fr);gap:14px;align-items:start}
.ssc-grid2b{display:grid;grid-template-columns:minmax(0,6fr) minmax(0,6fr);gap:14px;align-items:start}
/* ---- 最近好友游戏时长排行 ---- */
.ssc-rr-row{display:flex;gap:10px;padding:10px 11px;border-radius:12px;background:rgba(148,163,184,.045);border:1px solid rgba(148,163,184,.09);margin-bottom:8px;cursor:pointer;transition:all .18s ease}
.ssc-rr-row:last-child{margin-bottom:0}
.ssc-rr-row:hover{border-color:rgba(34,211,238,.4);background:rgba(34,211,238,.06);transform:translateY(-1px)}
.ssc-medal{width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;flex-shrink:0;align-self:flex-start;background:rgba(148,163,184,.13);color:#94a3b8}
.ssc-medal.m1{background:linear-gradient(135deg,#fbbf24,#d97706);color:#fff;box-shadow:0 0 12px rgba(251,191,36,.4)}
.ssc-medal.m2{background:linear-gradient(135deg,#cbd5e1,#64748b);color:#fff}
.ssc-medal.m3{background:linear-gradient(135deg,#d97706,#92400e);color:#fff}
.ssc-rr-av{width:38px;height:38px;border-radius:50%;object-fit:cover;border:2px solid rgba(34,211,238,.35);flex-shrink:0;align-self:flex-start;background:#1e293b}
.ssc-rr-main{flex:1;min-width:0}
.ssc-rr-top{display:flex;align-items:baseline;gap:6px;min-width:0}
.ssc-rr-name{font-size:13.5px;font-weight:700;color:#f1f5f9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-rr-hours{margin-left:auto;font-size:14px;font-weight:800;color:#fbbf24;font-variant-numeric:tabular-nums;flex-shrink:0}
.ssc-rr-unit{font-size:10px;color:#a16207;font-weight:700;flex-shrink:0}
.ssc-rr-game{display:flex;align-items:center;gap:8px;font-size:11px;color:#9fb0c5;margin-top:4px;min-width:0}
.ssc-rr-game img{width:16px;height:16px;border-radius:4px;flex-shrink:0;background:rgba(148,163,184,.1)}
.ssc-rr-game .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:1;min-width:0}
.ssc-rr-game .gb{flex:1;height:3px;border-radius:2px;background:rgba(148,163,184,.12);overflow:hidden;min-width:26px}
.ssc-rr-game .gb i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#3b82f6);border-radius:2px;width:0;transition:width .9s cubic-bezier(.22,1,.36,1)}
.ssc-rr-game b{color:#7dd3fc;font-weight:700;flex-shrink:0;font-variant-numeric:tabular-nums}
.ssc-rr-bar{height:3px;border-radius:2px;background:rgba(148,163,184,.1);margin-top:7px;overflow:hidden}
.ssc-rr-bar i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,#fbbf24,#f59e0b);width:0;transition:width .9s cubic-bezier(.22,1,.36,1)}
/* ---- 热门游戏环图 ---- */
.ssc-donut-wrap{display:flex;gap:14px;align-items:center;flex-wrap:wrap}
.ssc-donut{position:relative;width:186px;height:186px;flex-shrink:0;margin:0 auto}
.ssc-donut svg{width:100%;height:100%;display:block}
.ssc-donut .ssc-seg{fill:none;stroke-width:14;cursor:pointer;transition:stroke-dasharray 1s cubic-bezier(.22,1,.36,1),stroke-dashoffset 1s cubic-bezier(.22,1,.36,1),opacity .18s ease,stroke-width .18s ease}
.ssc-donut .ssc-seg.ssc-dim{opacity:.25}
.ssc-donut .ssc-seg.ssc-hot{stroke-width:17}
.ssc-donut-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;pointer-events:none;padding:0 26px}
.ssc-donut-center b{font-size:22px;font-weight:800;color:#fff;font-variant-numeric:tabular-nums;line-height:1.1}
.ssc-donut-center span{font-size:10px;color:#8fa1b8;margin-top:3px;line-height:1.4}
.ssc-legend{flex:1;min-width:210px;display:flex;flex-direction:column;gap:5px}
.ssc-lg-row{display:flex;align-items:center;gap:8px;font-size:12px;padding:5px 8px;border-radius:8px;cursor:pointer;transition:background .15s ease}
.ssc-lg-row:hover,.ssc-lg-row.ssc-hot{background:rgba(148,163,184,.09)}
.ssc-lg-dot{width:9px;height:9px;border-radius:3px;flex-shrink:0}
.ssc-lg-ico{width:18px;height:18px;border-radius:4px;flex-shrink:0;object-fit:cover;background:rgba(148,163,184,.12)}
.ssc-lg-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#dbe4ee}
.ssc-lg-meta{color:#7d8aa0;font-size:10.5px;flex-shrink:0;font-variant-numeric:tabular-nums;white-space:nowrap}
.ssc-lg-pct{width:44px;text-align:right;font-weight:700;color:#e2e8f0;flex-shrink:0;font-variant-numeric:tabular-nums}
/* ---- 热力图 ---- */
.ssc-heat{display:flex;flex-direction:column;gap:3px;min-width:0}
.ssc-heat-scroll{overflow-x:auto;scrollbar-width:thin}
.ssc-heat-days{display:grid;grid-template-columns:104px repeat(14,minmax(10px,1fr));gap:3px;font-size:9.5px;color:#64748b;padding-bottom:2px}
.ssc-heat-days span{text-align:center;white-space:nowrap}
.ssc-heat-row{display:grid;grid-template-columns:104px repeat(14,minmax(10px,1fr));gap:3px;align-items:center;border-radius:6px;cursor:pointer}
.ssc-heat-row:hover{background:rgba(148,163,184,.05)}
.ssc-heat-name{display:flex;align-items:center;gap:6px;font-size:11px;color:#c9d5e3;min-width:0;padding-right:4px}
.ssc-heat-name img{width:18px;height:18px;border-radius:50%;flex-shrink:0;background:#1e293b}
.ssc-heat-name span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-cell{aspect-ratio:1;max-height:16px;width:100%;border-radius:3px;background:rgba(148,163,184,.08)}
.ssc-cell.v1{background:#155e75}.ssc-cell.v2{background:#0e7490}.ssc-cell.v3{background:#06b6d4}.ssc-cell.v4{background:#22d3ee;box-shadow:0 0 5px rgba(34,211,238,.35)}.ssc-cell.v5{background:#a5f3fc;box-shadow:0 0 8px rgba(34,211,238,.55)}
.ssc-heat-legend{display:flex;align-items:center;gap:4px;justify-content:flex-end;font-size:10px;color:#64748b;margin-top:10px}
.ssc-heat-legend i{width:10px;height:10px;border-radius:3px;display:inline-block;background:rgba(148,163,184,.08)}
.ssc-heat-legend i.v1{background:#155e75}.ssc-heat-legend i.v2{background:#0e7490}.ssc-heat-legend i.v3{background:#06b6d4}.ssc-heat-legend i.v4{background:#22d3ee}.ssc-heat-legend i.v5{background:#a5f3fc}
/* ---- 好友数排行条形 ---- */
.ssc-fr-row{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:9px;font-size:12px;cursor:pointer;transition:background .15s ease}
.ssc-fr-row:hover{background:rgba(148,163,184,.08)}
.ssc-fr-no{width:22px;color:#7d8aa0;font-weight:700;text-align:center;flex-shrink:0;font-variant-numeric:tabular-nums}
.ssc-fr-av{width:26px;height:26px;border-radius:50%;object-fit:cover;flex-shrink:0;background:#1e293b}
.ssc-fr-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#dbe4ee}
.ssc-fr-bar{width:34%;height:7px;border-radius:4px;background:rgba(148,163,184,.1);overflow:hidden;flex-shrink:0}
.ssc-fr-bar i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#22d3ee,#3b82f6);box-shadow:0 0 8px rgba(34,211,238,.35);width:0;transition:width .9s cubic-bezier(.22,1,.36,1)}
.ssc-fr-val{width:56px;text-align:right;font-weight:700;color:#67e8f9;flex-shrink:0;font-variant-numeric:tabular-nums}
.ssc-fr-skel{display:flex;align-items:center;gap:9px;padding:7px 8px}
.ssc-fr-skel i{display:block;height:10px;border-radius:6px;background:linear-gradient(90deg,rgba(148,163,184,.08),rgba(148,163,184,.2),rgba(148,163,184,.08));background-size:220% 100%;animation:ssc-shimmer 1.15s ease-in-out infinite}
@keyframes ssc-shimmer{0%{background-position:120% 0}100%{background-position:-120% 0}}
.ssc-fr-wait{padding:8px 4px 2px;font-size:11.5px;color:#8fa1b8;line-height:1.5}
/* ---- 好友数据页 ---- */
.ssc-kpis{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
.ssc-kpi{background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.12);border-radius:10px;padding:8px 10px}
.ssc-kpi b{display:block;font-size:17px;color:#fff;font-weight:800;font-variant-numeric:tabular-nums}
.ssc-kpi span{font-size:10.5px;color:#8fa1b8}
.ssc-list{position:relative;flex:1;min-height:0;overflow:auto;border:1px solid rgba(148,163,184,.1);border-radius:12px;background:rgba(0,0,0,.18);scrollbar-width:thin;scrollbar-color:rgba(34,211,238,.3) transparent}
.ssc-list::-webkit-scrollbar{width:6px}
.ssc-list::-webkit-scrollbar-thumb{background:rgba(34,211,238,.28);border-radius:3px}
.ssc-spacer{width:1px}
.ssc-win{position:absolute;left:0;right:0;top:0}
.ssc-row{display:flex;align-items:center;gap:10px;height:64px;margin:0 8px 8px;padding:0 10px;box-sizing:border-box;background:rgba(148,163,184,.045);border:1px solid rgba(148,163,184,.08);border-radius:11px;color:inherit;width:calc(100% - 16px);text-align:left;cursor:pointer;transition:all .18s ease}
.ssc-row:hover{border-color:rgba(34,211,238,.45);background:rgba(34,211,238,.07)}
.ssc-av{width:40px;height:40px;border-radius:50%;object-fit:cover;background:#1e293b;flex-shrink:0}
.ssc-mid{flex:1;min-width:0}
.ssc-name{font-size:14px;font-weight:700;color:#f8fafc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ssc-sub{font-size:12px;color:#8fa1b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ssc-meta{display:flex;gap:6px;flex-shrink:0;font-size:11px;color:#cbd5e1;flex-wrap:wrap;justify-content:flex-end}
.ssc-pill{background:rgba(148,163,184,.1);border-radius:999px;padding:3px 7px;white-space:nowrap}
.ssc-pill.ssc-new{background:rgba(251,113,133,.16);color:#fda4af}
.ssc-pill.ssc-vac{background:rgba(244,63,94,.2);color:#fecaca}
.ssc-pill.ssc-game{background:rgba(139,92,246,.2);color:#ddd6fe}
.ssc-pill.ssc-lv{color:#fbbf24;background:rgba(251,191,36,.1)}
.ssc-empty{margin:auto;text-align:center;color:#8fa1b8;padding:48px 16px;font-size:14px;line-height:1.6}
/* ---- 排行页 ---- */
.ssc-rank-list,.ssc-cmp{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:6px;scrollbar-width:thin;scrollbar-color:rgba(34,211,238,.3) transparent}
.ssc-rank-row{display:flex;align-items:center;gap:10px;padding:7px 10px;border-radius:10px;background:rgba(148,163,184,.045);border:1px solid rgba(148,163,184,.08)}
.ssc-rank-row .ssc-rk-name{font-size:13px;font-weight:600;color:#e2e8f0;width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex-shrink:0}
.ssc-rank-row .ssc-fr-bar{flex:1;width:auto}
.ssc-rank-row .ssc-rk-val{font-size:12px;font-weight:700;color:#7dd3fc;width:88px;text-align:right;flex-shrink:0;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ssc-rank-row button{margin-left:auto;flex-shrink:0}
/* ---- 比对页样式见下方「比对页：模式化」区块（旧三栏布局的样式已清掉）----
/* ---- 玩家画像页 ---- */
.ssc-pf-wrap{display:flex;flex-direction:column;gap:14px}
.ssc-pf-hero{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:stretch}
.ssc-pf-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}
.ssc-pf-col{display:flex;flex-direction:column;gap:14px;min-width:0}
.ssc-pf-card{background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.12);border-radius:14px;padding:14px 16px;min-width:0}
.ssc-pf-hd{display:flex;align-items:center;gap:9px;margin:0 0 12px;min-width:0}
.ssc-pf-hd svg{width:16px;height:16px;stroke:#22d3ee;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}
.ssc-pf-hd b{font-size:14px;font-weight:800;color:#f1f5f9;white-space:nowrap}
.ssc-pf-hd span{font-size:10.5px;color:#7d8aa0;margin-left:auto;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ssc-pf-titlecard{position:relative;overflow:hidden;background:linear-gradient(140deg,rgba(34,211,238,.14),rgba(59,130,246,.07) 45%,rgba(148,163,184,.03));border:1px solid rgba(34,211,238,.28);border-radius:14px;padding:16px 18px}
.ssc-pf-titlecard::after{content:"";position:absolute;right:-60px;top:-70px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(34,211,238,.18),transparent 68%);pointer-events:none}
.ssc-pf-rank{display:flex;align-items:center;gap:10px;position:relative;z-index:1}
.ssc-pf-rank i{font-style:normal;font-size:34px;line-height:1;flex-shrink:0}
.ssc-pf-rank .t{flex:1;min-width:0}
.ssc-pf-rank .t b{display:block;font-size:22px;font-weight:900;color:#fff;letter-spacing:.5px}
.ssc-pf-rank .t span{display:block;font-size:11.5px;color:#a8c4dc;margin-top:3px}
.ssc-pf-rare{flex-shrink:0;padding:5px 11px;border-radius:10px;font-size:12px;font-weight:900;letter-spacing:1px}
.ssc-pf-rare.SSR{background:linear-gradient(135deg,#f43f5e,#fb923c);color:#fff;box-shadow:0 0 18px rgba(244,63,94,.42)}
.ssc-pf-rare.SR{background:linear-gradient(135deg,#a78bfa,#f472b6);color:#fff;box-shadow:0 0 16px rgba(167,139,250,.38)}
.ssc-pf-rare.R{background:linear-gradient(135deg,#22d3ee,#3b82f6);color:#fff}
.ssc-pf-rare.N{background:rgba(148,163,184,.16);color:#cbd5e1}
.ssc-pf-quote{margin-top:11px;font-size:12px;color:#9fb8cf;font-style:italic;position:relative;z-index:1}
.ssc-pf-big{display:flex;align-items:flex-end;gap:12px;margin-bottom:12px}
.ssc-pf-big b{font-size:46px;font-weight:900;color:#fff;line-height:.92;font-variant-numeric:tabular-nums;flex-shrink:0}
.ssc-pf-big b i{font-style:normal;font-size:24px;color:#fb7185}
.ssc-pf-big .d{flex:1;min-width:0;padding-bottom:3px}
.ssc-pf-big .d span{display:block;font-size:12px;color:#cbd5e1;font-weight:700}
.ssc-pf-big .d em{display:block;font-style:normal;font-size:11px;color:#8fa1b8;margin-top:3px}
.ssc-pf-pills{display:flex;flex-wrap:wrap;gap:6px}
.ssc-pf-pill{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;border:1px solid rgba(148,163,184,.16);background:rgba(148,163,184,.06);font-size:11.5px;color:#cbd5e1}
.ssc-pf-pill b{color:#fff;font-weight:800;font-variant-numeric:tabular-nums}
.ssc-pf-pill.na{border-color:rgba(148,163,184,.1);color:#64748b}
.ssc-pf-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.ssc-pf-kpi{background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.12);border-radius:10px;padding:9px 10px;min-width:0}
.ssc-pf-kpi b{display:block;font-size:16px;color:#fff;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ssc-pf-kpi span{display:block;font-size:10px;color:#8fa1b8;margin-top:2px}
.ssc-pf-kpi.na b{color:#64748b}
.ssc-pf-radar{display:flex;gap:12px;align-items:center;flex-wrap:wrap}
.ssc-pf-radar svg{width:232px;height:232px;flex-shrink:0;margin:0 auto;display:block}
.ssc-pf-rd-ring{fill:none;stroke:rgba(148,163,184,.16);stroke-width:1}
.ssc-pf-rd-axis{stroke:rgba(148,163,184,.14);stroke-width:1}
.ssc-pf-rd-data{fill:rgba(34,211,238,.18);stroke:#22d3ee;stroke-width:2;stroke-linejoin:round}
.ssc-pf-rd-dot{fill:#22d3ee}
.ssc-pf-rd-lbl{font-size:10.5px;fill:#93a4ba}
.ssc-pf-rd-val{font-size:10.5px;fill:#e2e8f0;font-weight:700}
.ssc-pf-rd-na{font-size:10.5px;fill:#64748b}
.ssc-pf-dims{flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px}
.ssc-pf-dim{display:flex;align-items:center;gap:8px;font-size:11.5px}
.ssc-pf-dim .k{width:58px;flex-shrink:0;color:#a8b6c8}
.ssc-pf-dim .b{flex:1;height:6px;border-radius:4px;background:rgba(148,163,184,.12);overflow:hidden;min-width:30px}
.ssc-pf-dim .b i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#22d3ee,#3b82f6);width:0;transition:width .9s cubic-bezier(.22,1,.36,1)}
.ssc-pf-dim .v{width:42px;text-align:right;flex-shrink:0;font-weight:700;color:#e2e8f0;font-variant-numeric:tabular-nums}
.ssc-pf-dim .tag{font-size:10px;color:#7dd3fc;width:64px;flex-shrink:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-pf-dim.na .v{color:#64748b}
.ssc-pf-ladder{display:flex;flex-direction:column;gap:6px}
.ssc-pf-lrow{display:flex;align-items:center;gap:9px;font-size:11.5px}
.ssc-pf-lrow .k{width:74px;flex-shrink:0;color:#cbd5e1;display:flex;align-items:center;gap:4px}
.ssc-pf-lrow .r{width:54px;flex-shrink:0;color:#7d8aa0;font-variant-numeric:tabular-nums;font-size:10.5px}
.ssc-pf-lrow .b{flex:1;height:9px;border-radius:5px;background:rgba(148,163,184,.1);overflow:hidden;min-width:24px}
.ssc-pf-lrow .b i{display:block;height:100%;border-radius:5px;width:0;transition:width .9s cubic-bezier(.22,1,.36,1)}
.ssc-pf-lrow .v{width:72px;text-align:right;flex-shrink:0;font-weight:700;color:#e2e8f0;font-variant-numeric:tabular-nums}
.ssc-pf-lrow .c{width:56px;text-align:right;flex-shrink:0;color:#8fa1b8;font-variant-numeric:tabular-nums;font-size:10.5px}
.ssc-pf-heatgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(11px,1fr));gap:3px}
.ssc-pf-cell{aspect-ratio:1;border-radius:3px;background:rgba(148,163,184,.08)}
.ssc-pf-cell.t0{background:#29384c}.ssc-pf-cell.t1{background:#35485f}.ssc-pf-cell.t2{background:#3f5a76}.ssc-pf-cell.t3{background:#4a6d8d}.ssc-pf-cell.t4{background:#fbbf24;box-shadow:0 0 6px rgba(251,191,36,.4)}.ssc-pf-cell.t5{background:#f97316;box-shadow:0 0 7px rgba(249,115,22,.45)}.ssc-pf-cell.t6{background:#ef4444;box-shadow:0 0 9px rgba(239,68,68,.5)}
.ssc-pf-heatlegend{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;font-size:10px;color:#8fa1b8}
.ssc-pf-heatlegend span{display:inline-flex;align-items:center;gap:4px}
.ssc-pf-heatlegend i{width:9px;height:9px;border-radius:2px;display:inline-block}
.ssc-pf-act{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:4px}
.ssc-pf-actc{aspect-ratio:1;border-radius:4px;background:rgba(148,163,184,.08)}
.ssc-pf-actd{display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:4px;font-size:9px;color:#64748b;margin-bottom:4px}
.ssc-pf-actd span{text-align:center;white-space:nowrap;overflow:hidden}
.ssc-pf-dust{display:flex;flex-direction:column}
.ssc-pf-drow{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:9px;border-bottom:1px solid rgba(148,163,184,.07);cursor:pointer;transition:background .15s ease}
.ssc-pf-drow:last-child{border-bottom:none}
.ssc-pf-drow:hover{background:rgba(34,211,238,.06)}
.ssc-pf-dno{width:24px;flex-shrink:0;font-weight:800;font-size:12.5px;text-align:center;font-variant-numeric:tabular-nums;color:#94a3b8}
.ssc-pf-drow:nth-child(1) .ssc-pf-dno,.ssc-pf-drow:nth-child(2) .ssc-pf-dno,.ssc-pf-drow:nth-child(3) .ssc-pf-dno{color:#fbbf24}
.ssc-pf-dico{width:64px;height:24px;border-radius:4px;object-fit:cover;flex-shrink:0;background:#16202e}
.ssc-pf-dname{flex:1;min-width:0;font-size:12.5px;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-pf-dmeta{flex-shrink:0;font-size:11px;color:#8fa1b8;display:flex;align-items:center;gap:6px;white-space:nowrap}
.ssc-pf-dmeta b{color:#fbbf24;font-weight:800;font-variant-numeric:tabular-nums}
.ssc-pf-dmeta .rv{color:#6ee7b7}
.ssc-pf-neg{display:flex;flex-direction:column;gap:5px}
.ssc-pf-nrow{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:9px;background:rgba(148,163,184,.04);border:1px solid rgba(148,163,184,.07);cursor:pointer;transition:all .15s ease}
.ssc-pf-nrow:hover{border-color:rgba(52,211,153,.35);background:rgba(52,211,153,.05)}
.ssc-pf-nrow .t{flex:1;min-width:0}
.ssc-pf-nrow .t b{display:block;font-size:12.5px;color:#f1f5f9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-pf-nrow .t span{display:block;font-size:10px;color:#8fa1b8;margin-top:2px}
.ssc-pf-rate{padding:3px 7px;border-radius:7px;font-size:11px;font-weight:800;background:rgba(52,211,153,.16);color:#6ee7b7;flex-shrink:0}
.ssc-pf-eta{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.ssc-pf-eta .n{font-size:38px;font-weight:900;color:#fff;line-height:1;font-variant-numeric:tabular-nums}
.ssc-pf-eta .n i{font-style:normal;font-size:15px;color:#8fa1b8;font-weight:700;margin-left:4px}
.ssc-pf-eta .t{flex:1;min-width:190px;font-size:11.5px;color:#8fa1b8;line-height:1.6}
.ssc-pf-eta .t b{color:#e2e8f0}
.ssc-pf-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ssc-pf-mini{display:flex;flex-direction:column;gap:3px;min-width:0}
.ssc-pf-mini .h{font-size:10.5px;color:#7d8aa0;font-weight:700;margin-bottom:2px}
.ssc-pf-mini .r{display:flex;align-items:center;gap:6px;font-size:11px;padding:3px 0}
.ssc-pf-mini .r .n{flex:1;min-width:0;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-pf-mini .r .v{flex-shrink:0;font-weight:700;color:#fbbf24;font-variant-numeric:tabular-nums}
.ssc-pf-note{font-size:10.5px;color:#64748b;line-height:1.6;margin-top:10px;padding-top:9px;border-top:1px dashed rgba(148,163,184,.12)}
.ssc-pf-warn{background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.26);border-radius:10px;padding:9px 11px;font-size:11px;color:#fcd34d;line-height:1.6}
.ssc-pf-na{background:rgba(148,163,184,.06);border:1px dashed rgba(148,163,184,.18);border-radius:10px;padding:9px 11px;font-size:11px;color:#7d8aa0;line-height:1.6}
/* ---- 排行页：游戏拥有数（按游戏排好友）---- */
.ssc-tools[hidden]{display:none!important}
.ssc-rank-subtools{gap:4px;flex-wrap:wrap}
/* ⚠️ flex:0 0 auto 不能删：.ssc-rank-list 是 flex 列容器，而 .ssc-grow 有 overflow:hidden，
   非 visible 会让自动最小尺寸失效 → 整列行被压成 0 高，只剩一排 1px 细线（看着像加载失败）。 */
.ssc-grow{flex:0 0 auto;border-radius:11px;border:1px solid rgba(148,163,184,.08);background:rgba(148,163,184,.045);overflow:hidden}
.ssc-rank-list>*{flex:0 0 auto}
.ssc-grow-more{padding:4px 2px 6px;text-align:center;font-size:11px;color:#7d8aa0}
.ssc-grow-row{display:flex;align-items:center;gap:10px;padding:7px 10px}
.ssc-grow-ico{width:52px;height:20px;border-radius:4px;object-fit:cover;flex-shrink:0;background:#16202e}
.ssc-grow-name{flex:1;min-width:0;font-size:13px;font-weight:600;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-grow-val{font-size:13px;font-weight:800;color:#67e8f9;flex-shrink:0;font-variant-numeric:tabular-nums;white-space:nowrap}
.ssc-grow-pct{font-size:10.5px;color:#8fa1b8;flex-shrink:0;width:48px;text-align:right;font-variant-numeric:tabular-nums}
.ssc-grow-faces{display:flex;gap:2px;flex-shrink:0;align-items:center}
.ssc-grow-faces img{width:18px;height:18px;border-radius:50%;background:#1e293b;border:1px solid rgba(148,163,184,.2)}
.ssc-grow-faces b{font-size:10px;font-weight:700;color:#8fa1b8;padding-left:2px;font-variant-numeric:tabular-nums}
.ssc-grow-owners{border-top:1px solid rgba(148,163,184,.1);padding:7px 10px 9px;background:rgba(0,0,0,.18)}
.ssc-grow-owner{display:flex;align-items:center;gap:8px;padding:4px 0;font-size:12px;cursor:pointer;border-radius:7px;transition:background .15s ease}
.ssc-grow-owner:hover{background:rgba(34,211,238,.07)}
.ssc-grow-owner img{width:22px;height:22px;border-radius:50%;background:#1e293b;flex-shrink:0}
.ssc-grow-owner .n{flex:1;min-width:0;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-grow-owner .h{flex-shrink:0;color:#7dd3fc;font-weight:700;font-variant-numeric:tabular-nums}
.ssc-grow-owner .h.none{color:#fb7185}
.ssc-grow-sum{font-size:10.5px;color:#7d8aa0;padding:2px 0 6px}
/* ---- 比对页：模式化（替代旧的三栏并排）---- */
.ssc-page[data-page=compare]{min-height:0;overflow:hidden;gap:10px}
.ssc-cmp-stage[hidden]{display:none!important}
.ssc-cmp-stage{display:flex;flex-direction:column;gap:12px;min-height:0;flex:1}
.ssc-cmp-bar{display:flex;align-items:center;gap:10px;flex-shrink:0}
.ssc-cmp-bar select,.ssc-cmp-bar input{background:#131b27;color:#e2e8f0;border:1px solid rgba(148,163,184,.22);border-radius:9px;padding:7px 10px;font-size:13px;outline:none;transition:border-color .18s ease}
.ssc-cmp-bar select:focus,.ssc-cmp-bar input:focus{border-color:rgba(34,211,238,.55)}
.ssc-cmp-bar select{flex:0 1 300px;min-width:200px}
.ssc-cmp-bar input{flex:1;min-width:200px;max-width:420px}
.ssc-cmp-bar .ssc-picker-btn{flex:0 1 300px}
.ssc-cmp-out{display:flex;flex-direction:column;gap:12px;min-height:0;flex:1;overflow:auto;scrollbar-width:thin;scrollbar-color:rgba(34,211,238,.3) transparent;padding-right:2px}
.ssc-cmp-out::-webkit-scrollbar{width:6px}
.ssc-cmp-out::-webkit-scrollbar-thumb{background:rgba(148,163,184,.28);border-radius:3px}

/* ---- 对比总览：韦恩图 + 占比 ---- */
.ssc-cmp-overview{display:flex;gap:20px;align-items:center;flex-wrap:wrap;padding:16px 18px;border-radius:14px;border:1px solid rgba(148,163,184,.12);background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02))}
.ssc-venn{flex-shrink:0;width:300px;height:172px;margin:0 auto}
.ssc-venn-l{fill:rgba(59,130,246,.20);stroke:rgba(59,130,246,.55);stroke-width:1.5}
.ssc-venn-r{fill:rgba(244,63,94,.20);stroke:rgba(244,63,94,.55);stroke-width:1.5}
.ssc-venn-shared{fill:rgba(16,185,129,.40);stroke:rgba(16,185,129,.75);stroke-width:1.5}
.ssc-venn-n{font-size:19px;font-weight:800;fill:#e2e8f0;text-anchor:middle;font-variant-numeric:tabular-nums}
.ssc-venn-n.ssc-venn-mid{fill:#6ee7b7}
.ssc-venn-lb{font-size:10.5px;fill:#8fa1b8;text-anchor:middle}
.ssc-cmp-ovside{flex:1;min-width:220px;display:flex;flex-direction:column;gap:10px}
.ssc-cmp-ovrow{display:grid;grid-template-columns:84px minmax(80px,300px) 66px;gap:10px;align-items:center;font-size:12px}
.ssc-cmp-ovrow .k{color:#a8b6c8;white-space:nowrap}
.ssc-cmp-ovrow .t{height:9px;border-radius:5px;background:rgba(148,163,184,.12);overflow:hidden}
.ssc-cmp-ovrow .t i{display:block;height:100%;border-radius:5px;width:0;transition:width .9s cubic-bezier(.22,1,.36,1)}
.ssc-cmp-ovrow .v{text-align:right;font-weight:800;color:#e2e8f0;font-variant-numeric:tabular-nums}

/* ---- 结果分段（共同 / 我独有 / TA 独有）---- */
.ssc-cmp-segs{display:flex;gap:4px;flex-shrink:0;flex-wrap:wrap}
.ssc-cmp-seg{border:1px solid rgba(148,163,184,.14);background:rgba(148,163,184,.05);border-radius:9px;padding:5px 11px;font-size:11.5px;color:#cbd5e1;cursor:pointer;transition:all .18s ease;white-space:nowrap}
.ssc-cmp-seg:hover{border-color:rgba(34,211,238,.4);color:#e2e8f0}
.ssc-cmp-seg.ssc-on{color:#fff;border-color:rgba(34,211,238,.5);background:linear-gradient(135deg,rgba(34,211,238,.18),rgba(59,130,246,.18))}
.ssc-cmp-seg b{font-weight:800;font-variant-numeric:tabular-nums}
.ssc-cmp-seg.g b{color:#6ee7b7}
.ssc-cmp-seg.b b{color:#7dd3fc}
.ssc-cmp-seg.r b{color:#fda4af}

/* ---- bench 条形（对比行）---- */
.ssc-cmp-bench{display:grid;grid-template-columns:86px 1fr 60px;gap:10px;align-items:center;padding:3px 0;font-size:11px}
.ssc-cmp-bench .k{color:#8fa1b8;display:flex;align-items:center;gap:4px;overflow:hidden;white-space:nowrap}
.ssc-cmp-bench .k img{width:16px;height:16px;border-radius:50%;flex-shrink:0;background:#1e293b}
.ssc-cmp-bench .t{height:8px;border-radius:4px;background:rgba(148,163,184,.1);overflow:hidden;min-width:30px}
.ssc-cmp-bench .t i{display:block;height:100%;border-radius:4px;width:0;transition:width .8s cubic-bezier(.22,1,.36,1)}
.ssc-cmp-bench .t i.c1{background:linear-gradient(90deg,#22d3ee,#3b82f6)}
.ssc-cmp-bench .t i.c2{background:linear-gradient(90deg,#a78bfa,#f472b6)}
.ssc-cmp-bench .t i.c3{background:linear-gradient(90deg,#34d399,#22d3ee)}
.ssc-cmp-bench .t i.c4{background:linear-gradient(90deg,#fbbf24,#fb7185)}
.ssc-cmp-bench .v{text-align:right;color:#cbd5e1;font-variant-numeric:tabular-nums;font-weight:700}
.ssc-cmp-bench .v.zero{color:#fb7185;font-weight:600}

/* ---- 游戏行 ---- */
.ssc-cmp-row{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border-radius:11px;background:rgba(148,163,184,.045);border:1px solid rgba(148,163,184,.08);transition:all .18s ease;text-decoration:none!important;color:inherit!important;cursor:pointer}
.ssc-cmp-row:hover{border-color:rgba(34,211,238,.4);background:rgba(34,211,238,.06);transform:translateY(-1px)}
.ssc-cmp-row .ssc-cmp-gico{margin-top:1px}
.ssc-cmp-gico,.ssc-cmp-gico-big,.ssc-cmp-sug img,.ssc-cmp-sug .ssc-cmp-gico{display:block;object-fit:cover;object-position:center;flex-shrink:0;background:#16202e}
.ssc-cmp-gico{width:72px;height:27px;border-radius:4px}
.ssc-cmp-gico-big{width:150px;height:56px;border-radius:7px}
.ssc-cmp-main{flex:1;min-width:0}
.ssc-cmp-name{font-size:12.5px;font-weight:700;color:#f1f5f9;margin-bottom:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.45}
.ssc-cmp-bars{display:flex;flex-direction:column;gap:2px}

/* ---- 好友选择浮窗：下拉 + 搜索 + 分页（画像页 / 一对一 / 多人交集共用）---- */
.ssc-picker-btn{display:inline-flex;align-items:center;gap:8px;min-width:190px;max-width:280px;padding:6px 10px;border-radius:10px;border:1px solid rgba(148,163,184,.22);background:#131b27;color:#e2e8f0;font-size:13px;font-weight:600;cursor:pointer;transition:all .18s ease}
.ssc-picker-btn:hover{border-color:rgba(34,211,238,.5);background:rgba(34,211,238,.08)}
.ssc-picker-btn:focus-visible{outline:none;box-shadow:0 0 0 2px rgba(34,211,238,.35)}
.ssc-picker-face{display:block;width:22px;height:22px;border-radius:50%;object-fit:cover;flex-shrink:0;background:#1e293b}
.ssc-picker-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
.ssc-picker-caret{width:0;height:0;flex-shrink:0;border-left:4px solid transparent;border-right:4px solid transparent;border-top:5px solid #7d8aa0;transition:border-top-color .18s ease}
.ssc-picker-btn:hover .ssc-picker-caret{border-top-color:#22d3ee}
.ssc-picker-pop{position:fixed;z-index:100002;display:flex;flex-direction:column;max-height:min(68vh,480px);border-radius:12px;border:1px solid rgba(34,211,238,.3);background:linear-gradient(180deg,#101723,#0b1019);box-shadow:0 18px 46px rgba(0,0,0,.6);overflow:hidden;font-family:inherit}
.ssc-picker-pop[hidden]{display:none!important}
.ssc-picker-head{display:flex;align-items:center;gap:8px;padding:9px 10px;border-bottom:1px solid rgba(148,163,184,.14);flex-shrink:0}
.ssc-picker-q{flex:1;min-width:0;background:#0a0f18;color:#e2e8f0;border:1px solid rgba(148,163,184,.22);border-radius:8px;padding:6px 9px;font-size:12.5px;outline:none}
.ssc-picker-q:focus{border-color:rgba(34,211,238,.55)}
.ssc-picker-cnt{flex-shrink:0;font-size:10.5px;color:#7d8aa0;font-variant-numeric:tabular-nums;white-space:nowrap}
.ssc-picker-list{flex:1;min-height:0;overflow:auto;padding:6px;display:flex;flex-direction:column;gap:2px;scrollbar-width:thin;scrollbar-color:rgba(34,211,238,.28) transparent}
.ssc-picker-list::-webkit-scrollbar{width:6px}
.ssc-picker-list::-webkit-scrollbar-thumb{background:rgba(34,211,238,.26);border-radius:3px}
.ssc-picker-row{display:flex;align-items:center;gap:8px;width:100%;padding:6px 8px;border:none;border-radius:8px;background:transparent;color:#dbe4ee;font-size:12.5px;text-align:left;cursor:pointer;flex:0 0 auto}
.ssc-picker-row img{width:22px;height:22px;border-radius:50%;object-fit:cover;flex-shrink:0;background:#1e293b}
.ssc-picker-row:hover,.ssc-picker-row.ssc-act{background:rgba(148,163,184,.12)}
.ssc-picker-row.ssc-on{background:linear-gradient(135deg,rgba(34,211,238,.2),rgba(59,130,246,.16));box-shadow:inset 0 0 0 1px rgba(34,211,238,.4);color:#fff}
.ssc-picker-row .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-picker-row em{flex-shrink:0;font-style:normal;font-size:10px;color:#fda4af;background:rgba(244,63,94,.16);border-radius:999px;padding:1px 6px}
.ssc-picker-row .go{flex-shrink:0;width:20px;height:20px;line-height:20px;text-align:center;border-radius:6px;color:#7d8aa0;font-size:12px;transition:all .15s ease}
.ssc-picker-row .go:hover{color:#22d3ee;background:rgba(34,211,238,.16)}
.ssc-picker-empty{padding:20px 8px;text-align:center;font-size:12px;color:#8fa1b8}
.ssc-picker-foot{display:flex;align-items:center;gap:8px;padding:7px 10px;border-top:1px solid rgba(148,163,184,.14);font-size:11px;color:#8fa1b8;flex-shrink:0}
.ssc-picker-pg{padding:3px 9px;border-radius:7px;border:1px solid rgba(148,163,184,.2);background:rgba(148,163,184,.08);color:#cbd5e1;font-size:11px;cursor:pointer;flex-shrink:0}
.ssc-picker-pg:hover:not(:disabled){border-color:rgba(34,211,238,.45);color:#fff}
.ssc-picker-pg:disabled{opacity:.35;cursor:not-allowed}
.ssc-picker-pinfo{flex-shrink:0;font-variant-numeric:tabular-nums;color:#93a4ba}
.ssc-picker-tip{margin-left:auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:10px;color:#64748b}
/* ---- 多人交集：已选胶囊 + 添加按钮 ---- */
.ssc-cmp-picker{display:flex;flex-wrap:wrap;align-items:center;gap:6px;flex-shrink:0;max-height:132px;overflow:auto;scrollbar-width:thin;padding:2px}
.ssc-chips{display:flex;flex-wrap:wrap;gap:5px;min-width:0}
.ssc-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 8px;border-radius:999px;border:1px solid rgba(34,211,238,.3);background:linear-gradient(135deg,rgba(34,211,238,.16),rgba(59,130,246,.13));font-size:11.5px;color:#e2e8f0;max-width:180px}
.ssc-chip img{width:18px;height:18px;border-radius:50%;flex-shrink:0;background:#1e293b}
.ssc-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-chip i{flex-shrink:0;font-style:normal;cursor:pointer;color:#7d8aa0;font-size:13px;line-height:1}
.ssc-chip i:hover{color:#fb7185}
.ssc-cmp-picker .ssc-note{flex-basis:100%}

/* ---- 单游戏：搜索建议 ---- */
.ssc-cmp-sug{display:flex;flex-wrap:wrap;gap:6px;flex-shrink:0;max-height:76px;overflow:auto;scrollbar-width:thin}
.ssc-cmp-sug .ssc-btn{display:flex;align-items:center;gap:7px;justify-content:flex-start;padding:4px 8px;font-weight:600;text-align:left;min-width:0}
.ssc-cmp-sug .ssc-btn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
.ssc-cmp-sug .ssc-btn b{margin-left:auto;color:#7d8aa0;font-size:10px}
.ssc-cmp-sug .ssc-cmp-gico{width:56px;height:21px}

/* ---- 单游戏：时长条形图 ---- */
.ssc-cmp-chart{display:flex;flex-direction:column;gap:7px;padding:14px 16px;border-radius:14px;border:1px solid rgba(148,163,184,.12);background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02))}
.ssc-cmp-chart-row{display:grid;grid-template-columns:150px 1fr 68px;gap:10px;align-items:center;font-size:12px;cursor:pointer;border-radius:8px;padding:2px 4px;transition:background .15s ease}
.ssc-cmp-chart-row:hover{background:rgba(34,211,238,.06)}
.ssc-cmp-chart-row .k{display:flex;align-items:center;gap:7px;color:#cbd5e1;min-width:0}
.ssc-cmp-chart-row .k img{width:22px;height:22px;border-radius:50%;flex-shrink:0;background:#1e293b}
.ssc-cmp-chart-row .k span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-cmp-chart-row .t{height:14px;border-radius:7px;background:rgba(148,163,184,.1);overflow:hidden;min-width:40px}
.ssc-cmp-chart-row .t i{display:block;height:100%;border-radius:7px;width:0;transition:width .9s cubic-bezier(.22,1,.36,1);background:linear-gradient(90deg,#22d3ee,#3b82f6)}
.ssc-cmp-chart-row .v{text-align:right;color:#7dd3fc;font-weight:800;font-variant-numeric:tabular-nums}
.ssc-cmp-chart-row.zero .v{color:#fb7185}
.ssc-cmp-ghead{display:flex;align-items:center;gap:12px;padding:10px;border-radius:11px;background:rgba(148,163,184,.05);border:1px solid rgba(148,163,184,.1);flex-shrink:0}
.ssc-cmp-ghead .t{flex:1;min-width:0}
.ssc-cmp-ghead b{font-size:13px;font-weight:800;color:#f1f5f9;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-cmp-ghead span{font-size:10.5px;color:#8fa1b8;margin-top:2px;display:block}
.ssc-cmp-note{font-size:11.5px;color:#8fa1b8;line-height:1.6}
.ssc-cmp-ovside .ssc-cmp-note{font-size:12px;color:#a8b6c8}
/* ---- 成就排行页 ---- */
.ssc-page[data-page=ach] .ssc-scroll{display:flex;flex-direction:column;gap:10px}
.ssc-ach-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.ssc-ach-row{display:flex;align-items:center;gap:9px;padding:6px 8px;border-radius:9px;background:rgba(148,163,184,.045);border:1px solid rgba(148,163,184,.07);cursor:pointer;transition:background .16s ease}
.ssc-ach-row:hover{background:rgba(34,211,238,.08)}
.ssc-ach-row img{width:22px;height:22px;border-radius:50%;object-fit:cover;flex-shrink:0;background:#1e293b}
.ssc-ach-row .n{font-size:12.5px;font-weight:600;color:#dbe4ee;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-ach-row .g{font-size:10.5px;color:#7d8aa0;flex-shrink:0;max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-ach-row .v{font-size:12px;font-weight:800;color:#7dd3fc;flex-shrink:0;font-variant-numeric:tabular-nums;width:64px;text-align:right}
.ssc-ach-row.me{background:rgba(34,211,238,.10);border-color:rgba(34,211,238,.38)}
.ssc-ach-me{display:inline-block;margin-right:5px;padding:0 4px;border-radius:4px;font-size:9.5px;font-weight:800;color:#0b1220;background:#22d3ee;vertical-align:1px}
.ssc-ach-no{width:16px;font-size:11px;color:#64748b;font-weight:800;text-align:center;flex-shrink:0}
.ssc-ach-cov{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.12)}
.ssc-ach-cov b{font-size:15px;color:#fff;font-weight:800;font-variant-numeric:tabular-nums;flex-shrink:0}
.ssc-ach-cov .ssc-fr-bar{flex:1;width:auto}
.ssc-ach-cov .t{font-size:10.5px;color:#7d8aa0;flex-shrink:0;max-width:52%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 成就页顶部 KPI 一览 + 左右分栏（左：四张分榜；右：好友圈总榜）—— 分栏区撑满剩余视口高度，行区各自内部滚动 */
.ssc-ach-kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}
.ssc-ach-kpis .ssc-pf-kpi b{font-size:15px}
.ssc-ach-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;flex:1 1 auto;min-height:0}
.ssc-ach-layout > *{min-height:0;min-width:0}
.ssc-ach-layout .ssc-ach-grid{grid-template-rows:repeat(2,minmax(0,1fr))}
.ssc-ach-grid .ssc-pf-card,.ssc-ach-overall{display:flex;flex-direction:column;min-height:0}
.ssc-ach-grid .ssc-pf-hd,.ssc-ach-overall .ssc-pf-hd{flex-shrink:0}
.ssc-ach-board-rows,.ssc-ach-rows{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(148,163,184,.35) transparent;padding-right:2px}
.ssc-ach-board-rows::-webkit-scrollbar,.ssc-ach-rows::-webkit-scrollbar{width:6px}
.ssc-ach-board-rows::-webkit-scrollbar-thumb,.ssc-ach-rows::-webkit-scrollbar-thumb{background:rgba(148,163,184,.35);border-radius:3px}
.ssc-ach-board-rows::-webkit-scrollbar-track,.ssc-ach-rows::-webkit-scrollbar-track{background:transparent}
.ssc-ach-board-rows .ssc-pf-na,.ssc-ach-rows .ssc-pf-na{flex-shrink:0}
/* ---- 本人成就墙（第 7 页）：只讲本人，不与人比较 ---- */
.ssc-page[data-page=wall] .ssc-scroll{display:flex;flex-direction:column;gap:12px}
/* 卡片按内容取高、不许被 flex 压扁 —— 压扁 + .ssc-card 的 overflow:hidden 会把图例裁掉（实测） */
.ssc-page[data-page=wall] .ssc-scroll > *{flex:0 0 auto}
.ssc-wall-hero{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px}
.ssc-wall-hero .ssc-pf-kpi{position:relative;overflow:hidden;padding:12px 14px;border-radius:14px;background:linear-gradient(150deg,rgba(34,211,238,.15),rgba(59,130,246,.05));border:1px solid rgba(34,211,238,.22)}
.ssc-wall-hero .ssc-pf-kpi::after{content:'';position:absolute;right:-16px;top:-16px;width:58px;height:58px;border-radius:50%;background:radial-gradient(circle,rgba(34,211,238,.32),transparent 70%);pointer-events:none}
.ssc-wall-hero .ssc-pf-kpi b{font-size:23px;font-weight:800;line-height:1.15;background:linear-gradient(120deg,#a5f3fc,#22d3ee 48%,#60a5fa);-webkit-background-clip:text;background-clip:text;color:transparent}
.ssc-wall-hero .ssc-pf-kpi.na b{color:#64748b}
.ssc-wall-hero .ssc-pf-kpi span{font-size:10.5px;color:#8fa1b8;letter-spacing:.3px}
.ssc-wall-tier{display:flex;height:14px;border-radius:7px;overflow:hidden;background:rgba(148,163,184,.07);gap:2px;margin-bottom:10px}
.ssc-wall-tier i{display:block;height:100%;min-width:0;animation:ssc-wall-grow .9s cubic-bezier(.22,1,.36,1) both}
@keyframes ssc-wall-grow{from{width:0!important}}
.ssc-wall-tier i.t-mythic{background:linear-gradient(90deg,#f43f5e,#fb7185);box-shadow:0 0 14px rgba(244,63,94,.55)}
.ssc-wall-tier i.t-legend{background:linear-gradient(90deg,#f59e0b,#fbbf24);box-shadow:0 0 12px rgba(245,158,11,.45)}
.ssc-wall-tier i.t-rare{background:linear-gradient(90deg,#a855f7,#c084fc);box-shadow:0 0 10px rgba(168,85,247,.35)}
.ssc-wall-tier i.t-uncommon{background:linear-gradient(90deg,#3b82f6,#60a5fa)}
.ssc-wall-tier i.t-common{background:linear-gradient(90deg,#475569,#64748b)}
.ssc-wall-tier i.t-unknown{background:repeating-linear-gradient(45deg,#1e293b,#1e293b 4px,#2b3a50 4px,#2b3a50 8px)}
.ssc-wall-lg{display:flex;flex-wrap:wrap;gap:8px 16px;font-size:11px;color:#a8b6c8}
.ssc-wall-lg span{display:inline-flex;align-items:center;gap:5px}
.ssc-wall-lg b{color:#e2e8f0;font-variant-numeric:tabular-nums}
.ssc-wall-lg i{width:9px;height:9px;border-radius:3px;display:inline-block;flex-shrink:0}
/* 稀有成就徽章 */
.ssc-wall-badges{display:flex;flex-wrap:wrap;gap:6px;max-height:190px;overflow-y:auto;padding-right:2px;scrollbar-width:thin}
.ssc-wall-badge{display:inline-flex;align-items:center;gap:6px;padding:3px 9px 3px 7px;border-radius:999px;font-size:11px;background:rgba(148,163,184,.07);border:1px solid rgba(148,163,184,.12);color:#cbd5e1;max-width:100%}
.ssc-wall-badge .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:150px}
.ssc-wall-badge .p{font-variant-numeric:tabular-nums;font-weight:700;font-size:10px;color:#94a3b8}
.ssc-wall-badge.b-mythic{background:linear-gradient(135deg,rgba(244,63,94,.20),rgba(244,63,94,.06));border-color:rgba(244,63,94,.5);color:#fecdd3;box-shadow:0 0 14px rgba(244,63,94,.22)}
.ssc-wall-badge.b-mythic .p{color:#fb7185}
.ssc-wall-badge.b-legend{background:linear-gradient(135deg,rgba(245,158,11,.20),rgba(245,158,11,.05));border-color:rgba(245,158,11,.45);color:#fde68a;box-shadow:0 0 12px rgba(245,158,11,.18)}
.ssc-wall-badge.b-legend .p{color:#fbbf24}
.ssc-wall-badge.b-rare{background:linear-gradient(135deg,rgba(168,85,247,.18),rgba(168,85,247,.05));border-color:rgba(168,85,247,.42);color:#e9d5ff}
.ssc-wall-badge.b-rare .p{color:#c084fc}
/* 通关日历 */
/* ⚠️ 列宽用 1fr 自适应、但格子本身固定 16×16 且 justify-self:center ——
   直接给格子写 aspect-ratio 会被 grid 拉伸（实测被拉成 71×9 的扁条），必须显式定死宽高。 */
.ssc-wall-calrow{display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap}
.ssc-wall-cal{display:grid;grid-template-columns:22px repeat(var(--ssc-wall-weeks,18),minmax(10px,1fr));grid-template-rows:repeat(7,16px);gap:3px;align-items:center;flex:0 0 auto;max-width:calc(22px + var(--ssc-wall-weeks,18) * 19px)}
.ssc-wall-cal .wd{font-size:9px;color:#64748b;text-align:center;grid-column:1}
.ssc-wall-cal .c{width:16px;height:16px;justify-self:center;border-radius:4px;background:rgba(148,163,184,.07)}
.ssc-wall-stats{display:grid;grid-template-columns:repeat(2,minmax(96px,1fr));gap:8px;flex:1 1 220px;min-width:200px}
.ssc-wall-stat{padding:9px 11px;border-radius:11px;background:linear-gradient(160deg,rgba(148,163,184,.08),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.1)}
.ssc-wall-stat b{display:block;font-size:19px;font-weight:800;color:#67e8f9;font-variant-numeric:tabular-nums;line-height:1.25}
.ssc-wall-stat span{font-size:10.5px;color:#8fa1b8}
.ssc-wall-stat em{display:block;font-style:normal;font-size:10px;color:#64748b;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-wall-cal .c.v1{background:#155e75}.ssc-wall-cal .c.v2{background:#0e7490}.ssc-wall-cal .c.v3{background:#06b6d4}.ssc-wall-cal .c.v4{background:#22d3ee;box-shadow:0 0 6px rgba(34,211,238,.4)}.ssc-wall-cal .c.v5{background:#a5f3fc;box-shadow:0 0 9px rgba(34,211,238,.6)}
.ssc-wall-cal .c.today{outline:1px solid rgba(34,211,238,.75);outline-offset:1px}
/* 游戏卡阵 */
.ssc-wall-apps{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.ssc-wall-app{display:flex;gap:10px;padding:10px;border-radius:12px;background:linear-gradient(160deg,rgba(148,163,184,.07),rgba(148,163,184,.02));border:1px solid rgba(148,163,184,.1);transition:border-color .18s ease,transform .18s ease}
.ssc-wall-app:hover{border-color:rgba(34,211,238,.32);transform:translateY(-1px)}
.ssc-wall-app .ic{width:58px;height:58px;border-radius:9px;object-fit:cover;background:#1e293b;flex-shrink:0}
.ssc-wall-app .m{flex:1;min-width:0}
.ssc-wall-app .nm{font-size:12.5px;font-weight:700;color:#f1f5f9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-wall-app .mt{font-size:10.5px;color:#8fa1b8;margin-top:4px;display:flex;gap:8px;flex-wrap:wrap;align-items:center;line-height:1.5}
.ssc-wall-app .mt em{font-style:normal;color:#67e8f9;font-weight:700;font-variant-numeric:tabular-nums}
.ssc-wall-app .mt .rare{color:#c084fc;font-weight:700}
.ssc-wall-app .ring{position:relative;width:46px;height:46px;flex-shrink:0}
.ssc-wall-app .ring svg{width:100%;height:100%;display:block}
.ssc-wall-app .ring circle{fill:none;stroke-width:7}
.ssc-wall-app .ring .bg{stroke:rgba(148,163,184,.14)}
.ssc-wall-app .ring .fg{stroke:#22d3ee;stroke-linecap:round;animation:ssc-wall-ring 1s cubic-bezier(.22,1,.36,1) forwards}
@keyframes ssc-wall-ring{from{stroke-dashoffset:var(--ssc-wall-off)}to{stroke-dashoffset:0}}
.ssc-wall-app .ring b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#e2e8f0;font-variant-numeric:tabular-nums}
.ssc-wall-app.perfect{border-color:rgba(251,191,36,.34);background:linear-gradient(160deg,rgba(251,191,36,.10),rgba(148,163,184,.02))}
.ssc-wall-app.perfect .nm::after{content:'★';color:#fbbf24;margin-left:5px;font-size:10px}
.ssc-wall-cta{display:flex;flex-direction:column;align-items:center;gap:12px;padding:30px 16px;text-align:center}
.ssc-wall-cta .t{font-size:15px;font-weight:700;color:#e2e8f0}
.ssc-wall-cta .d{font-size:11.5px;color:#8fa1b8;line-height:1.8;max-width:540px}
.ssc-wall-cta .d b{color:#7dd3fc}
/* ---- 3.11.0 全球分位 / 缺口三卡 / 全球档案 / 徽章图标 ---- */
.ssc-wall-pct-row{display:flex;gap:18px;align-items:center;flex-wrap:wrap}
.ssc-wall-pct .big{flex:0 0 auto;font-size:15px;color:#a8b6c8;padding:10px 16px;border-radius:12px;background:linear-gradient(150deg,rgba(34,211,238,.12),rgba(59,130,246,.04));border:1px solid rgba(34,211,238,.2)}
.ssc-wall-pct .big b{font-size:26px;font-weight:800;color:#67e8f9;font-variant-numeric:tabular-nums;margin:0 2px}
.ssc-wall-pct .d{flex:1 1 300px;min-width:240px;font-size:12px;color:#a8b6c8;line-height:1.8}
.ssc-wall-pct .d b{color:#e2e8f0}
.ssc-wall-pct .d span{display:block;font-size:10.5px;color:#64748b;margin-top:4px}
.ssc-gap-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.ssc-gap-col{display:flex;flex-direction:column;gap:6px;min-width:0}
.ssc-gap-game{padding:8px 10px;border-radius:10px;background:rgba(148,163,184,.05);border:1px solid rgba(148,163,184,.1);cursor:pointer;transition:border-color .15s ease}
.ssc-gap-game:hover{border-color:rgba(34,211,238,.35)}
.ssc-gap-game .h{display:flex;justify-content:space-between;gap:8px;align-items:baseline}
.ssc-gap-game .h b{font-size:12px;color:#f1f5f9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-gap-game .h span{font-size:10.5px;color:#67e8f9;font-weight:700;white-space:nowrap;font-variant-numeric:tabular-nums}
.ssc-gap-game .chips{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
.gm-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;font-size:10.5px;background:rgba(148,163,184,.08);border:1px solid rgba(148,163,184,.14);color:#cbd5e1;max-width:100%}
.gm-chip i{font-style:normal;font-size:9.5px;color:#94a3b8;font-variant-numeric:tabular-nums}
.gm-chip.free{background:rgba(52,211,153,.12);border-color:rgba(52,211,153,.4);color:#a7f3d0}
.gm-chip.free i{color:#34d399}
.gm-chip.hard{background:rgba(244,63,94,.12);border-color:rgba(244,63,94,.45);color:#fecdd3}
.gm-chip.hard i{color:#fb7185}
.ssc-gap-row{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:9px;background:rgba(148,163,184,.04);cursor:pointer;min-width:0;transition:background .15s ease}
.ssc-gap-row:hover{background:rgba(34,211,238,.08)}
.ssc-gap-row img{width:22px;height:22px;border-radius:5px;flex-shrink:0;object-fit:cover;background:#1e293b}
.ssc-gap-row .n{flex:1;min-width:0;font-size:11.5px;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-gap-row .n small{display:block;font-size:10px;color:#64748b;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-gap-row .p{flex-shrink:0;font-size:10.5px;font-weight:700;font-variant-numeric:tabular-nums;color:#94a3b8}
.ssc-gap-row.easy .p{color:#34d399}
.ssc-gap-row.hard .p{color:#fb7185}
.ssc-gap-more{font-size:10.5px;color:#64748b;padding:2px 8px}
.ssc-wall-badge img.bi{width:16px;height:16px;border-radius:4px;object-fit:cover;flex-shrink:0}
.ssc-wall-app{cursor:pointer}
.ssc-wall-app .mt .gp{color:#67e8f9;font-weight:700}
.ssc-achmeta-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:10px}
.ssc-achmeta-tools input{flex:0 1 220px;min-width:140px;padding:7px 11px;border-radius:9px;border:1px solid rgba(148,163,184,.2);background:rgba(15,23,42,.6);color:#e2e8f0;font-size:12px;outline:none}
.ssc-achmeta-tools input:focus{border-color:rgba(34,211,238,.5)}
.ssc-achmeta-head{display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap;margin-bottom:8px}
.ssc-achmeta-head b{font-size:14px;color:#f1f5f9}
.ssc-achmeta-head span{font-size:10.5px;color:#8fa1b8}
.ssc-am-list{display:flex;flex-direction:column;gap:5px;max-height:420px;overflow-y:auto;padding-right:2px;scrollbar-width:thin}
.ssc-am-row{display:flex;gap:10px;align-items:center;padding:6px 8px;border-radius:10px;background:rgba(148,163,184,.04);min-width:0}
.ssc-am-row img{width:36px;height:36px;border-radius:7px;flex-shrink:0;object-fit:cover;background:#1e293b}
.ssc-am-row .m{flex:1;min-width:0}
.ssc-am-row .m b{display:block;font-size:12px;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-am-row .m small{display:block;font-size:10.5px;color:#8fa1b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ssc-am-row .tags{display:flex;gap:4px;flex-shrink:0}
.ssc-am-row .tag{font-size:9.5px;padding:1px 6px;border-radius:999px;background:rgba(148,163,184,.1);color:#94a3b8}
.ssc-am-row .tag.arch{background:rgba(244,63,94,.12);color:#fb7185}
.ssc-am-row .tag.mine{background:rgba(52,211,153,.14);color:#34d399;font-weight:700}
.ssc-am-row .pv{flex:0 0 110px;text-align:right}
.ssc-am-row .pv b{font-size:12px;font-variant-numeric:tabular-nums;color:#e2e8f0}
.ssc-am-row .pv .bar{display:block;height:4px;border-radius:2px;background:rgba(148,163,184,.12);margin-top:4px;overflow:hidden}
.ssc-am-row .pv .bar i{display:block;height:100%;border-radius:2px;background:#22d3ee}
.ssc-am-row.t-mythic .pv b{color:#fb7185}.ssc-am-row.t-legend .pv b{color:#fbbf24}.ssc-am-row.t-rare .pv b{color:#c084fc}.ssc-am-row.t-uncommon .pv b{color:#60a5fa}
/* ---- 响应式 ---- */
@media(max-width:1100px){.ssc-gap-grid{grid-template-columns:1fr}.ssc-am-row .pv{flex-basis:84px}}
@media(max-width:1100px){.ssc-wall-hero{grid-template-columns:repeat(3,minmax(0,1fr))}.ssc-wall-apps{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}}
@media(max-width:640px){.ssc-wall-hero{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:1100px){.ssc-ach-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.ssc-ach-layout{grid-template-columns:1fr;flex:0 0 auto}.ssc-ach-layout .ssc-ach-grid{grid-template-rows:auto}.ssc-ach-rows{max-height:420px}}
@media(max-width:900px){.ssc-ach-grid{grid-template-columns:1fr}}
@media(max-width:640px){.ssc-ach-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:1100px){.ssc-pf-grid,.ssc-pf-hero{grid-template-columns:1fr}.ssc-pf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:1100px){.ssc-hero{grid-template-columns:repeat(3,minmax(0,1fr))}.ssc-gauges{grid-template-columns:repeat(2,minmax(0,1fr))}.ssc-dash-stage{grid-template-columns:1fr}.ssc-cmp-overview{gap:12px}.ssc-venn{width:250px;height:144px}}
@media(max-width:900px){.ssc-grid2,.ssc-grid2b,.ssc-dash-stage{grid-template-columns:1fr}.ssc-body{padding:12px 14px 10px}.ssc-top{padding:0 12px}.ssc-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}.ssc-rank-row .ssc-rk-name{width:96px}.ssc-rank-row .ssc-fr-bar{display:none}.ssc-page{gap:12px}.ssc-dash-inner,.ssc-dash-stage,.ssc-dash-main,.ssc-dash-side{gap:12px}.ssc-cmp-overview{flex-direction:column;align-items:stretch}.ssc-cmp-chart-row{grid-template-columns:96px 1fr 56px}.ssc-cmp-bench{grid-template-columns:64px 1fr 52px}}
@media(max-width:640px){.ssc-hero{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){#ssc-root,#ssc-root *,#ssc-root *::before,#ssc-root *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
/* ---- v3.12.0 上手指引 / 页面说明 / 上手清单 ---- */
.ssc-help{width:34px;height:34px;border-radius:9px;border:1px solid rgba(34,211,238,.28);background:rgba(34,211,238,.1);color:#67e8f9;cursor:pointer;font-size:15px;font-weight:800;line-height:1;flex-shrink:0;transition:all .18s ease}
.ssc-help:hover{background:rgba(34,211,238,.22);color:#fff;border-color:rgba(34,211,238,.5)}
.ssc-intro{display:flex;align-items:flex-start;gap:9px;padding:9px 12px;border-radius:10px;background:linear-gradient(120deg,rgba(34,211,238,.08),rgba(59,130,246,.04));border:1px solid rgba(34,211,238,.16);font-size:12px;color:#9fb8cf;line-height:1.55;flex-shrink:0}
.ssc-intro-ico{width:16px;height:16px;margin-top:1px;flex-shrink:0}
.ssc-intro-ico svg{width:16px;height:16px;stroke:#22d3ee;stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
.ssc-intro b{color:#e2e8f0}
.ssc-intro .ssc-intro-tip{color:#7dd3fc}
.ssc-intro .ssc-intro-tip::before{content:"· "}
.ssc-intro-more{margin-left:auto;flex-shrink:0;border:1px solid rgba(34,211,238,.28);background:rgba(34,211,238,.1);color:#7dd3fc;border-radius:8px;padding:4px 9px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}
.ssc-intro-more:hover{background:rgba(34,211,238,.2);color:#fff}
.ssc-setup{background:linear-gradient(150deg,rgba(34,211,238,.1),rgba(15,23,42,.35))!important;border-color:rgba(34,211,238,.22)!important}
.ssc-setup-steps{display:flex;flex-direction:column;gap:8px}
.ssc-step{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,.45);border:1px solid rgba(148,163,184,.12)}
.ssc-step-n{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;background:rgba(148,163,184,.16);color:#cbd5e1;flex-shrink:0}
.ssc-step.done .ssc-step-n{background:rgba(52,211,153,.2);color:#34d399}
.ssc-step-main{flex:1;min-width:0}
.ssc-step-title{font-size:12.5px;font-weight:700;color:#e8eef5}
.ssc-step-desc{font-size:11px;color:#8fa1b8;margin-top:2px;line-height:1.45}
.ssc-step-act{flex-shrink:0;padding:5px 11px;border-radius:8px;border:1px solid rgba(34,211,238,.32);background:rgba(34,211,238,.12);color:#7dd3fc;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap}
.ssc-step-act:hover{background:rgba(34,211,238,.24);color:#fff}
.ssc-step-act:disabled{opacity:.5;cursor:default}
.ssc-step-state{flex-shrink:0;font-size:11px;font-weight:700;color:#34d399;white-space:nowrap}
.ssc-guide{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(4,8,14,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
#ssc-root>.ssc-guide{position:fixed!important;z-index:30!important}
.ssc-guide[hidden]{display:none!important}
.ssc-guide-card{width:min(680px,100%);max-height:88vh;overflow-y:auto;background:linear-gradient(165deg,#101a29,#0a1018);border:1px solid rgba(34,211,238,.28);border-radius:18px;box-shadow:0 26px 80px rgba(0,0,0,.65);padding:20px 22px 18px;color:#dbe4ee;scrollbar-width:thin}
.ssc-guide-hd{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.ssc-guide-title{font-size:17px;font-weight:800;color:#fff;letter-spacing:.3px}
.ssc-guide-x{width:30px;height:30px;border-radius:8px;border:1px solid rgba(148,163,184,.2);background:rgba(148,163,184,.08);color:#cbd5e1;cursor:pointer;font-size:15px;line-height:1}
.ssc-guide-x:hover{background:rgba(244,63,94,.2);border-color:rgba(244,63,94,.4);color:#fff}
.ssc-guide-lead{font-size:12.5px;color:#9fb8cf;line-height:1.65;margin-bottom:14px}
.ssc-guide-sub{font-size:11.5px;font-weight:800;color:#7dd3fc;letter-spacing:.4px;margin:14px 0 8px;text-transform:uppercase}
.ssc-guide-steps{display:flex;flex-direction:column;gap:8px}
.ssc-guide-pages{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.ssc-gpage{padding:9px 10px;border-radius:10px;background:rgba(148,163,184,.06);border:1px solid rgba(148,163,184,.1)}
.ssc-gpage b{display:block;font-size:12.5px;color:#e8eef5;margin-bottom:2px}
.ssc-gpage span{font-size:11px;color:#8fa1b8;line-height:1.45}
.ssc-gpage .go{display:block;margin-top:5px;font-size:10.5px;color:#7dd3fc;font-weight:700;cursor:pointer;border:none;background:none;padding:0}
.ssc-gpage .go:hover{color:#fff;text-decoration:underline}
.ssc-guide-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:16px;flex-wrap:wrap}
.ssc-guide-foot .ssc-note{flex:1;min-width:160px}
.ssc-empty .ssc-empty-actions{display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap}
.ssc-empty .ssc-empty-actions .ssc-btn{margin-top:0}
.ssc-btn.ssc-sm{padding:5px 11px;font-size:11px}
.ssc-banner{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ssc-tab:focus-visible,.ssc-btn:focus-visible,.ssc-x:focus-visible,.ssc-help:focus-visible,.ssc-gear:focus-visible,.ssc-mode:focus-visible,.ssc-step-act:focus-visible,.ssc-intro-more:focus-visible{outline:2px solid rgba(34,211,238,.7);outline-offset:2px}
@media(max-width:640px){.ssc-guide-pages{grid-template-columns:1fr}.ssc-step{flex-wrap:wrap}.ssc-intro{flex-wrap:wrap}}
/* ---- v3.13.0 顶栏设置 / 全屏切换按钮 ---- */
.ssc-gear,.ssc-mode{width:34px;height:34px;padding:0;border-radius:9px;border:1px solid rgba(148,163,184,.18);background:rgba(148,163,184,.08);color:#cbd5e1;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all .18s ease}
.ssc-gear:hover,.ssc-mode:hover{background:rgba(34,211,238,.16);border-color:rgba(34,211,238,.4);color:#fff}
.ssc-gear svg,.ssc-mode svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
/* ---- v3.13.0 侧边窗口模式：面板宽度约 600px，不依赖视口宽度直接套用窄屏单列布局 ---- */
/* 顶栏两行：第一行品牌 + 设置/全屏/指南/关闭，第二行 7 个标签全部平铺可见（不再藏在横向滚动里） */
#ssc-root.ssc-side .ssc-top{flex-wrap:wrap;height:auto;padding:10px 12px 8px;gap:8px}
#ssc-root.ssc-side .ssc-brand{flex:1;min-width:0}
#ssc-root.ssc-side .ssc-tabs{order:3;flex:1 0 100%;height:34px}
#ssc-root.ssc-side .ssc-tab{padding:6px 10px;font-size:12.5px}
#ssc-root.ssc-side .ssc-gear,#ssc-root.ssc-side .ssc-mode,#ssc-root.ssc-side .ssc-help,#ssc-root.ssc-side .ssc-x{order:2}
#ssc-root.ssc-side .ssc-body{padding:12px 14px 10px}
#ssc-root.ssc-side .ssc-page{gap:12px}
#ssc-root.ssc-side .ssc-dash-inner,#ssc-root.ssc-side .ssc-dash-stage,#ssc-root.ssc-side .ssc-dash-main,#ssc-root.ssc-side .ssc-dash-side{gap:12px}
#ssc-root.ssc-side .ssc-dash-stage,#ssc-root.ssc-side .ssc-grid2,#ssc-root.ssc-side .ssc-grid2b{grid-template-columns:1fr}
#ssc-root.ssc-side .ssc-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}
#ssc-root.ssc-side .ssc-hero{grid-template-columns:repeat(3,minmax(0,1fr))}
#ssc-root.ssc-side .ssc-gauges{grid-template-columns:repeat(2,minmax(0,1fr))}
#ssc-root.ssc-side .ssc-gap-grid{grid-template-columns:1fr}
#ssc-root.ssc-side .ssc-am-row .pv{flex-basis:84px}
#ssc-root.ssc-side .ssc-wall-hero{grid-template-columns:repeat(3,minmax(0,1fr))}
#ssc-root.ssc-side .ssc-wall-apps{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
#ssc-root.ssc-side .ssc-ach-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}
#ssc-root.ssc-side .ssc-ach-layout{grid-template-columns:1fr;flex:0 0 auto}
#ssc-root.ssc-side .ssc-ach-layout .ssc-ach-grid{grid-template-rows:auto}
#ssc-root.ssc-side .ssc-ach-rows{max-height:420px}
#ssc-root.ssc-side .ssc-ach-grid{grid-template-columns:1fr}
#ssc-root.ssc-side .ssc-pf-grid,#ssc-root.ssc-side .ssc-pf-hero{grid-template-columns:1fr}
#ssc-root.ssc-side .ssc-pf-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
#ssc-root.ssc-side .ssc-rank-row .ssc-rk-name{width:96px}
#ssc-root.ssc-side .ssc-rank-row .ssc-fr-bar{display:none}
#ssc-root.ssc-side .ssc-cmp-overview{flex-direction:column;align-items:stretch;gap:12px}
#ssc-root.ssc-side .ssc-cmp-chart-row{grid-template-columns:96px 1fr 56px}
#ssc-root.ssc-side .ssc-cmp-bench{grid-template-columns:64px 1fr 52px}
#ssc-root.ssc-side .ssc-venn{width:250px;height:144px}
`;

  let host = null;
  let core = null;
  let inited = false;
  let styled = false;
  let opened = false;
  let centerPrevFocus = null;
  let page = 'dash';
  let query = '';
  let sortKey = 'days';
  let view = [];
  let rootEl = null;
  let searchTimer = null;
  let gameTimer = null;
  let comparePick = [];
  let cmpPickInit = false;
  let cmpPairId = '';
  let dashTickAt = 0;
  let fcountTickAt = 0;
  // v3.13.0：视图模式 —— 默认侧边窗口（side），可切全屏（full）；偏好持久化到 localStorage
  const VIEW_MODE_KEY = 'ssc_view_mode';
  let viewMode = 'side';
  function loadViewMode() {
    try {
      const saved = root.localStorage.getItem(VIEW_MODE_KEY);
      return saved === 'full' ? 'full' : 'side';
    } catch (e) { return 'side'; }
  }
  function applyMode() {
    if (!rootEl) return;
    const full = viewMode === 'full';
    rootEl.classList.toggle('ssc-full', full);
    rootEl.classList.toggle('ssc-side', !full);
    rootEl.dataset.viewMode = viewMode;
    // overflow:clip 下仍兜底清零，避免任何 scrollIntoView 把面板内容顶偏
    rootEl.scrollLeft = 0;
    rootEl.scrollTop = 0;
    const btn = rootEl.querySelector('.ssc-mode');
    if (btn) {
      btn.innerHTML = full ? I.side : I.expand;
      const label = full ? '恢复侧边栏窗口' : '全屏显示';
      btn.title = label;
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', full ? 'true' : 'false');
    }
  }
  function setMode(next) {
    const m = next === 'full' ? 'full' : 'side';
    if (m === viewMode) return;
    viewMode = m;
    try { root.localStorage.setItem(VIEW_MODE_KEY, m); } catch (e) { /* 隐私模式忽略 */ }
    applyMode();
    // 只有全屏才锁页面滚动；侧边窗口模式让页面保持可浏览（对齐 SGLV 侧边栏）
    if (opened) document.body.style.overflow = viewMode === 'full' ? 'hidden' : '';
  }

  function $(sel, base) { return (base || rootEl).querySelector(sel); }
  function text(sel, value) {
    const node = $(sel);
    if (node) node.textContent = value;
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }
  function hours(minutes) {
    return (Math.round((minutes || 0) / 6) / 10) + 'h';
  }
  function animateBars(container) {
    requestAnimationFrame(() => {
      container.querySelectorAll('[data-w]').forEach((bar) => {
        bar.style.width = (Math.max(0, Math.min(100, Number(bar.dataset.w) || 0))) + '%';
      });
    });
  }
  function countUp(node, target) {
    const fmtPct = node.dataset.fmt === 'pct';
    const format = (v) => (fmtPct ? (Math.round(v * 10) / 10).toString() : Math.round(v).toLocaleString('en-US'));
    if (REDUCED) { node.textContent = format(target); return; }
    const t0 = performance.now();
    const dur = 950;
    const step = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      node.textContent = format(target * e);
      if (p < 1 && opened) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ==================== v3.12.0 上手指引 / 页面说明 / 上手清单 ====================
  let guideOpen = false;
  let guidePrevFocus = null;
  // v3.12.1：Tab 焦点圈定 —— 弹窗 / 全屏面板内循环，避免焦点跑到被遮住的背景页
  function trapFocus(e, container) {
    if (!container) return false;
    const nodes = Array.prototype.slice.call(container.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
      .filter((n) => !n.disabled && n.getAttribute('aria-hidden') !== 'true' && n.getClientRects().length > 0 && root.getComputedStyle(n).visibility !== 'hidden');
    if (!nodes.length) return false;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (!container.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return true; }
    if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); return true; }
    if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); return true; }
    return false;
  }
  function focusTopTab(pageName) {
    if (!rootEl) return;
    const tab = rootEl.querySelector('.ssc-top .ssc-tab[data-page="' + (pageName || page) + '"]');
    if (tab && typeof tab.focus === 'function') {
      try { tab.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    }
  }
  const GUIDE_KEY = 'ssc_onboard_v1';
  const PAGE_META = {
    dash: { name: '深度大盘', icon: 'chart', desc: '一眼看你的好友圈：人数、在线、近两周在玩什么、游戏热度。', tip: '先补齐深度数据，榜单才会出现' },
    profile: { name: '玩家画像', icon: 'user', desc: '挑一个人看 TA 的游戏画像：吃灰榜、最亏、最值、时长阶梯。', tip: '选人后自动出结果；价格与评测需手动补齐' },
    wall: { name: '我的成就', icon: 'trophy', desc: '只讲你自己的成就：稀有度、完美通关、解锁日历、缺口分析。', tip: '点「采集我的成就」边采边长' },
    data: { name: '好友数据', icon: 'users', desc: '好友名单与在线状态，支持搜索、排序、刷新与等级补齐。', tip: '点任意一行打开该好友的动态' },
    rank: { name: '好友排行', icon: 'activity', desc: '好友排行与「谁有这款游戏」：好友天数 / 在线 / 等级 / 游戏数 / 总时长。', tip: '先补齐索引，好友游戏库数据才完整' },
    ach: { name: '成就排行', icon: 'gamepad', desc: '好友圈成就排行：解锁 / 稀有 / 完美 / 猎手指数。', tip: '点「采样一轮成就」渐进出结果' },
    compare: { name: '游戏比对', icon: 'venn', desc: '一对一看共同游戏，多人看交集，单游戏看谁玩得最多。', tip: '选人或输入游戏名即自动计算' },
  };
  function hasSeenGuide() {
    try { return root.localStorage.getItem(GUIDE_KEY) === '1'; } catch (e) { return false; }
  }
  function markGuideSeen() {
    try { root.localStorage.setItem(GUIDE_KEY, '1'); } catch (e) { /* 忽略 */ }
  }
  function introHtml(key) {
    const m = PAGE_META[key];
    if (!m) return '';
    const icon = I[m.icon] || I.chart;
    return '<div class="ssc-intro"><span class="ssc-intro-ico">' + icon + '</span><div><b>' + esc(m.name) + '</b> ' + esc(m.desc) +
      ' <span class="ssc-intro-tip">' + esc(m.tip) + '</span></div>' +
      '<button class="ssc-intro-more" type="button" data-ssc-act="guide" title="打开使用指南">使用指南</button></div>';
  }
  function actBtn(label, act, opts) {
    const o = opts || {};
    return '<button class="ssc-btn' + (o.primary ? ' ssc-primary' : '') + (o.sm ? ' ssc-sm' : '') + '" type="button" data-ssc-act="' + act + '"' +
      (o.page ? ' data-page="' + esc(o.page) + '"' : '') + (o.title ? ' title="' + esc(o.title) + '"' : '') + '>' + esc(label) + '</button>';
  }
  function setupStatus() {
    const key = !!safeKey();
    let roster = null;
    try { roster = core && typeof core.loadRoster === 'function' ? core.loadRoster() : null; } catch (e) { roster = null; }
    const friends = roster && Array.isArray(roster.friends) ? roster.friends.length : 0;
    let stats = { indexed: 0, total: 0 };
    try { stats = core && typeof core.indexStats === 'function' ? core.indexStats() : stats; } catch (e) { /* 忽略 */ }
    const indexed = stats.indexed || 0;
    const total = stats.total || 0;
    const indexDone = total > 0 && indexed >= total;
    return { key, friends, indexed, total, indexDone, complete: key && friends > 0 && indexDone };
  }
  function setupStepsHtml() {
    const st = setupStatus();
    const row = (n, done, title, desc, actionHtml) =>
      '<div class="ssc-step' + (done ? ' done' : '') + '">' +
        '<span class="ssc-step-n">' + (done ? '✓' : n) + '</span>' +
        '<div class="ssc-step-main"><div class="ssc-step-title">' + esc(title) + '</div>' + (desc ? '<div class="ssc-step-desc">' + esc(desc) + '</div>' : '') + '</div>' +
        actionHtml +
      '</div>';
    const keyAct = st.key
      ? '<button class="ssc-step-act" type="button" data-ssc-act="key" title="打开设置（修改 API Key / SteamID / 缓存）">设置</button><span class="ssc-step-state">已填写</span>'
      : '<button class="ssc-step-act" type="button" data-ssc-act="key" title="打开设置填写 Steam Web API Key">填写 API Key</button>';
    const rosterAct = st.friends > 0 ? '<span class="ssc-step-state">' + st.friends + ' 位好友</span>'
      : '<button class="ssc-step-act" type="button" data-ssc-act="roster" title="从 Steam 拉取好友名单">' + (st.key ? '刷新名单' : '需要 Key') + '</button>';
    const indexAct = st.indexDone ? '<span class="ssc-step-state">已索引 ' + st.indexed + ' 人</span>'
      : '<button class="ssc-step-act" type="button" data-ssc-act="index" title="索引好友游戏库（可随时暂停）">' + (st.total > 0 ? '继续索引 ' + st.indexed + '/' + st.total : '补齐索引') + '</button>';
    return row(1, st.key, '填写 Steam Web API Key', st.key ? 'Key 已保存在本地浏览器' : 'Steam 官方免费申请，约 30 秒；不填也能看部分内容', keyAct) +
      row(2, st.friends > 0, '刷新好友名单', st.friends > 0 ? '已读取 ' + st.friends + ' 位好友' : '把好友名单缓存到本地（需要 API Key）', rosterAct) +
      row(3, st.indexDone, '补齐深度数据（好友游戏库索引）', st.total > 0 ? ('已索引 ' + st.indexed + ' / ' + st.total + ' 人') : '索引后才能看排行、比对、画像与近两周在玩什么', indexAct);
  }
  function setupCardHtml() {
    if (!core || typeof core.loadRoster !== 'function') return '';
    let st;
    try { st = setupStatus(); } catch (e) { return ''; }
    if (st.complete) return '';
    return '<div class="ssc-card ssc-setup ssc-anim" id="ssc-setup">' +
      '<div class="ssc-card-hd">' + I.trophy + '<b>3 步上手</b><span class="ssc-sub">按顺序做，数据才会完整</span></div>' +
      '<div class="ssc-setup-steps">' + setupStepsHtml() + '</div></div>';
  }
  function guidePagesHtml() {
    return ['dash', 'profile', 'wall', 'data', 'rank', 'ach', 'compare'].map((k) => {
      const m = PAGE_META[k];
      return '<div class="ssc-gpage"><b>' + esc(m.name) + '</b><span>' + esc(m.desc) + '</span>' +
        '<button class="go" type="button" data-ssc-act="goto" data-page="' + k + '" title="打开「' + esc(m.name) + '」">打开这一页 →</button></div>';
    }).join('');
  }
  function renderGuide() {
    const steps = $('#ssc-guide-steps');
    const pages = $('#ssc-guide-pages');
    if (steps) steps.innerHTML = setupStepsHtml();
    if (pages) pages.innerHTML = guidePagesHtml();
    const title = $('#ssc-guide-title');
    if (title) title.textContent = hasSeenGuide() ? '使用指南' : '欢迎来到社交中心';
  }
  function openGuide() {
    if (!rootEl) return;
    const g = $('#ssc-guide');
    if (!g || guideOpen) return;
    guidePrevFocus = document.activeElement;
    renderGuide();
    g.hidden = false;
    guideOpen = true;
    const ok = $('#ssc-guide-ok');
    if (ok && typeof ok.focus === 'function') ok.focus();
    // v3.13.0：首次打开自动弹指南时面板可能还在滑入，焦点会失败 —— 过渡结束后补一次
    if (ok && document.activeElement !== ok) {
      setTimeout(() => {
        if (guideOpen && document.activeElement !== ok && typeof ok.focus === 'function') {
          try { ok.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
        }
      }, 260);
    }
  }
  function closeGuide() {
    const g = $('#ssc-guide');
    if (g) g.hidden = true;
    if (guideOpen) markGuideSeen();
    const wasOpen = guideOpen;
    guideOpen = false;
    if (!wasOpen) return;
    // v3.12.1：关闭后把焦点还给打开前的位置；不可用时回落到当前页的顶栏标签
    const back = guidePrevFocus;
    guidePrevFocus = null;
    if (back && back !== document.body && document.body.contains(back) && typeof back.focus === 'function' && !(g && g.contains(back))) {
      try { back.focus(); return; } catch (e) { /* 忽略 */ }
    }
    focusTopTab(page);
  }
  function requestSettings(after) {
    if (host && typeof host.openSettings === 'function') {
      closeGuide();
      host.openSettings(after);
      return true;
    }
    toast('请点社交中心右上角齿轮打开设置，填写 Steam Web API Key', 'info');
    return false;
  }
  function startIndexAction() {
    if (!safeKey()) { requestSettings(); return; }
    if (!core.loadRoster()) { toast('先刷新好友名单，再补齐索引', 'warn'); showPage('data'); return; }
    const state = core.libraryJobState();
    if (state.running && !state.paused) { toast('正在索引中，可在好友排行页暂停', 'info'); return; }
    if (state.paused) { core.resumeLibraryIndexJob(); syncIndexButton(); toast('继续索引好友游戏库', 'info'); return; }
    const started = core.startLibraryIndexJob(onIndex);
    if (!started.running && !started.total) toast('游戏库索引已经齐了', 'info');
    else toast('已开始索引好友游戏库，可随时暂停', 'info');
    syncIndexButton();
  }
  function onRootAct(e) {
    const btn = e.target && e.target.closest ? e.target.closest('[data-ssc-act]') : null;
    if (!btn) return;
    const act = btn.dataset.sscAct;
    if (act === 'key') { requestSettings(); return; }
    if (act === 'roster') {
      if (!safeKey()) { requestSettings(); return; }
      closeGuide();
      showPage('data');
      focusTopTab('data');
      refreshRoster(true);
      return;
    }
    if (act === 'index') {
      const fromGuide = guideOpen;
      closeGuide();
      if (fromGuide) { showPage('dash'); focusTopTab('dash'); }
      startIndexAction();
      return;
    }
    if (act === 'guide') { openGuide(); return; }
    if (act === 'goto') {
      const target = btn.dataset.page || 'dash';
      closeGuide();
      showPage(target);
      focusTopTab(target);
      return;
    }
    if (act === 'ach') { closeGuide(); onAchStartClick(); return; }
    if (act === 'wall') { closeGuide(); onWallStartClick(); return; }
  }

  function init(nextHost) {
    try {
      if (!nextHost || nextHost.apiVersion !== API_VERSION) return false;
      const required = ['getApiKey', 'getMySteamId', 'openFriend', 'showToast'];
      for (let i = 0; i < required.length; i++) {
        if (typeof nextHost[required[i]] !== 'function') return false;
      }
      core = root.SteamSocialCore;
      if (!core || core.apiVersion !== API_VERSION || typeof core.attach !== 'function') return false;
      if (!core.attach(nextHost)) return false;
      host = nextHost;
      injectStyle();
      inited = true;
      return true;
    } catch (e) {
      return false;
    }
  }

  function injectStyle() {
    if (styled) return;
    styled = true;
    if (typeof GM_addStyle === 'function') GM_addStyle(CSS);
    else if (root.document) {
      const style = root.document.createElement('style');
      style.textContent = CSS;
      root.document.head.appendChild(style);
    }
  }

  function isOpen() { return opened; }

  function toast(message, type) {
    try { host.showToast(message, type || 'info'); } catch (e) { /* 宿主提示失败时忽略 */ }
  }

  function ensureDom() {
    if (rootEl) return;
    const doc = root.document;
    rootEl = doc.createElement('div');
    rootEl.id = 'ssc-root';
    rootEl.innerHTML = `
      <div class="ssc-top">
        <div class="ssc-brand"><span class="ssc-brand-ico">${I.chart}</span><span>社交中心</span></div>
        <div class="ssc-tabs" role="tablist" aria-label="社交中心页面">
          <button class="ssc-tab ssc-on" data-page="dash" type="button" role="tab" aria-selected="true" title="深度大盘：好友圈总览">深度大盘</button>
          <button class="ssc-tab" data-page="profile" type="button" role="tab" aria-selected="false" title="玩家画像：吃灰榜 / 最亏 / 最值 / 时长阶梯">玩家画像</button>
          <button class="ssc-tab" data-page="wall" type="button" role="tab" aria-selected="false" title="我的成就：只讲你自己的成就墙">我的成就</button>
          <button class="ssc-tab" data-page="data" type="button" role="tab" aria-selected="false" title="好友数据：名单 / 搜索 / 排序 / 等级">好友数据</button>
          <button class="ssc-tab" data-page="rank" type="button" role="tab" aria-selected="false" title="好友排行：排好友 / 排游戏">好友排行</button>
          <button class="ssc-tab" data-page="ach" type="button" role="tab" aria-selected="false" title="成就排行：好友圈成就榜">成就排行</button>
          <button class="ssc-tab" data-page="compare" type="button" role="tab" aria-selected="false" title="游戏比对：一对一 / 多人交集 / 单游戏">游戏比对</button>
        </div>
        <button class="ssc-gear" type="button" aria-label="设置" title="设置：Steam Web API Key / SteamID / 缓存">${I.gear}</button>
        <button class="ssc-mode" type="button" aria-label="全屏显示" title="全屏显示" aria-pressed="false">${I.expand}</button>
        <button class="ssc-help" type="button" aria-label="使用指南" title="使用指南 / 上手指引">?</button>
        <button class="ssc-x" type="button" aria-label="关闭" title="关闭 (Esc)">×</button>
      </div>
      <div class="ssc-body">
        <section class="ssc-page ssc-on" data-page="dash">
          ${introHtml('dash')}
          <div class="ssc-tools">
            <span class="ssc-note" id="ssc-dash-cover">读取本地缓存…</span>
            <button class="ssc-btn ssc-primary" id="ssc-dash-index" type="button" title="索引好友游戏库与近两周游玩数据（不会自动开始，可随时暂停）">补齐深度数据</button>
            <span class="ssc-note" id="ssc-dash-gen"></span>
          </div>
          <div class="ssc-scroll" id="ssc-dash"></div>
        </section>
        <section class="ssc-page" data-page="profile">
          ${introHtml('profile')}
          <div class="ssc-tools">
            <button class="ssc-picker-btn" id="ssc-pf-subject" type="button" aria-haspopup="listbox" aria-expanded="false" title="选择要查看画像的人（可搜索名字 / SteamID）">
              <span class="ssc-picker-face"></span>
              <span class="ssc-picker-name">选择画像对象</span>
              <i class="ssc-picker-caret"></i>
            </button>
            <button class="ssc-btn ssc-primary" id="ssc-pf-price" type="button" title="按当前挂牌原价补全画像对象的游戏价格">补齐价格</button>
            <button class="ssc-btn" id="ssc-pf-review" type="button" title="补全未开封游戏的评测（只补吃灰榜前 60 款）">补齐评测</button>
            <span class="ssc-note" id="ssc-pf-note"></span>
          </div>
          <div class="ssc-scroll" id="ssc-pf"></div>
        </section>
        <section class="ssc-page" data-page="data">
          ${introHtml('data')}
          <div class="ssc-banner" id="ssc-key-banner" hidden><span>填写 Steam Web API Key 后才能读取好友名单（Key 只保存在本地浏览器）。</span><button class="ssc-btn ssc-primary ssc-sm" type="button" data-ssc-act="key" title="打开设置填写 API Key">填写 API Key</button></div>
          <div class="ssc-kpis" id="ssc-kpis"></div>
          <div class="ssc-tools">
            <input id="ssc-q" type="search" placeholder="搜索名字、SteamID、国家代码" title="搜索好友：名字 / SteamID / 国家代码 / 正在玩的游戏" />
            <select id="ssc-sort" title="好友排序方式">
              <option value="days">好友天数</option>
              <option value="status">状态</option>
              <option value="name">名字</option>
              <option value="level">等级</option>
              <option value="country">国家</option>
            </select>
            <button class="ssc-btn" id="ssc-refresh" type="button" title="从 Steam 拉取最新好友名单（需要 API Key）">刷新名单</button>
            <button class="ssc-btn" id="ssc-level" type="button" title="批量获取好友 Steam 等级（需要 API Key）">补齐等级</button>
            <span class="ssc-note" id="ssc-level-note"></span>
          </div>
          <div class="ssc-list" id="ssc-list"><div class="ssc-spacer"></div><div class="ssc-win"></div></div>
        </section>
        <section class="ssc-page" data-page="rank">
          ${introHtml('rank')}
          <div class="ssc-tools">
            <button class="ssc-tab ssc-on" data-rankview="friend" type="button" title="按好友维度排行">排好友</button>
            <button class="ssc-tab" data-rankview="game" type="button" title="按游戏维度排行（谁拥有这款游戏）">排游戏</button>
            <select id="ssc-own-min" title="游戏拥有数的下限门槛">
              <option value="2">至少 2 人拥有</option>
              <option value="3">至少 3 人拥有</option>
              <option value="5">至少 5 人拥有</option>
              <option value="10">至少 10 人拥有</option>
            </select>
            <button class="ssc-btn ssc-primary" id="ssc-index" type="button" title="索引好友游戏库，用于排行 / 比对 / 画像（可随时暂停）">补齐索引</button>
            <span class="ssc-note" id="ssc-index-count">已索引 0 / 0</span>
          </div>
          <div class="ssc-tools ssc-rank-subtools" id="ssc-rank-friend-tools">
            <button class="ssc-tab ssc-on" data-rank="days" type="button" title="按成为好友的天数排行">好友天数</button>
            <button class="ssc-tab" data-rank="status" type="button" title="按在线状态排行">在线</button>
            <button class="ssc-tab" data-rank="level" type="button" title="按 Steam 等级排行">等级</button>
            <button class="ssc-tab" data-rank="gameCount" type="button" title="按游戏数排行（需先补齐索引）">游戏数</button>
            <button class="ssc-tab" data-rank="playtime" type="button" title="按总时长排行（需先补齐索引）">总时长</button>
            <button class="ssc-tab" data-rank="recent2w" type="button" title="按近两周游玩时长排行（需先补齐索引）">近两周</button>
          </div>
          <div class="ssc-note" id="ssc-rank-note">游戏数、总时长、近两周只统计已经索引的好友。索引不会在打开时自动开始。</div>
          <div class="ssc-rank-list" id="ssc-rank"></div>
        </section>
        <section class="ssc-page" data-page="ach">
          ${introHtml('ach')}
          <div class="ssc-tools">
            <button class="ssc-btn ssc-primary" id="ssc-ach-start" type="button" title="采样好友圈成就（可随时停止，缓存 12 小时）">采样一轮成就</button>
            <span class="ssc-note" id="ssc-ach-note">不自动开始：本人 + 好友一起入榜。有 API Key 走全量模式（好友 ≤60 × 最近在玩 Top2 + 时长 Top3，轻量 WebAPI）；无 key 走 SSR 采样（15 人 × Top2）。</span>
          </div>
          <div class="ssc-scroll" id="ssc-ach"></div>
        </section>
        <section class="ssc-page" data-page="wall">
          ${introHtml('wall')}
          <div class="ssc-tools">
            <button class="ssc-btn ssc-primary" id="ssc-wall-start" type="button" title="采集你自己所有游戏的成就（边采边长）">采集我的成就</button>
            <button class="ssc-btn" id="ssc-wall-stop" type="button" hidden title="停止采集（已采到的数据会保留）">停止</button>
            <button class="ssc-btn" id="ssc-wall-defs" type="button" title="为墙上游戏拉取成就定义 + 图标 + 描述 + 全球率（免 Key 通道，15~185KB/款，7 天缓存）">补全图标描述</button>
            <button class="ssc-btn" id="ssc-wall-csv" type="button" title="逐成就一行，带 BOM，中文 Excel 直接打开">导出 CSV</button>
            <button class="ssc-btn" id="ssc-wall-html" type="button" title="自包含单文件 HTML，可直接分享或喂给 AI">导出 HTML</button>
            <span class="ssc-note" id="ssc-wall-note">只讲你本人，不跟人比。有 API Key 时走轻量 WebAPI（几 KB/款）；无 Key 时走 SSR 重接口（0.2~2.3MB/款、1 次/秒），后台慢慢采，墙面边采边长。</span>
          </div>
          <div class="ssc-scroll" id="ssc-wall"></div>
        </section>
        <section class="ssc-page" data-page="compare">
          ${introHtml('compare')}
          <div class="ssc-tools">
            <button class="ssc-tab ssc-on" data-cmpmode="pair" type="button" title="选一位好友，对比你们的共同游戏">一对一</button>
            <button class="ssc-tab" data-cmpmode="many" type="button" title="选 2~4 人，看共同拥有的游戏交集">多人交集</button>
            <button class="ssc-tab" data-cmpmode="game" type="button" title="输入游戏名或 AppID，看谁玩得最多">单游戏</button>
            <span class="ssc-note" id="ssc-cmp-hint"></span>
          </div>
          <div class="ssc-cmp-stage" data-cmpstage="pair">
            <div class="ssc-cmp-bar">
              <button class="ssc-picker-btn" id="ssc-pair" type="button" aria-haspopup="listbox" aria-expanded="false" title="选择要对比的好友">
                <span class="ssc-picker-face"></span>
                <span class="ssc-picker-name">选择好友</span>
                <i class="ssc-picker-caret"></i>
              </button>
            </div>
            <div class="ssc-cmp-out" id="ssc-pair-out"></div>
          </div>
          <div class="ssc-cmp-stage" data-cmpstage="many" hidden>
            <div class="ssc-cmp-picker" id="ssc-many">
              <div class="ssc-chips" id="ssc-many-chips"></div>
              <button class="ssc-picker-btn" id="ssc-many-add" type="button" aria-haspopup="listbox" aria-expanded="false" title="选择 2~4 位好友看共同交集">
                <span class="ssc-picker-name">选择好友（最多 4 人）</span>
                <i class="ssc-picker-caret"></i>
              </button>
            </div>
            <div class="ssc-cmp-out" id="ssc-many-out"></div>
          </div>
          <div class="ssc-cmp-stage" data-cmpstage="game" hidden>
            <div class="ssc-cmp-bar"><input id="ssc-game-q" type="search" placeholder="游戏名或 AppID" title="输入游戏名或 AppID 查询好友游玩时长" /></div>
            <div class="ssc-cmp-sug" id="ssc-game-suggest"></div>
            <div class="ssc-cmp-out" id="ssc-game-out"></div>
          </div>
        </section>
      </div>
      <div class="ssc-boot" id="ssc-boot">
        <div class="ssc-boot-orbit"><i></i><i></i><i></i><span class="ssc-boot-core">${I.chart}</span></div>
        <div class="ssc-boot-text">社交中心</div>
        <div class="ssc-boot-bar"><i></i></div>
      </div>
      <div class="ssc-guide" id="ssc-guide" hidden>
        <div class="ssc-guide-card" role="dialog" aria-modal="true" aria-labelledby="ssc-guide-title">
          <div class="ssc-guide-hd">
            <div class="ssc-guide-title" id="ssc-guide-title">欢迎来到社交中心</div>
            <button class="ssc-guide-x" id="ssc-guide-x" type="button" aria-label="关闭指南" title="关闭 (Esc)">×</button>
          </div>
          <div class="ssc-guide-lead">把好友圈的游戏与成就数据摊开看。第一次用按下面 3 步走；之后随时点右上角「?」再看这份指南。右上角齿轮可直接打开设置（API Key / SteamID / 缓存），旁边的方框按钮可随时切换「全屏 / 侧边窗口」。</div>
          <div class="ssc-guide-sub">3 步上手</div>
          <div class="ssc-guide-steps" id="ssc-guide-steps"></div>
          <div class="ssc-guide-sub">7 个页面能做什么</div>
          <div class="ssc-guide-pages" id="ssc-guide-pages"></div>
          <div class="ssc-guide-foot">
            <span class="ssc-note">所有数据只保存在你的浏览器本地（IndexedDB），不会上传。</span>
            <button class="ssc-btn ssc-primary" id="ssc-guide-ok" type="button">开始探索</button>
          </div>
        </div>
      </div>`;
    doc.body.appendChild(rootEl);
    viewMode = loadViewMode();
    applyMode();
    const dashBox = $('#ssc-dash');
    dashBox.addEventListener('click', onDashClick);
    dashBox.addEventListener('mouseover', onDashHover);
    dashBox.addEventListener('mouseout', onDashHoverOut);
    rootEl.querySelector('.ssc-x').addEventListener('click', close);
    // v3.13.0：顶栏设置齿轮（直达设置）与全屏 / 侧边窗口切换
    const gearBtn = rootEl.querySelector('.ssc-gear');
    if (gearBtn) gearBtn.addEventListener('click', () => requestSettings());
    const modeBtn = rootEl.querySelector('.ssc-mode');
    if (modeBtn) modeBtn.addEventListener('click', () => setMode(viewMode === 'full' ? 'side' : 'full'));
    const helpBtn = rootEl.querySelector('.ssc-help');
    if (helpBtn) helpBtn.addEventListener('click', () => openGuide());
    const guideEl = rootEl.querySelector('#ssc-guide');
    if (guideEl) {
      guideEl.addEventListener('click', (e) => { if (e.target === guideEl) closeGuide(); });
      const gx = rootEl.querySelector('#ssc-guide-x');
      if (gx) gx.addEventListener('click', closeGuide);
      const gok = rootEl.querySelector('#ssc-guide-ok');
      if (gok) gok.addEventListener('click', closeGuide);
    }
    // v3.12.0：所有 data-ssc-act 按钮（清单 / 空状态 / 指南 / 顶栏横幅）统一走事件委托
    rootEl.addEventListener('click', onRootAct);
    rootEl.querySelectorAll('.ssc-top .ssc-tab').forEach((btn, idx, tabs) => {
      btn.addEventListener('click', () => showPage(btn.dataset.page));
      btn.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        let next = idx;
        if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        const target = tabs[next];
        if (target) { target.focus(); showPage(target.dataset.page); }
      });
    });
    $('#ssc-q').addEventListener('input', (e) => {
      query = e.target.value || '';
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => paintList(false), 120);
    });
    $('#ssc-sort').addEventListener('change', (e) => {
      sortKey = e.target.value;
      paintList(false);
    });
    $('#ssc-refresh').addEventListener('click', () => refreshRoster(true));
    $('#ssc-level').addEventListener('click', onLevelClick);
    $('#ssc-list').addEventListener('scroll', onListScroll);
    $('#ssc-list').addEventListener('click', onRowClick);
    rootEl.querySelectorAll('[data-rank]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rootEl.querySelectorAll('[data-rank]').forEach((node) => node.classList.toggle('ssc-on', node === btn));
        renderRank(btn.dataset.rank);
      });
    });
    rootEl.querySelectorAll('[data-rankview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        rankView = btn.dataset.rankview || 'friend';
        rootEl.querySelectorAll('[data-rankview]').forEach((node) => node.classList.toggle('ssc-on', node === btn));
        const friendTools = $('#ssc-rank-friend-tools');
        if (friendTools) friendTools.hidden = rankView !== 'friend';
        const current = rootEl.querySelector('[data-rank].ssc-on');
        renderRank(current ? current.dataset.rank : 'days');
      });
    });
    $('#ssc-own-min').addEventListener('change', (e) => {
      ownMin = Number(e.target.value) || 2;
      renderOwnershipRank();
    });
    $('#ssc-index').addEventListener('click', onIndexClick);
    $('#ssc-dash-index').addEventListener('click', onIndexClick);
    $('#ssc-ach-start').addEventListener('click', onAchStartClick);
    $('#ssc-ach').addEventListener('click', onAchClick);
    $('#ssc-wall-start').addEventListener('click', onWallStartClick);
    $('#ssc-wall-stop').addEventListener('click', onWallStopClick);
    $('#ssc-wall-defs').addEventListener('click', onWallDefsClick);
    $('#ssc-wall-csv').addEventListener('click', onWallExportCsv);
    $('#ssc-wall-html').addEventListener('click', onWallExportHtml);
    $('#ssc-wall').addEventListener('click', onWallBoxClick);
    $('#ssc-wall').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target && e.target.id === 'ssc-achmeta-q') achMetaQuery(e.target.value);
    });
    $('#ssc-game-q').addEventListener('input', () => {
      clearTimeout(gameTimer);
      gameTimer = setTimeout(renderGameSuggest, 200);
    });
    rootEl.querySelectorAll('[data-cmpmode]').forEach((btn) => {
      btn.addEventListener('click', () => showCmpMode(btn.dataset.cmpmode));
    });
    $('#ssc-pair').addEventListener('click', onPairPickClick);
    $('#ssc-many-add').addEventListener('click', onManyAddClick);
    $('#ssc-pf-subject').addEventListener('click', onPfSubjectClick);
    $('#ssc-pf-price').addEventListener('click', onPfPrice);
    $('#ssc-pf-review').addEventListener('click', onPfReview);
    $('#ssc-pf').addEventListener('click', onPfClick);
    buildKpiShell();
  }

  function buildKpiShell() {
    const keys = [
      ['total', '好友'],
      ['ingame', '游戏中'],
      ['online', '在线'],
      ['offline', '离线'],
      ['fresh', '30 天内新好友'],
      ['countries', '国家'],
      ['vac', 'VAC 已知'],
    ];
    const hostNode = $('#ssc-kpis');
    hostNode.innerHTML = '';
    keys.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'ssc-kpi';
      const value = document.createElement('b');
      value.id = 'ssc-kpi-' + item[0];
      value.textContent = '–';
      const label = document.createElement('span');
      label.textContent = item[1];
      card.appendChild(value);
      card.appendChild(label);
      hostNode.appendChild(card);
    });
  }

  function showPage(next) {
    page = next || 'dash';
    closePicker();
    rootEl.querySelectorAll('.ssc-top .ssc-tab').forEach((btn) => {
      const on = btn.dataset.page === page;
      btn.classList.toggle('ssc-on', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && typeof btn.scrollIntoView === 'function') {
        try { btn.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) { /* 忽略 */ }
      }
    });
    rootEl.querySelectorAll('.ssc-page').forEach((node) => {
      node.classList.toggle('ssc-on', node.dataset.page === page);
    });
    if (page === 'dash') {
      ensureFriendCounts();
      renderDash(false);
    }
    if (page === 'data') paintList(true);
    if (page === 'profile') renderProfile(false);
    if (page === 'rank') {
      syncIndexButton();
      const current = rootEl.querySelector('[data-rank].ssc-on');
      renderRank(current ? current.dataset.rank : 'days');
    }
    if (page === 'ach') renderAch();
    if (page === 'wall') renderWall();
    if (page === 'compare') { fillCompareSources(); showCmpMode(cmpMode); }
  }

  async function open() {
    if (!inited) return false;
    ensureDom();
    if (opened) return true;
    centerPrevFocus = document.activeElement;
    opened = true;
    applyMode();
    rootEl.classList.add('ssc-open');
    // v3.13.0：侧边窗口模式不锁页面滚动（页面保持可浏览）；只有全屏才锁
    if (viewMode === 'full') document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    // v3.12.1：打开后把焦点移入社交中心（当前页顶栏标签），Tab 不再落到背景页
    // v3.13.0：侧边窗口滑入动画期间元素还在视口外，Chromium 会拒绝 focus() ——
    //          先立即试一次（全屏无位移动画可直接成功），失败则等 transform 过渡结束再补一次
    const curTab = rootEl.querySelector('.ssc-top .ssc-tab.ssc-on');
    const focusCurTab = () => {
      if (!opened || !curTab || document.activeElement === curTab) return;
      const ae = document.activeElement;
      if (ae && ae !== document.body && ae !== centerPrevFocus) return;
      try { curTab.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    };
    void rootEl.offsetWidth;
    focusCurTab();
    if (document.activeElement !== curTab) {
      let done = false;
      const finish = () => { done = true; rootEl.removeEventListener('transitionend', onEnd); };
      const retry = () => {
        if (done || document.activeElement === curTab) { finish(); return; }
        focusCurTab();
        if (document.activeElement === curTab) finish();
      };
      const onEnd = (e) => { if (e.target === rootEl && e.propertyName === 'transform') retry(); };
      rootEl.addEventListener('transitionend', onEnd);
      // 兜底：过渡结束后再补一次（不依赖 prefers-reduced-motion，根节点过渡时长固定 .32s）
      setTimeout(() => { if (!done) retry(); }, 420);
      setTimeout(() => { if (!done) finish(); }, 1000);
    }
    const boot = $('#ssc-boot');
    if (boot) boot.classList.remove('ssc-boot-hide');
    const minDelay = new Promise((resolve) => setTimeout(resolve, REDUCED ? 60 : 850));
    try { await core.ready; } catch (e) { /* 内存模式仍可打开 */ }
    paintFromCache();
    if (safeKey() && core.loadRoster()) ensureFriendCounts();
    showPage(page);
    await minDelay;
    if (boot) boot.classList.add('ssc-boot-hide');
    const key = safeKey();
    const banner = $('#ssc-key-banner');
    if (banner) banner.hidden = !!key;
    // v3.12.0：首次打开自动弹出「3 步上手」指南（看过一次后不再自动弹，可随时点右上角 ? 重看）
    if (!hasSeenGuide()) {
      setTimeout(() => { if (opened && !hasSeenGuide() && !guideOpen) openGuide(); }, REDUCED ? 40 : 260);
    }
    if (!key) return true;
    if (!core.rosterFresh()) refreshRoster(false);
    else core.startVacFill(onVac);
    ensureFriendCounts();
    return true;
  }

  function close() {
    if (!opened && !rootEl) return;
    if (guideOpen) closeGuide();
    opened = false;
    closePicker();
    if (core) {
      try { core.pauseLevelJob(); } catch (e) { /* 无任务 */ }
      try { core.pauseLibraryIndexJob(); } catch (e) { /* 无任务 */ }
      try { core.pauseFriendCountJob(); } catch (e) { /* 无任务 */ }
      try { core.pauseVacFill(); } catch (e) { /* 无任务 */ }
    }
    document.removeEventListener('keydown', onKey);
    if (rootEl) rootEl.classList.remove('ssc-open');
    // v3.13.0：只有全屏模式锁过页面滚动，关闭时恢复；侧边窗口模式不碰 body 滚动
    if (viewMode === 'full') document.body.style.overflow = '';
    // v3.12.1：关闭后焦点回到打开前的触发元素
    const back = centerPrevFocus;
    centerPrevFocus = null;
    if (back && back !== document.body && document.body.contains(back) && typeof back.focus === 'function') {
      try { back.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    }
  }

  function onKey(e) {
    if (!opened) return;
    // v3.12.1：指南打开时焦点圈在指南弹窗内
    if (guideOpen) {
      if (e.key === 'Tab') { trapFocus(e, $('#ssc-guide')); return; }
      if (e.key === 'Escape') { e.preventDefault(); closeGuide(); }
      return;
    }
    // 社交中心：全屏模态时 Tab 始终圈定在 #ssc-root 内；侧边窗口模式只在焦点已在面板内时圈定，不抢页面焦点
    if (e.key === 'Tab') {
      if (viewMode === 'full' || (rootEl && rootEl.contains(document.activeElement))) trapFocus(e, rootEl);
      return;
    }
    if (e.key !== 'Escape') return;
    // Esc 逐层关闭：选择器 → 搜索词 → 整个社交中心
    if (picker && picker.pop && !picker.pop.hidden) { closePicker(); return; }
    const active = document.activeElement;
    if (active && active.id === 'ssc-q' && active.value) {
      e.preventDefault();
      active.value = '';
      query = '';
      paintList(false);
      return;
    }
    if (active && active.id === 'ssc-game-q' && active.value) {
      e.preventDefault();
      active.value = '';
      if (typeof renderGameSuggest === 'function') renderGameSuggest();
      return;
    }
    if (active && active.id === 'ssc-achmeta-q' && active.value) {
      e.preventDefault();
      active.value = '';
      return;
    }
    close();
  }

  function safeKey() {
    try { return host.getApiKey(); } catch (e) { return ''; }
  }

  function paintFromCache() {
    paintKpi();
    paintList(true);
    syncLevelButton();
    syncIndexButton();
  }

  function paintKpi() {
    const data = core.kpi();
    text('#ssc-kpi-total', String(data.total));
    text('#ssc-kpi-ingame', String(data.ingame));
    text('#ssc-kpi-online', String(data.online));
    text('#ssc-kpi-offline', String(data.offline));
    text('#ssc-kpi-fresh', String(data.fresh));
    text('#ssc-kpi-countries', String(data.countries));
    text('#ssc-kpi-vac', data.vacKnown + (data.vacBanned ? ' · 封禁 ' + data.vacBanned : ''));
  }

  function paintList(keepScroll) {
    if (!rootEl) return;
    view = core.queryFriends({ q: query, sort: sortKey });
    const list = $('#ssc-list');
    const top = keepScroll ? list.scrollTop : 0;
    const spacer = list.querySelector('.ssc-spacer');
    spacer.style.height = (view.length * ROW) + 'px';
    if (!view.length) {
      list.querySelector('.ssc-win').textContent = '';
      const empty = document.createElement('div');
      empty.className = 'ssc-empty';
      if (core.loadRoster()) {
        empty.textContent = '没有匹配的好友';
      } else {
        empty.innerHTML = '<div>' + (safeKey() ? '还没有好友缓存，正在准备名单…' : '还没有好友名单缓存。') + '</div>' +
          '<div class="ssc-empty-actions">' + (safeKey()
            ? actBtn('刷新好友名单', 'roster', { primary: true, title: '从 Steam 拉取好友名单' })
            : actBtn('填写 API Key', 'key', { primary: true, title: '打开设置填写 Steam Web API Key' })) +
          actBtn('打开使用指南', 'guide', { title: '查看上手指引' }) + '</div>';
      }
      list.querySelector('.ssc-win').appendChild(empty);
      return;
    }
    if (!keepScroll) list.scrollTop = 0;
    else list.scrollTop = top;
    drawWindow();
    requestAnimationFrame(() => { if (opened) drawWindow(); });
  }

  let scrollRaf = 0;
  function onListScroll() {
    if (scrollRaf) return;
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0;
      drawWindow();
    });
  }

  function drawWindow() {
    const list = $('#ssc-list');
    if (!list || !view.length) return;
    const top = list.scrollTop;
    const height = list.clientHeight || 480;
    const start = Math.max(0, Math.floor(top / ROW) - 4);
    const end = Math.min(view.length, Math.ceil((top + height) / ROW) + 4);
    const win = list.querySelector('.ssc-win');
    const vac = core.getVac();
    const levels = core.getLevels();
    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) frag.appendChild(renderRow(view[i], vac, levels));
    win.textContent = '';
    win.style.transform = 'translateY(' + (start * ROW) + 'px)';
    win.appendChild(frag);
  }

  function renderRow(friend, vac, levels) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ssc-row';
    btn.dataset.id = friend.steamid;
    const img = document.createElement('img');
    img.className = 'ssc-av';
    img.alt = '';
    if (/^https:\/\//.test(friend.avatar || '')) img.src = friend.avatar;
    const mid = document.createElement('div');
    mid.className = 'ssc-mid';
    const name = document.createElement('div');
    name.className = 'ssc-name';
    name.textContent = friend.personaname || friend.steamid;
    const sub = document.createElement('div');
    sub.className = 'ssc-sub';
    sub.textContent = statusText(friend);
    mid.appendChild(name);
    mid.appendChild(sub);
    const meta = document.createElement('div');
    meta.className = 'ssc-meta';
    meta.appendChild(pill(daysText(friend), isFresh(friend) ? 'ssc-pill ssc-new' : 'ssc-pill'));
    if (friend.countryCode) meta.appendChild(pill(friend.countryCode, 'ssc-pill'));
    const level = levels[friend.steamid];
    const levelPill = pill(level == null ? '等级 —' : ('Lv.' + level), 'ssc-pill ssc-lv');
    meta.appendChild(levelPill);
    const ban = vac[friend.steamid];
    if (ban && (ban.vac || ban.gameBan || ban.communityBanned)) meta.appendChild(pill('VAC', 'ssc-pill ssc-vac'));
    const mutual = core.getMutual(friend.steamid);
    if (mutual && !mutual.private) meta.appendChild(pill('共同 ' + mutual.count, 'ssc-pill'));
    btn.appendChild(img);
    btn.appendChild(mid);
    btn.appendChild(meta);
    return btn;
  }

  function pill(label, cls) {
    const node = document.createElement('span');
    node.className = cls;
    node.textContent = label;
    return node;
  }

  function statusText(friend) {
    if (friend.personastate > 0 && friend.gameextrainfo) return '游戏中 · ' + friend.gameextrainfo;
    if (friend.personastate > 0) return '在线';
    return '离线';
  }

  function daysText(friend) {
    const days = core.pure.friendDays(friend.friend_since, Date.now());
    return days == null ? '好友天数未知' : (days + ' 天');
  }

  function isFresh(friend) {
    return core.pure.isNewFriend(friend, Date.now());
  }

  function onRowClick(e) {
    const row = e.target.closest('.ssc-row');
    if (!row) return;
    const friend = view.find((item) => item.steamid === row.dataset.id);
    if (!friend) return;
    host.openFriend(friend.steamid, friend.personaname || '', friend.avatar || '');
  }

  async function refreshRoster(manual) {
    if (!safeKey()) {
      toast('需要 API Key 才能刷新名单', 'warn');
      return;
    }
    const btn = $('#ssc-refresh');
    if (btn) btn.disabled = true;
    try {
      await core.refreshRoster();
      const list = $('#ssc-list');
      const top = list ? list.scrollTop : 0;
      paintKpi();
      paintList(true);
      if (list) list.scrollTop = top;
      drawWindow();
      if (page === 'dash') renderDash(true);
      core.startVacFill(onVac);
      ensureFriendCounts();
      if (manual) toast('好友名单已更新', 'info');
    } catch (e) {
      const code = e && e.code;
      if (code === 'NO_KEY') toast('需要 API Key', 'warn');
      else if (code === 'NO_STEAMID') toast('没有识别到你的 SteamID', 'error');
      else toast('好友名单更新失败', 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function onVac() {
    if (!opened || !rootEl) return;
    paintKpi();
    const vac = core.getVac();
    rootEl.querySelectorAll('.ssc-row').forEach((row) => {
      const ban = vac[row.dataset.id];
      const old = row.querySelector('.ssc-vac');
      const show = ban && (ban.vac || ban.gameBan || ban.communityBanned);
      if (show && !old) row.querySelector('.ssc-meta').appendChild(pill('VAC', 'ssc-pill ssc-vac'));
      if (!show && old) old.remove();
    });
  }

  function onLevelClick() {
    if (!safeKey()) { toast('补齐等级需要 API Key', 'warn'); return; }
    if (!core.loadRoster()) { toast('先有好友名单才能补等级', 'warn'); return; }
    const state = core.levelJobState();
    if (state.running && !state.paused) core.pauseLevelJob();
    else if (state.paused) core.resumeLevelJob();
    else core.startLevelJob(onLevelItem);
    syncLevelButton();
  }

  function onLevelItem(id, level) {
    if (!id || !rootEl) return;
    const row = rootEl.querySelector('.ssc-row[data-id="' + cssEscape(id) + '"] .ssc-lv');
    if (row) row.textContent = 'Lv.' + level;
    syncLevelButton();
  }

  function cssEscape(value) {
    return window.CSS && CSS.escape ? CSS.escape(value) : String(value).replace(/"/g, '');
  }

  function syncLevelButton() {
    const state = core.levelJobState();
    const btn = $('#ssc-level');
    if (!btn) return;
    if (state.running && !state.paused) btn.textContent = '暂停等级';
    else if (state.paused) btn.textContent = '继续等级';
    else btn.textContent = '补齐等级';
    text('#ssc-level-note', state.total ? ('等级 ' + state.done + ' / ' + state.total) : '');
  }

  function onIndexClick() {
    if (!safeKey()) { toast('补齐索引需要 API Key', 'warn'); return; }
    if (!core.loadRoster()) { toast('先有好友名单才能索引游戏库', 'warn'); return; }
    const state = core.libraryJobState();
    if (state.running && !state.paused) core.pauseLibraryIndexJob();
    else if (state.paused) core.resumeLibraryIndexJob();
    else {
      const started = core.startLibraryIndexJob(onIndex);
      if (!started.running && !started.total) toast('游戏库索引已经齐了', 'info');
    }
    syncIndexButton();
  }

  function onIndex(state) {
    if (!rootEl) return;
    syncIndexButton();
    const stats = core.indexStats();
    const note = '已索引 ' + stats.indexed + ' / ' + stats.total + (state.failed ? ' · 跳过 ' + state.failed : '');
    text('#ssc-index-count', note);
    text('#ssc-dash-cover', note);
    if (page === 'dash' && (state.phase === 'tick' || state.phase === 'done')) {
      const now = Date.now();
      if (state.phase === 'done' || now - dashTickAt >= 1600) {
        dashTickAt = now;
        renderDash(true);
      }
    }
    if (page === 'rank') {
      const current = rootEl.querySelector('[data-rank].ssc-on');
      if (rankView === 'game') {
        // 索引进行中也节流刷新，让「谁拥有」排名随数据长出来
        const now = Date.now();
        if (state.phase === 'done' || now - rankGameTickAt >= 1600) {
          rankGameTickAt = now;
          renderOwnershipRank();
        }
      } else if (state.phase === 'done') {
        renderRank(current ? current.dataset.rank : 'days');
      }
    }
    if (state.phase === 'done' && page === 'compare') fillCompareSources();
  }

  function syncIndexButton() {
    const state = core.libraryJobState();
    const stats = core.indexStats();
    const label = state.running && !state.paused ? '暂停索引' : (state.paused ? '继续索引' : '补齐深度数据');
    ['#ssc-index', '#ssc-dash-index'].forEach((sel) => {
      const btn = $(sel);
      if (btn) btn.textContent = sel === '#ssc-index' ? label.replace('深度数据', '索引') : label;
    });
    const note = '已索引 ' + stats.indexed + ' / ' + stats.total;
    const indexNote = $('#ssc-index-count');
    if (indexNote && !state.running) indexNote.textContent = note;
    const dashNote = $('#ssc-dash-cover');
    if (dashNote && !state.running) dashNote.textContent = note;
  }

  // ==================== 深度大盘 ====================
  function gaugeSvg(pct, color) {
    const p = Math.max(0, Math.min(1, pct || 0));
    return '<svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle class="ssc-g-track" cx="60" cy="60" r="48" pathLength="100" transform="rotate(135 60 60)"></circle>' +
      '<circle class="ssc-g-val" cx="60" cy="60" r="48" pathLength="100" transform="rotate(135 60 60)" stroke="' + color + '" style="color:' + color + '" data-pct="' + p + '"></circle>' +
      '</svg>';
  }

  function heroCard(o) {
    const pct = o.pct == null ? null : Math.max(0, Math.min(1, o.pct));
    return '<div class="ssc-card ssc-hero-card ssc-anim" style="--g1:' + o.g1 + ';--g2:' + o.g2 + ';animation-delay:' + o.delay + 'ms">' +
      '<div class="ssc-hero-ico" style="background:linear-gradient(135deg,' + o.g1 + ',' + o.g2 + ');box-shadow:0 4px 16px ' + o.g1 + '55">' + o.icon + '</div>' +
      '<div class="ssc-hero-mid">' +
        '<div class="ssc-hero-val"><span data-cu="' + (o.val || 0) + '">0</span>' +
          (o.suffix ? '<small>' + esc(o.suffix) + '</small>' : '') +
          (o.unit ? '<small>' + esc(o.unit) + '</small>' : '') +
        '</div>' +
        '<div class="ssc-hero-lbl">' + esc(o.lbl) + '</div>' +
        (o.sub ? '<div class="ssc-hero-sub">' + esc(o.sub) + '</div>' : '') +
        (pct != null ? '<div class="ssc-hero-bar"><i data-w="' + (pct * 100).toFixed(1) + '"></i></div>' : '') +
      '</div></div>';
  }

  function gaugeCard(o) {
    const pct = Math.max(0, Math.min(1, o.pct || 0));
    return '<div class="ssc-card ssc-gauge ssc-anim" style="animation-delay:' + o.delay + 'ms">' +
      '<div class="ssc-gauge-wrap">' + gaugeSvg(pct, o.color) +
        '<div class="ssc-gauge-center"><b data-cu="' + (Math.round(pct * 1000) / 10) + '" data-fmt="pct">0</b><i>% · ' + esc(o.note) + '</i></div>' +
      '</div>' +
      '<div class="ssc-gauge-lbl">' + esc(o.lbl) + '</div>' +
      '</div>';
  }

  function heatLevel(value, max) {
    if (!value) return '';
    const p = value / (max || 1);
    if (p <= 0.2) return 'v1';
    if (p <= 0.4) return 'v2';
    if (p <= 0.6) return 'v3';
    if (p <= 0.85) return 'v4';
    return 'v5';
  }

  function renderDash(live) {
    if (!rootEl || !opened) return;
    const box = $('#ssc-dash');
    if (!box) return;
    const d = core.dashAggregate();
    const prevScroll = live ? box.scrollTop : 0;
    box.innerHTML = dashHtml(d, live);
    animateDash(box, live);
    text('#ssc-dash-gen', d.coverage.total ? ('数据截至 ' + new Date(d.generatedAt).toLocaleTimeString('zh-CN', { hour12: false })) : '');
    if (live && prevScroll) box.scrollTop = prevScroll;
  }

  function dashHtml(d, live) {
    const k = d.kpis;
    const cov = d.coverage;
    const delay = (i) => (live ? 0 : Math.min(i * 60, 420));
    const onlineTotal = k.online + k.ingame;
    const pubTotal = d.publicCount + d.privateCount;

    const setup = setupCardHtml();
    if (!cov.total && !k.total) {
      const emptyActions = safeKey()
        ? '<div class="ssc-empty-actions">' + actBtn('刷新好友名单', 'roster', { primary: true, title: '从 Steam 拉取好友名单' }) + actBtn('打开使用指南', 'guide', { title: '查看上手指引' }) + '</div>'
        : '<div class="ssc-empty-actions">' + actBtn('填写 API Key', 'key', { primary: true, title: '打开设置填写 Steam Web API Key' }) + actBtn('打开使用指南', 'guide', { title: '查看上手指引' }) + '</div>';
      return '<div class="ssc-dash-inner">' + setup +
        '<div class="ssc-empty ssc-anim"><div>' + (safeKey()
          ? '还没有好友缓存，先刷新好友名单或在上方补齐深度数据。'
          : '还没有数据。填写 Steam Web API Key 后即可读取好友名单与深度数据。') + '</div>' + emptyActions + '</div></div>';
    }

    const hero =
      heroCard({ icon: I.users, val: k.total, suffix: d.limit ? ' / ' + d.limit : '', lbl: '好友总数', sub: d.limit ? '上限随等级估算（Lv.' + d.ownLevel + '）' : '补齐等级后显示上限', g1: '#3b82f6', g2: '#60a5fa', pct: d.limit ? k.total / d.limit : null, delay: delay(0) }) +
      heroCard({ icon: I.activity, val: k.online, lbl: '当前在线', sub: '不含游戏中', g1: '#10b981', g2: '#34d399', delay: delay(1) }) +
      heroCard({ icon: I.gamepad, val: k.ingame, lbl: '游戏中', sub: k.ingame ? '正在开黑' : '此刻无人游戏中', g1: '#8b5cf6', g2: '#a78bfa', delay: delay(2) }) +
      heroCard({ icon: I.clock, val: Math.round(d.recent2wMinutes / 60), unit: '小时', lbl: '好友近2周总时长', sub: '已索引 ' + cov.recent + ' / ' + cov.total + ' 人', g1: '#f59e0b', g2: '#fbbf24', delay: delay(3) }) +
      heroCard({ icon: I.shield, val: d.publicCount, lbl: '数据公开好友', sub: '私密 ' + d.privateCount + ' 人', g1: '#ec4899', g2: '#f472b6', pct: pubTotal ? d.publicCount / pubTotal : null, delay: delay(4) });

    const gauges =
      gaugeCard({ lbl: '在线率', note: onlineTotal + '/' + k.total, pct: k.total ? onlineTotal / k.total : 0, color: '#22d3ee', delay: delay(5) }) +
      gaugeCard({ lbl: '游戏中占比', note: k.ingame + '/' + k.total, pct: k.total ? k.ingame / k.total : 0, color: '#a78bfa', delay: delay(6) }) +
      gaugeCard({ lbl: '好友位使用', note: d.limit ? k.total + '/' + d.limit : '需本人等级', pct: d.limit ? k.total / d.limit : 0, color: '#60a5fa', delay: delay(7) }) +
      gaugeCard({ lbl: '资料公开率', note: pubTotal ? d.publicCount + '/' + pubTotal : '待索引', pct: pubTotal ? d.publicCount / pubTotal : 0, color: '#34d399', delay: delay(8) });

    return '<div class="ssc-dash-inner">' + setup + '<div class="ssc-hero">' + hero + '</div>' +
      '<div class="ssc-gauges">' + gauges + '</div>' +
      '<div class="ssc-dash-stage">' +
        '<div class="ssc-dash-main">' + recentRankHtml(d, delay) + '</div>' +
        '<div class="ssc-dash-side">' + hotGamesHtml(d, delay) + friendsRankHtml(d, delay) + heatHtml(d, delay) + '</div>' +
      '</div></div>';
  }

  function recentRankHtml(d, delay) {
    const rows = d.recentRank;
    let body;
    if (!rows.length) {
      body = '<div class="ssc-empty"><div>近2周暂无好友游玩记录。点「补齐深度数据」索引好友游戏库后出现（不会自动开始）。</div><div class="ssc-empty-actions">' + actBtn('补齐深度数据', 'index', { primary: true, title: '索引好友游戏库与近两周游玩数据' }) + '</div></div>';
    } else {
      const max = rows[0].minutes || 1;
      body = rows.map((row, i) => {
        const games = (row.topGames || []).map((game) => {
          const icon = game.icon
            ? '<img src="' + esc(game.icon) + '" alt="" loading="lazy" onerror="this.remove()">'
            : '<span style="width:16px;flex-shrink:0"></span>';
          return '<div class="ssc-rr-game">' + icon +
            '<span class="n">' + esc(game.name) + '</span>' +
            '<span class="gb"><i data-w="' + ((game.minutes / max) * 100).toFixed(1) + '"></i></span>' +
            '<b>' + hours(game.minutes) + '</b></div>';
        }).join('');
        const avatar = /^https:\/\//.test(row.avatar || '')
          ? '<img class="ssc-rr-av" src="' + esc(row.avatar) + '" alt="" loading="lazy" onerror="this.remove()">'
          : '';
        return '<div class="ssc-rr-row ssc-anim" style="animation-delay:' + delay(i + 9) + 'ms" data-sid="' + esc(row.steamid) + '" data-name="' + esc(row.name) + '" data-av="' + esc(row.avatar) + '">' +
          '<span class="ssc-medal' + (i < 3 ? ' m' + (i + 1) : '') + '">' + (i + 1) + '</span>' + avatar +
          '<div class="ssc-rr-main">' +
            '<div class="ssc-rr-top"><span class="ssc-rr-name">' + esc(row.name) + '</span>' +
              '<span class="ssc-rr-hours" data-cu="' + Math.round(row.minutes / 60) + '">0</span><span class="ssc-rr-unit">小时</span></div>' +
            games +
            '<div class="ssc-rr-bar"><i data-w="' + ((row.minutes / max) * 100).toFixed(1) + '"></i></div>' +
          '</div></div>';
      }).join('');
    }
    return '<div class="ssc-card ssc-anim" style="animation-delay:' + delay(8) + 'ms">' +
      '<div class="ssc-card-hd">' + I.trophy + '<b>最近好友游戏时长排行</b><span class="ssc-sub">近2周 · Top 10 · 点击进抽屉</span></div>' + body + '</div>';
  }

  function donutSegments(hotGames, totalMinutes) {
    const total = totalMinutes || 1;
    const segs = hotGames.map((game, i) => ({
      name: game.name, minutes: game.minutes, players: game.players, icon: game.icon,
      color: game.appid === 0 ? OTHER_COLOR : DONUT_COLORS[i % DONUT_COLORS.length],
      pct: (game.minutes / total) * 100,
    }));
    const used = segs.reduce((sum, seg) => sum + seg.pct, 0);
    if (segs.length && used < 99.5) segs.push({ name: '未计入', minutes: 0, players: 0, icon: '', color: OTHER_COLOR, pct: Math.max(0, 100 - used) });
    return segs;
  }

  function hotGamesHtml(d, delay) {
    let body;
    if (!d.hotGames.length) {
      body = '<div class="ssc-empty"><div>还没有热门游戏数据。索引好友游戏库后，这里会汇总大家近2周在玩什么。</div><div class="ssc-empty-actions">' + actBtn('补齐深度数据', 'index', { primary: true, title: '索引好友游戏库与近两周游玩数据' }) + '</div></div>';
    } else {
      const segs = donutSegments(d.hotGames, d.hotTotalMinutes);
      let acc = 0;
      const circles = segs.map((seg, i) => {
        const len = Math.max(0.4, seg.pct - 0.6);
        const off = 25 - acc;
        acc += seg.pct;
        return '<circle class="ssc-seg" data-seg="' + i + '" cx="60" cy="60" r="46" pathLength="100" stroke="' + seg.color + '" stroke-dasharray="0.01 99.99" stroke-dashoffset="' + off.toFixed(2) + '" data-len="' + Math.min(99.9, len).toFixed(2) + '"></circle>';
      }).join('');
      const legend = segs.map((seg, i) => {
        const icon = seg.icon ? '<img class="ssc-lg-ico" src="' + esc(seg.icon) + '" alt="" loading="lazy" onerror="this.remove()">' : '';
        return '<div class="ssc-lg-row" data-seg="' + i + '">' +
          '<span class="ssc-lg-dot" style="background:' + seg.color + '"></span>' + icon +
          '<span class="ssc-lg-name">' + esc(seg.name) + '</span>' +
          '<span class="ssc-lg-meta">' + (seg.minutes ? hours(seg.minutes) + ' · ' + seg.players + '人' : '—') + '</span>' +
          '<span class="ssc-lg-pct">' + seg.pct.toFixed(1) + '%</span></div>';
      }).join('');
      body = '<div class="ssc-donut-wrap">' +
        '<div class="ssc-donut"><svg viewBox="0 0 120 120">' + circles + '</svg>' +
          '<div class="ssc-donut-center"><b data-cu="' + Math.round(d.hotTotalMinutes / 60) + '">0</b><span>小时 · 近2周<br>共 ' + d.hotKinds + ' 款</span></div>' +
        '</div>' +
        '<div class="ssc-legend">' + legend + '</div>' +
      '</div>';
    }
    return '<div class="ssc-card ssc-side-card ssc-anim" data-card="hot" style="animation-delay:' + delay(9) + 'ms">' +
      '<div class="ssc-card-hd">' + I.pie + '<b>热门游戏分布</b><span class="ssc-sub">近2周 · 按好友合计时长</span></div>' +
      '<div class="ssc-side-body">' + body + '</div></div>';
  }

  function heatHtml(d, delay) {
    let body;
    if (!d.heat.rows.length) {
      body = '<div class="ssc-empty">热力图按天累积：每天索引/刷新后记录一次游玩快照，相邻两天差值即当日游戏时长。今天先跑一轮「补齐深度数据」。</div>';
    } else {
      const days = d.heat.days;
      const header = '<div class="ssc-heat-days"><span></span>' + days.map((day, i) =>
        '<span>' + (i % 2 ? '' : day.label) + '</span>').join('') + '</div>';
      const rows = d.heat.rows.map((row) => {
        const avatar = /^https:\/\//.test(row.avatar || '')
          ? '<img src="' + esc(row.avatar) + '" alt="" loading="lazy" onerror="this.remove()">'
          : '';
        const cells = row.cells.map((value) => {
          if (value == null) return '<span class="ssc-cell"></span>';
          const level = heatLevel(value, d.heat.max);
          const tip = esc(row.name) + (value ? ' · ' + hours(value) : ' · 无游玩');
          return '<span class="ssc-cell ' + level + '" title="' + tip + '"></span>';
        }).join('');
        return '<div class="ssc-heat-row" data-sid="' + esc(row.steamid) + '" data-name="' + esc(row.name) + '" data-av="' + esc(row.avatar) + '" title="打开 ' + esc(row.name) + ' 抽屉">' +
          '<div class="ssc-heat-name">' + avatar + '<span>' + esc(row.name) + '</span></div>' + cells + '</div>';
      }).join('');
      const legend = '<div class="ssc-heat-legend">少 <i class="v1"></i><i class="v2"></i><i class="v3"></i><i class="v4"></i><i class="v5"></i> 多</div>';
      body = '<div class="ssc-heat-scroll"><div class="ssc-heat">' + header + rows + '</div></div>' + legend;
    }
    return '<div class="ssc-card ssc-side-card ssc-anim" data-card="heat" style="animation-delay:' + delay(10) + 'ms">' +
      '<div class="ssc-card-hd">' + I.flame + '<b>好友游戏时长热力图</b><span class="ssc-sub">近 14 天 · 每日增量</span></div>' +
      '<div class="ssc-side-body">' + body + '</div></div>';
  }

  function friendRankSkeleton() {
    let html = '';
    for (let i = 0; i < 8; i++) {
      const w = 42 + ((i * 13) % 38);
      html += '<div class="ssc-fr-skel" aria-hidden="true"><i style="width:16px"></i><i style="width:22px;height:22px;border-radius:50%"></i><i style="flex:1;max-width:' + w + '%"></i><i style="width:40px"></i></div>';
    }
    return html;
  }

  function friendsRankHtml(d, delay) {
    const job = core.friendCountJobState ? core.friendCountJobState() : { running: false, known: 0, rosterTotal: 0 };
    const rows = d.friendsRank;
    const incomplete = job.rosterTotal > 0 && job.known < job.rosterTotal;
    const settled = !job.running && job.total > 0 && job.done >= job.total;
    const loading = !rows.length && !!safeKey() && incomplete && !settled;
    let sub = '好友总数';
    if (job.running) sub = '后台读取 ' + job.known + ' / ' + job.rosterTotal;
    else if (rows.length) sub = 'Top ' + rows.length + (job.rosterTotal ? ' · 已缓存 ' + job.known + '/' + job.rosterTotal : '');
    else if (job.rosterTotal) sub = '已缓存 ' + job.known + ' / ' + job.rosterTotal;
    let body;
    if (rows.length) {
      const max = rows[0].count || 1;
      body = rows.map((row, i) =>
        '<div class="ssc-fr-row ssc-anim" style="animation-delay:' + delay(i + 11) + 'ms" data-sid="' + esc(row.steamid) + '" data-name="' + esc(row.name) + '" data-av="' + esc(row.avatar) + '">' +
          '<span class="ssc-fr-no">' + (i + 1) + '</span>' +
          (/^https:\/\//.test(row.avatar || '') ? '<img class="ssc-fr-av" src="' + esc(row.avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
          '<span class="ssc-fr-name">' + esc(row.name) + '</span>' +
          '<span class="ssc-fr-bar"><i data-w="' + ((row.count / max) * 100).toFixed(1) + '"></i></span>' +
          '<span class="ssc-fr-val">' + row.count + '人</span>' +
        '</div>').join('');
    } else if (loading) {
      body = friendRankSkeleton() + '<div class="ssc-fr-wait">正在后台读取好友数，已有结果会立刻出现在这里。</div>';
    } else if (!safeKey()) {
      body = '<div class="ssc-fr-wait">填写 Steam Web API Key 后，打开大盘会在后台补齐好友数。</div>';
    } else {
      body = '<div class="ssc-fr-wait">这批好友的好友列表都未公开，排行会在有人公开后自动补上。</div>';
    }
    return '<div class="ssc-card ssc-side-card ssc-anim" data-card="fcount" style="animation-delay:' + delay(11) + 'ms">' +
      '<div class="ssc-card-hd">' + I.users + '<b>好友数排行</b><span class="ssc-sub">' + esc(sub) + '</span></div>' +
      '<div class="ssc-side-body">' + body + '</div></div>';
  }

  function ensureFriendCounts() {
    if (!safeKey() || !core.loadRoster() || typeof core.startFriendCountJob !== 'function') return;
    try { core.startFriendCountJob(onFriendCount); } catch (e) { /* 无 Key 或名单时跳过 */ }
  }

  function onFriendCount(state) {
    if (!rootEl || !opened || page !== 'dash') return;
    const now = Date.now();
    if (state.phase !== 'done' && now - fcountTickAt < 900) return;
    fcountTickAt = now;
    const box = $('#ssc-dash');
    const card = box && box.querySelector('[data-card="fcount"]');
    if (!card) { renderDash(true); return; }
    const html = friendsRankHtml(core.dashAggregate(), () => 0);
    const holder = document.createElement('div');
    holder.innerHTML = html;
    const next = holder.firstElementChild;
    if (!next) return;
    card.replaceWith(next);
    animateDash(next, true);
  }

  function animateDash(box, live) {
    box.querySelectorAll('[data-cu]').forEach((node) => {
      const target = Number(node.dataset.cu) || 0;
      if (live || REDUCED) {
        node.textContent = node.dataset.fmt === 'pct' ? String(target) : Math.round(target).toLocaleString('en-US');
      } else {
        countUp(node, target);
      }
    });
    box.querySelectorAll('.ssc-g-val').forEach((circle) => {
      const pct = Math.max(0, Math.min(1, Number(circle.dataset.pct) || 0));
      circle.setAttribute('stroke-dasharray', (75 * pct).toFixed(2) + ' ' + (100 - 75 * pct).toFixed(2));
    });
    requestAnimationFrame(() => {
      box.querySelectorAll('.ssc-seg').forEach((circle) => {
        const len = Number(circle.dataset.len) || 0;
        circle.setAttribute('stroke-dasharray', len.toFixed(2) + ' ' + (100 - len).toFixed(2));
      });
      box.querySelectorAll('[data-w]').forEach((bar) => {
        bar.style.width = Math.max(0, Math.min(100, Number(bar.dataset.w) || 0)) + '%';
      });
    });
  }

  function openFromDashRow(row) {
    if (!row) return;
    host.openFriend(row.dataset.sid || '', row.dataset.name || '', row.dataset.av || '');
  }

  function onDashClick(e) {
    if (e.target.closest('.ssc-lg-row')) return;
    openFromDashRow(e.target.closest('.ssc-rr-row, .ssc-heat-row, .ssc-fr-row'));
  }

  function onDashHover(e) {
    const row = e.target.closest('.ssc-lg-row');
    const seg = e.target.closest('.ssc-seg');
    const index = row ? row.dataset.seg : (seg ? seg.dataset.seg : null);
    if (index == null) return;
    const box = $('#ssc-dash');
    box.querySelectorAll('.ssc-seg').forEach((circle) => {
      circle.classList.toggle('ssc-hot', circle.dataset.seg === index);
      circle.classList.toggle('ssc-dim', circle.dataset.seg !== index);
    });
    box.querySelectorAll('.ssc-lg-row').forEach((node) => {
      node.classList.toggle('ssc-hot', node.dataset.seg === index);
    });
  }

  function onDashHoverOut(e) {
    if (e.target.closest('.ssc-lg-row') || e.target.closest('.ssc-seg')) {
      const box = $('#ssc-dash');
      box.querySelectorAll('.ssc-seg.ssc-dim,.ssc-seg.ssc-hot').forEach((circle) => circle.classList.remove('ssc-dim', 'ssc-hot'));
      box.querySelectorAll('.ssc-lg-row.ssc-hot').forEach((node) => node.classList.remove('ssc-hot'));
    }
  }

  // ==================== 好友选择浮窗：下拉 + 搜索 + 分页 ====================
  // 原生 <select> 在 180+ 位好友时不可用（不能搜、不能分页、样式被系统接管）。
  // 这里换成挂在 body 上的 fixed 浮窗：触发器留在工具栏，面板按触发器矩形定位，
  // 下方空间不够就向上翻。pop 只建一次、开关只切 hidden，避免反复重建节点。
  // 单选（画像对象 / 一对一）点选即应用并收起；多选（多人交集）点选即时生效、面板保持打开。
  const PICK_PAGE = 10;   // 10 行正好铺满面板不出现半截行（更矮的视口才出滚动）
  let picker = null;

  function ensurePicker() {
    if (picker) return picker;
    const pop = document.createElement('div');
    pop.className = 'ssc-picker-pop';
    pop.hidden = true;
    pop.innerHTML =
      '<div class="ssc-picker-head">' +
        '<input class="ssc-picker-q" type="search" placeholder="搜索好友名 / SteamID" autocomplete="off" spellcheck="false" />' +
        '<span class="ssc-picker-cnt"></span>' +
      '</div>' +
      '<div class="ssc-picker-list" role="listbox"></div>' +
      '<div class="ssc-picker-foot">' +
        '<button class="ssc-picker-pg" type="button" data-pg="-1">上一页</button>' +
        '<span class="ssc-picker-pinfo"></span>' +
        '<button class="ssc-picker-pg" type="button" data-pg="1">下一页</button>' +
        '<span class="ssc-picker-tip">点名字即切换 · ↗ 资料页</span>' +
      '</div>';
    // ⚠️ 挂 body 而不是 #ssc-root：root 的 `> *{position:relative}` 会把 fixed 打回 relative
    document.body.appendChild(pop);
    const state = {
      pop,
      trigger: null,
      cfg: null,
      all: [],
      query: '',
      page: 0,
      active: 0,
      list: pop.querySelector('.ssc-picker-list'),
      input: pop.querySelector('.ssc-picker-q'),
      count: pop.querySelector('.ssc-picker-cnt'),
      info: pop.querySelector('.ssc-picker-pinfo'),
      prev: pop.querySelector('[data-pg="-1"]'),
      next: pop.querySelector('[data-pg="1"]'),
    };
    state.input.addEventListener('input', () => {
      state.query = state.input.value || '';
      state.page = 0;
      state.active = 0;
      paintPicker();
    });
    state.prev.addEventListener('click', () => { state.page = Math.max(0, state.page - 1); state.active = 0; paintPicker(); });
    state.next.addEventListener('click', () => { if (!state.next.disabled) { state.page += 1; state.active = 0; paintPicker(); } });
    pop.addEventListener('keydown', onPickerKey);
    document.addEventListener('mousedown', onPickerOutside, true);
    root.addEventListener('resize', () => closePicker());
    picker = state;
    return state;
  }

  function closePicker() {
    if (!picker || picker.pop.hidden) return;
    const trigger = picker.trigger;
    picker.pop.hidden = true;
    picker.cfg = null;
    picker.trigger = null;
    if (trigger && trigger.setAttribute) trigger.setAttribute('aria-expanded', 'false');
  }

  function onPickerOutside(e) {
    if (!picker || picker.pop.hidden) return;
    if (picker.pop.contains(e.target)) return;
    if (picker.trigger && picker.trigger.contains(e.target)) return;
    closePicker();
  }

  /** 键盘：↑↓ 移动、Enter 应用、Esc 只收浮窗（不要顺手关掉整个社交中心） */
  function onPickerKey(e) {
    if (!picker || picker.pop.hidden) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      const back = picker.trigger;
      closePicker();
      if (back && document.body.contains(back)) back.focus();
      return;
    }
    if (e.key === 'Tab') {
      // v3.12.1：Tab 关闭选择器并把焦点还给触发器（不逃出社交中心）
      e.preventDefault();
      const back = picker.trigger;
      closePicker();
      if (back && document.body.contains(back)) back.focus();
      return;
    }
    const rows = picker.list.querySelectorAll('.ssc-picker-row');
    if (!rows.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      picker.active = Math.max(0, Math.min(rows.length - 1, picker.active + step));
      rows.forEach((node, i) => node.classList.toggle('ssc-act', i === picker.active));
      const act = rows[picker.active];
      if (act && typeof act.scrollIntoView === 'function') act.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter') {
      const row = rows[picker.active];
      if (row) { e.preventDefault(); pickItem(row.dataset.id); }
    }
  }

  function paintPicker() {
    const st = picker;
    if (!st || !st.cfg) return;
    const q = st.query.trim().toLowerCase();
    const hit = q
      ? st.all.filter((item) => String(item.name || '').toLowerCase().indexOf(q) !== -1 || String(item.id).indexOf(q) !== -1)
      : st.all;
    const pages = Math.max(1, Math.ceil(hit.length / PICK_PAGE));
    if (st.page > pages - 1) st.page = pages - 1;
    const rows = hit.slice(st.page * PICK_PAGE, st.page * PICK_PAGE + PICK_PAGE);
    if (st.active > rows.length - 1) st.active = Math.max(0, rows.length - 1);
    st.count.textContent = q ? '匹配 ' + hit.length : '共 ' + st.all.length + ' 人';
    st.info.textContent = (st.page + 1) + ' / ' + pages;
    st.prev.disabled = st.page <= 0;
    st.next.disabled = st.page >= pages - 1;
    st.list.textContent = '';
    if (!rows.length) {
      const empty = document.createElement('div');
      empty.className = 'ssc-picker-empty';
      empty.textContent = q ? '没有匹配的好友' : '还没有可选的人';
      st.list.appendChild(empty);
      return;
    }
    const multi = !!st.cfg.multi;
    const chosen = multi ? (st.cfg.value || []) : [st.cfg.value];
    rows.forEach((item, index) => {
      const avatar = item.avatar || avatarOf(item.id);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ssc-picker-row' + (chosen.indexOf(item.id) !== -1 ? ' ssc-on' : '') + (index === st.active ? ' ssc-act' : '');
      row.dataset.id = item.id;
      row.setAttribute('role', 'option');
      row.innerHTML =
        (/^https:\/\//.test(avatar || '') ? '<img src="' + esc(avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<span class="n">' + esc((item.self ? '【我】' : '') + (item.name || item.id)) + '</span>' +
        (item.indexed === false ? '<em>未索引</em>' : '') +
        '<span class="go" data-jump="' + esc(item.id) + '" title="在 Steam 打开资料">↗</span>';
      row.addEventListener('click', (e) => {
        const jump = e.target.closest('[data-jump]');
        if (jump) { openProfile(jump.dataset.jump); return; }
        pickItem(item.id);
      });
      st.list.appendChild(row);
    });
  }

  function pickItem(id) {
    const st = picker;
    if (!st || !st.cfg) return;
    const cfg = st.cfg;
    if (cfg.multi) {
      const cur = (cfg.value || []).slice();
      const at = cur.indexOf(id);
      if (at === -1) {
        if (cfg.max && cur.length >= cfg.max) { toast('最多选择 ' + cfg.max + ' 人', 'warn'); return; }
        cur.push(id);
      } else {
        cur.splice(at, 1);
      }
      cfg.value = cur;
      if (typeof cfg.onPick === 'function') cfg.onPick(cur.slice());
      paintPicker();
      return;
    }
    cfg.value = id;
    closePicker();
    if (typeof cfg.onPick === 'function') cfg.onPick(id);
  }

  function openPicker(trigger, cfg) {
    const st = ensurePicker();
    st.trigger = trigger;
    st.cfg = cfg;
    st.all = cfg.items || [];
    st.query = '';
    st.input.value = '';
    st.page = 0;
    st.active = 0;
    // 单选：直接翻到当前选中项所在页
    if (!cfg.multi && cfg.value) {
      const at = st.all.findIndex((item) => item.id === cfg.value);
      if (at >= 0) {
        st.page = Math.floor(at / PICK_PAGE);
        st.active = at % PICK_PAGE;
      }
    }
    st.pop.hidden = false;
    paintPicker();
    placePicker(trigger);
    trigger.setAttribute('aria-expanded', 'true');
    st.input.focus();
  }

  function placePicker(trigger) {
    const st = picker;
    if (!st || !trigger) return;
    const rect = trigger.getBoundingClientRect();
    const vw = root.innerWidth || document.documentElement.clientWidth;
    const vh = root.innerHeight || document.documentElement.clientHeight;
    const width = Math.max(300, Math.min(380, Math.round(rect.width) || 300));
    st.pop.style.width = width + 'px';
    const height = st.pop.offsetHeight || 320;
    const left = Math.min(Math.max(8, rect.left), Math.max(8, vw - width - 8));
    let top = rect.bottom + 6;
    if (top + height > vh - 8 && rect.top - height - 6 >= 8) top = rect.top - height - 6;
    st.pop.style.left = Math.round(left) + 'px';
    st.pop.style.top = Math.round(top) + 'px';
  }

  function openProfile(steamid) {
    if (!steamid) return;
    root.open('https://steamcommunity.com/profiles/' + encodeURIComponent(steamid), '_blank', 'noopener');
  }

  /** 触发器外观：头像 + 名字 + 箭头（按钮元素本身不换，监听器不受影响） */
  function setPickerTrigger(sel, person, fallback) {
    const btn = $(sel);
    if (!btn) return;
    const avatar = person && /^https:\/\//.test(person.avatar || '') ? person.avatar : '';
    btn.innerHTML =
      (avatar ? '<img class="ssc-picker-face" src="' + esc(avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '<span class="ssc-picker-face"></span>') +
      '<span class="ssc-picker-name">' + esc(person ? (person.name || '') : (fallback || '选择好友')) + '</span>' +
      '<i class="ssc-picker-caret"></i>';
    btn.setAttribute('aria-expanded', picker && !picker.pop.hidden && picker.trigger === btn ? 'true' : 'false');
    btn.title = person ? person.name || '' : '';
  }

  // ==================== 好友排行页 ====================
  let rankView = 'friend';
  let ownMin = 2;
  let rankGameTickAt = 0;
  let ownPaintKey = '';
  // 上千款游戏达标时不可能全铺进 DOM（每行还带头像和封面请求）：只铺前 N 名，其余靠门槛收窄
  const OWN_CAP = 60;
  const OWN_FACES = 4;
  const OWNER_CAP = 40;
  const RANK_NOTE_FRIEND = '游戏数、总时长、近两周只统计已经索引的好友。索引不会在打开时自动开始。';

  function renderRank(kind) {
    if (rankView === 'game') { renderOwnershipRank(); return; }
    const data = core.rank(kind || 'days');
    const box = $('#ssc-rank');
    box.textContent = '';
    ownPaintKey = '';
    text('#ssc-rank-note', RANK_NOTE_FRIEND);
    const stats = core.indexStats();
    const indexedKinds = kind === 'recent2w' || kind === 'gameCount' || kind === 'playtime';
    if (indexedKinds) {
      text('#ssc-index-count', '已索引 ' + data.indexed + ' / ' + data.total);
    } else if (!core.libraryJobState().running) {
      text('#ssc-index-count', '已索引 ' + stats.indexed + ' / ' + stats.total);
    }
    if (!data.rows.length) {
      const empty = document.createElement('div');
      empty.className = 'ssc-empty';
      empty.innerHTML = '<div>' + (indexedKinds ? '还没有可排的索引数据。点「补齐索引」才会请求游戏库。' : '还没有好友名单。') + '</div>' +
        '<div class="ssc-empty-actions">' + (safeKey()
          ? actBtn('补齐索引', 'index', { primary: true, title: '索引好友游戏库（可随时暂停）' })
          : actBtn('填写 API Key', 'key', { primary: true, title: '打开设置填写 Steam Web API Key' })) +
        actBtn('打开使用指南', 'guide', { title: '查看上手指引' }) + '</div>';
      box.appendChild(empty);
      return;
    }
    const max = data.rows.length && data.rows[0].value != null ? data.rows[0].value : 0;
    data.rows.slice(0, 50).forEach((row, index) => {
      const line = document.createElement('div');
      line.className = 'ssc-rank-row ssc-anim';
      line.style.animationDelay = Math.min(index * 40, 320) + 'ms';
      const pct = max > 0 && row.value != null ? Math.max(2, (row.value / max) * 100) : 0;
      line.innerHTML =
        '<span class="ssc-medal' + (index < 3 ? ' m' + (index + 1) : '') + '">' + (index + 1) + '</span>' +
        (/^https:\/\//.test(row.avatar || '') ? '<img class="ssc-fr-av" src="' + esc(row.avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<span class="ssc-rk-name">' + esc(row.name) + '</span>' +
        '<span class="ssc-fr-bar"><i data-w="' + pct.toFixed(1) + '"></i></span>' +
        '<span class="ssc-rk-val">' + esc(row.label) + '</span>';
      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'ssc-btn';
      openBtn.textContent = '查看';
      openBtn.addEventListener('click', () => host.openFriend(row.steamid, row.name, row.avatar || ''));
      line.appendChild(openBtn);
      box.appendChild(line);
    });
    animateBars(box);
  }

  // ============ 游戏拥有数排行：按好友拥有数排游戏 ============
  // ⚠️ 名字不要叫 renderGameRank —— 比对页已有一个同名函数（单游戏时长），
  //    函数声明提升后同名者后者覆盖前者，会把本视图渲染到 #ssc-game-out 去。
  function renderOwnershipRank() {
    const box = $('#ssc-rank');
    if (!box) return;
    // 能力降级：Core 2.0.0 没有 gameOwnershipRank
    if (typeof core.gameOwnershipRank !== 'function') {
      box.textContent = '';
      ownPaintKey = '';
      text('#ssc-rank-note', '');
      const empty = document.createElement('div');
      empty.className = 'ssc-empty';
      empty.textContent = '当前 SteamSocialCore 没有「游戏拥有数排行」能力（需要 2.1.0 及以上）。请更新社交库后重试。';
      box.appendChild(empty);
      return;
    }
    const data = core.gameOwnershipRank({ minOwners: ownMin });
    const stats = core.indexStats();
    text('#ssc-index-count', '已索引 ' + stats.indexed + ' / ' + stats.total + (stats.failed ? ' · 跳过 ' + stats.failed : ''));
    if (!data.indexed) {
      box.textContent = '';
      ownPaintKey = '';
      text('#ssc-rank-note', '游戏拥有数只统计已经索引游戏库的好友。索引不会在打开时自动开始。');
      const empty = document.createElement('div');
      empty.className = 'ssc-empty';
      empty.innerHTML = '<div>还没有已索引的好友游戏库。点「补齐索引」才会请求游戏库。</div>' +
        '<div class="ssc-empty-actions">' + (safeKey()
          ? actBtn('补齐索引', 'index', { primary: true, title: '索引好友游戏库（可随时暂停）' })
          : actBtn('填写 API Key', 'key', { primary: true, title: '打开设置填写 Steam Web API Key' })) + '</div>';
      box.appendChild(empty);
      return;
    }
    const shown = data.rows.slice(0, OWN_CAP);
    const qualified = data.total || data.rows.length;
    // 索引进行中每 1.6s 会触发一次重绘：指纹没变就别动 DOM，否则滚动位置和展开的「谁有」全被打回
    const paintKey = ownMin + '|' + data.indexed + '|' + qualified + '|' + data.distinctGames + '|'
      + shown.slice(0, 10).map((row) => row.appid + ':' + row.owners).join(',');
    if (paintKey === ownPaintKey && box.firstElementChild) return;
    ownPaintKey = paintKey;
    const keepTop = box.scrollTop;
    box.textContent = '';
    text('#ssc-rank-note', '范围 = 好友（不含本人）。已索引 ' + data.indexed + ' / ' + data.friendTotal
      + ' 位好友，共出现 ' + data.distinctGames.toLocaleString('en-US') + ' 款游戏，其中 '
      + qualified.toLocaleString('en-US') + ' 款达到「至少 ' + ownMin + ' 人拥有」；按拥有数降序，'
      + '右侧百分比是占已索引好友的比例。索引不会在打开时自动开始。');
    if (!shown.length) {
      const empty = document.createElement('div');
      empty.className = 'ssc-empty';
      empty.textContent = '没有满足「至少 ' + ownMin + ' 人拥有」的游戏。降低门槛试试。';
      box.appendChild(empty);
      return;
    }
    const max = shown[0].owners || 1;
    shown.forEach((row, index) => {
      const wrap = document.createElement('div');
      wrap.className = 'ssc-grow ssc-anim';
      wrap.style.animationDelay = Math.min(index * 30, 300) + 'ms';
      const pct = (row.owners / max) * 100;
      const sharePct = Math.round((row.owners / data.indexed) * 1000) / 10;
      const holders = row.top.filter((owner) => /^https:\/\//.test(owner.avatar || ''));
      const faces = holders.slice(0, OWN_FACES)
        .map((owner) => '<img src="' + esc(owner.avatar) + '" alt="" loading="lazy" onerror="this.remove()">')
        .join('');
      const hidden = row.owners - Math.min(holders.length, OWN_FACES);
      const line = document.createElement('div');
      line.className = 'ssc-grow-row';
      line.innerHTML =
        '<span class="ssc-medal' + (index < 3 ? ' m' + (index + 1) : '') + '">' + (index + 1) + '</span>' +
        gameIconHtml(row.appid, 'ssc-grow-ico') +
        '<span class="ssc-grow-name">' + esc(row.name) + '</span>' +
        (faces ? '<span class="ssc-grow-faces">' + faces + (hidden > 0 ? '<b>+' + hidden + '</b>' : '') + '</span>' : '') +
        '<span class="ssc-fr-bar"><i data-w="' + pct.toFixed(1) + '"></i></span>' +
        '<span class="ssc-grow-val">' + row.owners + ' 人</span>' +
        '<span class="ssc-grow-pct">' + sharePct + '%</span>';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ssc-btn';
      btn.textContent = '谁有';
      btn.addEventListener('click', () => toggleGameOwners(wrap, row, btn));
      line.appendChild(btn);
      wrap.appendChild(line);
      box.appendChild(wrap);
    });
    if (qualified > shown.length) {
      const more = document.createElement('div');
      more.className = 'ssc-grow-more';
      more.textContent = '只铺前 ' + shown.length + ' 款（共 ' + qualified + ' 款达门槛）。把「至少 N 人拥有」调高可以收窄列表。';
      box.appendChild(more);
    }
    box.scrollTop = keepTop;
    animateBars(box);
  }

  /** 展开「谁拥有这款游戏」：按游玩时长降序，点人进抽屉 */
  function toggleGameOwners(wrap, row, btn) {
    const existing = wrap.querySelector('.ssc-grow-owners');
    if (existing) {
      existing.remove();
      btn.textContent = '谁有';
      return;
    }
    const detail = core.rankGame(row.appid);
    const owners = detail.rows.slice(0, OWNER_CAP);
    const panel = document.createElement('div');
    panel.className = 'ssc-grow-owners';
    const sum = document.createElement('div');
    sum.className = 'ssc-grow-sum';
    sum.textContent = detail.rows.length
      ? ('共 ' + detail.rows.length + ' 位已索引好友持有 · 按游玩时长降序'
        + (detail.rows.length > owners.length ? '（只列前 ' + owners.length + ' 位）' : '') + '，点人进抽屉')
      : '';
    panel.appendChild(sum);
    if (!owners.length) {
      const none = document.createElement('div');
      none.className = 'ssc-cmp-note';
      none.textContent = '没有已索引好友持有这款游戏。';
      panel.appendChild(none);
    } else {
      owners.forEach((owner) => {
        const item = document.createElement('div');
        item.className = 'ssc-grow-owner';
        item.title = '打开 ' + owner.name + ' 的抽屉';
        const avatar = /^https:\/\//.test(owner.avatar || '')
          ? '<img src="' + esc(owner.avatar) + '" alt="" loading="lazy" onerror="this.remove()">'
          : '<span style="width:22px;height:22px;border-radius:50%;background:#1e293b;flex-shrink:0"></span>';
        item.innerHTML = avatar +
          '<span class="n">' + esc(owner.name) + '</span>' +
          '<span class="h' + (owner.minutes ? '' : ' none') + '">' + (owner.minutes ? hours(owner.minutes) : '买了没玩') + '</span>';
        item.addEventListener('click', () => host.openFriend(owner.steamid, owner.name, owner.avatar || ''));
        panel.appendChild(item);
      });
    }
    wrap.appendChild(panel);
    btn.textContent = '收起';
  }

  // ==================== 游戏比对页 ====================
  const GAME_CAP = 'https://cdn.cloudflare.steamstatic.com/steam/apps/';
  const GAME_ICON_FALLBACK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="92" height="35"><rect width="92" height="35" rx="6" fill="#16202e"/><path d="M46 8l8 6v9l-8 5-8-5v-9z" fill="none" stroke="#475569" stroke-width="2" stroke-linejoin="round"/></svg>').replace(/'/g, '%27');

  function gameIconHtml(appid, cls) {
    const id = Number(appid);
    if (!id) return '';
    const url = GAME_CAP + id + '/capsule_231x87.jpg';
    return '<img class="' + (cls || 'ssc-cmp-gico') + '" src="' + url + '" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'' + GAME_ICON_FALLBACK + '\'">';
  }

  function avatarOf(steamid) {
    const roster = core.loadRoster();
    if (roster && roster.own && roster.own.avatar && steamid === host.getMySteamId()) return roster.own.avatar || '';
    const hit = ((roster && roster.friends) || []).find((friend) => friend.steamid === steamid);
    return hit ? hit.avatar || '' : '';
  }

  function noteDiv(value) {
    const node = document.createElement('div');
    node.className = 'ssc-cmp-note';
    node.textContent = value;
    return node;
  }

  function indexedPeople() {
    const roster = core.loadRoster();
    const people = [];
    const self = host.getMySteamId();
    if (self && core.peekGames(self)) {
      people.push({ steamid: self, personaname: '我', avatar: (roster && roster.own && roster.own.avatar) || '' });
    }
    ((roster && roster.friends) || []).forEach((friend) => {
      if (core.peekGames(friend.steamid)) people.push(friend);
    });
    return people;
  }

  /** 一对一的候选：已索引好友（不含本人） */
  function pairCandidates() {
    const self = host.getMySteamId();
    return indexedPeople().filter((person) => person.steamid !== self);
  }

  function fillCompareSources() {
    const people = indexedPeople();
    // 一对一：只更新触发器外观，候选在浮窗里现算
    const friends = pairCandidates();
    if (!friends.some((friend) => friend.steamid === cmpPairId)) {
      cmpPairId = friends.length ? friends[0].steamid : '';
    }
    const pair = friends.find((friend) => friend.steamid === cmpPairId);
    setPickerTrigger('#ssc-pair', pair
      ? { name: pair.personaname || pair.steamid, avatar: pair.avatar }
      : null, friends.length ? '选择好友' : '还没有已索引的好友');
    // 首次进入时预选「我 + 第一位好友」，避免多人交集首屏是空的
    if (!cmpPickInit && people.length) {
      cmpPickInit = true;
      const selfId = host.getMySteamId();
      const picked = [];
      if (people.some((person) => person.steamid === selfId)) picked.push(selfId);
      people.forEach((person) => { if (picked.length < 2 && picked.indexOf(person.steamid) === -1) picked.push(person.steamid); });
      comparePick = picked;
    }
    comparePick = comparePick.filter((id) => people.some((person) => person.steamid === id)).slice(0, 4);
    paintManyChips();
  }

  /** 多人交集：已选胶囊（点 × 移除）+ 添加按钮文案 */
  function paintManyChips() {
    const box = $('#ssc-many-chips');
    if (!box) return;
    const people = indexedPeople();
    box.textContent = '';
    comparePick.slice(0, 4).forEach((id) => {
      const person = people.find((item) => item.steamid === id);
      if (!person) return;
      const avatar = person.avatar || avatarOf(id);
      const chip = document.createElement('span');
      chip.className = 'ssc-chip';
      chip.innerHTML = (/^https:\/\//.test(avatar || '') ? '<img src="' + esc(avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<span>' + esc(person.personaname || person.steamid) + '</span>' +
        '<i data-rm="' + esc(id) + '" title="移除">×</i>';
      chip.querySelector('[data-rm]').addEventListener('click', () => {
        comparePick = comparePick.filter((item) => item !== id);
        paintManyChips();
        renderMany();
      });
      box.appendChild(chip);
    });
    const add = $('#ssc-many-add');
    if (add) {
      const name = add.querySelector('.ssc-picker-name');
      if (name) name.textContent = comparePick.length ? '继续选人（' + comparePick.length + '/4）' : '选择好友（最多 4 人）';
    }
  }

  /** 一对一的浮窗：点一下即切换好友并重算 */
  function onPairPickClick(e) {
    const btn = e.currentTarget;
    if (picker && !picker.pop.hidden && picker.trigger === btn) { closePicker(); return; }
    const friends = pairCandidates();
    if (!friends.length) { toast('还没有已索引的好友游戏库，先到好友排行页补齐索引', 'warn'); return; }
    openPicker(btn, {
      items: friends.map((friend) => ({
        id: friend.steamid,
        name: friend.personaname || friend.steamid,
        avatar: friend.avatar,
      })),
      value: cmpPairId,
      onPick: (id) => {
        cmpPairId = id;
        cmpPairSeg = 'shared';
        const friend = friends.find((item) => item.steamid === id);
        setPickerTrigger('#ssc-pair', friend
          ? { name: friend.personaname || friend.steamid, avatar: friend.avatar }
          : null, '选择好友');
        renderPair();
      },
    });
  }

  /** 多人交集的浮窗：多选、最多 4 人、点选即时重算 */
  function onManyAddClick(e) {
    const btn = e.currentTarget;
    if (picker && !picker.pop.hidden && picker.trigger === btn) { closePicker(); return; }
    const people = indexedPeople();
    if (people.length < 2) { toast('至少需要 2 位已索引的人才能比对', 'warn'); return; }
    const self = host.getMySteamId();
    openPicker(btn, {
      items: people.map((person) => ({
        id: person.steamid,
        name: person.personaname || person.steamid,
        avatar: person.avatar,
        self: person.steamid === self,
      })),
      value: comparePick.slice(),
      multi: true,
      max: 4,
      onPick: (ids) => {
        comparePick = ids.slice(0, 4);
        paintManyChips();
        renderMany();
      },
    });
  }

  // ============ 比对模式切换 ============
  let cmpMode = 'pair';
  let cmpPairSeg = 'shared';

  function showCmpMode(mode) {
    cmpMode = mode || 'pair';
    closePicker();
    rootEl.querySelectorAll('[data-cmpmode]').forEach((btn) => {
      btn.classList.toggle('ssc-on', btn.dataset.cmpmode === cmpMode);
    });
    rootEl.querySelectorAll('[data-cmpstage]').forEach((stage) => {
      stage.hidden = stage.dataset.cmpstage !== cmpMode;
    });
    renderCmpMode();
  }

  function renderCmpMode() {
    if (cmpMode === 'pair') renderPair();
    else if (cmpMode === 'many') renderMany();
    else renderGameSuggest();
  }

  /** 数字越大字号越小，避免韦恩图中间的标签溢出 */
  function vennFontSize(value) {
    const n = Math.abs(Number(value) || 0);
    if (n >= 1000) return 13;
    if (n >= 100) return 16;
    return 19;
  }

  /** 对比总览：韦恩图 + 占比 bench */
  function cmpOverviewHtml(cmp) {
    const myTotal = cmp.myTotalGames || 0;
    const taTotal = cmp.friendTotalGames || 0;
    const maxTotal = Math.max(myTotal, taTotal) || 1;
    const myShare = myTotal ? (cmp.sharedCount / myTotal * 100) : 0;
    const taShare = taTotal ? (cmp.sharedCount / taTotal * 100) : 0;
    const venn =
      '<svg class="ssc-venn" viewBox="0 0 260 150" role="img" aria-label="库存交集">' +
      '<defs>' +
      '<clipPath id="ssc-venn-clip-l"><circle cx="100" cy="72" r="60"></circle></clipPath>' +
      '<clipPath id="ssc-venn-clip-r"><circle cx="160" cy="72" r="60"></circle></clipPath>' +
      '</defs>' +
      '<circle class="ssc-venn-l" cx="100" cy="72" r="60"></circle>' +
      '<circle class="ssc-venn-r" cx="160" cy="72" r="60"></circle>' +
      '<g clip-path="url(#ssc-venn-clip-l)"><circle class="ssc-venn-shared" cx="160" cy="72" r="60" clip-path="url(#ssc-venn-clip-r)"></circle></g>' +
      '<text class="ssc-venn-n" x="70" y="70" style="font-size:' + vennFontSize(cmp.myOnlyCount) + 'px">' + cmp.myOnlyCount + '</text>' +
      '<text class="ssc-venn-lb" x="70" y="88">我独有</text>' +
      '<text class="ssc-venn-n ssc-venn-mid" x="130" y="70" style="font-size:' + vennFontSize(cmp.sharedCount) + 'px">' + cmp.sharedCount + '</text>' +
      '<text class="ssc-venn-lb" x="130" y="88">共同</text>' +
      '<text class="ssc-venn-n" x="190" y="70" style="font-size:' + vennFontSize(cmp.friendOnlyCount) + 'px">' + cmp.friendOnlyCount + '</text>' +
      '<text class="ssc-venn-lb" x="190" y="88">TA 独有</text>' +
      '</svg>';
    const bench = (key, pct, color, value) =>
      '<div class="ssc-cmp-ovrow"><span class="k">' + esc(key) + '</span>' +
      '<span class="t"><i data-w="' + Math.max(0, Math.min(100, pct)).toFixed(1) + '" style="background:' + color + '"></i></span>' +
      '<span class="v">' + value + '</span></div>';
    const side =
      '<div class="ssc-cmp-ovside">' +
      bench('共同占我库', myShare, 'linear-gradient(90deg,#3b82f6,#60a5fa)', myShare.toFixed(1) + '%') +
      bench('共同占 TA 库', taShare, 'linear-gradient(90deg,#10b981,#34d399)', taShare.toFixed(1) + '%') +
      bench('我的库规模', (myTotal / maxTotal) * 100, 'linear-gradient(90deg,#3b82f6,#60a5fa)', myTotal + ' 款') +
      bench('TA 库规模', (taTotal / maxTotal) * 100, 'linear-gradient(90deg,#f43f5e,#fb7185)', taTotal + ' 款') +
      '<div class="ssc-cmp-note">时长合计：我 ' + hours(cmp.myTotalMinutes) + ' · TA ' + hours(cmp.friendTotalMinutes) + '</div>' +
      '</div>';
    return '<div class="ssc-cmp-overview">' + venn + side + '</div>';
  }

  /** bench 行（对比用） */
  function benchHtml(key, color, minutes, max, avatar) {
    const pct = max ? Math.max(0, Math.min(100, minutes / max * 100)) : 0;
    const avatarHtml = avatar ? '<img src="' + esc(avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '';
    return '<div class="ssc-cmp-bench"><span class="k">' + avatarHtml + '<span>' + esc(key) + '</span></span>' +
      '<span class="t"><i class="' + color + '" data-w="' + pct.toFixed(1) + '"></i></span>' +
      '<span class="v' + (minutes ? '' : ' zero') + '">' + (minutes ? hours(minutes) : '没玩过') + '</span></div>';
  }

  /** 游戏行（可点进商店） */
  function cmpGameRow(appid, name, inner) {
    const row = document.createElement('a');
    row.className = 'ssc-cmp-row';
    row.href = 'https://store.steampowered.com/app/' + appid;
    row.target = '_blank';
    row.rel = 'noopener';
    row.innerHTML = gameIconHtml(appid) +
      '<div class="ssc-cmp-main"><div class="ssc-cmp-name">' + esc(name || ('App ' + appid)) + '</div>' +
      '<div class="ssc-cmp-bars">' + inner + '</div></div>';
    return row;
  }

  function renderPair() {
    const out = $('#ssc-pair-out');
    if (!out) return;
    out.textContent = '';
    const self = host.getMySteamId();
    if (!self || !core.peekGames(self)) {
      const note = noteDiv('你的游戏库还没有索引。到好友排行页点「补齐索引」，或先打开一次我的游戏库。');
      const acts = document.createElement('div');
      acts.className = 'ssc-empty-actions';
      acts.innerHTML = actBtn('去好友排行补齐索引', 'goto', { page: 'rank', primary: true, title: '打开好友排行页并补齐索引' }) +
        (safeKey() ? '' : actBtn('填写 API Key', 'key', { title: '打开设置填写 Steam Web API Key' }));
      note.appendChild(acts);
      out.appendChild(note);
      return;
    }
    if (!cmpPairId) {
      out.appendChild(noteDiv('选择一个已索引的好友 —— 点上面的下拉浮窗，可搜索、可翻页。'));
      return;
    }
    const cmp = core.comparePair(self, cmpPairId);
    if (!cmp) {
      out.appendChild(noteDiv('这个好友还没有游戏库索引。'));
      return;
    }

    // ① 对比总览（韦恩图 + 占比）
    const overview = document.createElement('div');
    overview.innerHTML = cmpOverviewHtml(cmp);
    out.appendChild(overview.firstElementChild);

    // ② 结果分段
    const segs = document.createElement('div');
    segs.className = 'ssc-cmp-segs';
    [['shared', '共同', cmp.sharedCount, 'g'], ['mine', '我独有', cmp.myOnlyCount, 'b'], ['theirs', 'TA 独有', cmp.friendOnlyCount, 'r']]
      .forEach((seg) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ssc-cmp-seg ' + seg[3] + (cmpPairSeg === seg[0] ? ' ssc-on' : '');
        btn.innerHTML = seg[1] + ' <b>' + seg[2] + '</b>';
        btn.addEventListener('click', () => { cmpPairSeg = seg[0]; renderPair(); });
        segs.appendChild(btn);
      });
    out.appendChild(segs);

    // ③ 列表
    if (cmpPairSeg === 'shared') {
      const shared = cmp.shared.slice().sort((a, b) => (b.myPlaytime + b.friendPlaytime) - (a.myPlaytime + a.myPlaytime)).slice(0, 40);
      if (!shared.length) {
        out.appendChild(noteDiv('没有共同游戏 —— 去「TA 独有」里看看 TA 的私藏吧。'));
      } else {
        const max = Math.max(1, ...shared.map((game) => Math.max(game.myPlaytime, game.friendPlaytime)));
        shared.forEach((game) => {
          out.appendChild(cmpGameRow(game.appid, game.name,
            benchHtml('我', 'c1', game.myPlaytime, max) +
            benchHtml('TA', 'c2', game.friendPlaytime, max)));
        });
      }
    } else if (cmpPairSeg === 'mine') {
      const mine = cmp.myOnly.slice().sort((a, b) => b.myPlaytime - a.myPlaytime).slice(0, 40);
      if (!mine.length) {
        out.appendChild(noteDiv('你没有任何 TA 没有的游戏 —— 库存完全被覆盖。'));
      } else {
        const max = Math.max(1, ...mine.map((game) => game.myPlaytime));
        mine.forEach((game) => {
          out.appendChild(cmpGameRow(game.appid, game.name,
            benchHtml('我', 'c1', game.myPlaytime, max) +
            benchHtml('TA', 'c2', 0, max)));
        });
      }
    } else {
      const theirs = cmp.friendOnly.slice().sort((a, b) => b.friendPlaytime - a.friendPlaytime).slice(0, 40);
      if (!theirs.length) {
        out.appendChild(noteDiv('TA 没有任何你没有的游戏。'));
      } else {
        const max = Math.max(1, ...theirs.map((game) => game.friendPlaytime));
        theirs.forEach((game) => {
          out.appendChild(cmpGameRow(game.appid, game.name,
            benchHtml('我', 'c1', 0, max) +
            benchHtml('TA', 'c2', game.friendPlaytime, max)));
        });
      }
    }
    animateBars(out);
  }

  function renderMany() {
    const out = $('#ssc-many-out');
    if (!out) return;
    out.textContent = '';
    const ids = comparePick.slice(0, 4);
    if (ids.length < 2) {
      out.appendChild(noteDiv('至少选择 2 人 —— 点上面的人物胶囊，最多 4 人。'));
      return;
    }
    const cmp = core.compareMany(ids);
    const people = cmp.people || [];
    if (cmp.missing && cmp.missing.length) {
      out.appendChild(noteDiv('有 ' + cmp.missing.length + ' 人没有索引，未计入。'));
    }

    // 共同度：占每个人库的比例
    const overview = document.createElement('div');
    overview.className = 'ssc-cmp-overview';
    const bars = people.map((person) => {
      const total = person.total || 0;
      const pct = total ? (cmp.count / total * 100) : 0;
      const avatar = avatarOf(person.steamid);
      return '<div class="ssc-cmp-ovrow"><span class="k">' +
        (avatar ? '<img src="' + esc(avatar) + '" alt="" loading="lazy" onerror="this.remove()" style="width:16px;height:16px;border-radius:50%">' : '') +
        esc(person.name || person.steamid) + '</span>' +
        '<span class="t"><i data-w="' + Math.min(100, pct).toFixed(1) + '" style="background:linear-gradient(90deg,#10b981,#34d399)"></i></span>' +
        '<span class="v">' + pct.toFixed(1) + '%</span></div>';
    }).join('');
    overview.innerHTML = '<div class="ssc-cmp-ovside"><div class="ssc-cmp-note">共同 <b style="color:#6ee7b7;font-size:15px">'
      + cmp.count + '</b> 款 · 下面是它占每个人库的比例</div>' + bars + '</div>';
    out.appendChild(overview);

    if (!cmp.count) {
      out.appendChild(noteDiv('这几位好友没有共有的游戏。'));
      return;
    }
    let max = 1;
    cmp.games.forEach((game) => {
      Object.keys(game.playtimes).forEach((key) => { max = Math.max(max, game.playtimes[key] || 0); });
    });
    cmp.games.slice(0, 30).forEach((game) => {
      const inner = people.map((person, index) =>
        benchHtml(person.name || person.steamid, 'c' + ((index % 4) + 1), game.playtimes[person.steamid] || 0, max)).join('');
      out.appendChild(cmpGameRow(game.appid, game.name, inner));
    });
    animateBars(out);
  }

  function renderGameSuggest() {
    const q = $('#ssc-game-q').value;
    const box = $('#ssc-game-suggest');
    if (!box) return;
    box.textContent = '';
    if (!q || q.trim().length < 2) {
      text('#ssc-cmp-hint', '输入游戏名或 AppID，看看好友们在这款游戏上花了多少时间');
      return;
    }
    text('#ssc-cmp-hint', '');
    core.searchGames(q, 10).forEach((game) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ssc-btn';
      btn.innerHTML = gameIconHtml(game.appid) + '<span>' + esc(game.name) + '</span><b>' + game.appid + '</b>';
      btn.addEventListener('click', () => renderGameRank(game.appid));
      box.appendChild(btn);
    });
    if (!box.children.length) {
      box.appendChild(noteDiv('没找到匹配的游戏 —— 试试 AppID。'));
    }
  }

  function renderGameRank(appid) {
    const data = core.rankGame(appid);
    const out = $('#ssc-game-out');
    if (!out) return;
    out.textContent = '';
    // 游戏头部（大图标 + 索引统计）
    const head = document.createElement('div');
    head.className = 'ssc-cmp-ghead';
    head.innerHTML = gameIconHtml(appid, 'ssc-cmp-gico-big') +
      '<div class="t"><b>' + esc(data.name || ('App ' + appid)) + '</b><span>' + data.rows.length + ' 位已索引好友持有 · 已索引 '
      + data.indexed + ' / ' + data.total + ' 位好友</span></div>';
    out.appendChild(head);
    if (!data.rows.length) {
      out.appendChild(noteDiv('已索引的好友里没有人拥有这款游戏。'));
      return;
    }
    // 条形图：谁的时长最长
    const max = data.rows[0].minutes || 1;
    const chart = document.createElement('div');
    chart.className = 'ssc-cmp-chart';
    data.rows.slice(0, 40).forEach((row) => {
      const item = document.createElement('div');
      item.className = 'ssc-cmp-chart-row' + (row.minutes ? '' : ' zero');
      item.title = '打开 ' + row.name + ' 抽屉';
      const avatar = avatarOf(row.steamid);
      item.innerHTML =
        '<span class="k">' + (/^https:\/\//.test(avatar) ? '<img src="' + esc(avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<span>' + esc(row.name) + '</span></span>' +
        '<span class="t"><i data-w="' + Math.max(0, Math.min(100, row.minutes / max * 100)).toFixed(1) + '"></i></span>' +
        '<span class="v">' + (row.minutes ? hours(row.minutes) : '没玩过') + '</span>';
      item.addEventListener('click', () => host.openFriend(row.steamid, row.name, avatar));
      chart.appendChild(item);
    });
    out.appendChild(chart);
    animateBars(out);
  }

  // ==================== 成就排行页（C3）====================
  // 采样口径是物理规律不是缺陷：SSR 成就页 0.2~2.3MB/次，只能限量采样
  // （在线/7 天活跃优先、每人 Top2 最近在玩、15 人/轮、12h 缓存），
  // 并且**必须显示覆盖率**「已索引 X / Y 位好友」，与「排游戏」视图口径一致，不假装全量。
  let achRenderTimer = null;

  function achCapable() {
    return typeof core.startAchIndexJob === 'function' && typeof core.achRankAggregate === 'function';
  }

  function syncAchButton() {
    const btn = $('#ssc-ach-start');
    if (!btn || !achCapable()) return;
    const state = core.achJobState();
    if (state.running && !state.paused) { btn.textContent = '暂停采样'; btn.classList.remove('ssc-primary'); }
    else if (state.running && state.paused) { btn.textContent = '继续采样'; btn.classList.add('ssc-primary'); }
    else { btn.textContent = '采样一轮成就'; btn.classList.add('ssc-primary'); }
  }

  async function onAchStartClick() {
    if (!achCapable()) return;
    const state = core.achJobState();
    if (state.running) {
      if (state.paused) core.resumeAchIndexJob();
      else core.pauseAchIndexJob();
      syncAchButton();
      return;
    }
    if (!core.loadRoster()) {
      text('#ssc-ach-note', '正在读取好友名单…');
      try { await core.refreshRoster(); }
      catch (e) {
        const code = e && e.code;
        text('#ssc-ach-note', code === 'NO_STEAMID' ? '拿不到自己的 SteamID —— 先在插件设置里填写。'
          : code === 'EMPTY_ROSTER' ? '好友名单页没读到内容（登录状态异常？）。'
          : '好友名单读取失败，过一会儿再试。');
        return;
      }
    }
    core.startAchIndexJob({ onProgress: onAchProgress, onItem: onAchItem });
    syncAchButton();
    text('#ssc-ach-note', safeKey()
      ? '全量模式：本人 + 好友 ≤60 人 ×（最近在玩 Top2 + 时长最高 Top3），走轻量 WebAPI（几 KB/请求），边跑边出结果。'
      : '无 key 采样模式：本人 + 每人抓最近在玩的 Top 2 款成就页（1 req/s），先出结果边跑边补。');
  }

  function onAchProgress(state) {
    if (state.phase === 'done') {
      text('#ssc-ach-note', '本轮采样完成：' + state.done + ' 人 · 跳过/失败 ' + state.failed + ' 人。结果只覆盖被采样到的好友与游戏。');
      syncAchButton();
      renderAch();
      return;
    }
    if (state.phase === 'pause') { text('#ssc-ach-note', '已暂停（' + state.done + ' / ' + state.total + '）。'); syncAchButton(); return; }
    text('#ssc-ach-note', '正在采样 ' + state.done + ' / ' + state.total + ' 人…');
  }

  function onAchItem() {
    // 渐进出结果：每人完成一次就节流重画（300ms 合并），不转圈等整轮
    if (achRenderTimer) return;
    achRenderTimer = setTimeout(() => { achRenderTimer = null; if (page === 'ach') renderAch(); }, 300);
  }

  function achBoard(title, hint, rows, rowHtml) {
    const body = rows.length
      ? rows.map(rowHtml).join('')
      : '<div class="ssc-pf-na">暂无数据 —— 点「采样一轮成就」后这里会渐进出结果。<div class="ssc-empty-actions">' + actBtn('采样一轮成就', 'ach', { primary: true, sm: true, title: '采样好友圈成就（可随时停止）' }) + '</div></div>';
    return '<div class="ssc-pf-card"><div class="ssc-pf-hd">' + I.trophy + '<b>' + title + '</b><span>' + hint + '</span></div>' +
      '<div class="ssc-ach-board-rows">' + body + '</div></div>';
  }

  function achRow(no, steamid, name, avatar, value, sub, self) {
    return '<div class="ssc-ach-row' + (self ? ' me' : '') + '" data-id="' + esc(steamid) + '" data-name="' + esc(name) + '" data-avatar="' + esc(avatar || '') + '">' +
      '<span class="ssc-ach-no">' + no + '</span>' +
      (/^https:\/\//.test(avatar || '') ? '<img src="' + esc(avatar) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
      '<span class="n">' + (self ? '<span class="ssc-ach-me">我</span>' : '') + esc(name) + '</span>' +
      (sub ? '<span class="g">' + esc(sub) + '</span>' : '') +
      '<span class="v">' + esc(value) + '</span></div>';
  }

  /**
   * 通关日期 → 人类可读文本。
   * ⚠️ 单位契约：Core 的 items[3] / lastCompletedAt 一律**秒**（见 steam-social-core.lib.js 文件头）。
   * 这里用 ×1000 构造 Date 是**正确**的（Date 吃毫秒），别改成直接 new Date(sec)。
   * 超过 1 天 → 显示「N 天前」；否则显示 YYYY-MM-DD。
   */
  function achDateText(sec) {
    const n = Number(sec);
    if (!Number.isFinite(n) || n <= 0) return '';
    const ms = n * 1000;
    const days = Math.floor((Date.now() - ms) / 86400000);
    if (days >= 1) return days + ' 天前';
    const d = new Date(ms);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return yyyy + '-' + mm + '-' + dd;
  }

  function renderAch() {
    const box = $('#ssc-ach');
    if (!box) return;
    if (!achCapable()) {
      box.innerHTML = '<div class="ssc-empty">当前 SteamSocialCore 没有成就通路能力（需要 2.5.0 及以上）。'
        + '请更新社交库后重试 —— 其余社交中心功能不受影响。</div>';
      return;
    }
    syncAchButton();
    const data = core.achRankAggregate();
    if (!Array.isArray(data.overall)) {
      box.innerHTML = '<div class="ssc-empty">当前 SteamSocialCore 版本没有好友圈总榜能力（需要 2.5.0 及以上），请更新社交库。</div>';
      return;
    }
    const cov = '<div class="ssc-ach-cov"><b>已索引 ' + data.indexed + ' / ' + data.friendTotal + ' 位好友</b>' +
      '<span class="ssc-fr-bar"><i data-w="' + Math.min(100, data.coveragePct).toFixed(1) + '"></i></span>' +
      '<span class="t">' + (data.myRank ? '我在好友圈排第 ' + data.myRank + ' / ' + data.overallTotal + ' · ' : '') + esc(data.basis) + '</span></div>';
    if (!data.indexed && !data.myRank) {
      box.innerHTML = cov + '<div class="ssc-pf-card"><div class="ssc-pf-hd">' + I.lock + '<b>还没有成就数据</b></div>' +
        '<div class="ssc-pf-na">' + (data.mode === 'webapi-full'
          ? '点「采样一轮成就」：有 API Key 时走全量模式 —— 本人 + 好友 ≤60 人 ×（最近在玩 Top2 + 时长最高 Top3），'
            + '全是几 KB 的轻量 WebAPI，schema 与全球完成率按游戏共享缓存 7 天，个人行缓存 12 小时。'
          : '未配置 API Key，只能走 SSR 重接口采样（0.2~2.3MB/次）：每人最近在玩的 Top 2 款，一轮上限 15 人，缓存 12 小时。'
            + '在插件设置里填上 Steam Web API Key 可解锁全量模式。') + '</div></div>';
      animateBars(box);
      return;
    }
    // 顶部 KPI 一览：排名/战力看自己，解锁/稀有/完美/近7天看好友圈总量（circle 由 Core 2.6.0 提供，旧库降级为 —）
    const circle = data.circle || {};
    const mine = data.mine || null;
    const kpi = (lbl, val, na) => '<div class="ssc-pf-kpi' + (na ? ' na' : '') + '"><b>' + val + '</b><span>' + lbl + '</span></div>';
    const kpis = '<div class="ssc-ach-kpis">' +
      kpi('我的排名', data.myRank ? '#' + data.myRank + ' / ' + data.overallTotal : '未上榜', !data.myRank) +
      kpi('我的战力', mine ? pfNum(mine.power) + ' 分' : '—', !mine) +
      kpi('好友圈解锁', circle.unlocked != null ? pfNum(circle.unlocked) + ' 个' : '—', circle.unlocked == null) +
      kpi('好友圈稀有', circle.rare != null ? pfNum(circle.rare) + ' 个' : '—', circle.rare == null) +
      kpi('完美通关', circle.perfect != null ? pfNum(circle.perfect) + ' 款' : '—', circle.perfect == null) +
      kpi('近 7 天解锁', circle.d7 != null ? pfNum(circle.d7) + ' 个' : '—', circle.d7 == null) +
      '</div>';
    // 综合总榜：好友圈排行榜的核心 —— 排序键 v2.7.0 改「猎手指数（归一化质量）」优先，
    // 绝对量（战力/解锁/稀有）降为次级键：原口径按战力绝对值排 → 采样款数多的人天然占优
    // （采样深度由「最近在玩 Top2」决定 = 活跃度高的好友占优），跨好友不可比。
    const overall = '<div class="ssc-pf-card ssc-ach-overall"><div class="ssc-pf-hd">' + I.trophy + '<b>好友圈成就总榜</b>' +
      '<span>' + (data.myRank ? '我排第 ' + data.myRank + ' / ' + data.overallTotal : '我未被采样')
      + ' · 按猎手指数排序（与采样款数无关）· 战力 = Σ 稀有度加权（神话50/传说20/稀有8/少见3/常见1）</span></div>' +
      '<div class="ssc-ach-rows">' + (data.overall.length
        ? data.overall.map((row, i) => achRow(i + 1, row.steamid, row.name, row.avatar, row.power + ' 分',
          '猎手 ' + row.hunter + ' · 解锁 ' + row.unlocked + ' · 稀有 ' + row.rare + ' · 完美 ' + row.perfect + ' · ' + row.games + ' 款在采', row.self)).join('')
        : '<div class="ssc-pf-na">暂无数据 —— 点「采样一轮成就」后这里会渐进出结果。<div class="ssc-empty-actions">' + actBtn('采样一轮成就', 'ach', { primary: true, sm: true, title: '采样好友圈成就（可随时停止）' }) + '</div></div>') + '</div>' +
      '</div>';
    // 完美通关副标题：给「最难那款」的全球完成率（完美 1 款 0.3% 的比完美 2 款 30% 的值钱）
    const perfectSub = (row) => {
      const hard = Number(row.perfectHardest);
      const hardTxt = (Number.isFinite(hard) && hard >= 0) ? '最难 ' + (Math.round(hard * 10) / 10) + '%' : '难度未知';
      return hardTxt + ' · 稀有 ' + row.rare + ' · ' + row.games + ' 款在采';
    };
    const boards = '<div class="ssc-ach-grid">' +
      achBoard('近 7 天解锁', '解锁数', data.recent7d, (row, i) =>
        achRow(i + 1, row.steamid, row.name, row.avatar, row.unlocked7d + ' 个', row.games + ' 款在采', row.self)) +
      achBoard('稀有成就收藏', '全球完成率 <5%', data.rareTop, (row, i) =>
        achRow(i + 1, row.steamid, row.name, row.avatar, row.rare + ' 个', row.games + ' 款在采', row.self)) +
      achBoard('完美通关', '全解锁 · 有效成就 ≥5 · 按最难那款排', data.perfectTop, (row, i) =>
        achRow(i + 1, row.steamid, row.name, row.avatar, row.perfect + ' 款', perfectSub(row), row.self)) +
      achBoard('最近在玩 · 完成率', '已解锁 / 有效成就', data.rateTop, (row, i) =>
        achRow(i + 1, row.steamid, row.name + ' · ' + row.game, row.avatar, row.rate + '%', row.unlocked + '/' + row.activeTotal, row.self)) +
      '</div>';
    // ★ 2.7.0 新增：「最近通关」——**游戏维度**的榜（不是人维度），单独成卡并注明，
    //   否则与上面四张人维度榜并排会让人误读成在比人。
    const recentPerfect = Array.isArray(data.recentPerfect) ? data.recentPerfect : [];
    const recentPerfectCard = '<div class="ssc-pf-card ssc-ach-recent-perfect"><div class="ssc-pf-hd">' + I.trophy
      + '<b>最近通关</b><span>近 30 天 · 按游戏（不是按人）</span></div>' +
      '<div class="ssc-ach-board-rows">' + (recentPerfect.length
        ? recentPerfect.map((row, i) => achRow(i + 1, row.steamid, row.name + ' · ' + row.game, row.avatar,
          achDateText(row.at),
          (Number.isFinite(Number(row.hardest)) && Number(row.hardest) >= 0)
            ? '最难 ' + (Math.round(Number(row.hardest) * 10) / 10) + '%'
            : '难度未知',
          row.self)).join('')
        : '<div class="ssc-pf-na">近 30 天还没有好友通关新成就 —— 采样一轮后这里会渐进出结果。</div>') + '</div></div>';
    // 左右分栏：左侧四张分榜（一眼可看），右侧总榜（长列表内部滚动，不再把其他榜顶出首屏）
    const layout = '<div class="ssc-ach-layout">' + boards + overall + '</div>';
    box.innerHTML = cov + kpis + layout + recentPerfectCard +
      '<div class="ssc-pf-note">总榜按猎手指数排序（与采样款数无关），战力 = 数量 × 质量 —— 两个都高才是真肝帝。' +
      '完美通关榜按「最难那款」的全球完成率排：完美 1 款 0.3% 的比完美 2 款 30% 的值钱。' +
      '私密成就按 unknown 单列，不进任何榜单（unknown ≠ 0）' +
      (data.unknownGames ? '：本轮有 ' + data.unknownGames + ' 款成就被隐私挡住' : '') +
      '。完成率分母已剔除已下架（archived）成就。</div>';
    animateBars(box);
  }

  // ==================== 本人成就墙（第 7 页）====================
  //  只讲本人，不与人比较 —— 与「好友圈排行」严格分开（同 2.7.0 把「最近通关」单独成卡的理由）。
  //  数据全部来自 Core 的纯缓存聚合（achSelfWall），打开页面不发请求。
  const WALL_TIERS = [
    { key: 'mythic', label: '神话', color: '#f43f5e' },
    { key: 'legend', label: '传说', color: '#f59e0b' },
    { key: 'rare', label: '稀有', color: '#a855f7' },
    { key: 'uncommon', label: '少见', color: '#3b82f6' },
    { key: 'common', label: '常见', color: '#64748b' },
    { key: 'unknown', label: '未知', color: '#334155' },
  ];
  const WALL_TIER_COLOR = { mythic: '#f43f5e', legend: '#f59e0b', rare: '#a855f7' };
  // 错峰入场（renderDash 里的 delay 是它自己的局部变量，这里单独一份）
  const wallDelay = (i) => Math.min(i * 60, 420);

  function wallPct(pct) {
    const v = Number(pct);
    if (!Number.isFinite(v) || v < 0) return '—';
    return (Math.round(v * 10) / 10) + '%';
  }

  function wallIconHtml(appid, icon) {
    const url = (icon && core && core.gameIconUrl)
      ? core.gameIconUrl(appid, icon)
      : 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + appid + '/header.jpg';
    return '<img class="ic" src="' + esc(url) + '" alt="" loading="lazy" onerror="this.remove()">';
  }

  function wallRingHtml(rate) {
    const p = Math.max(0, Math.min(100, Number(rate) || 0));
    const off = (100 - p).toFixed(2);
    return '<div class="ring" style="--ssc-wall-off:' + off + '">' +
      '<svg viewBox="0 0 46 46">' +
      '<circle class="bg" cx="23" cy="23" r="19"></circle>' +
      '<circle class="fg" cx="23" cy="23" r="19" pathLength="100" stroke-dasharray="' + p.toFixed(2) + ' ' + off + '" transform="rotate(-90 23 23)"></circle>' +
      '</svg><b>' + Math.round(p) + '%</b></div>';
  }

  /** 一款游戏的一行摘要（解锁数 / 稀有数 / 最稀有 / 通关日期 / 全球分位） */
  function wallAppCard(app) {
    const rate = app.rate != null ? app.rate : (app.activeTotal ? Math.round((app.unlocked / app.activeTotal) * 1000) / 10 : 0);
    const counts = app.counts || null;
    const rare = counts ? (counts.mythic + counts.legend + counts.rare) : (Number(app.rare) || 0);
    const meta = ['<span>解锁 <em>' + app.unlocked + '</em>/' + app.activeTotal + '</span>'];
    if (rare) meta.push('<span class="rare">稀有 <em>' + rare + '</em></span>');
    const rarest = app.rarest != null ? app.rarest : app.hardest;
    if (rarest != null && rarest >= 0) meta.push('<span>最稀有 <em>' + wallPct(rarest) + '</em></span>');
    // 3.11.0 全球保守分位：只在「前 50%」以内才值得说（前 74% 是噪音）；null = pct 全未知，不冒充
    if (app.globalTop != null && app.globalTop < 50) {
      meta.push('<span class="gp" title="最稀有已解锁成就的全球完成率 ' + wallPct(app.globalTop) + ' → 你至少领先 ' + wallPct(app.globalBeat) + ' 的玩家（保守下界，不是排名）">全球前 <em>' + wallPct(app.globalTop) + '</em></span>');
    }
    if (app.completedAt) meta.push('<span>' + esc(achDateText(app.completedAt)) + '通关</span>');
    return '<div class="ssc-wall-app' + (app.perfect ? ' perfect' : '') + '" data-appid="' + app.appid + '" title="点击查询这款游戏的全球成就档案">' +
      wallIconHtml(app.appid, app.icon) +
      '<div class="m"><div class="nm" data-sf-appid="' + app.appid + '">' + esc(app.game) + '</div>' +
      '<div class="mt">' + meta.join('') + '</div></div>' +
      wallRingHtml(rate) + '</div>';
  }

  function wallTierHtml(counts) {
    const c = counts || {};
    const total = WALL_TIERS.reduce((n, x) => n + (Number(c[x.key]) || 0), 0);
    if (!total) return '<div class="ssc-empty">还没有解锁任何成就。</div>';
    const bar = WALL_TIERS.map((x) => {
      const v = Number(c[x.key]) || 0;
      if (!v) return '';
      return '<i class="t-' + x.key + '" style="width:' + ((v / total) * 100).toFixed(2) + '%" title="' + x.label + ' ' + v + ' 个"></i>';
    }).join('');
    const legend = WALL_TIERS.map((x) => {
      const v = Number(c[x.key]) || 0;
      return '<span><i style="background:' + x.color + '"></i>' + x.label + ' <b>' + v + '</b></span>';
    }).join('');
    return '<div class="ssc-wall-tier">' + bar + '</div><div class="ssc-wall-lg">' + legend + '</div>';
  }

  /** 解锁日历：按「列=周、行=周一~周日」摆格子（CSS grid 精确落位） */
  /** 日历概览：近 7/30 天解锁数、最长连击、最活跃的一天（从稠密日历序列现算） */
  function wallCalendarStats(cal) {
    const cells = (cal && cal.cells) || [];
    let d7 = 0, d30 = 0, streak = 0, best = 0, bestDay = null, bestCount = 0;
    cells.forEach((c, i) => {
      const fromEnd = cells.length - 1 - i;
      if (fromEnd < 7) d7 += c.count;
      if (fromEnd < 30) d30 += c.count;
      if (c.count > 0) { streak++; if (streak > best) best = streak; } else streak = 0;
      if (c.count > bestCount) { bestCount = c.count; bestDay = c; }
    });
    return { d7, d30, best, bestDay: bestDay ? bestDay.label : '', bestCount };
  }

  function wallCalendarHtml(cal) {
    const cells = (cal && cal.cells) || [];
    if (!cells.length) return '<div class="ssc-empty">还没有解锁记录。</div>';
    const max = (cal && cal.max) || 0;
    const cols = [];
    let col = [];
    for (let i = 0; i < (cells[0] ? cells[0].weekday : 0); i++) col.push(null);
    cells.forEach((c) => {
      col.push(c);
      if (col.length === 7) { cols.push(col); col = []; }
    });
    if (col.length) cols.push(col);
    const todayKey = cells[cells.length - 1].key;
    const wd = ['一', '', '三', '', '五', '', '日'];
    let html = '<div class="ssc-wall-cal" style="--ssc-wall-weeks:' + cols.length + '">';
    wd.forEach((w, i) => { html += '<span class="wd" style="grid-row:' + (i + 1) + '">' + w + '</span>'; });
    cols.forEach((c, ci) => {
      c.forEach((cell, ri) => {
        if (!cell) return;
        const lv = heatLevel(cell.count, max);
        const tip = cell.label + ' · 解锁 ' + cell.count + ' 个';
        html += '<div class="c ' + lv + (cell.key === todayKey ? ' today' : '') + '" style="grid-column:' + (ci + 2) + ';grid-row:' + (ri + 1) + '" title="' + esc(tip) + '"></div>';
      });
    });
    return html + '</div>';
  }

  function wallBadgesHtml(badges, total) {
    if (!badges || !badges.length) return '<div class="ssc-empty">还没有稀有成就（全球完成率 &lt; 5%）。</div>';
    const html = badges.map((b) => {
      const tier = b.tier || 'rare';
      const color = WALL_TIER_COLOR[tier] || WALL_TIER_COLOR.rare;
      // 3.11.0：档案缓存里有图标/描述就挂上（补全图标描述后可用）；没有保持色点，不额外发请求
      const def = (core.achDefOf ? core.achDefOf(b.appid, b.api) : null);
      const iconUrl = (def && def.icon && core.achIconUrl) ? core.achIconUrl(b.appid, def.icon) : '';
      const tip = b.game + ' · ' + b.name + ' · 全球只有 ' + wallPct(b.pct) + ' 的玩家拿到'
        + (def && def.desc ? ' · ' + def.desc : '') + (b.at ? ' · ' + achDateText(b.at) : '');
      return '<span class="ssc-wall-badge b-' + tier + '" title="' + esc(tip) + '">' +
        (iconUrl
          ? '<img class="bi" src="' + esc(iconUrl) + '" alt="" loading="lazy" onerror="this.remove()">'
          : '<i class="d" style="background:' + color + '"></i>') +
        '<span class="n">' + esc(b.name) + '</span>' +
        '<span class="p">' + wallPct(b.pct) + '</span></span>';
    }).join('');
    const more = (Number(total) || 0) > badges.length
      ? '<span class="ssc-wall-badge"><span class="n">还有 ' + ((Number(total) || 0) - badges.length) + ' 个…</span></span>' : '';
    return '<div class="ssc-wall-badges">' + html + more + '</div>';
  }

  function wallStatsHtml(cal) {
    const s = wallCalendarStats(cal);
    const stat = (lbl, val, sub) => '<div class="ssc-wall-stat"><b>' + val + '</b><span>' + lbl + '</span>'
      + (sub ? '<em>' + esc(sub) + '</em>' : '') + '</div>';
    return '<div class="ssc-wall-stats">' +
      stat('近 7 天解锁', s.d7, '个成就') +
      stat('近 30 天解锁', s.d30, '个成就') +
      stat('最长连续解锁', s.best, s.best ? '天不断更' : '还没有记录') +
      stat('最活跃的一天', s.bestCount, s.bestDay || '—') +
      '</div>';
  }

  function wallNoteText(job, wall) {
    if (job && job.running) {
      return '采集中 ' + job.done + ' / ' + job.total + ' 款' + (job.current ? ' · 当前 ' + job.current : '') + ' —— 墙面边采边长。';
    }
    const t = (wall && wall.totals) || {};
    if (!wall || !wall.apps || !wall.apps.length) {
      return '只讲你本人，不跟人比。有 API Key 时走轻量 WebAPI（几 KB/款）；无 Key 时走 SSR 重接口（0.2~2.3MB/款、1 次/秒）。';
    }
    return '已索引 ' + wall.apps.length + ' 款游戏 · ' + pfNum(t.unlocked) + ' 个成就 · '
      + (t.unknownApps ? t.unknownApps + ' 款私密未计入' : '全部公开')
      + '。再点一次只补没采过的。';
  }

  function wallCtaHtml(job) {
    return '<div class="ssc-wall-cta ssc-anim">' +
      '<div class="t">' + (job && job.running ? '正在采集…' : '还没有你的成就数据') + '</div>' +
      '<div class="d">点「采集我的成就」开始：按你<b>玩得最久</b>的游戏顺序逐款拉取，<b>墙面边采边长</b>。<br>' +
      '有 API Key → 轻量 WebAPI，几 KB 一款，很快；无 Key → SSR 重接口，0.2~2.3MB 一款、1 次/秒，会慢一些，但一样准。</div>' +
      '<div class="ssc-empty-actions">' + actBtn('采集我的成就', 'wall', { primary: true, sm: true, title: '采集你自己所有游戏的成就' }) + '</div>' +
      '</div>';
  }

  function renderWall() {
    const box = $('#ssc-wall');
    if (!box) return;
    const note = $('#ssc-wall-note');
    if (!core || typeof core.achSelfWall !== 'function') {
      box.innerHTML = '<div class="ssc-empty">当前 SteamSocialCore 没有「本人成就墙」能力（需要 2.8.0 及以上）。请更新社交库后重试 —— 其余社交中心功能不受影响。</div>';
      return;
    }
    const wall = core.achSelfWall();
    if (!wall || !wall.ok) {
      box.innerHTML = '<div class="ssc-empty">拿不到你的 SteamID —— 先在插件设置里填好，社交中心才能识别「我」。</div>';
      return;
    }
    const job = core.achSelfJobState ? core.achSelfJobState() : null;
    const startBtn = $('#ssc-wall-start');
    const stopBtn = $('#ssc-wall-stop');
    const defsBtn = $('#ssc-wall-defs');
    if (startBtn) { startBtn.disabled = !!(job && job.running); startBtn.textContent = (job && job.running) ? '采集中…' : '采集我的成就'; }
    if (stopBtn) stopBtn.hidden = !(job && job.running);
    if (defsBtn) defsBtn.hidden = typeof core.fetchAchGameMeta !== 'function';   // 旧库降级：没有通道 B 能力就不显示
    if (!wall.apps || !wall.apps.length) {
      box.innerHTML = wallCtaHtml(job) + achMetaCardHtml();
      if (achMetaLast) renderAchMetaOut(achMetaLast.appid, achMetaLast.meta);
      if (note) note.textContent = wallNoteText(job, wall);
      return;
    }
    const t = wall.totals || {};
    const kpi = (lbl, val, unit) => '<div class="ssc-pf-kpi"><b>' + val + (unit ? '<em style="font-style:normal;font-size:11px;color:#67e8f9;margin-left:2px">' + unit + '</em>' : '') + '</b><span>' + lbl + '</span></div>';
    const hero = '<div class="ssc-wall-hero">' +
      kpi('已解锁成就', pfNum(t.unlocked), '') +
      kpi('完成率', (Math.round((Number(t.rate) || 0) * 10) / 10), '%') +
      kpi('稀有成就', pfNum(t.rareOwned), '') +
      kpi('完美通关', pfNum(t.perfect), '款') +
      kpi('战力', pfNum(t.power), '分') +
      kpi('猎手指数', pfNum(t.hunter), '') +
      '</div>';
    const tier = '<div class="ssc-card ssc-anim" style="animation-delay:' + wallDelay(1) + 'ms">' +
      '<div class="ssc-card-hd">' + I.pie + '<b>成就稀有度分布</b><span class="ssc-sub">已解锁 ' + pfNum(t.unlocked) + ' 个 · 五档 + 未知</span></div>' +
      wallTierHtml(wall.tierCounts) + '</div>';
    const cal = '<div class="ssc-card ssc-anim" style="animation-delay:' + wallDelay(2) + 'ms">' +
      '<div class="ssc-card-hd">' + I.clock + '<b>解锁日历</b><span class="ssc-sub">近 120 天 · 每格一天</span></div>' +
      '<div class="ssc-wall-calrow">' + wallCalendarHtml(wall.calendar) + wallStatsHtml(wall.calendar) + '</div></div>';
    const badges = '<div class="ssc-card ssc-anim" style="animation-delay:' + wallDelay(3) + 'ms">' +
      '<div class="ssc-card-hd">' + I.flame + '<b>稀有成就徽章</b><span class="ssc-sub">全球完成率 &lt; 5% · 共 ' + pfNum(wall.badgeTotal) + ' 个</span></div>' +
      wallBadgesHtml(wall.badges, wall.badgeTotal) + '</div>';
    const perfect = '<div class="ssc-card ssc-anim" style="animation-delay:' + wallDelay(4) + 'ms">' +
      '<div class="ssc-card-hd">' + I.trophy + '<b>完美通关墙</b><span class="ssc-sub">全解锁 · 有效成就 ≥5 · 按最难那款排</span></div>' +
      (wall.perfectWall && wall.perfectWall.length
        ? '<div class="ssc-wall-apps">' + wall.perfectWall.map((a) => wallAppCard(a)).join('') + '</div>'
        : '<div class="ssc-empty">还没有完美通关的游戏（全解锁 + 有效成就 ≥5）。</div>') + '</div>';
    const apps = '<div class="ssc-card ssc-anim" style="animation-delay:' + wallDelay(5) + 'ms">' +
      '<div class="ssc-card-hd">' + I.gamepad + '<b>游戏卡阵</b><span class="ssc-sub">' + wall.apps.length + ' 款 · 按完成率降序 · 点卡片查全球档案</span></div>' +
      '<div class="ssc-wall-apps">' + wall.apps.map((a) => wallAppCard(a)).join('') + '</div></div>';
    // 3.11.0 纯增量：全球分位横幅 + 缺口三卡 + 全球档案面板（旧 Core 没有这些字段/能力时自动缺席）
    const pctBanner = wallPercentileHtml(wall.percentile);
    const gap = wallGapHtml(wall.gap);
    box.innerHTML = hero + pctBanner + tier + cal + badges + gap + perfect + apps + achMetaCardHtml();
    if (achMetaLast) renderAchMetaOut(achMetaLast.appid, achMetaLast.meta);
    animateBars(box);
    // 中文游戏名：宿主批量预加载中文名缓存并回写 data-sf-appid（可选能力，无则保持 Core 基础名）；
    // 采集中跳过 —— 避免每采一款就触发一轮 GetItems 批量预加载，收尾那一轮再统一回写。
    if (!(job && job.running) && host && typeof host.loadGameZhNamesInContainer === 'function') {
      try { host.loadGameZhNamesInContainer(box); } catch (e) { /* 回写失败不影响基础名 */ }
    }
    if (note) note.textContent = wallNoteText(job, wall);
  }

  let wallRenderPending = false;
  function scheduleWallRender() {
    if (wallRenderPending) return;
    wallRenderPending = true;
    requestAnimationFrame(() => { wallRenderPending = false; renderWall(); });
  }

  function onWallStartClick() {
    if (!core || typeof core.startSelfAchJob !== 'function') return;
    const r = core.startSelfAchJob({
      onProgress: (st) => {
        const note = $('#ssc-wall-note');
        if (note) note.textContent = '采集中 ' + st.done + ' / ' + st.total + ' 款' + (st.current ? ' · ' + st.current : '') + ' —— 墙面边采边长。';
        scheduleWallRender();
      },
    });
    if (!r || !r.ok) {
      const note = $('#ssc-wall-note');
      if (!note) return;
      if (r && r.reason === 'no-games') note.textContent = '你的游戏库还是空的 —— 先到「深度大盘」补齐游戏库索引，再回来采集。';
      else if (r && r.reason === 'running') note.textContent = '采集已在进行中。';
      else if (r && r.reason === 'no-steamid') note.textContent = '拿不到你的 SteamID —— 先在插件设置里填好。';
      return;
    }
    renderWall();
  }

  function onWallStopClick() {
    if (!core || typeof core.pauseSelfAchJob !== 'function') return;
    core.pauseSelfAchJob();
    renderWall();
  }

  // ==================== 3.11.0 · 全球分位 / 缺口三卡 / 全球档案 / 导出 ====================
  // 口径纪律（docs/social-center-global-achievement-gap-2026-11-19.md §7）：
  //   pct 是百分比不是人数；分位是保守下界（「前 X% / 至少领先 X%」，绝不写「全球第 N 名」）；
  //   unknown ≠ 0；全球率必须带「截至」日期；archived 不进分母。
  let achMetaLast = null;      // {appid, meta} —— 档案面板最近一次结果（重绘墙面时恢复）
  let achMetaBusy = false;
  let wallDefsBusy = false;

  /** 绝对日期 YYYY-MM-DD（「截至」文案用，不能用 achDateText 的「N 天前」） */
  function wallDateAbs(ms) {
    const d = new Date(Number(ms));
    if (!Number.isFinite(d.getTime())) return '';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /** 全球分位横幅（中位口径）：把 pct 翻译成人话，而不是只打稀有度标签 */
  function wallPercentileHtml(p) {
    if (!p || !p.known || p.top == null) return '';
    const asOf = p.asOf ? '截至 ' + wallDateAbs(p.asOf) : '';
    return '<div class="ssc-card ssc-anim ssc-wall-pct" style="animation-delay:' + wallDelay(1) + 'ms">' +
      '<div class="ssc-card-hd">' + I.chart + '<b>全球分位</b><span class="ssc-sub">保守表达 · 不是排名</span></div>' +
      '<div class="ssc-wall-pct-row">' +
      '<div class="big">全球前<b>' + p.top + '%</b></div>' +
      '<div class="d">你有 <b>' + pfNum(p.known) + '</b> 个已解锁成就的全球完成率已知，整体位于这些游戏全球玩家的<b>前 ' + p.top + '%</b>（中位口径）。' +
      '<span>算法：100 − median(已解锁成就的全球完成率)；单款游戏卡用「最稀有那条」口径（更保守的下界）。' +
      'Steam 不公布玩家总数与排名，这里只说占比。' + (asOf ? ' · ' + asOf + ' · 全球率随时间漂移' : '') + '</span></div>' +
      '</div></div>';
  }

  /** 缺口行（成就维度）：图标（档案缓存里有才挂）+ 成就名 + 游戏名 + 全球率 */
  function gapAchRow(m, cls) {
    const def = (core.achDefOf ? core.achDefOf(m.appid, m.api) : null);
    const iconUrl = (def && def.icon && core.achIconUrl) ? core.achIconUrl(m.appid, def.icon) : '';
    const tip = m.game + ' · ' + m.name + ' · 全球 ' + wallPct(m.pct) + ' 的玩家拿到' + (def && def.desc ? ' · ' + def.desc : '');
    return '<div class="ssc-gap-row ' + cls + '" data-appid="' + m.appid + '" title="' + esc(tip) + '">' +
      (iconUrl ? '<img src="' + esc(iconUrl) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
      '<span class="n">' + esc(m.name) + '<small>' + esc(m.game) + '</small></span>' +
      '<span class="p">' + wallPct(m.pct) + '</span></div>';
  }

  /** 缺口分析三卡（数据来自 Core achGapAnalysis，零新增请求；口径对齐 SGLV S4） */
  function wallGapHtml(gap) {
    if (!gap || !gap.totals) return '';
    const t = gap.totals;
    const near = gap.nearPerfect || [], easy = gap.easyMissing || [], hard = gap.hardMissing || [];
    const nearRows = near.slice(0, 10).map((g) => {
      const chips = (g.missingItems || []).map((m) => {
        const cls = (m.pct >= 0 && m.pct < 1) ? 'hard' : (m.pct >= 80 ? 'free' : '');
        const pctTxt = m.pct >= 0 ? wallPct(m.pct) : '未知';
        return '<span class="gm-chip ' + cls + '" title="' + esc(m.name + ' · 全球 ' + pctTxt + ' 的玩家拿到') + '">' +
          esc(m.name) + '<i>' + pctTxt + '</i></span>';
      }).join('');
      return '<div class="ssc-gap-game" data-appid="' + g.appid + '" title="点击查询这款游戏的全球成就档案">' +
        '<div class="h"><b>' + esc(g.game) + '</b><span>差 ' + g.missing + ' 个 · ' + g.unlocked + '/' + g.activeTotal + '</span></div>' +
        '<div class="chips">' + chips + '</div></div>';
    }).join('');
    const nearMore = near.length > 10 ? '<div class="ssc-gap-more">还有 ' + (near.length - 10) + ' 款未展示（按缺口数排序）</div>' : '';
    const easyRows = easy.slice(0, 12).map((m) => gapAchRow(m, 'easy')).join('');
    const easyMore = easy.length > 12 ? '<div class="ssc-gap-more">还有 ' + (easy.length - 12) + ' 个未展示（按全球率降序）</div>' : '';
    const hardRows = hard.slice(0, 12).map((m) => gapAchRow(m, 'hard')).join('');
    const hardMore = hard.length > 12 ? '<div class="ssc-gap-more">还有 ' + (hard.length - 12) + ' 个未展示（按全球率升序）</div>' : '';
    const col = (icon, title, sub, body) => '<div class="ssc-card ssc-gap-col"><div class="ssc-card-hd">' + icon +
      '<b>' + title + '</b><span class="ssc-sub">' + sub + '</span></div>' + body + '</div>';
    return '<div class="ssc-gap-grid ssc-anim" style="animation-delay:' + wallDelay(4) + 'ms">' +
      col(I.flame, '临门一脚', '差 1~2 个就完美 · 绿 = 全球 80% 都拿了 · 红 = &lt;1% 硬骨头',
        (nearRows || '<div class="ssc-empty">没有差 1~2 个就完美的游戏。</div>') + nearMore) +
      col(I.chart, '最容易补', '全球 ≥60% 拿了而你没拿 · 性价比最高的下一个目标',
        (easyRows || '<div class="ssc-empty">没有全球 ≥60% 而你没拿的成就。</div>') + easyMore) +
      col(I.lock, '最难啃', '全球 &lt;1% 且未解锁 · 先别碰',
        (hardRows || '<div class="ssc-empty">没有 &lt;1% 的未解锁硬骨头。</div>') + hardMore) +
      '</div>' +
      '<div class="ssc-pf-note">缺口口径对齐游戏库查看器 S4：共 ' + pfNum(t.missing) + ' 个未解锁（archived 已剔除；全球率未知的不进「最容易补 / 最难啃」两榜）' +
      (t.unknownApps ? ' · ' + t.unknownApps + ' 款私密未计入' : '') + '。点任意行可查该游戏的全球成就档案。</div>';
  }

  /** 全球档案面板（任意 AppID，免 Key 通道 B；旧 Core 无能力时给说明） */
  function achMetaCardHtml() {
    if (typeof core.fetchAchGameMeta !== 'function') {
      return '<div class="ssc-card ssc-anim"><div class="ssc-card-hd">' + I.shield + '<b>全球成就档案</b></div>' +
        '<div class="ssc-empty">当前 SteamSocialCore 没有全球档案能力（需要 2.10.0 及以上）。请更新社交库后重试。</div></div>';
    }
    return '<div class="ssc-card ssc-anim" id="ssc-achmeta-card">' +
      '<div class="ssc-card-hd">' + I.shield + '<b>全球成就档案</b><span class="ssc-sub">免 Key · 定义 + 图标 + 描述 + 全球率 · 15~185KB/款 · 缓存 7 天</span></div>' +
      '<div class="ssc-achmeta-tools">' +
      '<input id="ssc-achmeta-q" type="search" placeholder="AppID（如 620），或点墙上任意游戏卡" />' +
      '<button class="ssc-btn ssc-primary" id="ssc-achmeta-go" type="button">查询</button>' +
      '<span class="ssc-note" id="ssc-achmeta-note">查任意游戏的全球成就稀有度：最难的成就、图标与中文描述。有本人进度时一并对照。</span>' +
      '</div><div id="ssc-achmeta-out"></div></div>';
  }

  function achMetaGameName(appid) {
    try {
      const self = host.getMySteamId();
      const games = core.peekGames(self);
      const hit = ((games && games.games) || []).find((g) => Number(g.appid) === Number(appid));
      if (hit && hit.name && !/^App \d+$/.test(hit.name)) return hit.name;
    } catch (e) { /* 无缓存 */ }
    return 'App ' + appid;
  }

  /** 档案结果渲染：按全球率升序（最稀有在前），未知次之，archived 垫底；有本人行则对照打勾 */
  function renderAchMetaOut(appid, meta) {
    const out = $('#ssc-achmeta-out');
    if (!out) return;
    if (!meta) { out.innerHTML = ''; return; }
    const defs = meta.defs || [];
    if (!defs.length) {
      out.innerHTML = '<div class="ssc-empty">这款游戏没有成就体系（接口返回空列表）。</div>';
      return;
    }
    const self = (() => { try { return host.getMySteamId(); } catch (e) { return ''; } })();
    const mine = (self && core.peekAch) ? core.peekAch(self, appid) : null;
    const mineMap = Object.create(null);
    if (mine && Array.isArray(mine.items)) {
      mine.items.forEach((it) => { if (Array.isArray(it) && Number(it[2]) === 1) mineMap[String(it[0])] = 1; });
    }
    const sorted = defs.slice().sort((a, b) => {
      const ka = (a.archived ? 2 : 0) + (a.pct >= 0 ? 0 : 1);
      const kb = (b.archived ? 2 : 0) + (b.pct >= 0 ? 0 : 1);
      return (ka - kb) || ((a.pct >= 0 ? a.pct : 999) - (b.pct >= 0 ? b.pct : 999));
    });
    const shown = sorted.slice(0, 150);
    const rows = shown.map((d) => {
      const tier = d.pct >= 0 && core.achTierOf ? core.achTierOf(d.pct) : null;
      const iconUrl = core.achIconUrl ? core.achIconUrl(appid, d.icon) : '';
      const pctTxt = d.pct >= 0 ? wallPct(d.pct) : '—';
      const barW = d.pct >= 0 ? Math.max(1, Math.min(100, d.pct)) : 0;
      const tags = [];
      if (mineMap[d.apiName]) tags.push('<span class="tag mine">我已解锁</span>');
      if (d.hidden) tags.push('<span class="tag">隐藏</span>');
      if (d.archived) tags.push('<span class="tag arch">已下架</span>');
      return '<div class="ssc-am-row' + (tier ? ' t-' + tier.key : '') + '">' +
        (iconUrl ? '<img src="' + esc(iconUrl) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
        '<div class="m"><b>' + esc(d.name || d.apiName) + '</b><small>' + esc(d.desc || d.apiName) + '</small></div>' +
        '<div class="tags">' + tags.join('') + '</div>' +
        '<div class="pv"><b>' + pctTxt + '</b><span class="bar"><i style="width:' + barW + '%"></i></span></div></div>';
    }).join('');
    const more = sorted.length > shown.length ? '<div class="ssc-gap-more">还有 ' + (sorted.length - shown.length) + ' 条未展示（按全球率升序取前 150）</div>' : '';
    const srcNote = meta.source === 'global_pct'
      ? '降级通道：通道 B 不可用，只有全球率（无名称/图标/描述）'
      : '免 Key 通道 B · 定义 + 图标 + 描述 + 全球率';
    out.innerHTML = '<div class="ssc-achmeta-head"><b data-sf-appid="' + appid + '">' + esc(achMetaGameName(appid)) + '</b>' +
      '<span>' + defs.length + ' 条成就 · 有效 ' + meta.activeTotal + ' · 已下架 ' + meta.archived + ' · 截至 ' + wallDateAbs(meta.ts) + ' · ' + srcNote + '</span></div>' +
      '<div class="ssc-am-list">' + rows + '</div>' + more +
      '<div class="ssc-pf-note">全球率 = 该游戏被 Steam 计入的玩家中解锁该成就的占比（一位小数，随时间漂移）；「—」= 无数据，不当 0。已下架成就不进完成率分母。</div>';
    if (host && typeof host.loadGameZhNamesInContainer === 'function') {
      try { host.loadGameZhNamesInContainer(out); } catch (e) { /* 保持基础名 */ }
    }
  }

  /** 查询入口：AppID 或商店链接；命中 7 天缓存零请求 */
  async function achMetaQuery(raw) {
    if (typeof core.fetchAchGameMeta !== 'function') return;
    const s = String(raw == null ? '' : raw).trim();
    const m = s.match(/^\d{1,10}$/) || s.match(/\/app\/(\d{1,10})/);
    const note = $('#ssc-achmeta-note');
    if (!m) { if (note) note.textContent = '请输入有效的 AppID（如 620）或商店链接。'; return; }
    const appid = Number(m[1] || m[0]);
    if (achMetaBusy) return;
    achMetaBusy = true;
    const go = $('#ssc-achmeta-go');
    if (go) go.disabled = true;
    const cached = core.achGameMeta ? core.achGameMeta(appid) : null;
    if (note) note.textContent = cached ? '命中本地缓存（截至 ' + wallDateAbs(cached.ts) + '）…' : '查询中…（15~185KB，缓存 7 天）';
    try {
      const meta = await core.fetchAchGameMeta(appid);
      if (!meta) {
        achMetaLast = null;
        const out = $('#ssc-achmeta-out');
        if (out) out.innerHTML = '<div class="ssc-empty">查询失败：通道 B 与兜底通道 A 都不可用，过一会儿再试。</div>';
        if (note) note.textContent = '查询失败。';
        return;
      }
      achMetaLast = { appid, meta };
      renderAchMetaOut(appid, meta);
      if (note) note.textContent = '截至 ' + wallDateAbs(meta.ts) + ' · ' + (meta.defs || []).length + ' 条成就 · 再查同款命中缓存零请求。';
    } finally {
      achMetaBusy = false;
      if (go) go.disabled = false;
    }
  }

  /** 墙面点击 delegation：查询按钮 / 游戏卡 / 缺口行 → 全球档案 */
  function onWallBoxClick(e) {
    if (e.target.closest('#ssc-achmeta-go')) {
      const inp = $('#ssc-achmeta-q');
      achMetaQuery(inp ? inp.value : '');
      return;
    }
    const row = e.target.closest('[data-appid]');
    if (!row) return;
    const appid = Number(row.getAttribute('data-appid'));
    if (!appid) return;
    const inp = $('#ssc-achmeta-q');
    if (inp) inp.value = String(appid);
    achMetaQuery(appid);
    const card = $('#ssc-achmeta-card');
    if (card) card.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
  }

  /** 补全图标描述（用户动作）：为墙上游戏逐款拉档案（免 Key，缓存命中零请求） */
  async function onWallDefsClick() {
    if (wallDefsBusy || typeof core.fetchAchGameMeta !== 'function') return;
    const wall = core.achSelfWall();
    if (!wall || !wall.ok || !wall.apps || !wall.apps.length) { toast('先采集你的成就，再补全图标描述', 'info'); return; }
    wallDefsBusy = true;
    const btn = $('#ssc-wall-defs');
    if (btn) { btn.disabled = true; btn.textContent = '补全中…'; }
    const note = $('#ssc-wall-note');
    let done = 0, failed = 0;
    for (const app of wall.apps) {
      done++;
      if (note) note.textContent = '补全成就档案 ' + done + ' / ' + wall.apps.length + ' · ' + app.game + '（缓存命中零请求）';
      try {
        const meta = await core.fetchAchGameMeta(app.appid);
        if (!meta) failed++;
      } catch (e) { failed++; }
    }
    wallDefsBusy = false;
    if (btn) { btn.disabled = false; btn.textContent = '补全图标描述'; }
    toast(failed ? '档案补全完成，失败 ' + failed + ' 款（通道 B 与兜底都不可用）' : '成就档案补全完成：图标 / 描述 / 全球率已就位', 'success');
    renderWall();
  }

  /** 导出取数：本人成就行 + 游戏名 + 档案描述（全部来自缓存，零请求） */
  function wallExportData() {
    const wall = core.achSelfWall();
    if (!wall || !wall.ok) return null;
    const rows = core.achRowsOf(wall.self);
    if (!rows.length) return null;
    const metaApps = (wall.apps || []).map((a) => ({ appid: a.appid, name: a.game }));
    const defMaps = {};
    if (core.achGameMeta) {
      rows.forEach((r) => {
        const meta = core.achGameMeta(r.appid);
        if (!meta) return;
        const map = {};
        (meta.defs || []).forEach((d) => { map[d.apiName] = d; });
        defMaps[r.appid] = map;
      });
    }
    return { wall, rows, metaApps, defMaps };
  }

  function downloadText(filename, content, mime) {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return true;
    } catch (e) {
      toast('导出失败：浏览器不支持文件下载', 'warn');
      return false;
    }
  }

  function exportStamp() {
    const d = new Date();
    return String(d.getFullYear()) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  }

  function onWallExportCsv() {
    if (!core.pure || typeof core.pure.buildAchExportCsv !== 'function') { toast('当前社交库没有导出能力（需要 2.10.0 及以上）', 'warn'); return; }
    const d = wallExportData();
    if (!d) { toast('没有可导出的成就数据 —— 先点「采集我的成就」', 'info'); return; }
    const csv = core.pure.buildAchExportCsv(d.rows, d.metaApps, d.defMaps);
    if (downloadText('steam-achievements-' + exportStamp() + '.csv', csv, 'text/csv;charset=utf-8')) {
      toast('CSV 已导出（带 BOM，中文 Excel 直接打开）', 'success');
    }
  }

  function onWallExportHtml() {
    if (!core.pure || typeof core.pure.buildAchExportHtml !== 'function') { toast('当前社交库没有导出能力（需要 2.10.0 及以上）', 'warn'); return; }
    const d = wallExportData();
    if (!d) { toast('没有可导出的成就数据 —— 先点「采集我的成就」', 'info'); return; }
    const html = core.pure.buildAchExportHtml(d.rows, d.metaApps, d.defMaps, { now: Date.now(), name: d.wall.name });
    if (downloadText('steam-achievements-' + exportStamp() + '.html', html, 'text/html;charset=utf-8')) {
      toast('自包含 HTML 已导出（单文件，无外链）', 'success');
    }
  }

  function onAchClick(e) {
    const row = e.target.closest('.ssc-ach-row');
    if (!row) return;
    host.openFriend(row.dataset.id, row.dataset.name, row.dataset.avatar || '');
  }

  // ==================== 玩家画像页 ====================
  // 数据全部来自 Core 的纯缓存聚合（profileAggregate / profileHeat / profileDustRank），
  // 打开页面不发任何请求；价格与评测是**用户动作**触发的后台补全任务。
  const PF_TIER_COLORS = ['#29384c', '#35485f', '#3f5a76', '#4a6d8d', '#fbbf24', '#f97316', '#ef4444'];
  const PF_DIM_COLORS = {
    hoarding: '#fb7185', depth: '#22d3ee', activity: '#34d399', breadth: '#a78bfa', spend: '#fbbf24', ach: '#f472b6',
  };
  const PF_TIER_RANGE = ['0', '<1h', '1~5h', '5~20h', '20~100h', '100~500h', '500h+'];
  let pfSubject = '';
  let pfTimer = null;

  function pfMoney(value) {
    if (value == null) return '—';
    const num = Number(value) || 0;
    return '¥' + num.toLocaleString('zh-CN', { minimumFractionDigits: num % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }

  function pfNum(value, digits) {
    if (value == null) return '—';
    const num = Number(value) || 0;
    return num.toLocaleString('zh-CN', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits == null ? 0 : digits });
  }

  function pfIcon(icon, appid) {
    if (!icon) return '';
    return '<img class="ssc-pf-dico" src="' + esc(core.gameIconUrl ? core.gameIconUrl(appid, icon) : icon)
      + '" alt="" loading="lazy" onerror="this.remove()">';
  }

  /** 画像对象选择器：触发器只显示当前对象，候选在浮窗里（可搜索、分页、未索引会打标） */
  function fillPfSubjects() {
    const subjects = core.profileSubjects();
    if (!pfSubject || !subjects.some((subject) => subject.steamid === pfSubject)) {
      const self = subjects.find((subject) => subject.self);
      pfSubject = self ? self.steamid : (subjects[0] ? subjects[0].steamid : '');
    }
    const person = subjects.find((subject) => subject.steamid === pfSubject);
    setPickerTrigger('#ssc-pf-subject', person
      ? { name: (person.self ? '【我】' : '') + (person.name || person.steamid), avatar: person.avatar }
      : null, '选择画像对象');
  }

  /** 画像对象浮窗：点一下即换人重算 */
  function onPfSubjectClick(e) {
    const btn = e.currentTarget;
    if (picker && !picker.pop.hidden && picker.trigger === btn) { closePicker(); return; }
    if (typeof core.profileSubjects !== 'function') { toast('当前社交库没有画像能力，请先更新库', 'warn'); return; }
    const subjects = core.profileSubjects();
    if (!subjects.length) { toast('还没有可画像的对象，先补齐索引或在设置里填 SteamID', 'warn'); return; }
    openPicker(btn, {
      items: subjects.map((subject) => ({
        id: subject.steamid,
        name: subject.name || subject.steamid,
        avatar: subject.avatar,
        self: subject.self,
        indexed: subject.indexed,
      })),
      value: pfSubject,
      onPick: (id) => { pfSubject = id; renderProfile(false); },
    });
  }

  function pfBusyNote() {
    const price = core.priceJobState();
    const review = core.reviewJobState();
    if (price.running) return '补价格中 ' + price.done + '/' + price.total + ' …';
    if (review.running) return '补评测中 ' + review.done + '/' + review.total + ' …';
    return '';
  }

  /** 页面渲染入口 */
  function renderProfile(live) {
    if (!rootEl || !opened) return;
    const box = $('#ssc-pf');
    if (!box) return;
    // 能力降级：宿主与库的版本发布有时间差，Core 没画像能力时给出说明页而不是崩掉
    if (typeof core.profileAggregate !== 'function' || typeof core.profileSubjects !== 'function') {
      box.innerHTML = '<div class="ssc-empty">当前 SteamSocialCore 没有画像能力（需要 2.0.0 及以上）。'
        + '请更新社交库后重试 —— 其余社交中心功能不受影响。</div>';
      text('#ssc-pf-note', '');
      return;
    }
    fillPfSubjects();
    if (!pfSubject) {
      box.innerHTML = '<div class="ssc-empty"><div>还没有可画像的对象。先在好友排行页「补齐索引」，或在设置里填 SteamID。</div>' +
        '<div class="ssc-empty-actions">' + (safeKey()
          ? actBtn('去好友排行补齐索引', 'goto', { page: 'rank', primary: true, title: '打开好友排行页并补齐索引' })
          : actBtn('填写 API Key', 'key', { primary: true, title: '打开设置填写 Steam Web API Key' })) + '</div></div>';
      text('#ssc-pf-note', '');
      return;
    }
    const data = core.profileAggregate(pfSubject);
    if (!data.ok) {
      box.innerHTML = '<div class="ssc-empty"><div>' + esc(data.reason || '没有这个人的游戏库缓存') + '</div>' +
        '<div class="ssc-empty-actions">' + (safeKey()
          ? actBtn('去好友排行补齐索引', 'goto', { page: 'rank', primary: true, title: '打开好友排行页并补齐索引' })
          : actBtn('填写 API Key', 'key', { primary: true, title: '打开设置填写 Steam Web API Key' })) + '</div></div>';
      text('#ssc-pf-note', '');
      return;
    }
    const heat = core.profileHeat(pfSubject);
    const dust = core.profileDustRank(pfSubject);
    const prevScroll = live ? box.scrollTop : 0;
    box.innerHTML = pfHtml(data, heat, dust);
    animateBars(box);
    const note = pfBusyNote();
    text('#ssc-pf-note', note || ('价格覆盖 ' + data.coverage.price.pct + '% · 评测覆盖 ' + data.coverage.review.pct + '%'));
    if (live && prevScroll) box.scrollTop = prevScroll;
  }

  function pfHtml(data, heat, dust) {
    return '<div class="ssc-pf-wrap">' +
      '<div class="ssc-pf-hero">' + pfTitleHtml(data) + pfBigHtml(data) + '</div>' +
      '<div class="ssc-pf-card">' + pfKpiHtml(data) + '</div>' +
      '<div class="ssc-pf-grid">' +
        '<div class="ssc-pf-col">' + pfRadarCard(data) + pfLadderCard(data) + pfHeatCard(heat) + pfCountdownCard(data) + '</div>' +
        '<div class="ssc-pf-col">' + pfDustCard(dust, data) + pfNeglectedCard(data) + pfCphCard(data) + '</div>' +
      '</div></div>';
  }

  /** 称号卡：稀有度徽章 + 称号 + 语录 */
  function pfTitleHtml(data) {
    const persona = data.persona;
    const rare = persona.rarity
      ? '<span class="ssc-pf-rare ' + esc(persona.rarity) + '">' + esc(persona.rarity) + '</span>'
      : '<span class="ssc-pf-rare N">—</span>';
    const tags = [];
    if (persona.scaleTag) tags.push(persona.scaleTag);
    if (persona.walletTag) tags.push(persona.walletTag);
    if (persona.achTag && persona.achTag !== '无数据') tags.push(persona.achTag);
    if (persona.traits && persona.traits.length) {
      persona.traits.forEach((trait) => { if (tags.indexOf(trait) === -1) tags.push(trait); });
    }
    const tagHtml = tags.length
      ? '<div class="ssc-pf-pills" style="margin-top:10px">' + tags.map((tag) => '<span class="ssc-pf-pill">' + esc(tag) + '</span>').join('') + '</div>'
      : '';
    return '<div class="ssc-pf-titlecard ssc-anim">' +
      '<div class="ssc-pf-rank"><i>' + esc(persona.emoji || '❔') + '</i>' +
        '<div class="t"><b>' + esc(persona.title) + '</b><span>' + esc(persona.subtitle) + '</span></div>' + rare +
      '</div>' + tagHtml +
      (persona.quote ? '<div class="ssc-pf-quote">' + esc(persona.quote) + '</div>' : '') +
      '<div class="ssc-pf-note" style="margin-top:12px">' + esc(persona.scoreBasis) + '<br>' + esc(persona.rarityBasis) + '</div>' +
      '</div>';
  }

  /** 大数字：未开封率 + 吃灰价值 + 概览胶囊 */
  function pfBigHtml(data) {
    const ladder = data.ladder;
    const stock = data.stock;
    const baseline = data.baseline;
    const recentKinds = baseline.has2weeks;
    const pills = [];
    pills.push('<span class="ssc-pf-pill"><b>' + pfNum(baseline.games) + '</b> / ' + pfNum(baseline.ownedEntries) + ' 款</span>');
    pills.push('<span class="ssc-pf-pill"><b>' + pfNum(Math.round(baseline.hours)) + '</b> 小时</span>');
    pills.push('<span class="ssc-pf-pill">近两周在玩 <b>' + pfNum(recentKinds) + '</b> 款</span>');
    // 「全服吃灰」是全平台量级指标，本地算不出来 —— 标 external，不编数
    pills.push('<span class="ssc-pf-pill na">全服吃灰 不可算 · 需外部全平台未游玩比例</span>');
    const dustValue = data.cph.silentStockValueCny;
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-big"><b>' + pfNum(ladder.neverPlayedPct) + '<i>%</i></b>' +
        '<div class="d"><span>的游戏买来就没打开过</span><em>未开封 ' + pfNum(ladder.neverPlayed) + ' 款 · 吃灰价值 ' + pfMoney(dustValue) + '</em></div></div>' +
      '<div class="ssc-pf-pills">' + pills.join('') + '</div>' +
      '<div class="ssc-pf-note">' + esc(ladder.basis) + '</div>' +
      '</div>';
  }

  /** 库存概览 KPI 组 */
  function pfKpiHtml(data) {
    const b = data.baseline;
    const stock = data.stock;
    const ladder = data.ladder;
    const recentHours = b.minutes2weeks / 60;
    const cards = [
      ['游戏数', pfNum(b.games) + ' 款', false],
      ['玩过', pfNum(b.played) + ' 款', false],
      ['总时长', pfNum(b.hours, 1) + ' h', false],
      ['近两周', recentHours > 0 ? pfNum(recentHours, 1) + ' h' : '0 h', false],
      ['未开封率', pfNum(ladder.neverPlayedPct) + ' %', false],
      ['库存原价', pfMoney(stock.stockValueCny), false],
      ['每小时价值', stock.valuePerHourCny == null ? '—' : pfMoney(stock.valuePerHourCny) + ' /h', stock.valuePerHourCny == null],
      ['价格覆盖', pfNum(data.coverage.price.pct) + ' %', data.coverage.price.pct < 50],
    ];
    return '<div class="ssc-pf-hd">' + I.chart + '<b>总体库存概览</b><span>价格 proxy · 非历史实付价</span></div>' +
      '<div class="ssc-pf-kpis">' + cards.map((card) =>
        '<div class="ssc-pf-kpi' + (card[2] ? ' na' : '') + '"><b>' + card[1] + '</b><span>' + card[0] + '</span></div>').join('') + '</div>' +
      '<div class="ssc-pf-note">' + esc(stock.valuePerHourBasis) + ' · ' + esc(stock.stockValueBasis) + '</div>';
  }

  /** 六维雷达（维度数由 persona.dimensions 决定，缺维自动剔除并重新归一化） */
  function pfRadarCard(data) {
    const dims = data.persona.dimensions;
    const cx = 120;
    const cy = 120;
    const radius = 76;
    const n = dims.length;
    const angleOf = (i) => (-90 + i * (360 / n)) * Math.PI / 180;
    const pointAt = (i, ratio) => [
      cx + Math.cos(angleOf(i)) * radius * ratio,
      cy + Math.sin(angleOf(i)) * radius * ratio,
    ];
    const rings = [0.25, 0.5, 0.75, 1].map((ratio) => {
      const points = dims.map((_, i) => pointAt(i, ratio).map((v) => v.toFixed(1)).join(',')).join(' ');
      return '<polygon class="ssc-pf-rd-ring" points="' + points + '"></polygon>';
    }).join('');
    const axes = dims.map((_, i) => {
      const p = pointAt(i, 1);
      return '<line class="ssc-pf-rd-axis" x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '"></line>';
    }).join('');
    const scored = dims.map((dim, i) => ({ dim, i })).filter((row) => row.dim.score != null);
    const points = scored.map((row) => pointAt(row.i, Math.max(0, row.dim.score) / 100));
    let shape = '';
    if (points.length === n) {
      shape = '<polygon class="ssc-pf-rd-data" points="' + points.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ') + '"></polygon>';
    } else if (points.length > 1) {
      shape = '<polyline class="ssc-pf-rd-data" fill="none" points="' + points.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ') + '"></polyline>';
    }
    const dots = points.map((p) => '<circle class="ssc-pf-rd-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3"></circle>').join('');
    const labels = dims.map((dim, i) => {
      const p = pointAt(i, 1.24);
      const anchor = Math.abs(Math.cos(angleOf(i))) < 0.2 ? 'middle' : (Math.cos(angleOf(i)) > 0 ? 'start' : 'end');
      const value = dim.score == null ? '—' : dim.score;
      const cls = dim.score == null ? 'ssc-pf-rd-na' : 'ssc-pf-rd-val';
      return '<text class="ssc-pf-rd-lbl" x="' + p[0].toFixed(1) + '" y="' + (p[1] - 4).toFixed(1) + '" text-anchor="' + anchor + '">' + esc(dim.dimension) + '</text>'
        + '<text class="' + cls + '" x="' + p[0].toFixed(1) + '" y="' + (p[1] + 10).toFixed(1) + '" text-anchor="' + anchor + '">' + value + '</text>';
    }).join('');
    const rows = dims.map((dim) => {
      const pct = dim.score == null ? 0 : dim.score;
      return '<div class="ssc-pf-dim' + (dim.score == null ? ' na' : '') + '">' +
        '<span class="k">' + esc(dim.dimension) + '</span>' +
        '<span class="b"><i data-w="' + pct.toFixed(1) + '" style="background:' + (PF_DIM_COLORS[dim.key] || '#22d3ee') + '"></i></span>' +
        '<span class="v">' + (dim.score == null ? '—' : dim.score) + '</span>' +
        '<span class="tag">' + esc(dim.personaTag || '') + '</span></div>';
    }).join('');
    const missing = data.persona.missingDimensions;
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-hd">' + I.chart + '<b>' + dims.length + '维人格</b><span>' + (missing.length ? '缺 ' + esc(missing.join('、')) + '（已剔除并重新归一化）' : dims.length + '维齐全') + '</span></div>' +
      '<div class="ssc-pf-radar"><svg viewBox="0 0 240 240">' + rings + axes + shape + dots + labels + '</svg>' +
      '<div class="ssc-pf-dims">' + rows + '</div></div>' +
      '<div class="ssc-pf-note">' + esc(data.persona.rarityBasis) + '</div></div>';
  }

  /** 时长阶梯 */
  function pfLadderCard(data) {
    const ladder = data.ladder;
    const max = ladder.tiers.reduce((peak, tier) => Math.max(peak, tier.count), 0) || 1;
    const rows = ladder.tiers.map((tier, i) => {
      const pct = (tier.count / max) * 100;
      return '<div class="ssc-pf-lrow">' +
        '<span class="k">' + esc(tier.emoji) + ' ' + esc(tier.label) + '</span>' +
        '<span class="r">' + esc(PF_TIER_RANGE[i]) + '</span>' +
        '<span class="b"><i data-w="' + pct.toFixed(1) + '" style="background:' + PF_TIER_COLORS[i] + '"></i></span>' +
        '<span class="v">' + pfNum(tier.pct, 1) + '%</span>' +
        '<span class="c">' + pfNum(tier.count) + ' 款</span></div>';
    }).join('');
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-hd">' + I.clock + '<b>时长阶梯</b><span>7 档 · 单位分钟 · 左闭右开</span></div>' +
      '<div class="ssc-pf-ladder">' + rows + '</div>' +
      '<div class="ssc-pf-note">打开过 <b>' + pfNum(ladder.openedEver) + '</b> 款（' + pfNum(ladder.openedEverPct, 1) + '%），未开封 <b>' + pfNum(ladder.neverPlayed) + '</b> 款。</div>' +
      '</div>';
  }

  /** 热力分析：阶梯热力格 + 近 14 天活跃 */
  function pfHeatCard(heat) {
    if (!heat || !heat.cells.length) {
      return '<div class="ssc-pf-card ssc-anim"><div class="ssc-pf-hd">' + I.activity + '<b>热力分析</b></div>' +
        '<div class="ssc-pf-na">还没有游戏库缓存，补齐索引后这里会出现每款游戏的热力格。</div></div>';
    }
    const cells = heat.cells.map((cell) =>
      '<span class="ssc-pf-cell t' + cell.tier + '" title="' + esc(cell.name) + ' · ' + esc(heat.tierMeta[cell.tier].hint)
        + (cell.minutes ? ' · ' + hours(cell.minutes) : '') + '"></span>').join('');
    const legend = heat.tierMeta.map((tier, i) =>
      '<span><i style="background:' + PF_TIER_COLORS[i] + '"></i>' + esc(tier.label) + '</span>').join('');
    const max = heat.max || 0;
    const act = heat.series.map((value, i) => {
      if (value == null) return '<span class="ssc-pf-actc" title="' + esc(heat.days[i].label) + ' · 无快照"></span>';
      const ratio = max > 0 ? value / max : 0;
      const alpha = 0.2 + ratio * 0.8;
      return '<span class="ssc-pf-actc" title="' + esc(heat.days[i].label) + ' · ' + hours(value) + '" style="background:rgba(34,211,238,' + alpha.toFixed(2) + ')"></span>';
    }).join('');
    const actDays = heat.days.map((day, i) => '<span>' + (i % 2 ? '' : day.label) + '</span>').join('');
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-hd">' + I.activity + '<b>热力分析</b><span>每格一款游戏 · 共 ' + pfNum(heat.total) + ' 格</span></div>' +
      '<div class="ssc-pf-heatgrid">' + cells + '</div>' +
      '<div class="ssc-pf-heatlegend">' + legend + '</div>' +
      '<div class="ssc-pf-hd" style="margin:16px 0 8px">' + I.clock + '<b>近 14 天活跃</b><span>按天累积快照，相邻差值即当日时长</span></div>' +
      '<div class="ssc-pf-actd">' + actDays + '</div>' +
      '<div class="ssc-pf-act">' + act + '</div>' +
      '<div class="ssc-pf-note">热力图按天累积：每天索引/刷新后记一次快照，没有快照的那天留空。</div>' +
      '</div>';
  }

  /** 吃灰排行榜 */
  function pfDustCard(dust, data) {
    if (!dust || !dust.items.length) {
      return '<div class="ssc-pf-card ssc-anim"><div class="ssc-pf-hd">' + I.flame + '<b>个人吃灰排行榜</b></div>' +
        '<div class="ssc-pf-na">还没有价格数据。点上方「补齐价格」后，这里按原价排出最心疼的 N 款。</div></div>';
    }
    const rows = dust.items.map((item, i) => {
      const review = item.review;
      const meta = [];
      meta.push('买了没玩');
      meta.push('<b>' + pfMoney(item.originalPriceCny) + '</b>');
      if (review) meta.push('<span class="rv">好评 ' + review.r + '%</span>');
      return '<div class="ssc-pf-drow" data-appid="' + item.appid + '">' +
        '<span class="ssc-pf-dno">' + (i + 1) + '</span>' +
        pfIcon(item.icon, item.appid) +
        '<span class="ssc-pf-dname">' + esc(item.name) + '</span>' +
        '<span class="ssc-pf-dmeta">' + meta.join(' · ') + '</span></div>';
    }).join('');
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-hd">' + I.flame + '<b>个人吃灰排行榜</b><span>' + pfNum(dust.count) + ' 款未开封 · 合计 ' + pfMoney(dust.totalValueCny) + '</span></div>' +
      '<div class="ssc-pf-dust">' + rows + '</div>' +
      '<div class="ssc-pf-note">按「当前挂牌原价」降序 —— 价格是 proxy（实时挂牌价），不是历史实付价。点击任一行打开商店页。</div>' +
      '</div>';
  }

  /** 被冷落的神作 */
  function pfNeglectedCard(data) {
    const neglected = data.neglected;
    if (!neglected.count) {
      return '<div class="ssc-pf-card ssc-anim"><div class="ssc-pf-hd">' + I.trophy + '<b>被冷落的神作</b><span>好评率 ≥ 90% 且评测 ≥ 1000</span></div>' +
        '<div class="ssc-pf-na">当前评测覆盖 ' + pfNum(neglected.ratingCoveragePct, 1) + '%，还没有命中的未开封神作。点上方「补齐评测」扩大覆盖。</div></div>';
    }
    const rows = neglected.items.slice(0, 10).map((item) => {
      return '<div class="ssc-pf-nrow" data-appid="' + item.appid + '">' +
        '<div class="t"><b>' + esc(item.name) + '</b><span>' + pfNum(item.reviewCount) + ' 条评测 · 原价 ' + pfMoney(item.originalPriceCny) + '</span></div>' +
        '<span class="ssc-pf-rate">' + item.rating + '%</span></div>';
    }).join('');
    const more = neglected.count > 10 ? '<div class="ssc-pf-note">还有 ' + pfNum(neglected.count - 10) + ' 款未展示（按好评率降序取前 10）</div>' : '';
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-hd">' + I.trophy + '<b>被冷落的神作</b><span>命中 ' + pfNum(neglected.count) + ' 款</span></div>' +
      '<div class="ssc-pf-neg">' + rows + '</div>' + more +
      '<div class="ssc-pf-note">' + esc(neglected.ratingCoverageNote) + '</div>' +
      '</div>';
  }

  /** 最亏 / 最值 */
  function pfCphCard(data) {
    const cph = data.cph;
    const mini = (title, rows, empty) => '<div class="ssc-pf-mini"><div class="h">' + title + '</div>' +
      (rows.length ? rows.map((row) => '<div class="ssc-pf-mini r"><span class="n">' + esc(row.name) + '</span><span class="v">' + pfMoney(row.costPerHourCny) + '/h</span></div>').join('')
        : '<div class="ssc-pf-mini r"><span class="n" style="color:#64748b">' + empty + '</span></div>') + '</div>';
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-hd">' + I.pie + '<b>最亏 / 最值</b><span>每小时成本 · 当前挂牌价 proxy</span></div>' +
      '<div class="ssc-pf-two">' +
        mini('最亏（¥/小时最高）', cph.worst.slice(0, 5), '没有可算的已玩 priced 游戏') +
        mini('最值（¥/小时最低）', cph.best.slice(0, 5), '没有可算的已玩 priced 游戏') +
      '</div>' +
      '<div class="ssc-pf-note">' + esc(cph.basis) + ' · 已玩且有价格 ' + pfNum(cph.pricedPlayedGames) + ' 款；沉默库存 ' + pfNum(cph.silentStockCount) + ' 款 / ' + pfMoney(cph.silentStockValueCny) + '</div>' +
      '</div>';
  }

  /** 清灰倒计时 */
  function pfCountdownCard(data) {
    const cd = data.countdown;
    let head;
    let body;
    if (cd.status === 'done') {
      head = '<div class="ssc-pf-eta"><div class="n">0<i>天</i></div><div class="t">' + esc(cd.reason) + '</div></div>';
      body = '';
    } else if (cd.status === 'unavailable') {
      head = '<div class="ssc-pf-eta"><div class="n" style="color:#64748b">—</div><div class="t">' + esc(cd.reason || '不可算') + '</div></div>';
      body = '<div class="ssc-pf-warn" style="margin-top:10px">倒计时不可算 —— 缺近期活跃数据时宁可留空，也不编一个速度。</div>';
    } else {
      head = '<div class="ssc-pf-eta"><div class="n">' + pfNum(cd.etaDays) + '<i>天</i></div><div class="t">' +
        '把 <b>' + pfNum(cd.remainingGames) + '</b> 款未开封游戏全部打通，需要约 <b>' + pfNum(cd.remainingHours, 1) + ' 小时</b>。<br>' +
        '当前速度 <b>' + pfNum(cd.dailyMinutes, 1) + ' 分钟/天</b>（来源 ' + esc(cd.method) + '，置信 ' + esc(cd.confidence) + '），预计 <b>' + esc(cd.etaDate || '—') + '</b> 清完。</div></div>';
      body = cd.reason ? '<div class="ssc-pf-warn" style="margin-top:10px">' + esc(cd.reason) + '</div>' : '';
    }
    return '<div class="ssc-pf-card ssc-anim">' +
      '<div class="ssc-pf-hd">' + I.shield + '<b>清灰倒计时</b><span>三级降级 exact → estimated → unavailable</span></div>' +
      head + body +
      '<div class="ssc-pf-note">' + esc(cd.demandBasis || '') + ' · 时间基准是游戏库快照时刻（' + esc(new Date(cd.asOf).toLocaleString('zh-CN')) + '），不是墙上时钟。</div>' +
      '</div>';
  }

  /** 交互：点击吃灰榜 / 神作行 → 打开商店页 */
  function onPfClick(event) {
    const row = event.target.closest('[data-appid]');
    if (!row) return;
    const appid = row.getAttribute('data-appid');
    if (!appid) return;
    window.open('https://store.steampowered.com/app/' + appid, '_blank', 'noopener');
  }

  /** 补价格（用户动作） */
  function onPfPrice() {
    if (!pfSubject) return;
    if (!core.peekGames(pfSubject)) {
      toast('这个人还没有游戏库缓存 —— 先在好友排行页补齐索引', 'info');
      return;
    }
    const state = core.startPriceJob(pfSubject, (state, phase) => {
      text('#ssc-pf-note', pfBusyNote());
      if (phase === 'done') {
        toast(state.failed ? ('价格补齐完成，失败 ' + state.failed + ' 条') : '价格补齐完成', 'success');
        renderProfile(false);
        return;
      }
      if (pfTimer) clearTimeout(pfTimer);
      pfTimer = setTimeout(() => renderProfile(true), 800);
    });
    text('#ssc-pf-note', pfBusyNote());
    if (!state.total) toast('价格缓存都是新鲜的，无需补齐', 'info');
  }

  /** 补评测（只补吃灰榜头部，控制请求量） */
  function onPfReview() {
    if (!pfSubject) return;
    if (!core.peekGames(pfSubject)) {
      toast('这个人还没有游戏库缓存 —— 先在好友排行页补齐索引', 'info');
      return;
    }
    const dust = core.profileDustRank(pfSubject, 60);
    const appids = dust.items.map((item) => item.appid);
    if (!appids.length) {
      toast('没有未开封游戏可评 —— 先补齐价格', 'info');
      return;
    }
    core.startReviewJob(appids, (state, phase) => {
      text('#ssc-pf-note', pfBusyNote());
      if (phase === 'done') {
        toast(state.failed ? ('评测补齐完成，失败 ' + state.failed + ' 条') : '评测补齐完成', 'success');
        renderProfile(false);
        return;
      }
      if (pfTimer) clearTimeout(pfTimer);
      pfTimer = setTimeout(() => renderProfile(true), 800);
    });
    text('#ssc-pf-note', pfBusyNote());
  }

  root.SteamSocialCenter = {
    version: VERSION,
    apiVersion: API_VERSION,
    init,
    open,
    close,
    isOpen,
  };
})(typeof window !== 'undefined' ? window : globalThis);
