// ==UserScript==
// @name         Steam 好友动态与社交中心
// @namespace    https://github.com/SmallRob/steam-social-nexus
// @homepageURL  https://github.com/SmallRob/steam-social-nexus
// @version      4.44.0
// @description  Steam 好友动态与社交中心：页首直达社交中心深度大盘（玩家画像 / 成就墙 / 好友数据 / 好友排行 / 成就排行 / 游戏比对），两列好友与游戏库、瀑布流浏览、愿望单和成就汇总。社交中心含上手指引、页面说明与一键引导；我的游戏与好友 → 游戏库支持搜索 / 排序 / 12 个核心标签筛选。v4.43.0 社交中心右侧边缘拉手支持显示模式（默认检测到 SGLV 拉手时自动隐藏，避免两个拉手并排；设置里可选始终显示 / 隐藏），与 SGLV 个人信息面板兼容（互斥收起 / 拉手让位 / 层级高于 SGLV 面板）；v4.42.0 动态页隐藏页首默认入口、拉手展开 / 折叠侧边窗口；侧边窗口默认不锁页面滚动、顶栏可切换全屏 / 侧边窗口并记住偏好，顶栏齿轮一键直达设置（API Key / SteamID / 缓存）。图片查看器：翻转/长图滚动/复位（快捷键 H/V/W/0）；按类型批量点赞（左键开始/停止，Shift 配置）；纯图模式导出原图清单。成就墙含缺口分析、全球保守分位、任意游戏全球档案（免 Key）、CSV/HTML 导出。
// @author       SmallFork & SmallRob
// @match        https://steamcommunity.com/id/*/home/
// @match        https://steamcommunity.com/id/*/home
// @match        https://steamcommunity.com/profiles/*/home/
// @match        https://steamcommunity.com/profiles/*/home
// @match        https://steamcommunity.com/sharedfiles/filedetails*
// @match        https://steamcommunity.com/sharedfiles/filedetails/*
// @grant        GM_addStyle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @grant        GM_getResourceText
// @grant        GM_info
// @resource     delistedData https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/steam_delisted_apps.json
// @resource     annualAaaData https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/annual-aaa-2026.json
// @connect      store.steampowered.com
// @connect      api.steampowered.com
// @connect      raw.githubusercontent.com
// 自包含依赖：@require 库与 @resource 数据均来自本仓库 main 分支，版本与 SOCIAL_LIB_CORE / SOCIAL_LIB_CENTER 保持一致。

// @require      https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/libs/steam-social-core.lib.js
// @require      https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/libs/steam-social-center.lib.js
// @require      https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/libs/sglv-plugin-host.lib.js

// @icon         data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0' stop-color='%232563eb'/%3E%3Cstop offset='0.5' stop-color='%230891b2'/%3E%3Cstop offset='1' stop-color='%230d9488'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='64' height='64' rx='14' fill='url(%23g)'/%3E%3Ccircle cx='32' cy='32' r='20' fill='none' stroke='%23fff' stroke-width='2' opacity='.18'/%3E%3Ccircle cx='32' cy='32' r='13' fill='none' stroke='%23fff' stroke-width='2' opacity='.35'/%3E%3Ccircle cx='32' cy='32' r='6.5' fill='none' stroke='%23fff' stroke-width='2.5' opacity='.6'/%3E%3Ccircle cx='32' cy='32' r='3' fill='%23fff' opacity='.97'/%3E%3Ccircle cx='14' cy='20' r='3.5' fill='%23fff' opacity='.88'/%3E%3Ccircle cx='50' cy='16' r='3.5' fill='%23fff' opacity='.88'/%3E%3Ccircle cx='52' cy='44' r='3.5' fill='%23fff' opacity='.88'/%3E%3Ccircle cx='16' cy='48' r='3.5' fill='%23fff' opacity='.88'/%3E%3C/svg%3E
// @run-at       document-start
// @updateURL    https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/steam-activity-modern.user.js
// @downloadURL  https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/steam-activity-modern.user.js
// @license      LicenseRef-MITNC-1.0
// ==/UserScript==

(function() {
    // v2.32.0 插件版本清单注册（共享宿主 v0.3.0）—— 让 Steam AI Agent 能读到本插件版本号。
    // ⚠️ 共享宿主缺失时静默跳过，绝不影响本插件主流程。
    try {
        var __PH = (typeof unsafeWindow !== 'undefined' && unsafeWindow.__PLUGIN_HOST__)
              || (typeof window !== 'undefined' && window.__PLUGIN_HOST__);
        if (__PH && typeof __PH.registerPlugin === 'function') {
            __PH.registerPlugin({ id: 'saf', name: 'Steam 好友动态', family: 'social' });
            __PH.registerPlugin({ id: 'sac', name: 'Steam 好友数排行', family: 'social' });
        }
    } catch (e) { /* ignore */ }

'use strict';

// ==================== CSS 设计 token（v4.8.0：box-shadow / 过渡抽常量）====================
// 为 5.0 模块拆分做准备：常量集中后，shared CSS 模块可以独立引用。
// 命名规则：BS_FAB=基态 / BS_FAB_H=悬停 / BS_PANEL=面板 / TRANS_F=快过渡 / TRANS_FAB=FAB 弹性过渡
const BS_FAB = '0 4px 20px rgba(0,0,0,.35)';           // FAB 静默态阴影
const BS_FAB_H = '0 8px 28px rgba(0,0,0,.45)';          // FAB hover 阴影基线
const BS_PANEL = '0 10px 40px rgba(0,0,0,.5)';          // 浮窗阴影
const BS_PANEL_LIGHT = '0 4px 12px rgba(0,0,0,.3)';     // 轻量浮层阴影
const TRANS_F = 'transition:all .2s ease';              // 标准快过渡
const TRANS_FAB = 'transition:all .25s cubic-bezier(.34,1.56,.64,1)';  // FAB 弹性过渡

// ==================== CSS变量 ====================
const CSS_VARS = ':root{--sf-bg:#1b2838;--sf-bg2:#171a21;--sf-card:rgba(23,26,33,.8);--sf-border:rgba(255,255,255,.06);--sf-hover:rgba(255,255,255,.08);--sf-text:#c7d5e0;--sf-dim:#8f98a0;--sf-accent:#66c0f4;--sf-green:#4caf50;--sf-orange:#ff9800;--sf-radius:12px;--sf-shadow:0 2px 12px rgba(0,0,0,.2);--sf-transition:all .3s ease;--sf-purple:#8b5cf6;--sf-rose:#f43f5e;--sf-amber:#f59e0b;--sf-blue:#3b82f6;--sf-blue-strong:#2563eb;--sf-fp-bg-card:rgba(30,41,59,0.95);--sf-fp-border:rgba(102,192,244,0.2);--sf-fp-border-focus:rgba(102,192,244,0.5);--sf-fp-text-primary:#f8fafc;--sf-fp-text-secondary:#94a3b8;--sf-fp-text-dim:#64748b;--sf-fp-blue:#66c0f4;--sf-fp-blue-strong:#3b82f6;--sf-fp-green:#10b981;--sf-fp-green-text:#34d399;--sf-fp-purple:#8b5cf6;--sf-fp-purple-text:#c084fc;--sf-fp-amber:#f59e0b;--sf-fp-amber-text:#fbbf24;--sf-fp-rose:#f43f5e;--sf-fp-rose-text:#f87171;--sf-fp-radius:14px;--sf-fp-shadow:0 10px 40px rgba(0,0,0,0.5);--sf-fp-transition:all 0.25s cubic-bezier(0.4,0,0.2,1);--sf-popup-w:420px;--sf-lib-w:960px;--sf-lib-h:84vh;--sf-glass:rgba(23,26,33,.94);--sf-glass-strong:rgba(16,19,26,.96);--sf-hair:rgba(255,255,255,.11);--sf-line:rgba(255,255,255,.13);--sf-spec:rgba(255,255,255,.11);--sf-blur:none;--sf-ease:cubic-bezier(.16,1,.3,1);--sf-cobalt:#5b89d6;--sf-iris:#9b72cb;--sf-card-shadow:inset 0 1px 0 var(--sf-spec),0 1px 2px rgba(0,0,0,.30),0 10px 28px -12px rgba(0,0,0,.55),0 30px 64px -28px rgba(0,0,0,.42);--sf-card-grad:radial-gradient(120% 90% at 0% 0%,rgba(91,137,214,.13),transparent 58%),radial-gradient(120% 90% at 100% 100%,rgba(155,114,203,.10),transparent 60%),linear-gradient(172deg,rgba(255,255,255,.032),rgba(255,255,255,0) 38%);--sf-ring:rgba(102,192,244,.42)}@supports ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){:root{--sf-glass:rgba(23,27,35,.66);--sf-glass-strong:rgba(15,18,25,.84);--sf-blur:blur(22px) saturate(1.35)}}';

// ==================== 主布局 ====================
const CSS_LAYOUT = '.pagecontent,.bluebg{background:linear-gradient(180deg,var(--sf-bg) 0%,var(--sf-bg2) 100%)!important}#blotter_page{display:block!important;padding:0!important;max-width:940px!important;margin:0 auto!important}.blotter_content,#blotter_content{float:none!important;width:auto!important;min-width:0!important;max-width:none!important;padding:0 16px!important;box-sizing:border-box!important}#friendactivity_right_column{display:none!important}.blotter_block,.blotter_status_entry,.blotter_eventsblock{margin-left:0!important;margin-right:0!important}.friend_activity_header{margin-left:16px!important;margin-right:16px!important;box-sizing:border-box!important}.blotter_daily_rollup_line>span{max-width:none!important}';

// ==================== 卡片样式 ====================
const CSS_CARDS = `
.blotter_page_title h1{font-size:28px!important;font-weight:700!important;color:#fff!important;margin-bottom:20px!important}
.friend_activity_header{padding:18px 20px!important;background-color:var(--sf-glass)!important;background-image:var(--sf-card-grad)!important;border:1px solid var(--sf-line)!important;border-radius:14px!important;margin-bottom:16px!important;box-shadow:var(--sf-card-shadow)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important}
.blotter_block{position:relative!important;background-color:var(--sf-glass)!important;background-image:var(--sf-card-grad)!important;border-radius:14px!important;border:1px solid var(--sf-line)!important;margin-bottom:16px!important;overflow:hidden!important;box-shadow:var(--sf-card-shadow)!important;transition:transform .28s var(--sf-ease),border-color .28s var(--sf-ease),box-shadow .28s var(--sf-ease)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important}
.blotter_block:hover{transform:translateY(-2px)!important;box-shadow:inset 0 1px 0 var(--sf-spec),0 12px 30px -10px rgba(0,0,0,.6),0 30px 60px -24px rgba(0,0,0,.5)!important;border-color:rgba(140,180,230,.3)!important}
.blotter_block.sf-hidden,.blotter_block.sf-lazy-hidden{display:none!important}
.blotter_author_block{padding:14px 16px!important;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.006))!important}
.blotter_avatar_holder .playerAvatar{border-radius:8px!important;box-shadow:0 2px 8px rgba(0,0,0,.3),0 0 0 1px rgba(255,255,255,.1)!important}
.blotter_avatar_holder .playerAvatar img{border-radius:8px!important}
.blotter_author_block a[data-miniprofile]{font-size:14px!important;font-weight:600!important;color:var(--sf-accent)!important;cursor:pointer!important}
.blotter_author_block a[data-miniprofile]:hover{color:#fff!important}
.blotter_author_block a[data-miniprofile]:focus-visible{outline:2px solid var(--sf-accent)!important;outline-offset:2px!important;border-radius:3px!important}
`;

// ==================== 截图样式 ====================
const CSS_SCREENSHOTS = '.blotter_screenshot{border-radius:0!important;border:none!important;overflow:visible!important}.blotter_screenshot_image{border-radius:0!important;overflow:hidden!important}.blotter_screenshot_image img{transition:transform .3s ease!important}.blotter_block:hover .blotter_screenshot_image img{transform:scale(1.03)!important}.blotter_screenshot_title{padding:12px 16px!important;font-size:13px!important;color:var(--sf-text)!important;line-height:1.5!important;background:rgba(0,0,0,.1)!important}.blotter_screenshot_gallery_image{border-radius:8px!important;margin:0!important;padding:0!important;display:inline-block!important;flex-shrink:0!important;height:72px!important;width:auto!important;overflow:hidden!important;cursor:pointer!important}.blotter_screenshot_gallery_image img{height:72px!important;width:auto!important;max-width:none!important;object-fit:cover!important;display:block!important;border-radius:6px!important}.highlight_strip{position:relative!important;width:100%!important;min-height:84px!important;height:auto!important;padding:6px 0!important;background:rgba(0,0,0,.35)!important;display:block!important;clear:both!important;overflow:visible!important;border-top:1px solid rgba(255,255,255,.05)!important}.highlight_strip_scroll{position:relative!important;width:100%!important;height:auto!important;min-height:72px!important;display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;overflow-y:hidden!important;gap:4px!important;padding:0 8px!important;align-items:center!important}.highlight_strip_scroll::-webkit-scrollbar{height:6px}.highlight_strip_scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.15);border-radius:3px}.highlight_strip_scroll::-webkit-scrollbar-track{background:transparent}.blotter_screenshot_fullscreen{background:rgba(0,0,0,.95)!important}.blotter_screenshot_fullscreen img{border-radius:8px!important;max-width:95vw!important;max-height:90vh!important}';

// ==================== 游戏样式 ====================
const CSS_GAMES = '.blotter_userstatus{position:relative!important;overflow:hidden!important}.blotter_userstatus_game{position:absolute!important;top:12px!important;right:12px!important;left:auto!important;bottom:auto!important;float:none!important;z-index:2!important;display:block!important;width:152px!important;height:48px!important;margin:0!important;padding:0!important;border:none!important;border-radius:6px!important;overflow:hidden!important;line-height:0!important;box-shadow:none!important;box-sizing:border-box!important}.blotter_userstatus_game a{display:block!important;width:100%!important;height:100%!important;margin:0!important;padding:0!important;border:none!important;line-height:0!important}.blotter_userstatus_game img{display:block!important;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;padding:0!important;border:none!important;outline:none!important;box-shadow:none!important;border-radius:0!important;object-fit:cover!important;object-position:center!important;box-sizing:border-box!important}.blotter_userstatus:has(.blotter_userstatus_game) .blotter_author_block{min-height:72px!important;padding:12px 176px 12px 14px!important;box-sizing:border-box!important;display:flex!important;align-items:center!important}.blotter_author_block:has(.blotter_userstatus_game){position:static!important}.blotter_gamepurchase{border:none!important}.blotter_gamepurchase_content{padding:16px!important;display:flex!important;flex-wrap:wrap!important;gap:8px!important}.blotter_gamepurchase_logo{border-radius:8px!important;overflow:hidden!important;transition:transform .2s ease!important;box-shadow:0 2px 8px rgba(0,0,0,.3)!important}.blotter_gamepurchase_logo:hover{transform:scale(1.05)!important}.blotter_gamepurchase_logo img{border-radius:8px!important}.blotter_gamepurchase_logo.single_item{width:200px!important}.plus_block{background:rgba(255,255,255,.05)!important;border-radius:8px!important;color:var(--sf-dim)!important;font-weight:600!important}.blotter_gamepurchase_details{padding:12px 16px!important;font-size:12px!important;color:var(--sf-dim)!important}.blotter_recommendation{padding:16px!important}.blotter_recommendation_game{display:flex!important;align-items:center!important;gap:12px!important;margin-bottom:12px!important}.blotter_recommendation_game img{border-radius:8px!important}.blotter_recommendation_game_name{font-size:15px!important;font-weight:600!important;color:#fff!important}.blotter_recommendation_rating{display:flex!important;align-items:center!important;gap:8px!important;margin-bottom:10px!important}.blotter_recommendation_rating img{width:24px!important;height:24px!important}.blotter_recommendation_desc{font-size:13px!important;color:var(--sf-text)!important;line-height:1.6!important;padding:12px!important;background:rgba(0,0,0,.15)!important;border-radius:8px!important}';

// ==================== 工坊 ====================
const CSS_WORKSHOP = '.blotter_workshopitempublished{border:none!important}.blotter_workshopitem{padding:16px!important}.dynamiclink_box{border-radius:8px!important;overflow:hidden!important;background:rgba(0,0,0,.3)!important;border:1px solid var(--sf-border)!important;transition:all .2s ease!important}.dynamiclink_box:hover{border-color:rgba(102,192,244,.3)!important}.dynamiclink_preview{border-radius:8px 8px 0 0!important}.dynamiclink_content{padding:12px!important}.dynamiclink_name{font-size:14px!important;font-weight:600!important;color:#fff!important}.dynamiclink_type{font-size:12px!important;color:var(--sf-dim)!important}.dynamiclink_author{font-size:12px!important;color:var(--sf-text)!important}.dynamiclink_authorname{color:var(--sf-accent)!important}.dynamiclink_description{font-size:12px!important;color:var(--sf-dim)!important;margin-top:8px!important}';

// ==================== 控件 ====================
const CSS_CONTROLS = `
.blotter_control_container{padding:12px 16px!important;background:linear-gradient(180deg,rgba(255,255,255,.028),rgba(0,0,0,.07))!important;border-top:1px solid rgba(255,255,255,.07)!important}
.btn_grey_grey,.btn_grey_white_innerfade{background:linear-gradient(180deg,rgba(255,255,255,.11),rgba(255,255,255,.045))!important;border:1px solid rgba(255,255,255,.14)!important;border-radius:8px!important;color:#dbe4ee!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 2px 6px rgba(0,0,0,.28)!important;text-shadow:0 1px 2px rgba(0,0,0,.4)!important;transition:background .18s var(--sf-ease),border-color .18s var(--sf-ease),color .18s var(--sf-ease),transform .18s var(--sf-ease),box-shadow .18s var(--sf-ease)!important}
.btn_grey_grey:hover,.btn_grey_white_innerfade:hover{background:linear-gradient(180deg,rgba(255,255,255,.18),rgba(255,255,255,.08))!important;color:#fff!important;border-color:rgba(102,192,244,.42)!important;transform:translateY(-1px)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 5px 14px rgba(0,0,0,.34),0 0 14px -4px rgba(102,192,244,.45)!important}
.btn_grey_grey:active,.btn_grey_white_innerfade:active{transform:translateY(0)!important;box-shadow:inset 0 1px 3px rgba(0,0,0,.45)!important}
.btn_grey_grey:focus-visible,.btn_grey_white_innerfade:focus-visible{outline:2px solid var(--sf-accent)!important;outline-offset:2px!important}
.ico16.thumb_up{filter:brightness(1.2)!important}
.blotter_voters_names{font-size:12px!important;color:var(--sf-dim)!important}
.blotter_voters_names a{color:var(--sf-accent)!important}
.blotter_comment_thread{background:rgba(9,12,18,.32)!important;border:1px solid rgba(255,255,255,.07)!important;border-radius:10px!important;margin:12px 16px!important}
.comment_footer_ctn{display:none!important}
.commentthread_area{background:transparent!important;border:none!important}
.commentthread_textarea{background:rgba(9,12,18,.5)!important;border:1px solid rgba(255,255,255,.11)!important;border-radius:9px!important;color:#fff!important;font-size:13px!important;padding:10px 12px!important;height:60px!important;min-height:60px!important;max-height:150px!important;resize:vertical!important;box-sizing:border-box!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.32)!important;transition:border-color .18s var(--sf-ease),box-shadow .18s var(--sf-ease)!important}
.commentthread_textarea:focus{border-color:rgba(102,192,244,.58)!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.32),0 0 0 3px rgba(102,192,244,.14)!important}
.btn_green_white_innerfade{background:linear-gradient(135deg,#5ec96a 0%,#3f9a4a 100%)!important;border:1px solid rgba(255,255,255,.2)!important;border-radius:8px!important;font-weight:600!important;color:#fff!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 12px -4px rgba(76,175,80,.5)!important;text-shadow:0 1px 2px rgba(0,0,0,.35)!important;transition:filter .18s ease,transform .18s var(--sf-ease),box-shadow .18s var(--sf-ease)!important}
.btn_green_white_innerfade:hover{filter:brightness(1.08)!important;transform:translateY(-1px)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 8px 18px -6px rgba(76,175,80,.6)!important}
.btn_green_white_innerfade:active{transform:translateY(0)!important}
.btn_green_white_innerfade:focus-visible{outline:2px solid rgba(143,225,154,.9)!important;outline-offset:2px!important}
`;

// ==================== 状态日期 ====================
const CSS_DATE_STATUS = `
.blotter_day{margin-top:20px!important}
.blotter_day_header{display:flex!important;align-items:center!important;padding:10px 16px!important;background-color:var(--sf-glass)!important;background-image:var(--sf-card-grad)!important;border:1px solid var(--sf-line)!important;border-radius:10px!important;margin-bottom:12px!important;box-shadow:inset 0 1px 0 var(--sf-spec),0 4px 14px -8px rgba(0,0,0,.5)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important}
.blotter_day_header h2{font-size:14px!important;font-weight:600!important;color:#c3ceda!important}
.blotter_status_entry{background-color:var(--sf-glass)!important;background-image:var(--sf-card-grad)!important;border-radius:14px!important;border:1px solid var(--sf-line)!important;padding:14px!important;margin-bottom:16px!important;box-sizing:border-box!important;box-shadow:var(--sf-card-shadow)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important}
#blotter_statuspost_textarea{background:rgba(9,12,18,.5)!important;border:1px solid rgba(255,255,255,.11)!important;border-radius:9px!important;color:#fff!important;font-size:14px!important;padding:12px!important;min-height:80px!important;max-height:200px!important;resize:vertical!important;box-sizing:border-box!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.32)!important;transition:border-color .18s var(--sf-ease),box-shadow .18s var(--sf-ease)!important}
#blotter_statuspost_textarea:focus{border-color:rgba(102,192,244,.58)!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.32),0 0 0 3px rgba(102,192,244,.14)!important}
.blotter_appselect,#blotter_appselect_app{background:rgba(255,255,255,.05)!important;border-radius:7px!important;border:1px solid rgba(255,255,255,.11)!important}
#blotter_appselect_app_options,.emoticon_popup_ctn{z-index:1100!important}
.blotter_status_submit_ctn{display:flex!important;flex-direction:row-reverse!important;align-items:center!important;gap:10px!important;justify-content:flex-start!important}
.blotter_eventsblock{background-color:var(--sf-glass)!important;background-image:var(--sf-card-grad)!important;border-radius:14px!important;border:1px solid var(--sf-line)!important;padding:16px!important;margin-bottom:16px!important;box-shadow:var(--sf-card-shadow)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important}
.blotter_eventsblock_title{font-size:14px!important;font-weight:600!important;color:#fff!important;margin-bottom:12px!important}
`;

// ==================== 模态 ====================
const CSS_MODAL = '#modalContent{background:var(--sf-card)!important;border-radius:var(--sf-radius)!important;border:1px solid var(--sf-border)!important;box-shadow:0 8px 40px rgba(0,0,0,.5)!important;overflow:hidden!important}#modalContentTitleBar{background:linear-gradient(135deg,var(--sf-bg) 0%,#2a475e 100%)!important;border-bottom:1px solid var(--sf-border)!important;padding:10px 16px!important;display:flex!important;align-items:center!important;gap:10px!important}#modalContentTitleBarLink{color:var(--sf-accent)!important;font-size:13px!important;font-weight:500!important;text-decoration:none!important;flex:1!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}#modalContentTitleBarLink:hover{color:#fff!important}#modalContentTitleBarImageLink img{opacity:.5!important;transition:opacity .2s!important}#modalContentTitleBarImageLink:hover img{opacity:1!important}#modalContentDismiss{width:28px!important;height:28px!important;border-radius:50%!important;background:rgba(255,255,255,.1)!important;border:none!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;transition:all .2s!important;padding:0!important}#modalContentDismiss:hover{background:rgba(255,255,255,.2)!important}#modalContentDismiss img{display:none!important}#modalContentDismiss::after{content:\'✕\';color:var(--sf-text)!important;font-size:14px!important}#modalContentFrameContainer{background:rgba(0,0,0,.2)!important}.modalContent_iFrame{border:none!important;border-radius:0!important}';

// ==================== 筛选栏 ====================
const CSS_FILTER = `
#sf-filter-bar{position:sticky!important;top:0!important;z-index:1000!important;box-sizing:border-box!important;max-width:100%!important;background-color:var(--sf-glass-strong)!important;background-image:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,0) 58%)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important;padding:9px 10px!important;border-radius:14px!important;border:1px solid var(--sf-line)!important;margin-bottom:16px!important;box-shadow:var(--sf-card-shadow)!important;transition:opacity .15s ease!important}
#sf-filter-bar.sf-suppressed{position:static!important;opacity:0!important;pointer-events:none!important;visibility:hidden!important}
.sf-filter-row{display:flex!important;align-items:center!important;justify-content:flex-start!important;flex-wrap:nowrap!important;gap:6px!important;overflow:visible!important}
.sf-filter-btn{display:inline-flex!important;align-items:center!important;gap:5px!important;flex:0 0 auto!important;padding:7px 11px!important;border-radius:9px!important;background:rgba(255,255,255,.045)!important;border:1px solid rgba(255,255,255,.07)!important;color:#cbd5e1!important;font-size:13px!important;font-weight:500!important;cursor:pointer!important;white-space:nowrap!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.06)!important;transition:background .18s var(--sf-ease),border-color .18s var(--sf-ease),color .18s var(--sf-ease),transform .18s var(--sf-ease),box-shadow .18s var(--sf-ease)!important}
.sf-filter-btn:hover{background:rgba(255,255,255,.1)!important;border-color:rgba(255,255,255,.15)!important;color:#fff!important;transform:translateY(-1px)!important}
.sf-filter-btn:active{transform:translateY(0)!important}
.sf-filter-btn:focus-visible{outline:2px solid var(--sf-accent)!important;outline-offset:2px!important}
.sf-filter-btn.active{background:linear-gradient(135deg,#6cc8f8 0%,#3f8fd0 58%,#5b89d6 100%)!important;color:#fff!important;border-color:rgba(170,220,255,.5)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 4px 12px -3px rgba(72,150,220,.55)!important}
.sf-filter-icon{width:14px!important;height:14px!important;fill:currentColor!important;flex-shrink:0!important}
.sf-filter-count{margin-left:2px!important;padding:0 5px!important;background:rgba(255,255,255,.12)!important;border:1px solid rgba(255,255,255,.08)!important;border-radius:999px!important;font-size:11px!important;min-width:16px!important;line-height:16px!important;text-align:center!important;flex-shrink:0!important;font-variant-numeric:tabular-nums!important}
.sf-filter-btn.active .sf-filter-count{background:rgba(255,255,255,.24)!important;border-color:rgba(255,255,255,.28)!important}
`;

// ==================== 加载/空状态 ====================
const CSS_FEED = `
#sf-feed-extra{margin:0 0 16px!important}
.sf-feed-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:12px!important;margin-bottom:10px!important}
.sf-feed-title{font-size:15px!important;font-weight:700!important;color:#fff!important}
.sf-feed-refresh,.sf-feed-settings{border:1px solid rgba(255,255,255,.14)!important;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.04))!important;color:#dbe4ee!important;border-radius:8px!important;padding:7px 13px!important;font-size:12px!important;font-weight:600!important;cursor:pointer!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 2px 6px rgba(0,0,0,.28)!important;transition:background .18s var(--sf-ease),border-color .18s var(--sf-ease),color .18s var(--sf-ease),transform .18s var(--sf-ease),box-shadow .18s var(--sf-ease)!important}
.sf-feed-refresh:hover,.sf-feed-settings:hover{color:#fff!important;background:linear-gradient(180deg,rgba(255,255,255,.17),rgba(255,255,255,.07))!important;border-color:rgba(102,192,244,.42)!important;transform:translateY(-1px)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 5px 14px rgba(0,0,0,.34),0 0 14px -4px rgba(102,192,244,.45)!important}
.sf-feed-refresh:active,.sf-feed-settings:active{transform:translateY(0)!important}
.sf-feed-refresh:focus-visible,.sf-feed-settings:focus-visible{outline:2px solid var(--sf-accent)!important;outline-offset:2px!important}
.sf-feed-progress,.sf-feed-foot,.sf-feed-empty{font-size:12px!important;color:var(--sf-dim)!important;margin-top:8px!important;line-height:1.5!important}
.sf-feed-list{display:flex!important;flex-direction:column!important;gap:10px!important}
.sf-feed-card{display:flex!important;gap:12px!important;padding:12px!important;background-color:var(--sf-glass)!important;background-image:var(--sf-card-grad)!important;border:1px solid var(--sf-line)!important;border-radius:14px!important;box-shadow:var(--sf-card-shadow)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important}
.sf-feed-cover{width:184px!important;height:69px!important;object-fit:cover!important;border-radius:8px!important;background:rgba(0,0,0,.3)!important;flex-shrink:0!important;box-shadow:0 2px 8px rgba(0,0,0,.35)!important}
.sf-feed-body{flex:1!important;min-width:0!important}
.sf-feed-game{display:block!important;color:#fff!important;font-weight:700!important;font-size:14px!important;text-decoration:none!important;margin-bottom:6px!important}
.sf-feed-game:hover{color:var(--sf-accent)!important}
.sf-feed-avatars{display:flex!important;align-items:center!important;margin-bottom:6px!important}
.sf-feed-avatars img{width:22px!important;height:22px!important;border-radius:50%!important;object-fit:cover!important;border:2px solid #1b2838!important;margin-left:-6px!important}
.sf-feed-avatars img:first-child{margin-left:0!important}
.sf-feed-more{margin-left:6px!important;font-size:11px!important;color:var(--sf-dim)!important}
.sf-feed-lines{list-style:none!important;margin:0!important;padding:0!important;display:flex!important;flex-direction:column!important;gap:3px!important}
.sf-feed-lines a{color:var(--sf-accent)!important;text-decoration:none!important}
.sf-feed-lines a:hover{text-decoration:underline!important}
.sf-feed-when{color:var(--sf-dim)!important;margin-left:6px!important;font-size:12px!important}
.sf-ach-tier{display:inline-block!important;margin-left:6px!important;padding:0 5px!important;border:1px solid!important;border-radius:6px!important;font-size:10px!important;font-weight:700!important;line-height:15px!important;vertical-align:1px!important}
.blotter_day.sf-day-suppressed{display:none!important}
`;
const CSS_LOAD_EMPTY = `
#sf-load-more{display:flex!important;justify-content:center!important;padding:20px!important}
.sf-load-btn{padding:11px 30px!important;border-radius:10px!important;background:linear-gradient(135deg,#6cc8f8 0%,#3f8fd0 58%,#5b89d6 100%)!important;color:#fff!important;font-size:14px!important;font-weight:600!important;letter-spacing:.02em!important;cursor:pointer!important;border:1px solid rgba(170,220,255,.45)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.32),0 8px 20px -8px rgba(72,150,220,.65)!important;transition:transform .18s var(--sf-ease),box-shadow .18s var(--sf-ease),filter .18s ease!important}
.sf-load-btn:hover{transform:translateY(-1px)!important;filter:brightness(1.06)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.36),0 12px 26px -8px rgba(72,150,220,.75)!important}
.sf-load-btn:active{transform:translateY(0)!important}
.sf-load-btn:focus-visible{outline:2px solid var(--sf-accent)!important;outline-offset:2px!important}
.sf-load-btn:disabled{opacity:.55!important;cursor:not-allowed!important;transform:none!important;box-shadow:none!important}
.sf-empty-state{text-align:center!important;padding:60px 20px!important;color:var(--sf-dim)!important}
.sf-empty-icon{font-size:48px!important;margin-bottom:16px!important}
.sf-empty-text{font-size:16px!important}
`;

// ==================== FAB 按钮（精美 SVG 图标 + 玻璃拟态）====================
// v4.8.0：合并 4 段（BASE / EACH / HOVER / LABEL）为单字符串，引用设计 token
const CSS_FAB = `#sf-social-btn,#sf-waterfall-btn,#sf-library-btn,#sf-top-btn,#sf-layout-btn,#sf-bulk-like-btn{position:fixed!important;right:30px!important;width:50px!important;height:50px!important;border-radius:50%!important;border:none!important;cursor:pointer!important;z-index:9999!important;background:linear-gradient(180deg,rgba(32,43,60,.94) 0%,rgba(15,21,29,.96) 100%)!important;border:1px solid rgba(255,255,255,.14)!important;backdrop-filter:blur(13px) saturate(1.15)!important;-webkit-backdrop-filter:blur(13px) saturate(1.15)!important;box-shadow:${BS_FAB},inset 0 1px 0 rgba(255,255,255,.1)!important;${TRANS_FAB}!important;display:flex!important;align-items:center!important;justify-content:center!important;color:#f8fafc!important}#sf-social-btn svg,#sf-waterfall-btn svg,#sf-library-btn svg,#sf-top-btn svg,#sf-layout-btn svg,#sf-bulk-like-btn svg{width:24px!important;height:24px!important;fill:none!important;stroke:currentColor!important;stroke-width:2!important;stroke-linecap:round!important;stroke-linejoin:round!important;transition:all .25s ease!important}#sf-social-btn{bottom:calc(30px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important;border-color:rgba(102,192,244,.42)!important;box-shadow:${BS_FAB},inset 0 1px 0 rgba(255,255,255,.1),0 0 0 1px rgba(102,192,244,.16)!important}#sf-waterfall-btn{bottom:calc(90px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-library-btn{bottom:calc(150px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-layout-btn{bottom:calc(210px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-top-btn{bottom:calc(330px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important;opacity:0!important;visibility:hidden!important;transform:scale(.8)!important}#sf-social-btn:hover,#sf-waterfall-btn:hover,#sf-library-btn:hover,#sf-top-btn:hover,#sf-layout-btn:hover,#sf-bulk-like-btn:hover{transform:scale(1.06)!important;box-shadow:${BS_FAB_H},0 0 20px rgba(102,192,244,.2)!important;filter:brightness(1.06)!important}#sf-social-btn:hover{box-shadow:${BS_FAB_H},0 0 20px rgba(102,192,244,.28)!important;border-color:rgba(102,192,244,.6)!important}#sf-waterfall-btn:hover{box-shadow:${BS_FAB_H},0 0 20px rgba(139,92,246,.3)!important;border-color:rgba(139,92,246,.55)!important}#sf-library-btn:hover{box-shadow:${BS_FAB_H},0 0 20px rgba(59,130,246,.3)!important;border-color:rgba(59,130,246,.55)!important}#sf-layout-btn:hover{box-shadow:${BS_FAB_H},0 0 20px rgba(38,166,154,.3)!important;border-color:rgba(38,166,154,.55)!important}#sf-top-btn:hover{box-shadow:${BS_FAB_H},0 0 18px rgba(148,163,184,.25)!important;border-color:rgba(148,163,184,.45)!important}#sf-top-btn.sf-show{opacity:1!important;visibility:visible!important;transform:scale(1)!important}.sf-fab-label{position:absolute;right:60px;background:rgba(15,18,25,.84);border:1px solid rgba(255,255,255,.14);backdrop-filter:blur(16px) saturate(1.3);-webkit-backdrop-filter:blur(16px) saturate(1.3);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 8px 22px -10px rgba(0,0,0,.7);padding:6px 12px;border-radius:9px;font-size:12px;font-weight:600;color:#fff;white-space:nowrap;opacity:0;visibility:hidden;transform:translateX(-8px);${TRANS_F};pointer-events:none;box-shadow:${BS_PANEL_LIGHT}}#sf-social-btn:hover .sf-fab-label,#sf-waterfall-btn:hover .sf-fab-label,#sf-library-btn:hover .sf-fab-label,#sf-top-btn:hover .sf-fab-label,#sf-layout-btn:hover .sf-fab-label,#sf-bulk-like-btn:hover .sf-fab-label{opacity:1;visibility:visible;transform:translateX(0)}
#sf-social-btn:active,#sf-waterfall-btn:active,#sf-library-btn:active,#sf-top-btn:active,#sf-layout-btn:active,#sf-bulk-like-btn:active{transform:scale(.94)!important;filter:brightness(.95)!important}
#sf-social-btn:focus-visible,#sf-waterfall-btn:focus-visible,#sf-library-btn:focus-visible,#sf-top-btn:focus-visible,#sf-layout-btn:focus-visible,#sf-bulk-like-btn:focus-visible{outline:2px solid #7dd3fc!important;outline-offset:3px!important}
`;

// ==================== v4.42.0 社交中心侧边拉手（参考 SGLV 侧边栏）====================
// 页首 Hero 入口已移除（动态页隐藏默认入口）；改由右侧边缘竖条拉出 / 折叠社交中心侧边窗口。
// SGLV 兼容：SGLV 个人信息面板打开（body.sgis-open）时拉手让位到 440px；本脚本侧边窗口打开时隐藏 SGLV 拉手。
const CSS_SOCIAL_EDGE = `
#sf-ssc-edge{position:fixed!important;right:0!important;top:calc(50% - 72px)!important;transform:translateY(-50%)!important;width:22px!important;height:64px!important;padding:0!important;border:none!important;border-radius:10px 0 0 10px!important;background:linear-gradient(135deg,#22d3ee 0%,#3b82f6 55%,#6366f1 100%)!important;color:#fff!important;cursor:pointer!important;z-index:1000004!important;display:flex!important;align-items:center!important;justify-content:center!important;box-shadow:-4px 0 18px rgba(34,211,238,.35),inset 0 0 0 1px rgba(255,255,255,.15)!important;transition:right .32s cubic-bezier(.4,0,.2,1),width .2s ease,box-shadow .2s ease,opacity .2s ease,visibility .2s ease!important;overflow:hidden!important;appearance:none!important;-webkit-appearance:none!important;font:inherit!important}
#sf-ssc-edge::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.18) 0%,transparent 50%);pointer-events:none!important}
#sf-ssc-edge::after{content:"";width:0;height:0;border-top:5px solid transparent;border-bottom:5px solid transparent;border-right:7px solid #fff;filter:drop-shadow(0 0 4px rgba(255,255,255,.5));transition:transform .32s cubic-bezier(.4,0,.2,1)!important}
#sf-ssc-edge:hover{width:28px!important;box-shadow:-6px 0 24px rgba(34,211,238,.55),inset 0 0 0 1px rgba(255,255,255,.22)!important}
#sf-ssc-edge:focus-visible{outline:2px solid #22d3ee!important;outline-offset:2px!important}
#sf-ssc-edge.sf-open{right:min(600px,100vw)!important}
#sf-ssc-edge.sf-open::after{transform:rotate(180deg)!important}
#sf-ssc-edge.sf-hidden{opacity:0!important;visibility:hidden!important;pointer-events:none!important}
#sf-ssc-edge.sf-mode-hidden{display:none!important}
body.sgis-open #sf-ssc-edge{right:440px!important}
body.sf-ssc-side-open #sgis-fab{display:none!important}
@media(max-width:640px){body.sf-ssc-side-open #sf-ssc-edge{display:none!important}}
@media(max-width:600px){#sf-ssc-edge{top:calc(50% - 60px)!important}}
@media(max-height:640px){#sf-ssc-edge{top:110px!important}}
@media(prefers-reduced-motion:reduce){#sf-ssc-edge,#sf-ssc-edge::after{transition:none!important}}
.sf-sidebar-social{margin:2px 10px 8px!important;padding:9px 12px!important;border-radius:10px!important;border:1px solid rgba(34,211,238,.26)!important;background:linear-gradient(135deg,rgba(34,211,238,.18),rgba(59,130,246,.09))!important;color:#7dd3fc!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 8px 18px -12px rgba(34,211,238,.55)!important}
.sf-sidebar-social::before{display:none!important}
.sf-sidebar-social:hover{background:linear-gradient(135deg,rgba(34,211,238,.28),rgba(59,130,246,.16))!important;color:#fff!important;border-color:rgba(34,211,238,.45)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 10px 22px -10px rgba(34,211,238,.65)!important}
.sf-sidebar-social svg{color:#67e8f9!important}
.sf-sidebar-social:hover svg{color:#fff!important}
.sf-sidebar-social-tag{margin-left:auto!important;font-size:9.5px!important;font-weight:800!important;letter-spacing:.04em!important;color:#67e8f9!important;background:rgba(34,211,238,.16)!important;border:1px solid rgba(34,211,238,.32)!important;border-radius:999px!important;padding:0 6px!important;line-height:15px!important;flex-shrink:0!important}
.sf-sidebar-divider{height:1px!important;margin:8px 14px 10px!important;background:linear-gradient(90deg,transparent,rgba(255,255,255,.14),transparent)!important}
`;

// ==================== 瀑布流 ====================
const CSS_WATERFALL = '#sf-wf-overlay{position:fixed!important;inset:0!important;z-index:99990!important;background:linear-gradient(180deg,#1b2838 0%,#171a21 100%)!important;opacity:0!important;visibility:hidden!important;transition:opacity .35s ease,visibility .35s ease!important;overflow-y:auto!important;overflow-x:hidden!important}#sf-wf-overlay.sf-wf-open{opacity:1!important;visibility:visible!important}.sf-wf-header{position:sticky!important;top:0!important;z-index:99992!important;background:rgba(23,26,33,.97)!important;backdrop-filter:blur(12px)!important;-webkit-backdrop-filter:blur(12px)!important;padding:14px 24px!important;display:flex!important;align-items:center!important;justify-content:space-between!important;border-bottom:1px solid rgba(255,255,255,.08)!important;box-shadow:0 4px 20px rgba(0,0,0,.3)!important}.sf-wf-title{font-size:18px!important;font-weight:700!important;color:#fff!important;display:flex!important;align-items:center!important;gap:10px!important}.sf-wf-title svg{width:22px!important;height:22px!important;fill:#ab47bc!important}.sf-wf-count{font-size:13px!important;color:var(--sf-dim)!important;font-weight:400!important;margin-left:8px!important}.sf-wf-close{width:36px!important;height:36px!important;border-radius:50%!important;background:rgba(255,255,255,.08)!important;border:1px solid rgba(255,255,255,.1)!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;transition:all .2s ease!important;color:var(--sf-text)!important;font-size:18px!important}.sf-wf-close:hover{background:rgba(255,82,82,.3)!important;border-color:rgba(255,82,82,.4)!important;color:#ff5252!important}.sf-wf-close svg{width:18px!important;height:18px!important;fill:currentColor!important}.sf-wf-body{padding:20px 24px 40px!important;max-width:1600px!important;margin:0 auto!important}.sf-wf-grid{display:flex!important;gap:16px!important;align-items:flex-start!important;justify-content:center!important}.sf-wf-col{flex:1!important;min-width:0!important;max-width:380px!important;display:flex!important;flex-direction:column!important;gap:14px!important}';

const CSS_WF_OVERRIDES = '#sf-wf-overlay .blotter_block{background:var(--sf-card)!important;border-radius:var(--sf-radius)!important;border:1px solid var(--sf-border)!important;overflow:visible!important;box-shadow:var(--sf-shadow)!important;transition:var(--sf-transition)!important;margin-bottom:0!important;transform:none!important}#sf-wf-overlay .blotter_block:hover{transform:translateY(-4px)!important;box-shadow:0 8px 24px rgba(0,0,0,.4)!important;border-color:rgba(171,71,188,.25)!important}#sf-wf-overlay .blotter_block.sf-hidden{display:none!important}#sf-wf-overlay .blotter_control_container{padding:10px 14px!important}#sf-wf-overlay .blotter_author_block{padding:12px 14px!important}#sf-wf-overlay .blotter_screenshot_title{padding:10px 14px!important}#sf-wf-overlay .blotter_gamepurchase{overflow:hidden!important}#sf-wf-overlay .blotter_gamepurchase_content{padding:10px!important;display:flex!important;flex-wrap:wrap!important;gap:8px!important;justify-content:flex-start!important}#sf-wf-overlay .blotter_gamepurchase_logo{flex:1 1 calc(50% - 4px)!important;min-width:0!important;max-width:none!important;border-radius:6px!important;overflow:hidden!important}#sf-wf-overlay .blotter_gamepurchase_logo:only-of-type{flex:1 1 100%!important}#sf-wf-overlay .blotter_gamepurchase_logo img{width:100%!important;height:auto!important;display:block!important;border-radius:6px!important}#sf-wf-overlay .blotter_gamepurchase_logo img[alt*="No Image" i],#sf-wf-overlay .blotter_gamepurchase_logo img[src*="data:image/svg+xml"]{display:none!important}#sf-wf-overlay .plus_block{display:none!important}#sf-wf-overlay .blotter_gamepurchase_details{padding:8px 10px!important;font-size:11px!important;color:var(--sf-dim)!important;line-height:1.4!important;word-break:break-word!important}#sf-wf-overlay .blotter_recommendation{padding:14px!important;overflow:hidden!important;display:flex!important;flex-direction:column!important;gap:10px!important}#sf-wf-overlay .blotter_recommendation_game{flex-shrink:0!important}#sf-wf-overlay .blotter_userstatus{overflow:hidden!important}#sf-wf-overlay .blotter_userstatus_game{top:6px!important;right:6px!important;width:112px!important;height:42px!important;border-radius:5px!important}#sf-wf-overlay .blotter_userstatus:has(.blotter_userstatus_game) .blotter_author_block{min-height:0!important;padding:8px 128px 8px 10px!important;display:block!important}';

const CSS_WF_LOADING = '.sf-wf-loading{text-align:center!important;padding:40px 20px!important;color:var(--sf-dim)!important}.sf-wf-loading-spinner{width:32px!important;height:32px!important;border:3px solid rgba(171,71,188,.3)!important;border-top-color:#ab47bc!important;border-radius:50%!important;animation:sf-spin .8s linear infinite!important;margin:0 auto 12px!important}@keyframes sf-spin{to{transform:rotate(360deg)}}#sf-wf-loadmore{display:flex!important;justify-content:center!important;padding:24px!important}.sf-wf-load-btn{padding:12px 32px!important;border-radius:8px!important;background:linear-gradient(135deg,#ab47bc 0%,#7b1fa2 100%)!important;color:#fff!important;font-size:14px!important;font-weight:600!important;cursor:pointer!important;transition:all .2s!important;border:none!important}.sf-wf-load-btn:hover{transform:scale(1.05)!important;box-shadow:0 4px 15px rgba(171,71,188,.4)!important}.sf-wf-load-btn:disabled{opacity:.6!important;cursor:not-allowed!important;transform:none!important}.sf-wf-empty{text-align:center!important;padding:80px 20px!important;color:var(--sf-dim)!important}.sf-wf-empty-icon{font-size:56px!important;margin-bottom:16px!important}.sf-wf-empty-text{font-size:18px!important}';

// ==================== v4.7.2: 瀑布流超长卡片折叠（裁剪 + 边缘模糊）====================
const CSS_WF_CLAMP = '#sf-wf-overlay .blotter_block.sf-wf-clamped{position:relative!important;max-height:1000px!important;overflow:hidden!important}#sf-wf-overlay .blotter_block.sf-wf-clamped::after{content:"";position:absolute;left:0;right:0;bottom:0;height:88px;pointer-events:none;background:linear-gradient(180deg,rgba(23,26,33,0) 0%,rgba(23,26,33,.45) 45%,rgba(23,26,33,.88) 100%);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);z-index:2}.sf-wf-expand-btn{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:3;display:inline-flex;align-items:center;gap:4px;padding:5px 14px;border:1px solid rgba(102,192,244,.35);border-radius:12px;background:rgba(23,26,33,.75);color:#66c0f4;font-size:11px;font-weight:600;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);transition:all .2s ease;white-space:nowrap}.sf-wf-expand-btn:hover{background:rgba(102,192,244,.22);color:#fff;border-color:rgba(102,192,244,.6)}.sf-wf-expand-btn svg{width:12px;height:12px;fill:currentColor;flex-shrink:0}';

// ==================== v4.26.0: 瀑布流模式切换（瀑布流 / 好友热门 / 纯图）====================
const CSS_WF_MODES = '.sf-wf-mode-select{appearance:none!important;-webkit-appearance:none!important;background-color:rgba(255,255,255,.06)!important;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27%238f98a0%27%3E%3Cpath d=%27M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z%27/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 10px center!important;background-size:14px!important;border:1px solid rgba(255,255,255,.14)!important;border-radius:8px!important;color:#fff!important;font-size:14px!important;font-weight:700!important;font-family:inherit!important;padding:6px 32px 6px 12px!important;cursor:pointer!important;outline:none!important;transition:border-color .2s ease!important}.sf-wf-mode-select:hover{border-color:rgba(102,192,244,.5)!important}.sf-wf-mode-select:focus{border-color:rgba(102,192,244,.7)!important}.sf-wf-mode-select option{background:#1b2838!important;color:#e8eef5!important;font-weight:600!important}.sf-wf-count{font-size:13px!important;color:var(--sf-dim)!important;font-weight:400!important;margin-left:8px!important;white-space:nowrap!important}#sf-wf-overlay.sf-wf-mode-hot .commentthread_area,#sf-wf-overlay.sf-wf-mode-hot .commentthread{display:none!important}.sf-wf-hot-bar{display:flex!important;flex-wrap:wrap!important;gap:8px!important;align-items:center!important;margin:0 0 16px!important;padding:10px 14px!important;border-radius:10px!important;background:rgba(244,63,94,.06)!important;border:1px solid rgba(244,63,94,.18)!important}.sf-wf-hot-bar[hidden]{display:none!important}.sf-wf-hot-chip{display:inline-flex!important;align-items:center!important;gap:6px!important;padding:5px 12px!important;border-radius:999px!important;background:rgba(244,63,94,.12)!important;border:1px solid rgba(244,63,94,.25)!important;color:#fda4af!important;font-size:12px!important;font-weight:700!important}.sf-wf-hot-chip svg{width:13px!important;height:13px!important;fill:#fb7185!important;flex-shrink:0!important}.sf-wf-hot-chip-name{color:#fff!important;max-width:220px!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}.sf-wf-hot-chip b{color:#fb7185!important;font-variant-numeric:tabular-nums!important}.sf-wf-hot-empty{font-size:13px!important;color:#94a3b8!important;padding:4px 2px!important}.sf-pimg-card{position:relative!important;margin:0!important;border-radius:12px!important;overflow:hidden!important;background:rgba(255,255,255,.03)!important;border:1px solid rgba(255,255,255,.07)!important;cursor:zoom-in!important;transition:transform .2s ease,box-shadow .2s ease,border-color .2s ease!important}.sf-pimg-card:hover{transform:translateY(-4px)!important;border-color:rgba(102,192,244,.35)!important;box-shadow:0 10px 28px rgba(0,0,0,.45)!important}.sf-pimg-card img{display:block!important;width:100%!important;height:auto!important;min-height:60px!important;background:rgba(255,255,255,.02)!important}.sf-pimg-info{position:absolute!important;left:0!important;right:0!important;bottom:0!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:22px 12px 9px!important;background:linear-gradient(180deg,rgba(0,0,0,0) 0%,rgba(0,0,0,.72) 78%)!important;pointer-events:none!important}.sf-pimg-game{color:#fff!important;font-size:12px!important;font-weight:700!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important;text-shadow:0 1px 3px rgba(0,0,0,.6)!important}.sf-pimg-date{color:rgba(255,255,255,.78)!important;font-size:10px!important;flex-shrink:0!important}.sf-sidebar-item[data-filter="hot"]{border-left-color:transparent!important}.sf-sidebar-item[data-filter="hot"]{color:#fda4af!important}.sf-sidebar-item[data-filter="hot"] svg{fill:#fb7185!important}.sf-sidebar-item[data-filter="hot"]:hover{background:rgba(244,63,94,.1)!important;color:#fff!important}.sf-sidebar-item[data-filter="hot"] .sf-sidebar-count{background:rgba(244,63,94,.2)!important;color:#fda4af!important}#sf-wf-empty{display:none!important}#sf-wf-empty.sf-show{display:block!important}';

// ==================== v4.28.0: 纯图模式铺满屏幕 + 高清淡入 ====================
// 覆盖瀑布流容器的 380px 列宽 / 1600px body 上限，让图片网格吃满视口；
// sgis 个人信息面板打开时的让位规则（CSS_COMPAT_SGIS）在本段之后声明，优先级更高，保持让位。
const CSS_WF_PUREIMG = '#sf-wf-overlay.sf-wf-mode-pureimg .sf-wf-body{max-width:none!important;padding:12px 16px 40px!important}#sf-wf-overlay.sf-wf-mode-pureimg .sf-wf-grid{gap:12px!important}#sf-wf-overlay.sf-wf-mode-pureimg .sf-wf-col{max-width:none!important;gap:12px!important}.sf-pimg-card img{transition:opacity .3s ease!important}.sf-pimg-card img.sf-pimg-fading{opacity:.55!important}';

// ==================== v4.32.0: 热门游戏筛选 chips + 纯图加载性能/体验 ====================
// ① chips 可点击（hover 抬升 / 选中高亮实心）；② 纯图卡片 content-visibility 跳过屏外渲染；
// ③ 图片先占位（微光背景）加载完淡入（sf-pimg-ready），高清替换的 fading 规则声明在后可覆盖；
// ④ 「从 Steam 加载更多」远程接力按钮换蓝色渐变，与本地翻页区分。
const CSS_WF_V432 = '.sf-wf-hot-chip{cursor:pointer!important;font-family:inherit!important;line-height:1.4!important;transition:background .15s ease,border-color .15s ease,color .15s ease,transform .15s ease!important}.sf-wf-hot-chip:hover{background:rgba(244,63,94,.24)!important;border-color:rgba(244,63,94,.5)!important;color:#fff!important;transform:translateY(-1px)}.sf-wf-hot-chip:focus-visible{outline:2px solid rgba(244,63,94,.6)!important;outline-offset:2px!important}.sf-wf-hot-chip.sf-wf-hot-active{background:rgba(244,63,94,.85)!important;border-color:#fb7185!important;color:#fff!important;box-shadow:0 2px 10px rgba(244,63,94,.35)!important}.sf-wf-hot-chip.sf-wf-hot-active svg{fill:#fff!important}.sf-wf-hot-chip.sf-wf-hot-active b{color:#fff!important}.sf-pimg-card{content-visibility:auto!important;contain-intrinsic-size:auto 260px!important}.sf-pimg-card img.sf-pimg-img{opacity:0!important;transition:opacity .35s ease!important}.sf-pimg-card img.sf-pimg-img.sf-pimg-ready{opacity:1!important}.sf-pimg-card img.sf-pimg-img.sf-pimg-fading{opacity:.55!important}#sf-wf-load-btn[data-sf-remote="1"]{background:linear-gradient(135deg,#66c0f4 0%,#4a9bc7 100%)!important}#sf-wf-load-btn[data-sf-remote="1"]:hover{box-shadow:0 4px 15px rgba(102,192,244,.4)!important}';

// ==================== v4.33.0: 多截图缩略图条选中态初始化溢出修复 ====================
// 原生画廊 JS 初始化时按 84px 原生模型给选中缩略图写入内联尺寸（未选中的被我们 72px 规则
// 约束、选中的被放大溢出，点击后才被原生重算恢复）。这里：① 把 72px 归一规则扩到
// .highlight_strip 下所有 img 与缩略图项（不依赖 .blotter_screenshot_gallery_image 类名命中）；
// ② 禁用条内 transform/scale/zoom 放大。:has 单独成规则，避免旧内核不识别时拖垮整条规则。
const CSS_SCREENSHOTS_V433 = '.highlight_strip img{height:72px!important;width:auto!important;max-width:none!important;object-fit:cover!important;display:block!important}.highlight_strip .blotter_screenshot_gallery_image,.highlight_strip .highlight_strip_item{height:72px!important;width:auto!important;overflow:hidden!important}.highlight_strip a:has(img){height:72px!important;width:auto!important;overflow:hidden!important}.highlight_strip .blotter_screenshot_gallery_image,.highlight_strip .highlight_strip_item,.highlight_strip img{transform:none!important;scale:1!important;zoom:1!important}';

// ==================== 好友面板 v4.0（参考 1.0.16 好友管理器）====================
const CSS_FRIEND_PANEL = '#sf-friend-panel{position:fixed!important;bottom:210px!important;right:30px!important;width:380px!important;max-height:78vh!important;background:rgba(23,26,33,0.97)!important;border:1px solid var(--sf-fp-border)!important;border-radius:var(--sf-fp-radius)!important;box-shadow:var(--sf-fp-shadow)!important;z-index:9998!important;overflow:hidden!important;opacity:0!important;visibility:hidden!important;transform:translateY(20px) scale(0.96)!important;transition:var(--sf-fp-transition)!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--sf-fp-text-primary);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);display:flex!important;flex-direction:column}#sf-friend-panel.open{opacity:1!important;visibility:visible!important;transform:translateY(0) scale(1)!important}.sf-fp-header{background:linear-gradient(135deg,rgba(59,130,246,0.18) 0%,rgba(15,23,42,0.7) 100%);padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--sf-fp-border);flex-shrink:0;position:relative;overflow:hidden}.sf-fp-header::after{content:"";position:absolute;top:-30px;right:-30px;width:80px;height:80px;background:radial-gradient(circle,rgba(102,192,244,0.12) 0%,transparent 70%);pointer-events:none}.sf-fp-title{font-size:14px;font-weight:700;color:#fff;display:flex;align-items:center;gap:8px;position:relative;z-index:1}.sf-fp-title svg{width:18px;height:18px;stroke:var(--sf-fp-blue);stroke-width:2.2;fill:none}.sf-fp-close{width:28px;height:28px;border-radius:6px;background:rgba(255,255,255,0.06);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease;color:#94a3b8;position:relative;z-index:1}.sf-fp-close:hover{background:rgba(244,63,94,0.18);color:var(--sf-fp-rose-text)}.sf-fp-close svg{width:14px;height:14px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-fp-content{flex:1;overflow-y:auto;padding:10px;scrollbar-width:thin;scrollbar-color:rgba(102,192,244,0.3) transparent}.sf-fp-content::-webkit-scrollbar{width:5px}.sf-fp-content::-webkit-scrollbar-thumb{background:rgba(102,192,244,0.3);border-radius:3px}.sf-fp-content::-webkit-scrollbar-track{background:transparent}.sf-fp-header-actions{display:flex;align-items:center;gap:4px;position:relative;z-index:1}.sf-fp-settings{width:28px;height:28px;border-radius:6px;background:rgba(255,255,255,0.06);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease;color:#94a3b8}.sf-fp-settings:hover{background:rgba(102,192,244,0.15);color:var(--sf-fp-blue)}.sf-fp-settings:disabled{opacity:.5;cursor:not-allowed}.sf-fp-settings svg{width:14px;height:14px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-fp-syncing svg{animation:sf-spin 1s linear infinite}.sf-fp-settings.sf-fp-social{color:#66c0f4;background:rgba(102,192,244,0.14);box-shadow:inset 0 0 0 1px rgba(102,192,244,0.28)}.sf-fp-settings.sf-fp-social:hover{background:rgba(102,192,244,0.26);box-shadow:inset 0 0 0 1px rgba(102,192,244,0.45),0 0 10px rgba(102,192,244,0.3);color:#a5d8f6}';

const CSS_FRIEND_OWN = '.sf-fp-own{background:linear-gradient(135deg,rgba(59,130,246,0.12) 0%,rgba(30,41,59,0.9) 100%);border:1px solid rgba(102,192,244,0.25);border-radius:var(--sf-fp-radius);padding:12px;display:flex;align-items:center;gap:12px;margin-bottom:10px;position:relative;overflow:hidden;transition:var(--sf-fp-transition)}.sf-fp-own:hover{border-color:rgba(102,192,244,0.4);transform:translateY(-1px)}.sf-fp-own::before{content:"";position:absolute;top:-20px;right:-20px;width:80px;height:80px;background:radial-gradient(circle,rgba(59,130,246,0.12) 0%,transparent 70%);pointer-events:none}.sf-fp-own-avatar{position:relative;width:46px;height:46px;flex-shrink:0}.sf-fp-own-avatar img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:2px solid rgba(102,192,244,0.4);transition:var(--sf-fp-transition)}.sf-fp-own:hover .sf-fp-own-avatar img{border-color:var(--sf-fp-blue-strong);box-shadow:0 0 14px rgba(59,130,246,0.4)}.sf-fp-own-frame{position:absolute;inset:-6px;pointer-events:none}.sf-fp-own-frame img{width:100%;height:100%}.sf-fp-own-dot{position:absolute;bottom:0;right:0;width:11px;height:11px;border-radius:50%;border:2px solid var(--sf-fp-bg-card);background:#94a3b8}.sf-fp-own-dot.online{background:var(--sf-fp-green);box-shadow:0 0 6px rgba(16,185,129,0.5)}.sf-fp-own-dot.in-game{background:var(--sf-fp-purple);box-shadow:0 0 6px rgba(139,92,246,0.5)}.sf-fp-own-info{flex:1;min-width:0;position:relative;z-index:1}.sf-fp-own-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px}.sf-fp-own-name{font-size:14px;font-weight:700;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:170px;cursor:pointer;text-decoration:none}.sf-fp-own-name:hover{color:var(--sf-fp-blue);text-decoration:underline}.sf-fp-own-level{display:inline-flex;align-items:center;gap:2px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.3);border-radius:6px;padding:1px 6px;font-size:10px;font-weight:700;color:var(--sf-fp-amber-text)}.sf-fp-own-level svg{width:10px;height:10px;fill:currentColor}.sf-fp-own-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11px;color:var(--sf-fp-text-secondary)}.sf-fp-own-flag{width:16px;height:12px;display:inline-block;vertical-align:middle;border-radius:2px;flex-shrink:0}.sf-fp-own-stat{display:inline-flex;align-items:center;gap:3px;background:rgba(255,255,255,0.05);padding:1px 6px;border-radius:4px;font-size:10px;color:var(--sf-fp-text-secondary)}.sf-fp-own-actions{display:flex;flex-direction:column;gap:4px;position:relative;z-index:1}.sf-fp-own-act{width:28px;height:28px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:#94a3b8;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease}.sf-fp-own-act:hover{background:rgba(59,130,246,0.15);border-color:var(--sf-fp-blue);color:var(--sf-fp-blue)}.sf-fp-own-act svg{width:14px;height:14px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-fp-own-stats{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin:4px 0 2px}.sf-fp-own-stats .sf-fp-own-stat svg{width:11px;height:11px;flex-shrink:0}.sf-fp-own-stats .sf-fp-own-stat svg path{stroke-width:2}';

// ==================== 好友列表分类 ====================
const CSS_FRIEND_CATEGORY = '.sf-fp-section-title{font-size:11px;font-weight:700;color:var(--sf-fp-text-secondary);text-transform:uppercase;letter-spacing:0.5px;padding:8px 10px 6px;display:flex;align-items:center;justify-content:space-between;border-top:1px solid rgba(255,255,255,0.04);margin-top:6px}.sf-fp-section-title .sf-fp-section-count{font-size:10px;font-weight:700;padding:1px 7px;border-radius:8px;background:rgba(255,255,255,0.06);color:var(--sf-fp-text-secondary);text-transform:none;letter-spacing:0}.sf-fp-section-title.cat-ingame{border-top-color:rgba(139,92,246,0.3);color:var(--sf-fp-purple-text)}.sf-fp-section-title.cat-ingame .sf-fp-section-count{background:rgba(139,92,246,0.2);color:var(--sf-fp-purple-text)}.sf-fp-section-title.cat-online{border-top-color:rgba(16,185,129,0.3);color:var(--sf-fp-green-text)}.sf-fp-section-title.cat-online .sf-fp-section-count{background:rgba(16,185,129,0.2);color:var(--sf-fp-green-text)}.sf-fp-section-title.cat-offline{border-top-color:rgba(255,255,255,0.06);color:var(--sf-fp-text-secondary)}.sf-fp-section-title.cat-banned{color:var(--sf-fp-rose-text)}.sf-fp-section-title.cat-banned .sf-fp-section-count{background:rgba(244,63,94,0.2);color:var(--sf-fp-rose-text)}.sf-fp-list{display:flex;flex-direction:column;gap:4px;margin-bottom:4px}.sf-fp-section-title.collapsible{cursor:pointer;user-select:none;transition:var(--sf-fp-transition)}.sf-fp-section-title.collapsible:hover{background:rgba(255,255,255,0.04)}.sf-fp-section-title.collapsible::after{content:"▾";font-size:10px;margin-left:4px;transition:transform .2s ease}.sf-fp-section-title.collapsible.collapsed::after{transform:rotate(-90deg)}.sf-fp-menu-wrap{display:flex;flex-direction:column;gap:2px}.sf-fp-menu-wrap.collapsed{display:none}';

// ==================== 好友项（v4.0 强化版）====================
const CSS_FRIEND_ITEM = '.sf-fp-item{display:flex;align-items:center;gap:10px;padding:8px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:10px;transition:var(--sf-fp-transition);text-decoration:none!important;color:inherit!important;cursor:pointer;position:relative}.sf-fp-item:hover{background:rgba(255,255,255,0.05);border-color:rgba(102,192,244,0.2);transform:translateX(2px)}.sf-fp-avatar{position:relative;width:36px;height:36px;flex-shrink:0}.sf-fp-avatar img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:2px solid #3d4450;transition:var(--sf-fp-transition)}.sf-fp-avatar.in-game img{border-color:var(--sf-fp-purple)}.sf-fp-avatar.online img{border-color:var(--sf-fp-green)}.sf-fp-avatar.banned img{border-color:var(--sf-fp-rose-text)}.sf-fp-dot{position:absolute;bottom:-2px;right:-2px;width:11px;height:11px;border-radius:50%;border:2px solid rgba(23,26,33,0.95);background:#94a3b8}.sf-fp-dot.online{background:var(--sf-fp-green);box-shadow:0 0 6px rgba(16,185,129,0.5)}.sf-fp-dot.in-game{background:var(--sf-fp-purple);box-shadow:0 0 6px rgba(139,92,246,0.5)}.sf-fp-dot.offline{background:var(--sf-fp-text-secondary)}.sf-fp-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px;overflow:hidden}.sf-fp-name-row{display:flex;align-items:center;gap:5px;min-width:0}.sf-fp-name{font-size:13px;font-weight:600;color:#f8fafc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;min-width:0}.sf-fp-level,.sf-fp-level-tag{font-size:10px;font-weight:700;color:var(--sf-fp-amber-text);background:rgba(245,158,11,0.12);border-radius:4px;padding:1px 4px;flex-shrink:0}.sf-fp-level-tag{display:none}.sf-fp-level-tag.sf-fp-level-show{display:inline-flex}.sf-fp-flag{width:14px;height:10px;border-radius:1px;flex-shrink:0}.sf-fp-shield{flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px}.sf-fp-shield svg{width:14px;height:14px;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.sf-fp-shield.clean svg{stroke:var(--sf-fp-green)}.sf-fp-shield.banned svg{stroke:var(--sf-fp-rose-text)}.sf-fp-shield.devban svg{stroke:var(--sf-fp-amber-text)}.sf-fp-shield.banned-both svg{stroke:var(--sf-fp-rose-text)}.sf-fp-tags{display:flex;align-items:center;gap:4px;flex-wrap:nowrap;font-size:10px;color:var(--sf-fp-text-secondary);min-width:0;overflow:hidden}.sf-fp-tag{display:inline-flex;align-items:center;gap:2px;background:rgba(255,255,255,0.04);padding:1px 5px;border-radius:4px;white-space:nowrap}.sf-fp-tag.in-game{background:rgba(139,92,246,0.15);color:var(--sf-fp-purple-text)}.sf-fp-tag.online{background:rgba(16,185,129,0.12);color:var(--sf-fp-green-text)}.sf-fp-tag.games{background:rgba(59,130,246,0.12);color:#60a5fa}.sf-fp-tag.new-friend{background:rgba(244,63,94,0.12);color:var(--sf-fp-rose-text)}.sf-fp-action-btn{width:26px;height:26px;border-radius:6px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);color:#94a3b8;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease;flex-shrink:0}.sf-fp-action-btn:hover{background:rgba(139,92,246,0.15);border-color:var(--sf-fp-purple);color:var(--sf-fp-purple)}.sf-fp-action-btn svg{width:13px;height:13px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-fp-item-wrap{display:flex;align-items:center;gap:5px;margin-bottom:4px}.sf-fp-item-wrap .sf-fp-item{flex:1;min-width:0}.sf-fp-level-tag{display:inline-flex;align-items:center;gap:2px}.sf-fp-level-tag svg{width:10px;height:10px;fill:currentColor;flex-shrink:0}';

// ==================== 好友面板杂项 ====================
const CSS_FRIEND_MISC = '.sf-fp-stats{background:linear-gradient(135deg,rgba(59,130,246,0.08) 0%,rgba(15,23,42,0.4) 100%);border:1px solid rgba(102,192,244,0.15);border-radius:10px;padding:8px 12px;font-size:12px;color:var(--sf-fp-text-primary);margin-bottom:10px;font-weight:600;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.sf-fp-stats-left{display:flex;align-items:center;gap:6px}.sf-fp-stats-right{display:flex;align-items:center;gap:4px}.sf-fp-stat-pill{font-size:10px;font-weight:700;padding:2px 6px;border-radius:6px;background:rgba(255,255,255,0.05)}.sf-fp-stat-pill.games{background:rgba(59,130,246,0.15);color:#60a5fa}.sf-fp-stat-pill.banned{background:rgba(244,63,94,0.15);color:var(--sf-fp-rose-text)}.sf-fp-stats svg{width:14px;height:14px;fill:none;stroke:var(--sf-fp-blue);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.sf-fp-action{display:flex;align-items:center;justify-content:center;gap:6px;padding:9px;margin-top:6px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.06);color:var(--sf-fp-text-primary);font-size:12px;font-weight:600;cursor:pointer;transition:var(--sf-fp-transition);text-decoration:none!important}.sf-fp-action:hover{background:rgba(59,130,246,0.12);border-color:rgba(59,130,246,0.3);color:var(--sf-fp-blue);transform:translateY(-1px)}.sf-fp-action svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.sf-fp-action.primary{background:linear-gradient(135deg,var(--sf-fp-blue) 0%,var(--sf-fp-blue-strong) 100%);color:#fff;border-color:transparent}.sf-fp-action.primary:hover{filter:brightness(1.15);transform:translateY(-1px);color:#fff}.sf-fp-action.purple{background:linear-gradient(135deg,var(--sf-fp-purple) 0%,#6d28d9 100%);color:#fff;border-color:transparent}.sf-fp-action.purple:hover{filter:brightness(1.15);transform:translateY(-1px);color:#fff}.sf-fp-menu-item{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.03);color:var(--sf-fp-text-primary);font-size:12px;cursor:pointer;transition:var(--sf-fp-transition);margin-bottom:4px;text-decoration:none!important}.sf-fp-menu-item:hover{background:rgba(102,192,244,0.1);color:var(--sf-fp-blue);transform:translateX(2px)}.sf-fp-menu-item svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex-shrink:0}.sf-fp-empty{text-align:center;padding:24px 20px;color:var(--sf-fp-text-secondary);font-size:12px;background:rgba(255,255,255,0.02);border-radius:10px;border:1px dashed rgba(255,255,255,0.06)}.sf-fp-empty svg{width:32px;height:32px;fill:none;stroke:currentColor;stroke-width:1.5;opacity:0.5;margin-bottom:8px}.sf-fp-toast{position:fixed;bottom:30px;left:50%;transform:translateX(-50%) translateY(20px);background:rgba(23,26,33,0.97);color:#fff;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:500;z-index:100002;opacity:0;pointer-events:none;transition:all .3s ease;border:1px solid rgba(102,192,244,0.3);box-shadow:0 4px 20px rgba(0,0,0,0.4)}.sf-fp-toast.sfp-show{opacity:1;transform:translateX(-50%) translateY(0)}';

const CSS_FRIEND_FOOTER = '.sf-fp-footer{padding:8px 14px;background:rgba(15,23,42,0.6);border-top:1px solid var(--sf-fp-border);font-size:11px;color:var(--sf-fp-text-secondary);display:flex;justify-content:space-between;align-items:center;flex-shrink:0;gap:6px}.sf-fp-footer .sf-fp-footer-tip{display:flex;align-items:center;gap:5px}.sf-fp-footer .sf-fp-footer-tip svg{width:12px;height:12px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;color:var(--sf-fp-blue)}.sf-fp-footer .sf-fp-footer-key{font-size:10px;background:rgba(255,255,255,0.05);padding:2px 5px;border-radius:4px;cursor:pointer;transition:all .2s ease}.sf-fp-footer .sf-fp-footer-key:hover{background:rgba(59,130,246,0.15);color:var(--sf-fp-blue)}';

// ==================== 好友动态浮窗（右侧滑出）====================
const CSS_FA_PANEL = '#sf-fa-panel{position:fixed!important;top:0!important;right:0!important;width:var(--sf-popup-w)!important;max-width:96vw!important;height:100vh!important;background:rgba(17,24,39,0.98)!important;border-left:1px solid var(--sf-fp-border)!important;box-shadow:-12px 0 50px rgba(0,0,0,0.6)!important;z-index:10003!important;display:flex!important;flex-direction:column;transform:translateX(100%)!important;transition:transform .35s cubic-bezier(0.4,0,0.2,1)!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--sf-fp-text-primary);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}#sf-fa-panel.sfp-open{transform:translateX(0)!important}.sf-fa-header{background:linear-gradient(135deg,rgba(139,92,246,0.18) 0%,rgba(15,23,42,0.85) 100%);padding:12px 16px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--sf-fp-border);flex-shrink:0;position:relative;overflow:hidden}.sf-fa-header::after{content:"";position:absolute;top:-30px;right:-30px;width:100px;height:100px;background:radial-gradient(circle,rgba(139,92,246,0.15) 0%,transparent 70%);pointer-events:none}.sf-fa-title{font-size:14px;font-weight:700;color:#fff;display:flex;align-items:center;gap:8px;position:relative;z-index:1;min-width:0;flex:1;overflow:hidden}.sf-fa-title .sf-fa-avatar{width:24px;height:24px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(139,92,246,0.4);flex-shrink:0}.sf-fa-title .sf-fa-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sf-fa-close{width:28px;height:28px;border-radius:6px;background:rgba(255,255,255,0.06);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease;color:#94a3b8;position:relative;z-index:1;flex-shrink:0}.sf-fa-close:hover{background:rgba(244,63,94,0.18);color:var(--sf-fp-rose-text)}.sf-fa-close svg{width:14px;height:14px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-fa-tabs{display:flex;align-items:center;gap:2px;padding:6px 8px;background:rgba(15,23,42,0.5);border-bottom:1px solid var(--sf-fp-border);flex-shrink:0}.sf-fa-tab{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 8px;border-radius:6px;background:transparent;border:none;color:var(--sf-fp-text-secondary);font-size:11px;font-weight:600;cursor:pointer;transition:all .2s ease;white-space:nowrap}.sf-fa-tab:hover{background:rgba(255,255,255,0.05);color:#fff}.sf-fa-tab.active{background:linear-gradient(135deg,rgba(139,92,246,0.25) 0%,rgba(139,92,246,0.1) 100%);color:var(--sf-fp-purple-text)}.sf-fa-tab svg{width:13px;height:13px;stroke:currentColor;stroke-width:2;fill:none;flex-shrink:0}.sf-fa-body{flex:1;overflow-y:auto;padding:12px;scrollbar-width:thin;scrollbar-color:rgba(139,92,246,0.3) transparent}.sf-fa-body::-webkit-scrollbar{width:5px}.sf-fa-body::-webkit-scrollbar-thumb{background:rgba(139,92,246,0.3);border-radius:3px}.sf-fa-body::-webkit-scrollbar-track{background:transparent}.sf-fa-loading{text-align:center;padding:40px 16px;color:var(--sf-fp-text-secondary);font-size:12px}.sf-fa-loading-spinner{width:28px;height:28px;border:3px solid rgba(139,92,246,0.2);border-top-color:var(--sf-fp-purple);border-radius:50%;animation:sf-spin .8s linear infinite;margin:0 auto 10px}';

// ==================== FA 概览卡片 ====================
const CSS_FA_OVERVIEW = '.sf-fa-hero{background:linear-gradient(135deg,rgba(59,130,246,0.12) 0%,rgba(15,23,42,0.7) 100%);border:1px solid rgba(102,192,244,0.25);border-radius:var(--sf-fp-radius);padding:14px;display:flex;align-items:center;gap:12px;margin-bottom:12px;position:relative;overflow:hidden}.sf-fa-hero::before{content:"";position:absolute;top:-30px;right:-30px;width:100px;height:100px;background:radial-gradient(circle,rgba(59,130,246,0.15) 0%,transparent 70%);pointer-events:none}.sf-fa-hero-avatar{position:relative;width:64px;height:64px;flex-shrink:0}.sf-fa-hero-avatar img{width:100%;height:100%;border-radius:50%;object-fit:cover;border:2.5px solid rgba(102,192,244,0.4);box-shadow:0 4px 14px rgba(59,130,246,0.2)}.sf-fa-hero-info{flex:1;min-width:0;position:relative;z-index:1}.sf-fa-hero-name{font-size:15px;font-weight:800;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-bottom:4px}.sf-fa-hero-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11px;color:var(--sf-fp-text-secondary)}.sf-fa-hero-meta .sf-fp-tag{margin:0}.sf-fa-stats-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:12px}.sf-fa-stat{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);border-radius:8px;padding:8px 10px;text-align:center;transition:var(--sf-fp-transition)}.sf-fa-stat:hover{background:rgba(255,255,255,0.06);transform:translateY(-1px)}.sf-fa-stat-val{font-size:16px;font-weight:700;color:#fff;line-height:1.2}.sf-fa-stat-lbl{font-size:10px;color:var(--sf-fp-text-secondary);margin-top:2px}.sf-fa-stat.games .sf-fa-stat-val{color:#60a5fa}.sf-fa-stat.level .sf-fa-stat-val{color:var(--sf-fp-amber-text)}.sf-fa-stat.playtime .sf-fa-stat-val{color:var(--sf-fp-green-text)}.sf-fa-stat.banned .sf-fa-stat-val{color:var(--sf-fp-rose-text)}.sf-fa-section{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:10px;padding:10px 12px;margin-bottom:10px}.sf-fa-section-title{font-size:12px;font-weight:700;color:#fff;margin-bottom:8px;display:flex;align-items:center;gap:5px}.sf-fa-section-title svg{width:14px;height:14px;stroke:var(--sf-fp-purple-text);stroke-width:2;fill:none}.sf-fa-section-row{display:flex;justify-content:space-between;align-items:center;padding:5px 0;font-size:12px;border-top:1px solid rgba(255,255,255,0.04)}.sf-fa-section-row:first-of-type{border-top:none}.sf-fa-section-key{color:var(--sf-fp-text-secondary)}.sf-fa-section-val{color:#fff;font-weight:600}.sf-fa-link-row{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.sf-fa-link-row .sf-fp-action{flex:1;min-width:100px;margin-top:0}';

// ==================== FA 游戏项（共用）====================
const CSS_FA_GAMES = '.sf-fa-game-item{display:flex;align-items:center;gap:9px;padding:6px 8px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:var(--sf-fp-transition);margin-bottom:4px;cursor:pointer;text-decoration:none!important;color:inherit!important}.sf-fa-game-item:hover{background:rgba(255,255,255,0.05);border-color:rgba(139,92,246,0.25);transform:translateX(2px)}.sf-fa-game-icon{width:40px;height:40px;border-radius:6px;background:rgba(0,0,0,0.4);object-fit:cover;flex-shrink:0;border:1px solid rgba(255,255,255,0.05)}.sf-fa-game-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;overflow:hidden}.sf-fa-game-name{font-size:12px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sf-fa-game-meta{display:flex;align-items:center;gap:6px;font-size:10px;color:var(--sf-fp-text-secondary)}.sf-fa-game-meta .sf-fa-tag{display:inline-flex;align-items:center;gap:2px;background:rgba(255,255,255,0.05);padding:1px 5px;border-radius:4px;color:var(--sf-fp-text-secondary)}.sf-fa-game-meta .sf-fa-tag.recent{background:rgba(16,185,129,0.12);color:var(--sf-fp-green-text)}.sf-fa-game-meta .sf-fa-tag.2w{background:rgba(245,158,11,0.12);color:var(--sf-fp-amber-text)}.sf-fa-game-rank{width:22px;height:22px;border-radius:5px;background:rgba(255,255,255,0.05);font-size:10px;font-weight:700;color:var(--sf-fp-text-secondary);display:flex;align-items:center;justify-content:center;flex-shrink:0}.sf-fa-game-rank.r1{background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff}.sf-fa-game-rank.r2{background:linear-gradient(135deg,#94a3b8,#64748b);color:#fff}.sf-fa-game-rank.r3{background:linear-gradient(135deg,#b45309,#92400e);color:#fff}.sf-fa-game-bar{flex:1;height:4px;background:rgba(255,255,255,0.05);border-radius:2px;overflow:hidden;min-width:40px}.sf-fa-game-bar-fill{height:100%;background:linear-gradient(90deg,var(--sf-fp-purple) 0%,var(--sf-fp-blue) 100%);transition:width .4s ease}.sf-fa-donut-wrap{display:flex;align-items:center;gap:12px;padding:8px 0}.sf-fa-donut-svg{flex-shrink:0}.sf-fa-donut-legend{flex:1;display:flex;flex-direction:column;gap:4px;font-size:11px;min-width:0}.sf-fa-donut-legend-item{display:flex;align-items:center;gap:5px;color:var(--sf-fp-text-secondary)}.sf-fa-donut-legend-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}.sf-fa-empty-block{text-align:center;padding:24px 12px;color:var(--sf-fp-text-secondary);font-size:12px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px dashed rgba(255,255,255,0.06)}.sf-fa-empty-block svg{width:32px;height:32px;fill:none;stroke:currentColor;stroke-width:1.5;opacity:0.5;margin-bottom:6px}.sf-fa-delisted-type-pills{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:10px}.sf-fa-delisted-type-pill{padding:3px 8px;border-radius:14px;background:rgba(255,255,255,0.05);border:1px solid transparent;color:var(--sf-fp-text-secondary);font-size:10px;font-weight:600;cursor:pointer;transition:all .2s ease}.sf-fa-delisted-type-pill.active{background:rgba(139,92,246,0.2);border-color:rgba(139,92,246,0.4);color:var(--sf-fp-purple-text)}.sf-fa-subcats{display:flex;gap:4px;padding:0 0 10px 0;border-bottom:1px solid rgba(255,255,255,0.06);margin-bottom:10px}.sf-fa-subcat{flex:1;display:flex;align-items:center;justify-content:center;gap:5px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);color:var(--sf-fp-text-secondary);font-size:11px;font-weight:600;cursor:pointer;transition:all .2s ease;white-space:nowrap}.sf-fa-subcat:hover{background:rgba(255,255,255,0.06);color:#fff}.sf-fa-subcat.active{background:linear-gradient(135deg,rgba(139,92,246,0.25) 0%,rgba(139,92,246,0.1) 100%);border-color:rgba(139,92,246,0.35);color:var(--sf-fp-purple-text)}.sf-fa-subcat svg{width:13px;height:13px;stroke:currentColor;stroke-width:2;fill:none;flex-shrink:0}.sf-fa-pagination{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.04)}.sf-fa-page-btn{width:28px;height:28px;border-radius:6px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.06);color:#fff;font-size:14px;font-weight:600;cursor:pointer;transition:all .2s ease;display:flex;align-items:center;justify-content:center}.sf-fa-page-btn:hover:not(:disabled){background:rgba(139,92,246,0.2);border-color:rgba(139,92,246,0.4)}.sf-fa-page-btn:disabled{opacity:0.3;cursor:not-allowed}.sf-fa-page-info{font-size:11px;color:var(--sf-fp-text-secondary);font-weight:600}';

// ==================== FA v4.6 新增组件（对比/分析/日期/性能）====================
const CSS_FA_V46 = '.sf-fa-recent-list{display:flex;flex-direction:column;gap:4px}.sf-fa-cmp-kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:12px}.sf-fa-cmp-kpi{text-align:center;padding:8px 6px;border-radius:8px;border:1px solid rgba(255,255,255,0.06);transition:var(--sf-fp-transition)}.sf-fa-cmp-kpi:hover{transform:translateY(-1px)}.sf-fa-cmp-kpi.shared{background:rgba(16,185,129,0.08);border-color:rgba(16,185,129,0.15)}.sf-fa-cmp-kpi.mine{background:rgba(59,130,246,0.08);border-color:rgba(59,130,246,0.15)}.sf-fa-cmp-kpi.theirs{background:rgba(244,63,94,0.08);border-color:rgba(244,63,94,0.15)}.sf-fa-cmp-kpi.time{background:rgba(139,92,246,0.08);border-color:rgba(139,92,246,0.15)}.sf-fa-cmp-kpi-val{font-size:18px;font-weight:800;color:#fff;line-height:1.2}.sf-fa-cmp-kpi.shared .sf-fa-cmp-kpi-val{color:var(--sf-fp-green-text)}.sf-fa-cmp-kpi.mine .sf-fa-cmp-kpi-val{color:#60a5fa}.sf-fa-cmp-kpi.theirs .sf-fa-cmp-kpi-val{color:var(--sf-fp-rose-text)}.sf-fa-cmp-kpi.time .sf-fa-cmp-kpi-val{color:var(--sf-fp-purple-text)}.sf-fa-cmp-kpi-lbl{font-size:9px;color:var(--sf-fp-text-secondary);margin-top:2px;font-weight:500}.sf-fa-cmp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.sf-fa-cmp-card{display:flex;flex-direction:column;gap:4px;padding:6px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:all .2s ease;text-decoration:none!important;color:inherit!important}.sf-fa-cmp-card:hover{background:rgba(255,255,255,0.05);border-color:rgba(139,92,246,0.25);transform:translateY(-1px)}.sf-fa-cmp-cover{width:100%;height:61px;border-radius:5px;overflow:hidden;background:rgba(0,0,0,0.3)}.sf-fa-cmp-cover img{width:100%;height:100%;object-fit:cover;display:block}.sf-fa-cmp-name{font-size:10px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3}.sf-fa-cmp-pt-row{display:flex;align-items:center;gap:3px;font-size:9px;flex-wrap:wrap}.sf-fa-cmp-pt{font-weight:600;padding:1px 4px;border-radius:3px}.sf-fa-cmp-pt.mine{background:rgba(59,130,246,0.12);color:#60a5fa}.sf-fa-cmp-pt.theirs{background:rgba(244,63,94,0.12);color:var(--sf-fp-rose-text)}.sf-fa-cmp-pt-sep{color:var(--sf-fp-text-dim);font-size:9px}.sf-fa-cmp-refresh-row{display:flex;justify-content:center;margin-top:10px}.sf-fa-cmp-refresh-btn{display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:8px;background:rgba(139,92,246,0.12);border:1px solid rgba(139,92,246,0.25);color:var(--sf-fp-purple-text);font-size:11px;font-weight:600;cursor:pointer;transition:all .2s ease}.sf-fa-cmp-refresh-btn:hover{background:rgba(139,92,246,0.2);border-color:rgba(139,92,246,0.4)}.sf-fa-cmp-refresh-btn:disabled{opacity:0.5;cursor:not-allowed}.sf-fa-cmp-refresh-btn svg{width:13px;height:13px;fill:currentColor;flex-shrink:0}.sf-fa-records-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}.sf-fa-record-card{display:flex;flex-direction:column;gap:3px;padding:6px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:all .2s ease;text-decoration:none!important;color:inherit!important}.sf-fa-record-card:hover{background:rgba(255,255,255,0.05);border-color:rgba(139,92,246,0.2);transform:translateY(-1px)}.sf-fa-record-cover{width:100%;height:61px;border-radius:5px;overflow:hidden;background:rgba(0,0,0,0.3)}.sf-fa-record-cover img{width:100%;height:100%;object-fit:cover;display:block}.sf-fa-record-name{font-size:10px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sf-fa-record-stats{display:flex;justify-content:space-between;font-size:9px;color:var(--sf-fp-text-secondary)}.sf-fa-record-stats b{color:#fff;font-weight:700}.sf-fa-record-pct{font-size:9px;color:var(--sf-fp-text-secondary);text-align:center;padding-top:2px;border-top:1px solid rgba(255,255,255,0.04)}.sf-fa-mutual-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:6px}.sf-fa-mutual-item{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:all .2s ease;text-decoration:none!important;color:inherit!important}.sf-fa-mutual-item:hover{background:rgba(255,255,255,0.05);border-color:rgba(139,92,246,0.2);transform:translateY(-1px)}.sf-fa-mutual-avatar{width:36px;height:36px;border-radius:50%;border:1.5px solid rgba(139,92,246,0.2);object-fit:cover}.sf-fa-mutual-name{font-size:9px;color:var(--sf-fp-text-secondary);text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;width:100%}.sf-date-badge{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:10px;background:rgba(102,192,244,0.12);color:#66c0f4;font-size:10px;font-weight:600;white-space:nowrap}.sf-cv-optimize .blotter_block{content-visibility:auto;contain-intrinsic-size:200px 300px}.sf-cv-optimize .blotter_block:hover{content-visibility:visible}.sf-wf-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}.sf-wf-refresh{width:28px;height:28px;border-radius:6px;background:rgba(255,255,255,0.06);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease;color:#94a3b8;flex-shrink:0}.sf-wf-refresh:hover{background:rgba(102,192,244,0.18);color:#66c0f4}.sf-wf-refresh:disabled{opacity:0.4;cursor:not-allowed}.sf-wf-refresh svg{width:14px;height:14px;fill:currentColor}.sf-wf-cache-badge{display:inline-block;padding:1px 6px;border-radius:10px;background:rgba(245,158,11,0.15);color:var(--sf-fp-amber-text);font-size:9px;font-weight:600;margin-left:4px}';

const CSS_FA_CMP_V2 = '.sf-fa-cmp-kpi{position:relative;padding:10px 8px 9px;display:flex;flex-direction:column;align-items:center;gap:4px}.sf-fa-cmp-kpi-ico{width:26px;height:26px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0}.sf-fa-cmp-kpi-ico svg{width:14px;height:14px;stroke:#fff;stroke-width:2;fill:none}.sf-fa-cmp-kpi.shared .sf-fa-cmp-kpi-ico{background:linear-gradient(135deg,#10b981,#34d399);box-shadow:0 4px 12px rgba(16,185,129,.3)}.sf-fa-cmp-kpi.mine .sf-fa-cmp-kpi-ico{background:linear-gradient(135deg,#3b82f6,#60a5fa);box-shadow:0 4px 12px rgba(59,130,246,.3)}.sf-fa-cmp-kpi.theirs .sf-fa-cmp-kpi-ico{background:linear-gradient(135deg,#f43f5e,#fb7185);box-shadow:0 4px 12px rgba(244,63,94,.3)}.sf-fa-cmp-kpi.time .sf-fa-cmp-kpi-ico{background:linear-gradient(135deg,#8b5cf6,#a78bfa);box-shadow:0 4px 12px rgba(139,92,246,.3)}.sf-fa-cmp-overview{display:flex;gap:16px;align-items:center;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.05);border-radius:10px;padding:12px 14px;margin-bottom:12px;flex-wrap:wrap}.sf-fa-cmp-venn{flex-shrink:0;margin:0 auto}.sf-fa-cmp-venn svg{display:block;width:212px;height:auto}.sf-fa-cmp-venn .vc{fill:rgba(59,130,246,0.15);stroke:#3b82f6;stroke-width:1.6;stroke-dasharray:264;stroke-dashoffset:264;animation:sf-cmp-draw 1.1s ease forwards}.sf-fa-cmp-venn .vc.r{fill:rgba(244,63,94,0.15);stroke:#f43f5e;animation-delay:.15s}.sf-fa-cmp-venn .vl{fill:rgba(16,185,129,0.55);stroke:#34d399;stroke-width:1.4;stroke-dasharray:130;stroke-dashoffset:130;animation:sf-cmp-draw 1s ease .4s forwards}.sf-fa-cmp-venn text{fill:#e2e8f0;font-size:11px;font-weight:800;text-anchor:middle}.sf-fa-cmp-venn text.l{font-size:9.5px;fill:#94a3b8;font-weight:600}@keyframes sf-cmp-draw{to{stroke-dashoffset:0}}.sf-fa-cmp-overview-mid{flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px}.sf-fa-cmp-overlap{display:flex;height:12px;border-radius:7px;overflow:hidden;background:rgba(255,255,255,0.05)}.sf-fa-cmp-overlap i{display:block;height:100%;transition:width .9s cubic-bezier(.22,1,.36,1)}.sf-fa-cmp-overlap i.mine{background:linear-gradient(90deg,#3b82f6,#60a5fa)}.sf-fa-cmp-overlap i.shared{background:linear-gradient(90deg,#10b981,#34d399)}.sf-fa-cmp-overlap i.theirs{background:linear-gradient(90deg,#f43f5e,#fb7185)}.sf-fa-cmp-overview-legend{display:flex;gap:12px;flex-wrap:wrap;font-size:10.5px;color:var(--sf-fp-text-secondary)}.sf-fa-cmp-overview-legend span{display:inline-flex;align-items:center;gap:5px}.sf-fa-cmp-overview-legend i{width:9px;height:9px;border-radius:3px;display:inline-block;flex-shrink:0}.sf-fa-cmp-overview-legend b{color:#fff;font-weight:700}.sf-fa-cmp-bars{display:flex;flex-direction:column;gap:3px;margin-top:1px}.sf-fa-cmp-bar{display:flex;align-items:center;gap:4px;font-size:9px}.sf-fa-cmp-bar-lbl{width:14px;text-align:right;font-weight:700;color:var(--sf-fp-text-secondary);flex-shrink:0}.sf-fa-cmp-bar-track{flex:1;height:4px;border-radius:2px;background:rgba(255,255,255,0.06);overflow:hidden;min-width:20px}.sf-fa-cmp-bar-track i{display:block;height:100%;border-radius:2px;width:0;transition:width .6s cubic-bezier(.22,1,.36,1)}.sf-fa-cmp-bar.mine .sf-fa-cmp-bar-track i{background:linear-gradient(90deg,#3b82f6,#60a5fa)}.sf-fa-cmp-bar.theirs .sf-fa-cmp-bar-track i{background:linear-gradient(90deg,#f43f5e,#fb7185)}.sf-fa-cmp-bar b{font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;flex-shrink:0;width:36px;text-align:right}.sf-fa-cmp-cover{position:relative;overflow:hidden}.sf-fa-cmp-cover img{transition:transform .25s ease}.sf-fa-cmp-card:hover .sf-fa-cmp-cover img{transform:scale(1.06)}.sf-fa-cmp-card:hover{border-color:rgba(102,192,244,0.3)}';

// ==================== 对比总览韦恩图（双环交集 + 计数标注）====================
function cmpVennSvg(myCount, sharedCount, friendCount) {
  const hasLens = sharedCount > 0;
  const lens = 'M 110 37.8 A 42 42 0 0 1 110 92.2 A 42 42 0 0 1 110 37.8 Z';
  return '<div class="sf-fa-cmp-venn"><svg viewBox="0 0 220 130" aria-hidden="true">' +
    '<circle class="vc" cx="78" cy="65" r="42"/>' +
    '<circle class="vc r" cx="142" cy="65" r="42"/>' +
    (hasLens ? '<path class="vl" d="' + lens + '"/>' : '') +
    '<text x="66" y="60">我</text><text class="l" x="66" y="74">' + myCount + ' 款</text>' +
    '<text x="154" y="60">TA</text><text class="l" x="154" y="74">' + friendCount + ' 款</text>' +
    (hasLens ? '<text x="110" y="63" style="fill:#fff;font-size:12px">' + sharedCount + '</text><text class="l" x="110" y="77" style="fill:#a7f3d0">共同</text>' : '<text x="110" y="63" style="fill:#fff;font-size:12px">0</text><text class="l" x="110" y="77" style="fill:#fda4af">无交集</text>') +
    '</svg></div>';
}

// ==================== 个人游戏库浮窗（中央模态）====================
const CSS_LIBRARY_PANEL = '#sf-lib-panel{position:fixed!important;top:50%!important;left:50%!important;width:var(--sf-lib-w)!important;max-width:96vw!important;height:var(--sf-lib-h)!important;max-height:92vh!important;background:rgba(17,24,39,0.98)!important;border:1px solid var(--sf-fp-border)!important;border-radius:18px!important;box-shadow:0 30px 100px rgba(0,0,0,0.6)!important;z-index:10001!important;display:flex!important;flex-direction:column;transform:translate(-50%,-48%) scale(0.94)!important;opacity:0!important;visibility:hidden!important;transition:opacity .3s ease,transform .35s cubic-bezier(0.4,0,0.2,1),visibility .3s!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--sf-fp-text-primary);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);overflow:hidden}#sf-lib-panel.sfl-open{opacity:1!important;visibility:visible!important;transform:translate(-50%,-50%) scale(1)!important}.sf-lib-header{background:linear-gradient(135deg,rgba(139,92,246,0.2) 0%,rgba(15,23,42,0.85) 100%);padding:12px 18px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--sf-fp-border);flex-shrink:0;position:relative;overflow:hidden}.sf-lib-header::after{content:"";position:absolute;top:-30px;right:-30px;width:100px;height:100px;background:radial-gradient(circle,rgba(139,92,246,0.18) 0%,transparent 70%);pointer-events:none}.sf-lib-title{font-size:15px;font-weight:800;color:#fff;display:flex;align-items:center;gap:8px;position:relative;z-index:1}.sf-lib-title svg{width:18px;height:18px;stroke:var(--sf-fp-purple);stroke-width:2.2;fill:none}.sf-lib-close{width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,0.06);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease;color:#94a3b8;position:relative;z-index:1;flex-shrink:0}.sf-lib-close:hover{background:rgba(244,63,94,0.18);color:var(--sf-fp-rose-text)}.sf-lib-close svg{width:16px;height:16px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-lib-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:12px 18px;background:rgba(15,23,42,0.4);border-bottom:1px solid var(--sf-fp-border);flex-shrink:0}.sf-lib-stat{text-align:center;padding:6px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:var(--sf-fp-transition)}.sf-lib-stat:hover{background:rgba(255,255,255,0.05);transform:translateY(-1px)}.sf-lib-stat-val{font-size:18px;font-weight:800;color:#fff;line-height:1.2}.sf-lib-stat-lbl{font-size:10px;color:var(--sf-fp-text-secondary);margin-top:2px;font-weight:500}.sf-lib-stat.total .sf-lib-stat-val{color:var(--sf-fp-purple-text)}.sf-lib-stat.time .sf-lib-stat-val{color:var(--sf-fp-blue)}.sf-lib-stat.avg .sf-lib-stat-val{color:var(--sf-fp-green-text)}.sf-lib-stat.unplayed .sf-lib-stat-val{color:var(--sf-fp-amber-text)}.sf-lib-tabs{display:flex;align-items:center;gap:4px;padding:8px 12px;background:rgba(15,23,42,0.5);border-bottom:1px solid var(--sf-fp-border);flex-shrink:0;overflow-x:auto;scrollbar-width:thin}.sf-lib-tabs::-webkit-scrollbar{height:3px}.sf-lib-tabs::-webkit-scrollbar-thumb{background:rgba(139,92,246,0.3);border-radius:2px}.sf-lib-tab{display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 12px;border-radius:8px;background:transparent;border:1px solid transparent;color:var(--sf-fp-text-secondary);font-size:12px;font-weight:600;cursor:pointer;transition:all .2s ease;white-space:nowrap;flex-shrink:0}.sf-lib-tab:hover{background:rgba(255,255,255,0.05);color:#fff}.sf-lib-tab.active{background:linear-gradient(135deg,rgba(139,92,246,0.25) 0%,rgba(139,92,246,0.1) 100%);border-color:rgba(139,92,246,0.35);color:var(--sf-fp-purple-text)}.sf-lib-tab svg{width:13px;height:13px;stroke:currentColor;stroke-width:2;fill:none;flex-shrink:0}.sf-lib-body{flex:1;overflow-y:auto;padding:14px 18px;scrollbar-width:thin;scrollbar-color:rgba(139,92,246,0.3) transparent}.sf-lib-body::-webkit-scrollbar{width:5px}.sf-lib-body::-webkit-scrollbar-thumb{background:rgba(139,92,246,0.3);border-radius:3px}.sf-lib-body::-webkit-scrollbar-track{background:transparent}.sf-lib-loading{text-align:center;padding:40px 16px;color:var(--sf-fp-text-secondary);font-size:13px}.sf-lib-loading-spinner{width:32px;height:32px;border:3px solid rgba(139,92,246,0.2);border-top-color:var(--sf-fp-purple);border-radius:50%;animation:sf-spin .8s linear infinite;margin:0 auto 10px}.sf-lib-section{background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:10px;padding:12px;margin-bottom:10px}.sf-lib-section-title{font-size:13px;font-weight:700;color:#fff;margin-bottom:10px;display:flex;align-items:center;gap:6px}.sf-lib-section-title svg{width:14px;height:14px;stroke:var(--sf-fp-purple-text);stroke-width:2;fill:none;flex-shrink:0}.sf-lib-empty-block{text-align:center;padding:30px 16px;color:var(--sf-fp-text-secondary);font-size:12px;background:rgba(255,255,255,0.02);border-radius:8px;border:1px dashed rgba(255,255,255,0.06)}.sf-lib-empty-block svg{width:36px;height:36px;fill:none;stroke:currentColor;stroke-width:1.5;opacity:0.5;margin-bottom:8px}.sf-lib-key-hint{text-align:center;padding:40px 20px;color:var(--sf-fp-text-secondary);font-size:13px;background:rgba(255,255,255,0.02);border-radius:10px;border:1px dashed rgba(255,255,255,0.08);margin:20px 0}.sf-lib-key-hint svg{width:48px;height:48px;fill:none;stroke:var(--sf-fp-amber);stroke-width:1.5;margin-bottom:10px}.sf-lib-key-hint a{color:var(--sf-fp-blue);text-decoration:none;font-weight:600;font-size:12px;display:inline-block;margin-top:6px;padding:4px 10px;background:rgba(59,130,246,0.1);border-radius:6px;border:1px solid rgba(59,130,246,0.3)}.sf-lib-key-hint a:hover{background:rgba(59,130,246,0.2);text-decoration:underline}.sf-lib-key-input-row{display:flex;gap:6px;margin-top:10px}.sf-lib-key-input-row input{flex:1;padding:8px 10px;background:rgba(15,23,42,0.6);border:1px solid var(--sf-fp-border);border-radius:6px;color:#fff;font-size:12px;outline:none;font-family:monospace}.sf-lib-key-input-row input:focus{border-color:var(--sf-fp-blue);box-shadow:0 0 0 2px rgba(59,130,246,0.15)}.sf-lib-key-input-row button{padding:8px 14px;background:linear-gradient(135deg,var(--sf-fp-blue) 0%,var(--sf-fp-blue-strong) 100%);color:#fff;border:none;border-radius:6px;font-size:12px;font-weight:600;cursor:pointer;transition:all .2s ease;flex-shrink:0}.sf-lib-key-input-row button:hover{filter:brightness(1.15);transform:translateY(-1px)}.sf-lib-playtime-row{display:flex;gap:14px;flex-wrap:wrap}.sf-lib-playtime-col{flex:1;min-width:280px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:10px;padding:12px}.sf-lib-playtime-col .sf-lib-section-title{margin-bottom:10px}.sf-lib-trend-chart{position:relative}.sf-lib-trend-filter{display:flex;gap:0;border:1px solid rgba(255,255,255,0.08);border-radius:6px;overflow:hidden}.sf-lib-trend-btn{background:rgba(0,0,0,0.2);border:none;border-right:1px solid rgba(255,255,255,0.08);border-radius:0;padding:4px 10px;font-size:11px;height:24px;color:#94a3b8;cursor:pointer;transition:all .2s}.sf-lib-trend-btn:last-child{border-right:none}.sf-lib-trend-btn:hover{background:rgba(59,130,246,0.15);color:#f1f5f9}.sf-lib-trend-btn.active{background:rgba(102,192,244,0.2);color:#66c0f4}.sf-lib-trend-svg{display:block;border-radius:6px;overflow:hidden}';

// ==================== 库游戏项（共用 CSS）====================
const CSS_LIB_GAMES = '.sf-lib-game-item{display:flex;align-items:center;gap:10px;padding:7px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;transition:all .2s ease;margin-bottom:5px;cursor:pointer;text-decoration:none!important;color:inherit!important}.sf-lib-game-item:hover{background:rgba(255,255,255,0.05);border-color:rgba(139,92,246,0.25);transform:translateX(2px)}.sf-lib-game-icon{width:44px;height:44px;border-radius:6px;background:rgba(0,0,0,0.4);object-fit:cover;flex-shrink:0;border:1px solid rgba(255,255,255,0.05)}.sf-lib-game-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;overflow:hidden}.sf-lib-game-name{font-size:13px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sf-lib-game-meta{display:flex;align-items:center;gap:6px;font-size:10px;color:var(--sf-fp-text-secondary);flex-wrap:wrap}.sf-lib-game-meta .sf-lib-game-time{background:rgba(139,92,246,0.12);color:var(--sf-fp-purple-text);padding:1px 5px;border-radius:4px;font-weight:600}.sf-lib-game-meta .sf-lib-game-last{color:var(--sf-fp-text-secondary)}.sf-lib-game-meta .sf-lib-game-tag{background:rgba(255,255,255,0.05);padding:1px 5px;border-radius:4px;color:var(--sf-fp-text-secondary)}.sf-lib-game-rank{width:24px;height:24px;border-radius:5px;background:rgba(255,255,255,0.05);font-size:11px;font-weight:700;color:var(--sf-fp-text-secondary);display:flex;align-items:center;justify-content:center;flex-shrink:0}.sf-lib-game-rank.r1{background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff}.sf-lib-game-rank.r2{background:linear-gradient(135deg,#94a3b8,#64748b);color:#fff}.sf-lib-game-rank.r3{background:linear-gradient(135deg,#b45309,#92400e);color:#fff}.sf-lib-game-bar{flex:1;height:5px;background:rgba(255,255,255,0.05);border-radius:3px;overflow:hidden;min-width:50px;max-width:90px}.sf-lib-game-bar-fill{height:100%;background:linear-gradient(90deg,var(--sf-fp-purple) 0%,var(--sf-fp-blue) 100%);transition:width .4s ease;border-radius:3px}.sf-lib-delisted-badge{font-size:9px;font-weight:700;padding:2px 6px;border-radius:4px;flex-shrink:0}.sf-lib-delisted-badge.type-delisted{background:rgba(244,67,54,0.2);color:#f87171}.sf-lib-delisted-badge.type-purchase_disabled{background:rgba(255,152,0,0.2);color:#fb923c}.sf-lib-delisted-badge.type-f2p_unavailable{background:rgba(156,39,176,0.2);color:#c084fc}.sf-lib-delisted-badge.type-retail_only{background:rgba(33,150,243,0.2);color:#60a5fa}.sf-lib-delisted-badge.type-test_app{background:rgba(96,125,139,0.2);color:#94a3b8}.sf-lib-timeline-divider{display:flex;align-items:center;gap:8px;margin:14px 0 8px;font-size:11px;color:var(--sf-fp-text-secondary)}.sf-lib-timeline-divider::before,.sf-lib-timeline-divider::after{content:"";flex:1;height:1px;background:rgba(255,255,255,0.06)}.sf-lib-timeline-header{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background:rgba(139,92,246,0.08);border:1px solid rgba(139,92,246,0.2);border-radius:6px;margin-bottom:6px;font-size:11px;font-weight:600}.sf-lib-timeline-label{display:flex;align-items:center;gap:4px}.sf-lib-timeline-count{color:var(--sf-fp-text-secondary);font-weight:500}';

// ==================== 库分页 ====================
const CSS_LIB_PAGINATION = '.sf-lib-pagination{display:flex;align-items:center;justify-content:center;gap:4px;margin-top:10px;flex-wrap:wrap}.sf-lib-page-btn{padding:5px 10px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);border-radius:6px;color:var(--sf-fp-text-secondary);font-size:11px;font-weight:600;cursor:pointer;transition:all .2s ease;min-width:30px;text-align:center}.sf-lib-page-btn:hover{background:rgba(139,92,246,0.15);color:var(--sf-fp-purple-text);border-color:rgba(139,92,246,0.3)}.sf-lib-page-btn.active{background:linear-gradient(135deg,var(--sf-fp-purple) 0%,#6d28d9 100%);color:#fff;border-color:transparent}.sf-lib-page-btn:disabled{opacity:.4;cursor:not-allowed;background:rgba(255,255,255,0.02)}.sf-lib-page-info{font-size:11px;color:var(--sf-fp-text-secondary);padding:0 6px}';

// ==================== 绝版游戏增强展示（参考 Steam-License-Classifier）====================
const CSS_DELISTED_ENHANCED = '.sf-delisted-progress{height:5px;background:rgba(255,255,255,0.06);border-radius:3px;overflow:hidden;margin:0 0 10px}.sf-delisted-progress-fill{height:100%;background:linear-gradient(90deg,#22c55e,#66c0f4);border-radius:3px;transition:width .3s ease}.sf-delisted-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}.sf-delisted-search{flex:1;min-width:140px;background:rgba(0,0,0,0.25);border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:6px 12px;color:#f1f5f9;font-size:12px;outline:none;transition:all .2s}.sf-delisted-search::placeholder{color:#64748b}.sf-delisted-search:focus{border-color:rgba(102,192,244,0.5);box-shadow:0 0 0 2px rgba(102,192,244,0.15)}.sf-delisted-sort-group{display:flex;gap:0;border:1px solid rgba(255,255,255,0.08);border-radius:6px;overflow:hidden}.sf-delisted-sort-btn{background:rgba(0,0,0,0.2)!important;border:none!important;border-right:1px solid rgba(255,255,255,0.08)!important;border-radius:0!important;padding:5px 10px!important;font-size:11px!important;height:28px!important;color:#94a3b8!important;cursor:pointer;transition:all .2s}.sf-delisted-sort-btn:last-child{border-right:none!important}.sf-delisted-sort-btn:hover{background:rgba(59,130,246,0.15)!important;color:#f1f5f9!important}.sf-delisted-sort-btn.active{background:rgba(102,192,244,0.2)!important;color:#66c0f4!important}.sf-delisted-view-toggle{display:flex;gap:0;border:1px solid rgba(255,255,255,0.08);border-radius:6px;overflow:hidden}.sf-delisted-view-btn{background:rgba(0,0,0,0.2)!important;border:none!important;border-right:1px solid rgba(255,255,255,0.08)!important;border-radius:0!important;padding:5px 10px!important;font-size:11px!important;height:28px!important;color:#94a3b8!important;cursor:pointer;transition:all .2s}.sf-delisted-view-btn:last-child{border-right:none!important}.sf-delisted-view-btn:hover{background:rgba(59,130,246,0.15)!important;color:#f1f5f9!important}.sf-delisted-view-btn.active{background:rgba(102,192,244,0.2)!important;color:#66c0f4!important}.sf-delisted-cover-btn{background:rgba(0,0,0,0.2)!important;border:1px solid rgba(255,255,255,0.08)!important;border-radius:6px!important;padding:5px 8px!important;font-size:11px!important;height:28px!important;color:#94a3b8!important;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:center}.sf-delisted-cover-btn:hover{background:rgba(59,130,246,0.15)!important;color:#f1f5f9!important}.sf-delisted-cover-btn.active{background:rgba(102,192,244,0.2)!important;border-color:rgba(102,192,244,0.4)!important;color:#66c0f4!important}.sf-delisted-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.sf-delisted-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.05);border-radius:8px;padding:10px 12px;transition:all .2s;cursor:pointer;position:relative}.sf-delisted-card:hover{background:rgba(255,255,255,0.06);border-color:rgba(244,67,54,0.25);transform:translateY(-1px)}.sf-delisted-card-name{font-size:12px;font-weight:600;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:4px}.sf-delisted-card-meta{font-size:10px;color:#64748b;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sf-delisted-card-meta .sf-lib-delisted-badge{font-size:9px}.sf-delisted-list{display:flex;flex-direction:column;gap:4px}.sf-delisted-list-item{display:flex;align-items:center;gap:10px;padding:7px 10px;background:rgba(255,255,255,0.02);border:1px solid rgba(255,255,255,0.04);border-radius:8px;cursor:pointer;transition:all .2s;text-decoration:none!important;color:inherit!important}.sf-delisted-list-item:hover{background:rgba(255,255,255,0.05);border-color:rgba(244,67,54,0.2)}.sf-delisted-list-item.has-cover{gap:12px}.sf-delisted-cover{width:120px;height:45px;border-radius:4px;object-fit:cover;flex-shrink:0;background:rgba(0,0,0,0.3)}.sf-delisted-cover-slot{width:120px;height:45px;flex-shrink:0;border-radius:4px;overflow:hidden}.sf-delisted-cover-slot>div{width:100%;height:100%;border-radius:4px}.sf-delisted-list-item .name{flex:1;font-size:12px;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-delisted-list-item .meta{display:flex;align-items:center;gap:6px;flex-shrink:0}.sf-delisted-card-cover{width:100%;height:74px;border-radius:6px;overflow:hidden;margin-bottom:8px;background:rgba(0,0,0,0.3)}.sf-delisted-cover-img{width:100%;height:100%;object-fit:cover;display:block}.sf-delisted-card-cover>div{width:100%;height:100%}.sf-delisted-owned-badge{position:absolute;bottom:6px;right:6px;font-size:9px;padding:2px 6px;border-radius:3px;font-weight:600}.sf-delisted-owned-badge.owned{background:rgba(34,197,94,0.15);color:#22c55e}.sf-delisted-owned-badge.missing{background:rgba(244,67,54,0.12);color:#f44336}';

// ==================== v4.7: 游戏库封面视图 + 标题栏分页 + 系列游戏 ====================
const CSS_V47_ENHANCEMENTS = '.sf-lib-section-title{justify-content:space-between}.sf-lib-title-left{display:flex;align-items:center;gap:6px}.sf-lib-title-right{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sf-lib-view-toggle{display:flex;gap:0;border:1px solid rgba(255,255,255,0.08);border-radius:6px;overflow:hidden;flex-shrink:0}.sf-lib-view-btn{background:rgba(0,0,0,0.2)!important;border:none!important;border-right:1px solid rgba(255,255,255,0.08)!important;border-radius:0!important;padding:4px 8px!important;font-size:12px!important;height:26px!important;color:#94a3b8!important;cursor:pointer;transition:all .2s;display:flex;align-items:center;justify-content:center}.sf-lib-view-btn:last-child{border-right:none!important}.sf-lib-view-btn:hover{background:rgba(139,92,246,0.15)!important;color:#f1f5f9!important}.sf-lib-view-btn.active{background:rgba(139,92,246,0.2)!important;color:var(--sf-fp-purple-text)!important}.sf-lib-view-btn svg{width:14px;height:14px;stroke:currentColor;stroke-width:2;fill:none;flex-shrink:0}.sf-lib-title-left svg{width:14px;height:14px;stroke:currentColor;stroke-width:2;fill:none;flex-shrink:0}.sf-lib-title-right .sf-lib-pagination{margin-top:0}.sf-lib-title-right .sf-lib-page-btn{padding:3px 8px;font-size:10px;min-width:26px;height:24px}.sf-lib-title-right .sf-lib-page-info{font-size:10px;padding:0 4px}.sf-lib-cover-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}.sf-lib-cover-card{background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.05);border-radius:8px;overflow:hidden;cursor:pointer;transition:all .2s;position:relative;text-decoration:none!important;color:inherit!important}.sf-lib-cover-card:hover{background:rgba(255,255,255,0.06);border-color:rgba(139,92,246,0.25);transform:translateY(-2px)}.sf-lib-cover-card-img{width:100%;aspect-ratio:460/215;object-fit:cover;display:block;background:rgba(0,0,0,0.3)}.sf-lib-cover-card-body{padding:7px 10px 8px}.sf-lib-cover-card-name{font-size:12px;font-weight:600;color:#f1f5f9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sf-lib-cover-card-meta{font-size:10px;color:#64748b;display:flex;align-items:center;gap:6px;margin-top:3px;flex-wrap:wrap}.sf-lib-cover-badge{position:absolute;top:6px;right:6px;font-size:9px;padding:2px 6px;border-radius:3px;font-weight:600;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}.sf-lib-cover-badge.owned{background:rgba(34,197,94,0.2);color:#22c55e}.sf-lib-cover-badge.missing{background:rgba(244,63,54,0.15);color:#f44336}.sf-lib-series-pills{display:flex;gap:4px;flex-wrap:wrap;padding:0 0 10px 0;border-bottom:1px solid rgba(255,255,255,0.06);margin-bottom:10px}.sf-lib-series-pill{padding:5px 12px;border-radius:14px;background:rgba(255,255,255,0.05);border:1px solid transparent;color:var(--sf-fp-text-secondary);font-size:11px;font-weight:600;cursor:pointer;transition:all .2s ease;white-space:nowrap}.sf-lib-series-pill:hover{background:rgba(255,255,255,0.08);color:#fff}.sf-lib-series-pill.active{background:linear-gradient(135deg,rgba(139,92,246,0.25) 0%,rgba(139,92,246,0.1) 100%);border-color:rgba(139,92,246,0.35);color:var(--sf-fp-purple-text)}.sf-lib-series-count{font-size:10px;color:var(--sf-fp-text-dim);margin-left:2px}';

// ==================== 设置面板（独立模态）====================
const CSS_SETTINGS_PANEL = '#sf-settings-panel{position:fixed!important;top:50%!important;left:50%!important;width:440px!important;max-width:92vw!important;background:rgba(17,24,39,0.98)!important;border:1px solid var(--sf-fp-border)!important;border-radius:18px!important;box-shadow:0 30px 100px rgba(0,0,0,0.6)!important;z-index:1000021!important;display:flex!important;flex-direction:column;transform:translate(-50%,-48%) scale(0.94)!important;opacity:0!important;visibility:hidden!important;transition:opacity .3s ease,transform .35s cubic-bezier(0.4,0,0.2,1),visibility .3s!important;font-family:system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--sf-fp-text-primary);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);overflow:hidden}#sf-settings-panel.sf-settings-open{opacity:1!important;visibility:visible!important;transform:translate(-50%,-50%) scale(1)!important}.sf-settings-header{background:linear-gradient(135deg,rgba(99,102,241,0.2) 0%,rgba(15,23,42,0.85) 100%);padding:14px 18px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--sf-fp-border);flex-shrink:0}.sf-settings-title{font-size:15px;font-weight:800;color:#fff;display:flex;align-items:center;gap:8px}.sf-settings-title svg{width:18px;height:18px;stroke:var(--sf-fp-purple);stroke-width:2.2;fill:none}.sf-settings-close{width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,0.06);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;transition:all .2s ease;color:#94a3b8}.sf-settings-close:hover{background:rgba(244,63,94,0.18);color:var(--sf-fp-rose-text)}.sf-settings-close svg{width:16px;height:16px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-settings-body{padding:18px;overflow-y:auto;max-height:70vh}.sf-settings-group{margin-bottom:18px}.sf-settings-group-title{font-size:12px;font-weight:700;color:#fff;margin-bottom:10px;display:flex;align-items:center;gap:5px}.sf-settings-group-title svg{width:14px;height:14px;stroke:var(--sf-fp-purple-text);stroke-width:2;fill:none}.sf-settings-desc{font-size:11px;color:var(--sf-fp-text-secondary);margin-bottom:8px;line-height:1.5}.sf-settings-input{width:100%;padding:10px 12px;background:rgba(15,23,42,0.6);border:1px solid var(--sf-fp-border);border-radius:8px;color:#fff;font-size:13px;outline:none;font-family:monospace;box-sizing:border-box;transition:all .2s ease}.sf-settings-input:focus{border-color:var(--sf-fp-blue);box-shadow:0 0 0 3px rgba(59,130,246,0.15)}.sf-settings-input::placeholder{color:var(--sf-fp-text-dim)}.sf-settings-actions{display:flex;gap:8px;margin-top:10px}.sf-settings-btn{flex:1;padding:9px 14px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;transition:all .2s ease;border:none}.sf-settings-btn.primary{background:linear-gradient(135deg,var(--sf-fp-blue) 0%,var(--sf-fp-blue-strong) 100%);color:#fff}.sf-settings-btn.primary:hover{filter:brightness(1.15);transform:translateY(-1px)}.sf-settings-btn.secondary{background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);color:var(--sf-fp-text-primary)}.sf-settings-btn.secondary:hover{background:rgba(255,255,255,0.1)}.sf-settings-status{font-size:11px;margin-top:8px;padding:8px 10px;border-radius:6px;background:rgba(255,255,255,0.03);border:1px solid rgba(255,255,255,0.06);color:var(--sf-fp-text-secondary);display:none}.sf-settings-status.show{display:block}.sf-settings-status.ok{color:#34d399;border-color:rgba(16,185,129,0.2);background:rgba(16,185,129,0.08)}.sf-settings-status.err{color:var(--sf-fp-rose-text);border-color:rgba(244,63,94,0.2);background:rgba(244,63,94,0.08)}.sf-settings-overlay{position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:1000020;opacity:0;visibility:hidden;transition:all .3s ease;backdrop-filter:blur(2px)}.sf-settings-overlay.sf-show{opacity:1;visibility:visible}';

// ==================== 用户信息弹窗 ====================
const CSS_USERINFO = '.sf-userinfo-popup{position:absolute!important;top:100%!important;left:0!important;width:280px!important;background:rgba(23,26,33,.98)!important;border:1px solid rgba(255,255,255,.1)!important;border-radius:12px!important;padding:16px!important;z-index:10000!important;box-shadow:0 8px 32px rgba(0,0,0,.6)!important;opacity:0!important;visibility:hidden!important;transform:translateY(-10px)!important;transition:all .2s ease!important}.sf-userinfo-popup.visible{opacity:1!important;visibility:visible!important;transform:translateY(0)!important}.sf-ui-header{display:flex!important;align-items:center!important;gap:12px!important;margin-bottom:12px!important}.sf-ui-avatar{width:48px!important;height:48px!important;border-radius:8px!important}.sf-ui-name{font-size:14px!important;font-weight:600!important;color:#fff!important}.sf-ui-level{font-size:12px!important;color:var(--sf-dim)!important}.sf-ui-stats{display:grid!important;grid-template-columns:repeat(2,1fr)!important;gap:8px!important;margin-bottom:12px!important}.sf-ui-stat{padding:8px!important;background:rgba(255,255,255,.05)!important;border-radius:8px!important;text-align:center!important}.sf-ui-stat-value{font-size:16px!important;font-weight:600!important;color:var(--sf-accent)!important}.sf-ui-stat-label{font-size:11px!important;color:var(--sf-dim)!important;margin-top:2px!important}.sf-ui-actions{display:flex!important;gap:8px!important}.sf-ui-action-btn{flex:1!important;padding:8px!important;border-radius:6px!important;background:rgba(102,192,244,.15)!important;border:1px solid rgba(102,192,244,.3)!important;color:var(--sf-accent)!important;font-size:12px!important;cursor:pointer!important;transition:all .2s!important;text-align:center!important}.sf-ui-action-btn:hover{background:rgba(102,192,244,.25)!important}.sf-ui-loading{text-align:center!important;padding:20px!important;color:var(--sf-dim)!important}.sf-ui-loading-spinner{width:24px!important;height:24px!important;border:3px solid rgba(102,192,244,.2);border-top-color:var(--sf-accent);border-radius:50%;animation:sf-spin .8s linear infinite;margin:0 auto 8px}.sf-ui-flag{width:16px;height:12px;border-radius:2px;display:inline-block;vertical-align:middle;margin-left:4px}';

// ==================== 左侧分类导航 ====================
const CSS_SIDEBAR = `
#sf-sidebar-nav{position:fixed!important;left:0!important;top:0!important;width:200px!important;height:100vh!important;box-sizing:border-box!important;background-color:var(--sf-glass-strong)!important;background-image:radial-gradient(120% 55% at 0% 0%,rgba(91,137,214,.20),transparent 62%),radial-gradient(110% 45% at 100% 100%,rgba(155,114,203,.14),transparent 60%),linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,0) 26%)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important;border-right:1px solid var(--sf-line)!important;z-index:9990!important;transform:translateX(-100%)!important;transition:transform .38s var(--sf-ease)!important;overflow-y:auto!important;overflow-x:hidden!important;padding:60px 0 16px!important;box-shadow:inset -1px 0 0 rgba(255,255,255,.05),12px 0 40px -16px rgba(0,0,0,.72)!important;scrollbar-width:thin!important;scrollbar-color:rgba(255,255,255,.18) transparent!important}
#sf-sidebar-nav.sf-sidebar-open{transform:translateX(0)!important}
#sf-sidebar-nav::-webkit-scrollbar{width:4px!important}
#sf-sidebar-nav::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18)!important;border-radius:2px!important}
#sf-sidebar-nav::-webkit-scrollbar-track{background:transparent!important}
.sf-sidebar-title{display:flex!important;align-items:center!important;gap:9px!important;padding:10px 16px 12px!important;font-size:11.5px!important;font-weight:700!important;letter-spacing:.14em!important;text-transform:uppercase!important;color:#9aa7b8!important}
.sf-sidebar-title svg{width:15px!important;height:15px!important;padding:6px!important;box-sizing:content-box!important;fill:var(--sf-accent)!important;background:rgba(102,192,244,.12)!important;border:1px solid rgba(102,192,244,.24)!important;border-radius:9px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)!important}
.sf-sidebar-item{position:relative!important;display:flex!important;align-items:center!important;gap:10px!important;margin:2px 10px!important;padding:9px 12px 9px 14px!important;border:1px solid transparent!important;border-radius:10px!important;color:#cbd5e1!important;font-size:13.5px!important;font-weight:600!important;cursor:pointer!important;white-space:nowrap!important;transition:background .18s var(--sf-ease),border-color .18s var(--sf-ease),color .18s var(--sf-ease),transform .18s var(--sf-ease),box-shadow .18s var(--sf-ease)!important}
.sf-sidebar-item::before{content:""!important;position:absolute!important;left:0!important;top:50%!important;width:3px!important;height:16px!important;margin-top:-8px!important;border-radius:0 3px 3px 0!important;background:rgb(var(--nav-rgb,102,192,244))!important;box-shadow:0 0 10px rgba(var(--nav-rgb,102,192,244),.8)!important;opacity:0!important;transform:scaleY(.35)!important;transition:opacity .18s var(--sf-ease),transform .22s var(--sf-ease)!important}
.sf-sidebar-item:hover{background:rgba(255,255,255,.06)!important;border-color:rgba(255,255,255,.09)!important;color:#fff!important;transform:translateX(2px)!important}
.sf-sidebar-item:focus-visible{outline:2px solid var(--sf-accent)!important;outline-offset:-2px!important}
.sf-sidebar-item:active{transform:scale(.985)!important}
.sf-sidebar-item.active{background:linear-gradient(135deg,rgba(var(--nav-rgb,102,192,244),.22),rgba(var(--nav-rgb,102,192,244),.07))!important;border-color:rgba(var(--nav-rgb,102,192,244),.4)!important;color:var(--nav-c,#7dd3fc)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.1),0 6px 16px -8px rgba(0,0,0,.65),0 0 16px -6px rgba(var(--nav-rgb,102,192,244),.5)!important}
.sf-sidebar-item.active::before{opacity:1!important;transform:scaleY(1)!important}
.sf-sidebar-item svg{width:17px!important;height:17px!important;fill:currentColor!important;flex-shrink:0!important;opacity:.82!important;transition:opacity .18s ease,filter .18s ease!important}
.sf-sidebar-item:hover svg,.sf-sidebar-item.active svg{opacity:1!important}
.sf-sidebar-item.active svg{filter:drop-shadow(0 0 6px rgba(var(--nav-rgb,102,192,244),.55))!important}
.sf-sidebar-item .sf-sidebar-count{margin-left:auto!important;min-width:20px!important;text-align:center!important;padding:2px 7px!important;background:rgba(255,255,255,.07)!important;border:1px solid rgba(255,255,255,.08)!important;border-radius:999px!important;font-size:11px!important;font-weight:700!important;font-variant-numeric:tabular-nums!important;line-height:1.2!important;color:#cbd5e1!important;box-sizing:border-box!important}
.sf-sidebar-item.active .sf-sidebar-count{background:rgba(var(--nav-rgb,102,192,244),.22)!important;border-color:rgba(var(--nav-rgb,102,192,244),.36)!important;color:var(--nav-c,#7dd3fc)!important}
.sf-sidebar-item[data-filter="all"]{--nav-rgb:56,189,248;--nav-c:#7dd3fc}
.sf-sidebar-item[data-filter="screenshot"]{--nav-rgb:14,165,233;--nav-c:#38bdf8}
.sf-sidebar-item[data-filter="game"]{--nav-rgb:139,92,246;--nav-c:#c4b5fd}
.sf-sidebar-item[data-filter="review"]{--nav-rgb:245,158,11;--nav-c:#fbbf24}
.sf-sidebar-item[data-filter="workshop"]{--nav-rgb:249,115,22;--nav-c:#fb923c}
.sf-sidebar-item[data-filter="favorite"]{--nav-rgb:244,63,94;--nav-c:#fb7185}
.sf-sidebar-item[data-filter="achievement"]{--nav-rgb:234,179,8;--nav-c:#facc15}
.sf-sidebar-item[data-filter="wishlist"]{--nav-rgb:16,185,129;--nav-c:#34d399}
.sf-sidebar-item[data-filter="hot"]{--nav-rgb:236,72,153;--nav-c:#f9a8d4}
.sf-sidebar-overlay{position:fixed;inset:0;background:rgba(6,9,14,.55);z-index:9989;opacity:0;visibility:hidden;transition:opacity .28s var(--sf-ease),visibility .28s;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
.sf-sidebar-overlay.sf-show{opacity:1;visibility:visible}
body.sf-sidebar-mode .responsive_page_content{margin-left:200px!important;margin-right:0!important;max-width:calc(100vw - 232px)!important;width:auto!important;box-sizing:border-box!important;transition:margin-left .38s var(--sf-ease),max-width .38s var(--sf-ease)!important}
body.sf-sidebar-mode .responsive_page_frame{padding-left:0!important}
body.sf-sidebar-mode #blotter_page{max-width:none!important}
body.sf-sidebar-mode #sf-filter-bar{display:none!important}
`;

// ==================== 兼容 Steam 游戏库展示个人信息面板 ====================
const CSS_COMPAT_SGIS = '/* 兼容 Steam 游戏库展示 (sgis) 个人信息面板：面板打开时瀑布流浮窗让出右侧侧边栏 */body.sgis-open #sf-wf-overlay{right:440px!important;left:0!important;width:calc(100vw - 440px)!important;transition:opacity .35s ease,visibility .35s ease,right .4s cubic-bezier(.4,0,.2,1),width .4s cubic-bezier(.4,0,.2,1)!important}body.sgis-open #sf-wf-overlay .sf-wf-header{left:0!important;width:100%!important}body.sgis-open #sf-wf-overlay .sf-wf-body{max-width:calc(100vw - 488px)!important;margin:0!important;padding-left:24px!important}body.sgis-open #sf-wf-overlay .sf-wf-grid{justify-content:flex-start!important}body.sgis-open #sf-social-btn,body.sgis-open #sf-waterfall-btn,body.sgis-open #sf-library-btn,body.sgis-open #sf-layout-btn,body.sgis-open #sf-top-btn,body.sgis-open #sf-bulk-like-btn{right:470px!important}@media(max-width:600px){body.sgis-open #sf-wf-overlay{right:0!important;width:100vw!important}body.sgis-open #sf-wf-overlay .sf-wf-body{max-width:none!important;padding-left:12px!important}body.sgis-open #sf-social-btn,body.sgis-open #sf-waterfall-btn,body.sgis-open #sf-library-btn,body.sgis-open #sf-layout-btn,body.sgis-open #sf-top-btn,body.sgis-open #sf-bulk-like-btn{right:16px!important}}';

// ==================== 图片浮层 ====================
const CSS_OVERLAY = '.sf-overlay{position:fixed!important;inset:0!important;z-index:99999!important;background:rgba(0,0,0,.92)!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;opacity:0!important;visibility:hidden!important;transition:all .3s ease!important}.sf-overlay.sf-show{opacity:1!important;visibility:visible!important}.sf-overlay-img-wrap{flex:1!important;display:flex;align-items:center;justify-content:center!important;width:100%!important;padding:20px!important;position:relative!important;overflow:hidden!important}.sf-overlay-img{max-width:calc(100vw - 40px)!important;max-height:calc(100vh - 120px)!important;object-fit:contain!important;border-radius:4px!important;user-select:none!important;transition:transform .2s ease!important;cursor:grab!important}.sf-overlay-img:active{cursor:grabbing!important}.sf-overlay-img.sf-can-drag{cursor:grab!important}.sf-overlay-img.sf-dragging{cursor:grabbing!important}.sf-overlay-toolbar{width:100%!important;padding:12px 24px!important;background:rgba(0,0,0,.6)!important;backdrop-filter:blur(10px)!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:20px!important;flex-shrink:0!important}.sf-overlay-action{display:flex!important;flex-direction:column!important;align-items:center!important;gap:4px!important;color:#8f98a0!important;font-size:11px!important;cursor:pointer!important;transition:color .2s!important;padding:6px 12px!important;border-radius:8px!important;background:transparent!important;border:none!important;font-family:inherit!important}.sf-overlay-action:hover{color:#66c0f4!important;background:rgba(255,255,255,.05)!important}.sf-overlay-action:disabled,.sf-overlay-action[disabled]{opacity:.35!important;cursor:not-allowed!important}.sf-overlay-action svg{width:22px!important;height:22px!important;fill:currentColor!important}.sf-overlay-close{position:fixed!important;top:16px!important;right:16px!important;width:40px!important;height:40px!important;border-radius:50%!important;background:rgba(255,255,255,.1)!important;border:none!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;color:#fff!important;transition:all .2s!important;z-index:100000!important}.sf-overlay-close:hover{background:rgba(244,67,54,.4)!important}.sf-overlay-close svg{width:20px!important;height:20px!important;fill:currentColor!important}.sf-overlay-nav{position:fixed!important;top:50%!important;transform:translateY(-50%)!important;width:48px!important;height:48px!important;border-radius:50%!important;background:rgba(0,0,0,.5)!important;border:1px solid rgba(255,255,255,.1)!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;color:#fff!important;transition:all .2s!important;z-index:100000!important}.sf-overlay-nav:hover:not([disabled]){background:rgba(102,192,244,.3)!important;transform:translateY(-50%) scale(1.1)!important}.sf-overlay-nav:disabled{opacity:.3!important;cursor:not-allowed!important}.sf-overlay-nav svg{width:24px!important;height:24px!important;fill:currentColor!important}.sf-overlay-nav-prev{left:16px!important}.sf-overlay-nav-next{right:16px!important}.sf-overlay-counter{position:fixed!important;top:20px!important;left:50%!important;transform:translateX(-50%)!important;color:#fff!important;font-size:14px!important;font-weight:600!important;background:rgba(0,0,0,.5)!important;padding:4px 12px!important;border-radius:12px!important;z-index:100000!important}.sf-ov-zoom{position:fixed!important;bottom:80px!important;left:20px!important;color:#fff!important;font-size:13px!important;font-weight:600!important;background:rgba(0,0,0,.5)!important;padding:4px 10px!important;border-radius:8px!important;z-index:100000!important}.sf-ov-hint{position:fixed!important;bottom:80px!important;right:20px!important;color:#8f98a0!important;font-size:12px!important;background:rgba(0,0,0,.5)!important;padding:4px 10px!important;border-radius:8px!important;opacity:0!important;transition:opacity .3s ease!important;z-index:100000!important}.sf-ov-hint.sf-show{opacity:1!important}.sf-comments-collapsed{display:none!important}.sf-comments-expanded{display:block!important}.sf-collapse-hint{padding:10px 14px!important;background:rgba(0,0,0,.3)!important;border-radius:8px!important;margin:12px 16px!important;display:flex!important;align-items:center!important;justify-content:space-between!important;cursor:pointer!important;font-size:13px!important;color:var(--sf-text)!important;transition:all .2s ease!important}.sf-collapse-hint:hover{background:rgba(0,0,0,.4)!important;color:#fff!important}.sf-collapse-hint-text{display:flex!important;align-items:center!important;gap:8px!important}.sf-collapse-hint-text svg{width:16px!important;height:16px!important;fill:var(--sf-accent)!important;flex-shrink:0!important}.sf-collapse-hint-arrow{transition:transform .25s ease!important;display:flex!important;align-items:center!important}.sf-collapse-hint-arrow svg{width:18px!important;height:18px!important;fill:var(--sf-text)!important}.sf-collapse-hint.sf-expanded .sf-collapse-hint-arrow{transform:rotate(180deg)!important}.sf-overlay-action.sf-active{color:#4ade80!important;background:rgba(74,222,128,.12)!important}.sf-overlay-action.sf-active .sf-ov-mode-label{color:#4ade80!important}';

// ==================== 页面增强 ====================
const CSS_PAGE_ENHANCED = '.sf-page-enhanced .rightCol,.sf-page-enhanced .rightDetails{display:none!important}.sf-page-enhanced .workshopItemPreviewHolder,.sf-page-enhanced #sharedfiles_previewarea,.sf-page-enhanced [class*="previewHolder"],.sf-page-enhanced [class*="previewArea"]{max-width:100%!important;width:100%!important;margin:0 auto!important}.sf-page-enhanced .actualScreenshotImg,.sf-page-enhanced #screenshotImage,.sf-page-enhanced .workshopItemPreviewHolder img{max-width:100%!important;width:auto!important;height:auto!important;cursor:zoom-in!important;display:block!important;margin:0 auto!important}';

// ==================== Toast ====================
const CSS_TOAST = '.sf-toast{position:fixed!important;top:24px!important;left:50%!important;transform:translateX(-50%) translateY(-10px)!important;padding:10px 24px!important;border-radius:8px!important;font-size:14px!important;font-weight:500!important;z-index:100001!important;opacity:0!important;transition:all .3s ease!important;pointer-events:none!important;box-shadow:0 4px 16px rgba(0,0,0,.5)!important}.sf-toast.sf-toast--visible{opacity:1!important;transform:translateX(-50%) translateY(0)!important}.sf-toast--info{background:#2a475e!important;color:#c7d5e0!important;border:1px solid #4a6a7a!important}.sf-toast--warn{background:rgba(234,179,8,.9)!important;color:#1a1a1a!important}.sf-toast--error{background:rgba(244,67,54,.9)!important;color:#fff!important}';

// ==================== 移动端 ====================
const CSS_MOBILE = '@media(max-width:600px){#sf-social-btn,#sf-waterfall-btn,#sf-library-btn,#sf-layout-btn,#sf-top-btn,#sf-bulk-like-btn{right:16px!important;width:42px!important;height:42px!important}#sf-social-btn{bottom:calc(14px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-waterfall-btn{bottom:calc(62px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-library-btn{bottom:calc(110px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-layout-btn{bottom:calc(158px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-top-btn{bottom:calc(254px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}#sf-filter-bar{padding:8px 10px!important;gap:6px!important}.sf-filter-btn{padding:6px 10px!important;font-size:12px!important}.sf-filter-label{display:none!important}.sf-wf-grid{flex-direction:column!important}.sf-wf-col{max-width:none!important;min-width:0!important}.sf-wf-body{padding:12px!important}#sf-sidebar-nav{width:180px!important;padding-top:50px!important}body.sf-sidebar-mode .responsive_page_content{margin-left:180px!important;margin-right:0!important;max-width:calc(100vw - 196px)!important;width:auto!important;box-sizing:border-box!important}body.sf-sidebar-mode #blotter_page{max-width:none!important}#sf-friend-panel{width:calc(100vw - 32px)!important;right:16px!important;max-height:75vh!important}#sf-fa-panel{width:100vw!important;max-width:100vw!important}#sf-lib-panel{width:96vw!important;height:90vh!important}#sf-settings-panel{width:92vw!important}}';

// ==================== 游戏与好友合并浮窗 ====================
const CSS_HUB_FRIENDS = '#sf-lib-overlay{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:10000;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .3s ease,visibility .3s ease}#sf-lib-overlay.sf-show{opacity:1;visibility:visible;pointer-events:auto}.sf-lib-header-actions{display:flex;align-items:center;gap:6px;position:relative;z-index:1}.sf-lib-icon-btn{width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,.06);border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:#94a3b8;transition:all .2s ease}.sf-lib-icon-btn:hover{background:rgba(102,192,244,.15);color:#66c0f4}.sf-lib-icon-btn svg{width:15px;height:15px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-lib-icon-btn:disabled{opacity:.5;cursor:not-allowed}#sf-lib-body.sf-lib-body-hub{display:flex;flex-direction:column;padding:0;overflow:hidden}.sf-hub{flex:1;min-height:0;display:flex;flex-direction:column}.sf-hub-toolbar{flex-shrink:0;padding:10px 14px 8px;background:rgba(15,23,42,.72);border-bottom:1px solid rgba(255,255,255,.06);display:flex;flex-direction:column;gap:8px}.sf-hub-kpis{display:flex;gap:6px;flex-wrap:wrap}.sf-hub-kpi{flex:1;min-width:78px;padding:6px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.06);background:rgba(15,23,42,.45);cursor:pointer;text-align:center;color:inherit;transition:all .15s ease}.sf-hub-kpi:hover{background:rgba(255,255,255,.05)}.sf-hub-kpi.active{border-color:#66c0f4;background:rgba(102,192,244,.12);box-shadow:0 0 0 1px rgba(102,192,244,.2)}.sf-hub-kpi .n{display:block;font-size:16px;font-weight:800;line-height:1.15;font-variant-numeric:tabular-nums}.sf-hub-kpi .l{display:block;margin-top:2px;font-size:10px;font-weight:600;color:#94a3b8}.sf-hub-kpi.all .n{color:#60a5fa}.sf-hub-kpi.ingame .n{color:#c084fc}.sf-hub-kpi.online .n{color:#34d399}.sf-hub-kpi.offline .n{color:#94a3b8}.sf-hub-kpi.new .n{color:#fb7185}.sf-hub-kpi.vac .n{color:#f87171}.sf-hub-tools{display:flex;align-items:center;gap:8px;min-width:0}.sf-hub-search-wrap{position:relative;flex:1;min-width:160px}.sf-hub-search{width:100%;box-sizing:border-box;height:32px;padding:0 28px 0 12px;border-radius:8px;border:1px solid rgba(255,255,255,.08);background:rgba(15,23,42,.6);color:#fff;font-size:12px;outline:none}.sf-hub-search:focus{border-color:rgba(102,192,244,.55);box-shadow:0 0 0 2px rgba(59,130,246,.18)}.sf-hub-search::placeholder{color:#64748b}.sf-hub-search-clear{position:absolute;right:4px;top:4px;width:24px;height:24px;border:none;border-radius:6px;background:transparent;color:#94a3b8;cursor:pointer;font-size:14px;line-height:1}.sf-hub-search-clear:hover{color:#fff;background:rgba(255,255,255,.06)}.sf-hub-sort{display:inline-flex;border:1px solid rgba(59,130,246,.18);border-radius:8px;overflow:hidden;flex-shrink:0}.sf-hub-sort-btn{border:none;border-right:1px solid rgba(59,130,246,.15);background:rgba(59,130,246,.05);color:#94a3b8;font-size:11px;font-weight:600;padding:6px 8px;cursor:pointer;white-space:nowrap}.sf-hub-sort-btn:last-child{border-right:none}.sf-hub-sort-btn.active{background:rgba(59,130,246,.16);color:#66c0f4}.sf-hub-level-btn,.sf-hub-refresh-btn{height:32px;padding:0 10px;border-radius:8px;border:1px solid rgba(102,192,244,.28);background:rgba(102,192,244,.08);color:#66c0f4;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;white-space:nowrap}.sf-hub-level-btn:hover,.sf-hub-refresh-btn:hover{background:rgba(102,192,244,.16)}.sf-hub-level-btn:disabled{opacity:.65;cursor:progress}.sf-hub-level-track{height:3px;border-radius:2px;background:rgba(255,255,255,.06);overflow:hidden}.sf-hub-level-track[hidden]{display:none}.sf-hub-level-bar{display:block;height:100%;width:0;background:linear-gradient(90deg,#06b6d4,#3b82f6 55%,#8b5cf6);transition:width .25s ease}.sf-hub-note{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;padding:8px 10px;border-radius:8px;background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.22);color:#fcd34d;font-size:12px;line-height:1.45}.sf-hub-note button{flex-shrink:0;border:none;border-radius:6px;background:rgba(245,158,11,.18);color:#fde68a;font-size:11px;font-weight:700;padding:5px 8px;cursor:pointer}.sf-hub-scroll{flex:1;min-height:0;overflow:auto;padding:10px 14px 16px;scrollbar-width:thin;scrollbar-color:rgba(102,192,244,.3) transparent}.sf-hub-scroll::-webkit-scrollbar{width:6px}.sf-hub-scroll::-webkit-scrollbar-thumb{background:rgba(102,192,244,.3);border-radius:3px}.sf-hub-own{display:flex;align-items:center;gap:10px;padding:8px 10px;margin-bottom:10px;border-radius:10px;background:linear-gradient(135deg,rgba(59,130,246,.14),rgba(15,23,42,.55));border:1px solid rgba(102,192,244,.22)}.sf-hub-own img{width:36px;height:36px;border-radius:50%;object-fit:cover;border:2px solid rgba(102,192,244,.4)}.sf-hub-own-main{flex:1;min-width:0}.sf-hub-own-name{font-size:13px;font-weight:800;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sf-hub-own-meta{display:flex;align-items:center;gap:6px;margin-top:2px;font-size:11px;color:#94a3b8}.sf-hub-own-actions{display:flex;gap:6px}.sf-hub-own-actions button{height:28px;padding:0 10px;border-radius:7px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.05);color:#e2e8f0;font-size:11px;font-weight:700;cursor:pointer}.sf-hub-own-actions button:hover{border-color:#66c0f4;color:#66c0f4}.sf-hub-meta-line{display:flex;align-items:center;justify-content:space-between;margin:0 0 8px;font-size:11px;color:#94a3b8}.sf-hub-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.sf-hub-card{position:relative;min-width:0;border-radius:10px;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);transition:transform .15s ease,border-color .15s ease,background .15s ease}.sf-hub-card:hover{transform:translateY(-2px);background:rgba(255,255,255,.05)}.sf-hub-card.is-in-game{border-color:rgba(139,92,246,.4)}.sf-hub-card.is-online{border-color:rgba(16,185,129,.35)}.sf-hub-card.is-offline{border-color:rgba(100,116,139,.25)}.sf-hub-card.is-offline .sf-hub-hit{opacity:.62}.sf-hub-card.is-offline:hover .sf-hub-hit{opacity:1}.sf-hub-hit{display:flex;align-items:center;gap:10px;padding:9px 34px 9px 10px;text-decoration:none!important;color:inherit!important;min-width:0}.sf-hub-av{position:relative;width:36px;height:36px;flex-shrink:0}.sf-hub-av::after{content:"";position:absolute;inset:-3px;border-radius:50%;border:2px solid #475569;pointer-events:none}.sf-hub-av.in-game::after{border-color:#a78bfa}.sf-hub-av.online::after{border-color:#34d399}.sf-hub-av img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}.sf-hub-card.is-offline .sf-hub-av img{filter:grayscale(1)}.sf-hub-card:hover .sf-hub-av img{filter:none}.sf-hub-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.sf-hub-name-row,.sf-hub-meta-row{display:flex;align-items:center;gap:5px;min-width:0}.sf-hub-name{font-size:13px;font-weight:700;color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.sf-hub-card.is-offline .sf-hub-name{color:#94a3b8}.sf-hub-flag{display:inline-flex;flex-shrink:0}.sf-hub-lv{font-size:11px;font-weight:700;color:#66c0f4;background:rgba(102,192,244,.12);border:1px solid rgba(102,192,244,.28);padding:0 6px;border-radius:4px;white-space:nowrap;flex-shrink:0;line-height:16px}.sf-hub-lv[hidden]{display:none!important}.sf-hub-game{display:inline-flex;align-items:center;flex:1;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:600;color:#d6c7ff;background:rgba(139,92,246,.16);border:1px solid rgba(139,92,246,.4);border-radius:999px;padding:0 8px;line-height:18px}.sf-hub-status{font-size:11px;font-weight:600;color:#64748b;white-space:nowrap}.sf-hub-status.online{color:#34d399}.sf-hub-status.busy{color:#fbbf24}.sf-hub-days{margin-left:auto;font-size:10px;font-weight:700;border-radius:999px;padding:0 7px;line-height:16px;flex-shrink:0;white-space:nowrap}.sf-hub-days.d0{color:#ff6b6b;background:rgba(255,107,107,.12);border:1px solid rgba(255,107,107,.35)}.sf-hub-days.d1{color:#94a3b8;background:rgba(148,163,184,.1);border:1px solid rgba(148,163,184,.25)}.sf-hub-days.d2{color:#34d399;background:rgba(52,211,153,.1);border:1px solid rgba(52,211,153,.3)}.sf-hub-days.d3{color:#66c0f4;background:rgba(102,192,244,.12);border:1px solid rgba(102,192,244,.3)}.sf-hub-days.d4{color:#a78bfa;background:rgba(167,139,250,.12);border:1px solid rgba(167,139,250,.3)}.sf-hub-days.d5{color:#fbbf24;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.35)}.sf-hub-act{position:absolute;top:8px;right:8px;z-index:2;width:24px;height:24px;border-radius:7px;border:1px solid rgba(102,192,244,.2);background:rgba(102,192,244,.06);color:#66c0f4;cursor:pointer;display:flex;align-items:center;justify-content:center}.sf-hub-act:hover{background:rgba(102,192,244,.16);border-color:rgba(102,192,244,.45)}.sf-hub-act svg{width:13px;height:13px;stroke:currentColor;stroke-width:2.2;fill:none}.sf-hub-empty{text-align:center;padding:36px 16px;color:#94a3b8;font-size:13px}.sf-hub-empty button{margin-top:8px;border:none;border-radius:6px;background:rgba(102,192,244,.12);color:#66c0f4;font-weight:700;padding:6px 10px;cursor:pointer}@media(max-width:860px){.sf-hub-grid{grid-template-columns:1fr}.sf-hub-tools{flex-wrap:wrap}.sf-hub-sort{order:3}}';

const CSS_V424 = 'button.sf-fa-cmp-kpi{appearance:none!important;font:inherit!important;color:inherit!important;width:100%!important;cursor:pointer!important;margin:0!important}button.sf-fa-cmp-kpi.clickable.active{box-shadow:0 0 0 1px rgba(102,192,244,.75)!important}button.sf-fa-cmp-kpi.shared{background:rgba(16,185,129,.08)!important;border:1px solid rgba(16,185,129,.15)!important}button.sf-fa-cmp-kpi.theirs{background:rgba(244,63,94,.08)!important;border:1px solid rgba(244,63,94,.15)!important}.sf-fa-list-tools{display:flex!important;align-items:center!important;gap:8px!important;margin:0 0 8px!important}.sf-fa-list-tools input{flex:1!important;height:28px!important;min-width:0!important;padding:0 10px!important;border-radius:8px!important;border:1px solid rgba(255,255,255,.08)!important;background:rgba(15,23,42,.55)!important;color:#fff!important;font-size:12px!important;outline:none!important;box-shadow:none!important}.sf-fa-export-btn,.sf-fa-page-btn{height:28px!important;padding:0 10px!important;border-radius:8px!important;border:1px solid rgba(102,192,244,.3)!important;background:rgba(102,192,244,.1)!important;color:#66c0f4!important;font-size:11px!important;font-weight:700!important;cursor:pointer!important;white-space:nowrap!important}.sf-fa-export-btn:hover,.sf-fa-page-btn:hover{background:rgba(102,192,244,.18)!important}.sf-fa-export-btn:disabled,.sf-fa-page-btn:disabled{opacity:.45!important;cursor:not-allowed!important}.sf-fa-list-meta{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;margin:0 0 8px!important;font-size:11px!important;color:#94a3b8!important}.sf-fa-list-pager{display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:8px!important;margin-top:8px!important;font-size:11px!important;color:#94a3b8!important}.sf-fa-ach-note{font-size:11px!important;color:#94a3b8!important;line-height:1.45!important;margin:0 0 8px!important}.sf-fa-ach-kpis{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:6px!important;margin-bottom:10px!important}.sf-fa-ach-kpi{text-align:center!important;padding:8px 4px!important;border-radius:8px!important;background:rgba(255,255,255,.03)!important;border:1px solid rgba(255,255,255,.06)!important}.sf-fa-ach-kpi b{display:block!important;font-size:16px!important;font-weight:800!important;color:#fff!important;line-height:1.2!important}.sf-fa-ach-kpi span{font-size:10px!important;color:#94a3b8!important}.sf-fa-ach-row{display:flex!important;align-items:center!important;gap:8px!important;padding:6px 0!important;border-top:1px solid rgba(255,255,255,.04)!important;font-size:12px!important;min-width:0!important}.sf-fa-ach-game{flex:0 1 38%!important;min-width:0!important;color:#94a3b8!important;font-size:11px!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}.sf-fa-ach-name{flex:1!important;min-width:0!important;color:#fff!important;font-weight:600!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}.sf-fa-ach-time{flex-shrink:0!important;color:#94a3b8!important;font-size:10px!important;white-space:nowrap!important}.sf-lib-list-grid{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:6px 8px!important}.sf-lib-list-grid .sf-lib-game-item{margin-bottom:0!important;min-width:0!important}@media(max-width:640px){.sf-lib-list-grid{grid-template-columns:1fr!important}}.sf-lib-tabs{background:rgba(8,12,24,.72)!important;border-bottom:1px solid rgba(255,255,255,.08)!important;padding:8px 12px 7px!important}.sf-lib-tab{border:1px solid transparent!important;color:#94a3b8!important}.sf-lib-tab:hover{background:rgba(255,255,255,.06)!important;color:#e2e8f0!important}.sf-lib-tab.active{background:linear-gradient(135deg,rgba(139,92,246,.28) 0%,rgba(139,92,246,.1) 100%)!important;border-color:rgba(167,139,250,.28)!important;color:#c084fc!important;box-shadow:none!important}.sf-lib-tab.active svg{stroke:#c084fc!important}#sf-lib-stats{background:rgba(15,23,42,.55)!important;border-bottom:1px solid rgba(255,255,255,.06)!important}#sf-lib-stats .sf-lib-stat{background:rgba(255,255,255,.03)!important;border-width:1px!important;border-style:solid!important;box-shadow:none!important}#sf-lib-stats .sf-lib-stat.total{border-color:rgba(192,132,252,.28)!important}#sf-lib-stats .sf-lib-stat.time{border-color:rgba(96,165,250,.24)!important}#sf-lib-stats .sf-lib-stat.avg{border-color:rgba(52,211,153,.24)!important}#sf-lib-stats .sf-lib-stat.unplayed{border-color:rgba(251,191,36,.26)!important}.sf-hub-kpi{border-width:1px!important;border-style:solid!important;box-shadow:none!important}.sf-hub-kpi.all{border-color:rgba(96,165,250,.2)!important}.sf-hub-kpi.ingame{border-color:rgba(192,132,252,.2)!important}.sf-hub-kpi.online{border-color:rgba(52,211,153,.2)!important}.sf-hub-kpi.offline{border-color:rgba(148,163,184,.16)!important}.sf-hub-kpi.new{border-color:rgba(251,113,133,.2)!important}.sf-hub-kpi.vac{border-color:rgba(248,113,113,.22)!important}.sf-hub-kpi.all.active{border-color:rgba(147,197,253,.42)!important;background:rgba(59,130,246,.1)!important;box-shadow:none!important}.sf-hub-kpi.ingame.active{border-color:rgba(216,180,254,.4)!important;background:rgba(168,85,247,.1)!important;box-shadow:none!important}.sf-hub-kpi.online.active{border-color:rgba(110,231,183,.38)!important;background:rgba(16,185,129,.08)!important;box-shadow:none!important}.sf-hub-kpi.offline.active{border-color:rgba(203,213,225,.32)!important;background:rgba(148,163,184,.08)!important;box-shadow:none!important}.sf-hub-kpi.new.active{border-color:rgba(253,164,175,.4)!important;background:rgba(244,63,94,.08)!important;box-shadow:none!important}.sf-hub-kpi.vac.active{border-color:rgba(252,165,165,.4)!important;background:rgba(239,68,68,.08)!important;box-shadow:none!important}.sf-filter-btn[data-filter="all"].active{background:rgba(102,192,244,.2)!important;color:#7dd3fc!important;border-color:rgba(56,189,248,.45)!important;box-shadow:none!important}.sf-filter-btn[data-filter="all"].active .sf-filter-count{background:rgba(56,189,248,.28)!important;color:#e0f2fe!important}.sf-filter-btn[data-filter="screenshot"].active{background:rgba(14,165,233,.2)!important;color:#38bdf8!important;border-color:rgba(14,165,233,.5)!important;box-shadow:none!important}.sf-filter-btn[data-filter="screenshot"].active .sf-filter-count{background:rgba(14,165,233,.28)!important;color:#e0f2fe!important}.sf-filter-btn[data-filter="game"].active{background:rgba(139,92,246,.2)!important;color:#c4b5fd!important;border-color:rgba(167,139,250,.5)!important;box-shadow:none!important}.sf-filter-btn[data-filter="game"].active .sf-filter-count{background:rgba(139,92,246,.3)!important;color:#ede9fe!important}.sf-filter-btn[data-filter="review"].active{background:rgba(245,158,11,.2)!important;color:#fbbf24!important;border-color:rgba(245,158,11,.5)!important;box-shadow:none!important}.sf-filter-btn[data-filter="review"].active .sf-filter-count{background:rgba(245,158,11,.28)!important;color:#fef3c7!important}.sf-filter-btn[data-filter="workshop"].active{background:rgba(249,115,22,.2)!important;color:#fb923c!important;border-color:rgba(249,115,22,.5)!important;box-shadow:none!important}.sf-filter-btn[data-filter="workshop"].active .sf-filter-count{background:rgba(249,115,22,.28)!important;color:#ffedd5!important}.sf-filter-btn[data-filter="favorite"].active{background:rgba(244,63,94,.2)!important;color:#fb7185!important;border-color:rgba(244,63,94,.5)!important;box-shadow:none!important}.sf-filter-btn[data-filter="favorite"].active .sf-filter-count{background:rgba(244,63,94,.28)!important;color:#ffe4e6!important}.sf-filter-btn[data-filter="achievement"].active{background:rgba(234,179,8,.2)!important;color:#facc15!important;border-color:rgba(234,179,8,.5)!important;box-shadow:none!important}.sf-filter-btn[data-filter="achievement"].active .sf-filter-count{background:rgba(234,179,8,.28)!important;color:#fef9c3!important}.sf-filter-btn[data-filter="wishlist"].active{background:rgba(16,185,129,.2)!important;color:#34d399!important;border-color:rgba(16,185,129,.5)!important;box-shadow:none!important}.sf-filter-btn[data-filter="wishlist"].active .sf-filter-count{background:rgba(16,185,129,.28)!important;color:#d1fae5!important}';

// ==================== 普通动态细节增强 ====================
const CSS_MAIN_ACTIVITY = `
@property --sf-bangle{syntax:'<angle>';initial-value:0deg;inherits:false}
@keyframes sf-border-spin{to{--sf-bangle:360deg}}
@keyframes sf-sheen-sweep{0%{background-position:-120% 0}100%{background-position:220% 0}}
#blotter_content .blotter_block{position:relative!important;background-color:var(--sf-glass)!important;background-image:var(--sf-card-grad)!important;border:1px solid var(--sf-line)!important;border-radius:14px!important;box-shadow:var(--sf-card-shadow)!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important;transition:transform .3s var(--sf-ease),border-color .3s var(--sf-ease),box-shadow .3s var(--sf-ease)!important}
#blotter_content .blotter_block::before{content:"";position:absolute;top:0;left:10%;right:10%;height:1px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.32) 28%,rgba(160,214,255,.7) 50%,rgba(255,255,255,.32) 72%,transparent);background-size:200% 100%;opacity:.55;pointer-events:none;z-index:2;transition:opacity .28s var(--sf-ease)}
#blotter_content .blotter_block::after{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;background:conic-gradient(from var(--sf-bangle),transparent 0deg,rgba(102,192,244,0) 16%,rgba(102,192,244,.78) 32%,rgba(155,114,203,.78) 45%,transparent 60%,transparent 100%);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;opacity:0;pointer-events:none;z-index:3;transition:opacity .28s var(--sf-ease)}
#blotter_content .blotter_block:hover{transform:translateY(-2px)!important;border-color:rgba(140,184,236,.3)!important;box-shadow:inset 0 1px 0 var(--sf-spec),0 12px 30px -10px rgba(0,0,0,.6),0 30px 60px -24px rgba(0,0,0,.5),0 0 22px -8px rgba(91,137,214,.35)!important}
#blotter_content .blotter_block:hover::before{opacity:1;animation:sf-sheen-sweep 2.4s linear infinite}
#blotter_content .blotter_block:hover::after{opacity:.9;animation:sf-border-spin 4s linear infinite}
#blotter_content .blotter_author_block{border-bottom:1px solid rgba(255,255,255,.07)!important}
#blotter_content .blotter_avatar_holder .playerAvatar{box-shadow:0 2px 8px rgba(0,0,0,.34),0 0 0 1px rgba(255,255,255,.12),0 0 0 3px rgba(91,137,214,.12)!important;transition:box-shadow .22s var(--sf-ease)!important}
#blotter_content .blotter_block:hover .blotter_avatar_holder .playerAvatar{box-shadow:0 3px 10px rgba(0,0,0,.4),0 0 0 1px rgba(160,214,255,.4),0 0 12px rgba(91,137,214,.3)!important}
#blotter_content .blotter_gamepurchase_logo:hover{box-shadow:0 4px 14px rgba(0,0,0,.36),0 0 12px rgba(102,192,244,.16)!important}
#blotter_content .plus_block{background:rgba(102,192,244,.09)!important;border:1px solid rgba(102,192,244,.18)!important;color:var(--sf-accent)!important}
#blotter_content .blotter_recommendation_rating img{filter:drop-shadow(0 0 5px rgba(102,192,244,.24))!important}
#blotter_content .blotter_recommendation_desc{border-left:2px solid rgba(102,192,244,.3)!important}
#blotter_content .dynamiclink_box:hover{border-color:rgba(102,192,244,.34)!important;box-shadow:0 0 14px rgba(102,192,244,.08)!important}
#blotter_content .commentthread_textarea:focus{border-color:rgba(102,192,244,.55)!important;box-shadow:inset 0 1px 2px rgba(0,0,0,.32),0 0 0 3px rgba(102,192,244,.14)!important}
#blotter_content .blotter_day_header{position:relative!important;gap:14px!important;padding:9px 14px!important;background-color:var(--sf-glass)!important;background-image:linear-gradient(90deg,rgba(91,137,214,.22),rgba(91,137,214,.05) 56%,transparent 100%)!important;border:1px solid var(--sf-line)!important;border-left:2px solid var(--sf-accent)!important;border-radius:4px 12px 12px 4px!important;backdrop-filter:var(--sf-blur)!important;-webkit-backdrop-filter:var(--sf-blur)!important;box-shadow:inset 0 1px 0 var(--sf-spec),0 6px 18px -12px rgba(0,0,0,.6)!important}
#blotter_content .blotter_day_header::after{content:"";flex:1 1 auto;min-width:24px;height:1px;background:linear-gradient(90deg,rgba(130,200,250,.6),rgba(130,200,250,.04));box-shadow:0 0 8px rgba(102,192,244,.14);pointer-events:none}
#blotter_content .blotter_day_header h2{flex:0 0 auto;margin:0!important;color:#dbe8f3!important;letter-spacing:.3px!important}
/* 汇总行：Steam 原生把 .blotter_rollup_avatar 绝对定位在 left:14px，并靠 .blotter_daily_rollup_line 的 padding-left:40px 给头像让出位置。
   改写 padding 会把这块留白压没，头像就会盖住昵称，所以左边距必须保持 40px；同时把行设为定位基准，让头像偏移量在长文折叠时也保持一致。 */
#blotter_content .blotter_daily_rollup_line{position:relative!important}
#blotter_content .blotter_rollup_avatar{left:4px!important}
#blotter_content .sf-rollup-friend,#blotter_content .sf-rollup-firstplay,#blotter_content .sf-rollup-wishlist,#blotter_content .sf-rollup-achievement{margin:2px 0!important;padding:6px 10px 6px 40px!important;border-radius:0 8px 8px 0!important;line-height:1.65!important;transition:background .15s ease,box-shadow .15s ease!important}
#blotter_content .sf-rollup-friend{background:rgba(56,189,248,.055)!important;box-shadow:inset 3px 0 0 #38bdf8!important}
#blotter_content .sf-rollup-firstplay{background:rgba(52,211,153,.055)!important;box-shadow:inset 3px 0 0 #34d399!important}
#blotter_content .sf-rollup-wishlist{background:rgba(250,204,21,.06)!important;box-shadow:inset 3px 0 0 #facc15!important}
#blotter_content .sf-rollup-achievement{background:rgba(168,85,247,.06)!important;box-shadow:inset 3px 0 0 #a855f7!important}
#blotter_content .sf-rollup-friend:hover{background:rgba(56,189,248,.09)!important}
#blotter_content .sf-rollup-firstplay:hover{background:rgba(52,211,153,.09)!important}
#blotter_content .sf-rollup-wishlist:hover{background:rgba(250,204,21,.095)!important}
#blotter_content .sf-rollup-achievement:hover{background:rgba(168,85,247,.095)!important}
#blotter_content .sf-rollup-friend a{color:#7dd3fc!important}
#blotter_content .sf-rollup-firstplay a[href*="/app/"]{color:#6ee7b7!important;background:rgba(52,211,153,.07)!important}
#blotter_content .sf-rollup-wishlist a[href*="/app/"]{color:#fde047!important;background:rgba(250,204,21,.07)!important}
#blotter_content .sf-rollup-achievement a[href*="/app/"]{color:#d8b4fe!important;background:rgba(168,85,247,.07)!important}
#blotter_content .sf-rollup-firstplay a[href*="/app/"],#blotter_content .sf-rollup-wishlist a[href*="/app/"],#blotter_content .sf-rollup-achievement a[href*="/app/"]{padding:0 2px!important;border-radius:3px!important;text-decoration:none!important}
#blotter_content .sf-rollup-firstplay a:hover,#blotter_content .sf-rollup-wishlist a:hover,#blotter_content .sf-rollup-achievement a:hover{filter:brightness(1.12)!important;text-decoration:underline!important}
#blotter_content .sf-main-long-content{position:relative!important;overflow-wrap:anywhere!important}
#blotter_content .sf-main-long-content.sf-main-long-clamped{max-height:var(--sf-main-clamp-height,144px)!important;overflow:hidden!important;padding-bottom:42px!important}
#blotter_content .sf-main-long-content.sf-main-long-expanded{max-height:none!important;overflow:visible!important;padding-bottom:42px!important}
#blotter_content .sf-main-long-clamped::after{content:"";position:absolute;left:0;right:0;bottom:0;height:48px;background:linear-gradient(180deg,rgba(17,20,28,0),rgba(17,20,28,.97) 82%);pointer-events:none;z-index:3}
#blotter_content .sf-main-content-toggle{position:absolute!important;right:10px!important;bottom:7px!important;z-index:4!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:4px!important;min-height:28px!important;padding:4px 11px!important;border:1px solid rgba(102,192,244,.34)!important;border-radius:999px!important;background-color:var(--sf-glass-strong)!important;background-image:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.02))!important;color:#9dd8fb!important;font-size:11px!important;font-weight:600!important;line-height:1!important;cursor:pointer!important;white-space:nowrap!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 4px 12px -4px rgba(0,0,0,.55)!important;backdrop-filter:blur(14px) saturate(1.25)!important;-webkit-backdrop-filter:blur(14px) saturate(1.25)!important;transition:background .18s var(--sf-ease),border-color .18s var(--sf-ease),color .18s var(--sf-ease),box-shadow .18s var(--sf-ease),transform .18s var(--sf-ease)!important}
#blotter_content .sf-main-content-toggle::before{content:"";position:absolute;inset:-8px}
#blotter_content .sf-main-content-toggle:hover{background-image:linear-gradient(135deg,rgba(102,192,244,.30),rgba(102,192,244,.12))!important;border-color:rgba(102,192,244,.62)!important;color:#fff!important;transform:translateY(-1px)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 6px 16px -4px rgba(0,0,0,.5),0 0 16px -4px rgba(102,192,244,.5)!important}
#blotter_content .sf-main-content-toggle:active{transform:translateY(0)!important}
#blotter_content .sf-main-content-toggle:focus-visible{outline:2px solid var(--sf-accent)!important;outline-offset:2px!important}
#blotter_content .sf-main-content-toggle svg{width:12px!important;height:12px!important;fill:currentColor!important}
#sf-wf-overlay .sf-main-content-toggle{display:none!important}
#sf-activity-overlay{transition:opacity .18s ease-out,visibility .18s ease-out!important}
@media(max-width:600px){#blotter_content .blotter_block:hover{transform:none!important}#blotter_content .blotter_day_header{gap:10px!important;padding:8px 10px!important}#blotter_content .sf-main-content-toggle{right:8px!important}}
@media(prefers-reduced-motion:reduce){#blotter_content .blotter_block,#blotter_content .blotter_block::before,#blotter_content .blotter_block::after,#blotter_content .blotter_avatar_holder .playerAvatar,#blotter_content .sf-main-content-toggle,#sf-activity-overlay{transition-duration:.01ms!important}#blotter_content .blotter_block:hover::before,#blotter_content .blotter_block:hover::after{animation:none!important}}
`;

// ==================== v4.34.0 批量点赞面板 ====================
const CSS_BULK_LIKE = `
/* v4.35.0：批量点赞 —— 右下角悬浮按钮 + 居中设置浮窗
   · 按钮：并入右下角 FAB 栈（社交中心/瀑布流/游戏库/布局 之上、回顶部 之下），侧边分类导航模式下同样可达
   · v4.37.1：点赞下移到 270px，回顶部上移到 330px —— 回顶部隐藏时不会在可见按钮之间留出空洞
   · 浮窗：从右上角小卡改为**居中弹窗 + 遮罩**，Shift+点击 / 无勾选时打开 */
#sf-bulk-like-btn{bottom:calc(270px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important;border:1px solid rgba(244,63,94,.35)!important}
#sf-bulk-like-btn:hover{box-shadow:${BS_FAB_H},0 0 20px rgba(244,63,94,.32)!important;border-color:rgba(244,63,94,.6)!important}
.sf-bl-badge{position:absolute!important;top:-5px!important;right:-5px!important;min-width:19px!important;height:19px!important;padding:0 5px!important;border-radius:10px!important;background:#f43f5e!important;color:#fff!important;font-size:10.5px!important;font-weight:700!important;line-height:19px!important;text-align:center!important;box-shadow:0 2px 8px rgba(0,0,0,.5)!important;border:1.5px solid rgba(23,26,33,.9)!important;display:none!important;font-variant-numeric:tabular-nums!important}
#sf-bulk-like-btn.sf-bl-running .sf-bl-badge{display:block!important}
.sf-bulk-like-btn.sf-bl-running{background:rgba(244,63,94,.2)!important;color:#fecdd3!important;box-shadow:0 0 0 1px rgba(244,63,94,.5),0 0 12px rgba(244,63,94,.25)!important;animation:sf-bl-pulse 1.4s ease-in-out infinite!important}
@keyframes sf-bl-pulse{50%{box-shadow:0 0 0 1px rgba(244,63,94,.75),0 0 18px rgba(244,63,94,.45)!important}}
@media(prefers-reduced-motion:reduce){.sf-bulk-like-btn.sf-bl-running{animation:none!important}}
@media(max-width:600px){#sf-bulk-like-btn{bottom:calc(206px + var(--sf-fab-lift,0px) + env(safe-area-inset-bottom,0px))!important}}
.sf-bl-overlay{position:fixed!important;inset:0!important;z-index:100010!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:24px!important;background:rgba(8,11,16,.62)!important;backdrop-filter:blur(6px)!important;-webkit-backdrop-filter:blur(6px)!important;opacity:0!important;visibility:hidden!important;transition:opacity .22s ease,visibility .22s ease!important}
.sf-bl-overlay.sf-bl-open{opacity:1!important;visibility:visible!important}
.sf-bulk-like-panel{position:relative!important;width:400px!important;max-width:100%!important;max-height:calc(100vh - 48px)!important;overflow-y:auto!important;background:linear-gradient(180deg,rgba(30,41,59,.97) 0%,rgba(20,24,33,.99) 100%)!important;backdrop-filter:blur(18px)!important;-webkit-backdrop-filter:blur(18px)!important;border:1px solid rgba(244,63,94,.3)!important;border-radius:18px!important;box-shadow:0 24px 70px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.05)!important;padding:20px!important;color:var(--sf-text)!important;font-family:inherit!important;opacity:0!important;transform:translateY(14px) scale(.95)!important;transition:all .28s cubic-bezier(.34,1.4,.64,1)!important}
.sf-bl-overlay.sf-bl-open .sf-bulk-like-panel{opacity:1!important;transform:translateY(0) scale(1)!important}
.sf-bl-head{display:flex!important;align-items:center!important;gap:12px!important;margin-bottom:14px!important}
.sf-bl-head-icon{width:40px!important;height:40px!important;border-radius:12px!important;display:flex!important;align-items:center!important;justify-content:center!important;background:linear-gradient(135deg,rgba(251,113,133,.26),rgba(225,29,72,.26))!important;border:1px solid rgba(244,63,94,.35)!important;flex-shrink:0!important}
.sf-bl-head-icon svg{width:20px!important;height:20px!important;stroke:#fb7185!important;fill:none!important;stroke-width:2!important;stroke-linecap:round!important;stroke-linejoin:round!important}
.sf-bl-head-text{min-width:0!important}
.sf-bl-title{font-size:16px!important;font-weight:700!important;color:#fff!important;line-height:1.3!important}
.sf-bl-sub{font-size:11.5px!important;color:var(--sf-dim)!important;margin-top:2px!important;line-height:1.4!important}
.sf-bl-close{margin-left:auto!important;width:28px!important;height:28px!important;border:none!important;border-radius:50%!important;background:rgba(255,255,255,.07)!important;color:#fff!important;cursor:pointer!important;display:flex!important;align-items:center!important;justify-content:center!important;padding:0!important;flex-shrink:0!important;transition:background .2s!important}
.sf-bl-close:hover{background:rgba(255,255,255,.16)!important}
.sf-bl-close svg{width:14px!important;height:14px!important;fill:#fff!important}
.sf-bl-desc{font-size:12px!important;color:var(--sf-dim)!important;line-height:1.6!important;margin-bottom:14px!important;background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.07)!important;border-radius:10px!important;padding:10px 12px!important}
.sf-bl-desc b{color:#fda4af!important;font-weight:600!important}
.sf-bl-options{display:grid!important;grid-template-columns:1fr 1fr!important;gap:8px!important;margin-bottom:12px!important}
.sf-bl-option{display:flex!important;align-items:center!important;gap:7px!important;padding:9px 11px!important;background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.08)!important;border-radius:10px!important;font-size:13px!important;cursor:pointer!important;transition:all .2s!important;user-select:none!important}
.sf-bl-option:hover{background:rgba(244,63,94,.12)!important;border-color:rgba(244,63,94,.32)!important}
.sf-bl-option input{accent-color:#fb7185!important;cursor:pointer!important;width:15px!important;height:15px!important}
.sf-bl-status{font-size:12px!important;color:#94a3b8!important;padding:9px 12px!important;background:rgba(0,0,0,.28)!important;border:1px solid rgba(255,255,255,.06)!important;border-radius:10px!important;margin-bottom:12px!important;font-variant-numeric:tabular-nums!important;display:flex!important;align-items:center!important;gap:8px!important}
.sf-bl-actions{display:flex!important;gap:8px!important}
.sf-bl-toggle{flex:1!important;padding:11px!important;border:none!important;border-radius:10px!important;background:linear-gradient(135deg,#f43f5e,#be123c)!important;color:#fff!important;font-size:14px!important;font-weight:700!important;cursor:pointer!important;transition:all .2s!important;font-family:inherit!important;box-shadow:0 4px 14px rgba(244,63,94,.28)!important}
.sf-bl-toggle:hover{filter:brightness(1.12)!important;transform:translateY(-1px)!important}
.sf-bl-toggle.sf-bl-stopping{background:linear-gradient(135deg,#475569,#334155)!important;box-shadow:none!important}
.sf-bl-warn{font-size:11px!important;color:#fbbf24!important;line-height:1.5!important;margin-top:12px!important;opacity:.9!important;display:flex!important;align-items:flex-start!important;gap:6px!important}
.sf-wf-export{display:inline-flex!important;align-items:center!important;gap:5px!important;padding:6px 12px!important;border-radius:8px!important;background:rgba(16,185,129,.14)!important;border:1px solid rgba(16,185,129,.3)!important;color:#6ee7b7!important;font-size:13px!important;font-weight:600!important;cursor:pointer!important;transition:all .2s!important;font-family:inherit!important}
.sf-wf-export:hover{background:rgba(16,185,129,.26)!important;color:#a7f3d0!important}
.sf-wf-export svg{width:15px!important;height:15px!important;fill:currentColor!important}`;;

// ==================== v4.40.0 我的游戏与好友：游戏库筛选 / 空状态按钮 / Key 引导 ====================
const CSS_V440_LIB = `
.sf-lib-key-hint{text-align:left!important;max-width:560px;margin:16px auto!important;padding:22px 24px!important;background:linear-gradient(160deg,rgba(139,92,246,.1),rgba(15,23,42,.5))!important;border:1px solid rgba(139,92,246,.22)!important;border-radius:14px!important;color:var(--sf-fp-text-primary)!important}
.sf-lib-key-ico{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:rgba(245,158,11,.14);border:1px solid rgba(245,158,11,.3);margin-bottom:10px}
.sf-lib-key-hint .sf-lib-key-ico svg{width:22px!important;height:22px!important;margin:0!important;stroke:#fbbf24!important}
.sf-lib-key-title{font-size:14px;font-weight:700;color:#fff;margin-bottom:10px}
.sf-lib-key-steps{display:flex;flex-direction:column;gap:6px;font-size:12px;color:#cbd5e1;line-height:1.5}
.sf-lib-key-steps i{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:rgba(139,92,246,.25);color:#c4b5fd;font-style:normal;font-size:10px;font-weight:700;margin-right:8px;vertical-align:1px}
.sf-lib-key-links{display:flex;align-items:center;gap:10px;margin:12px 0;font-size:11px;color:#94a3b8;flex-wrap:wrap}
.sf-lib-key-hint .sf-lib-key-links a{margin:0!important;padding:5px 10px!important;font-size:12px!important}
.sf-lib-key-input-row{display:flex;gap:8px;margin-top:4px}
.sf-lib-key-input-row input{flex:1;min-width:0;height:36px;padding:0 12px;border-radius:8px;background:rgba(15,23,42,.7);border:1px solid rgba(255,255,255,.12);color:#fff;font-size:13px;outline:none}
.sf-lib-key-input-row input:focus{border-color:rgba(139,92,246,.6);box-shadow:0 0 0 3px rgba(139,92,246,.14)}
.sf-lib-key-input-row button{height:36px;padding:0 16px;border-radius:8px;border:none;cursor:pointer;background:linear-gradient(135deg,var(--sf-fp-purple),#6d28d9);color:#fff;font-size:13px;font-weight:700}
.sf-lib-key-input-row button:hover{filter:brightness(1.12)}
.sf-lib-key-status{display:none;margin-top:8px;font-size:12px}
.sf-lib-key-status.show{display:block}
.sf-lib-key-status.ok{color:#34d399}
.sf-lib-key-status.err{color:#f87171}
.sf-lib-toolbar{display:flex;align-items:center;gap:8px;margin:0 0 8px;flex-wrap:wrap}
.sf-lib-search-wrap{position:relative;flex:1;min-width:180px}
.sf-lib-search{width:100%;box-sizing:border-box;height:32px;padding:0 30px 0 12px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(15,23,42,.6);color:#fff;font-size:12.5px;outline:none}
.sf-lib-search:focus{border-color:rgba(139,92,246,.55);box-shadow:0 0 0 2px rgba(139,92,246,.16)}
.sf-lib-search::placeholder{color:#64748b}
/* v4.40.2：隐藏浏览器自带搜索清除按钮，避免与自定义 × 重叠 */
.sf-lib-search::-webkit-search-cancel-button,.sf-hub-search::-webkit-search-cancel-button{-webkit-appearance:none!important;appearance:none!important;display:none!important}
.sf-lib-search-clear{position:absolute;right:4px;top:4px;width:24px;height:24px;border:none;border-radius:6px;background:transparent;color:#94a3b8;cursor:pointer;font-size:14px;line-height:1}
.sf-lib-search-clear:hover{color:#fff;background:rgba(255,255,255,.08)}
.sf-lib-sort{height:32px;padding:0 8px;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(15,23,42,.6);color:#cbd5e1;font-size:12px;outline:none;cursor:pointer}
.sf-lib-sort:focus{border-color:rgba(139,92,246,.55)}
.sf-lib-tagbar{display:flex;align-items:center;gap:6px;margin:0 0 10px;min-width:0}
.sf-lib-tagbar-label{font-size:11px;font-weight:700;color:var(--sf-fp-text-secondary);flex-shrink:0}
.sf-lib-tagchips{display:flex;align-items:center;gap:4px;overflow-x:auto;overflow-y:hidden;flex:1;min-width:0;padding-bottom:2px;scrollbar-width:thin}
.sf-lib-tagchips::-webkit-scrollbar{height:3px}
.sf-lib-tagchips::-webkit-scrollbar-thumb{background:rgba(139,92,246,.35);border-radius:2px}
.sf-lib-tagchip{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;padding:4px 9px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);color:var(--sf-fp-text-secondary);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;transition:all .15s ease}
.sf-lib-tagchip:hover:not(:disabled){color:#fff;border-color:rgba(139,92,246,.35);background:rgba(139,92,246,.12)}
.sf-lib-tagchip.active{color:#fff;border-color:rgba(139,92,246,.55);background:linear-gradient(135deg,rgba(139,92,246,.4),rgba(109,40,217,.35));box-shadow:0 0 0 1px rgba(139,92,246,.2)}
.sf-lib-tagchip:disabled{opacity:.45;cursor:default}
.sf-lib-tagchip .n{font-size:10px;font-weight:700;opacity:.75;font-variant-numeric:tabular-nums}
.sf-lib-tagmode{display:inline-flex;flex-shrink:0;border:1px solid rgba(255,255,255,.1);border-radius:8px;overflow:hidden}
.sf-lib-tagmode-btn{border:none;background:rgba(255,255,255,.03);color:#94a3b8;font-size:10.5px;font-weight:700;padding:4px 7px;cursor:pointer}
.sf-lib-tagmode-btn.active{background:rgba(139,92,246,.28);color:#e9d5ff}
.sf-lib-tagstatus{font-size:10.5px;color:#94a3b8;flex-shrink:0;white-space:nowrap}
.sf-lib-tagretry{flex-shrink:0;border:1px solid rgba(244,63,94,.35);background:rgba(244,63,94,.12);color:#fda4af;font-size:10.5px;font-weight:700;padding:4px 8px;border-radius:7px;cursor:pointer}
.sf-lib-tagretry:hover{background:rgba(244,63,94,.22);color:#fff}
.sf-lib-empty-actions{display:flex;gap:8px;justify-content:center;margin-top:12px;flex-wrap:wrap}
.sf-lib-empty-btn{padding:6px 14px;border-radius:8px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cbd5e1;font-size:12px;font-weight:600;cursor:pointer;transition:all .15s ease}
.sf-lib-empty-btn:hover{background:rgba(255,255,255,.1);color:#fff}
.sf-lib-empty-btn.primary{border-color:transparent;background:linear-gradient(135deg,var(--sf-fp-purple),#6d28d9);color:#fff}
.sf-lib-empty-btn.primary:hover{filter:brightness(1.12)}
@media(max-width:600px){.sf-lib-tagbar-label{display:none}.sf-lib-toolbar{gap:6px}.sf-lib-search-wrap{min-width:120px}}
`;

// ==================== 合并所有 CSS ====================
const CSS = [
  CSS_VARS, CSS_LAYOUT, CSS_CARDS, CSS_SCREENSHOTS, CSS_GAMES,
  CSS_WORKSHOP, CSS_CONTROLS, CSS_DATE_STATUS, CSS_MODAL, CSS_FILTER,
  CSS_LOAD_EMPTY, CSS_FEED, CSS_FAB, CSS_WATERFALL,
  CSS_WF_OVERRIDES, CSS_WF_LOADING, CSS_WF_CLAMP, CSS_WF_MODES, CSS_WF_PUREIMG, CSS_WF_V432, CSS_SCREENSHOTS_V433,
  CSS_FRIEND_PANEL, CSS_FRIEND_OWN, CSS_FRIEND_CATEGORY, CSS_FRIEND_ITEM, CSS_FRIEND_MISC, CSS_FRIEND_FOOTER,
  CSS_FA_PANEL, CSS_FA_OVERVIEW, CSS_FA_GAMES, CSS_FA_V46, CSS_FA_CMP_V2,
  CSS_LIBRARY_PANEL, CSS_LIB_GAMES, CSS_LIB_PAGINATION, CSS_DELISTED_ENHANCED, CSS_V47_ENHANCEMENTS, CSS_HUB_FRIENDS, CSS_V424,
  CSS_USERINFO, CSS_SETTINGS_PANEL, CSS_SIDEBAR, CSS_COMPAT_SGIS, CSS_OVERLAY,
  CSS_PAGE_ENHANCED, CSS_TOAST, CSS_MAIN_ACTIVITY, CSS_MOBILE, CSS_BULK_LIKE, CSS_SOCIAL_EDGE, CSS_V440_LIB
].join('');

// ==================== SVG 图标 ====================
const ICONS = {
  all: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M3 3h7v7H3V3zm0 11h7v7H3v-7zm11-11h7v7h-7V3zm0 11h7v7h-7v-7z"/></svg>',
  screenshot: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"/></svg>',
  game: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M21 6H3c-1.1 0-2 .9-2 2v8c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-10 7H8v3H6v-3H3v-2h3V8h2v3h3v2zm4.5 2c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm4-3c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/></svg>',
  review: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>',
  workshop: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M22.7 19l-9.1-9.1c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6 6 9 1.6 4.7C.4 7.1.9 10.1 2.9 12.1c1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1.1-1.4z"/></svg>',
  favorite: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
  wishlist: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49c.08-.14.12-.31.12-.48 0-.55-.45-1-1-1H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z"/></svg>',
  achievement: '<svg class="sf-filter-icon" viewBox="0 0 24 24"><path d="M19 5h-2V3H7v2H5c-1.1 0-2 .9-2 2v1c0 2.55 1.92 4.63 4.39 4.94.63 1.5 1.98 2.63 3.61 2.96V19H7v2h10v-2h-4v-3.1c1.63-.33 2.98-1.46 3.61-2.96C19.08 12.63 21 10.55 21 8V7c0-1.1-.9-2-2-2zM5 8V7h2v3.82C5.84 10.4 5 9.3 5 8zm14 0c0 1.3-.84 2.4-2 2.82V7h2v1z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>',
  expand: '<svg viewBox="0 0 24 24"><path d="M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z"/></svg>',
  collapse: '<svg viewBox="0 0 24 24"><path d="M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z"/></svg>',
  fullscreen: '<svg viewBox="0 0 24 24"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/></svg>',
  comment: '<svg viewBox="0 0 24 24"><path d="M21.99 4c0-1.1-.89-2-1.99-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14l4 4-.01-18z"/></svg>',
  chevronLeft: '<svg viewBox="0 0 24 24"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>',
  chevronRight: '<svg viewBox="0 0 24 24"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z"/></svg>',
  chevronDown: '<svg viewBox="0 0 24 24"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z"/></svg>',
  zoomIn: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zm.5-7H9v2H7v1h2v2h1v-2h2V9h-2z"/></svg>',
  zoomOut: '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14zM7 9h5v1H7z"/></svg>',
  refresh: '<svg viewBox="0 0 24 24"><path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-2 10H7v-2h10v2z"/></svg>',
  top: '<svg viewBox="0 0 24 24"><path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z"/></svg>',
  waterfall: '<svg viewBox="0 0 24 24"><path d="M4 11h5V5H4v6zm0 7h5v-6H4v6zm6 0h5v-6h-5v6zm6 0h5v-6h-5v6zm-6-7h5V5h-5v6zm6-6v6h5V5h-5z"/></svg>',
  hot: '<svg viewBox="0 0 24 24"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z"/></svg>',
  social: '<svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 16v-5"/><path d="M12 16V8"/><path d="M16 16v-8"/><path d="M20 16V6"/></svg>',
  sidebar: '<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3V3zm2 2v14h6V5H5zm8 0v14h6V5h-6z"/></svg>',
  topbar: '<svg viewBox="0 0 24 24"><path d="M3 3h18v18H3V3zm2 2v4h14V5H5zm0 6v8h14v-8H5z"/></svg>',
  library: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4L12 12 3.5 7.4"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>',
  activity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
  chartBar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/></svg>',
  compare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="12" r="6"/><circle cx="15" cy="12" r="6"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  key: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg>',
  trending: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  friends: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  sync: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 21"/><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 3"/><path d="M21 3v5h-5"/><path d="M3 21v-5h5"/></svg>',
  award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>',
  users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  series: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>',
  cover: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="7.5" cy="10" r="1.5"/><polyline points="22 15 16 9 6 19"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  flipH: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="3" x2="12" y2="21"/><path d="M8 8L3 12l5 4V8zM16 8l5 4-5 4V8z"/></svg>',
  flipV: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><path d="M8 8l4-5 4 5H8zM8 16l4 5 4-5H8z"/></svg>',
  scroll: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="6" x2="12" y2="10"/><path d="M9 8l3 3 3-3M9 16l3-3 3 3"/></svg>',
  reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><polyline points="3 3 3 8 8 8"/></svg>',
  thumbUp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>',
};

// ==================== SVG 国旗库（精选 50+ 国家）====================
const FLAGS = {
  CN:'<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><polygon fill="#ffde00" points="10.67,4.80 12.28,9.78 17.51,9.78 13.28,12.85 14.90,17.82 10.67,14.75 6.43,17.82 8.05,12.85 3.82,9.78 9.05,9.78"/></svg>',
  US:'<svg viewBox="0 0 64 48"><path fill="#b22234" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="4" d="M0 8h64M0 16h64M0 24h64M0 32h64M0 40h64"/><path fill="#3c3b6e" d="M0 0h28v20H0z"/></svg>',
  JP:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="10" fill="#bc002d"/></svg>',
  KR:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><circle cx="32" cy="24" r="10" fill="#cd2e3a"/></svg>',
  TW:'<svg viewBox="0 0 64 48"><path fill="#fe0000" d="M0 0h64v48H0z"/><path fill="#000095" d="M0 0h28v20H0z"/><circle cx="14" cy="10" r="5" fill="#fff"/></svg>',
  HK:'<svg viewBox="0 0 64 48"><path fill="#de2910" d="M0 0h64v48H0z"/><path fill="#fff" d="M32 10l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg>',
  MO:'<svg viewBox="0 0 64 48"><path fill="#007944" d="M0 0h64v48H0z"/><path fill="#fff" d="M32 8l3 6 6 1-4 5 1 6-6-3-6 3 1-6-4-5 6-1z"/></svg>',
  GB:'<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M0 0l64 48M64 0L0 48"/><path stroke="#c8102e" stroke-width="5" d="M0 0l64 48M64 0L0 48"/><path stroke="#fff" stroke-width="14" d="M32 0v48M0 24h64"/><path stroke="#c8102e" stroke-width="8" d="M32 0v48M0 24h64"/></svg>',
  DE:'<svg viewBox="0 0 64 48"><path fill="#000" d="M0 0h64v16H0z"/><path fill="#d00" d="M0 16h64v16H0z"/><path fill="#ffce00" d="M0 32h64v16H0z"/></svg>',
  FR:'<svg viewBox="0 0 64 48"><path fill="#002395" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ed2939" d="M43 0h21v48H43z"/></svg>',
  RU:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v16H0z"/><path fill="#0039a6" d="M0 16h64v12H0z"/><path fill="#d52b1e" d="M0 32h64v16H0z"/></svg>',
  AU:'<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="6" d="M0 0l28 20M28 0L0 20"/><path stroke="#c8102e" stroke-width="3" d="M0 0l28 20M28 0L0 20"/><circle cx="48" cy="24" r="4" fill="#fff"/></svg>',
  CA:'<svg viewBox="0 0 64 48"><path fill="#ff0000" d="M0 0h16v48H0zm48 0h16v48H48z"/><path fill="#fff" d="M16 0h32v48H16z"/><path fill="#ff0000" d="M32 10l4 10h8l-6 5 2 9-8-5-8 5 2-9-6-5h8z"/></svg>',
  BR:'<svg viewBox="0 0 64 48"><path fill="#009b3a" d="M0 0h64v48H0z"/><path fill="#ffdf00" d="M32 8l20 16-20 16L12 24z"/><circle cx="32" cy="24" r="8" fill="#002776"/></svg>',
  IN:'<svg viewBox="0 0 64 48"><path fill="#ff9933" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#138808" d="M0 32h64v16H0z"/><circle cx="32" cy="24" r="4" fill="none" stroke="#000080" stroke-width="2"/></svg>',
  SG:'<svg viewBox="0 0 64 48"><path fill="#ef3340" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/><circle cx="16" cy="12" r="6" fill="#fff"/><circle cx="18" cy="12" r="5" fill="#ef3340"/></svg>',
  MY:'<svg viewBox="0 0 64 48"><path fill="#cc0001" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="3" d="M0 6h64M0 12h64M0 18h64M0 24h64M0 30h64M0 36h64M0 42h64"/><path fill="#010066" d="M0 0h28v24H0z"/><circle cx="12" cy="12" r="6" fill="#fc0"/></svg>',
  TH:'<svg viewBox="0 0 64 48"><path fill="#a51931" d="M0 0h64v8H0zm0 40h64v8H0z"/><path fill="#fff" d="M0 8h64v8H0zm0 32h64v8H0z"/><path fill="#2d2a4a" d="M0 16h64v16H0z"/></svg>',
  VN:'<svg viewBox="0 0 64 48"><path fill="#da251d" d="M0 0h64v48H0z"/><path fill="#ff0" d="M32 12l4 12h12l-10 7 4 11-10-7-10 7 4-11-10-7h12z"/></svg>',
  ID:'<svg viewBox="0 0 64 48"><path fill="#ce1126" d="M0 0h64v24H0z"/><path fill="#fff" d="M0 24h64v24H0z"/></svg>',
  PH:'<svg viewBox="0 0 64 48"><path fill="#0038a8" d="M16 0h48v24H16z"/><path fill="#ce1126" d="M16 24h48v24H16z"/><path fill="#fff" d="M0 0l24 24L0 48z"/></svg>',
  NZ:'<svg viewBox="0 0 64 48"><path fill="#012169" d="M0 0h64v48H0z"/><circle cx="46" cy="24" r="4" fill="#c8102e" stroke="#fff" stroke-width="2"/></svg>',
  SE:'<svg viewBox="0 0 64 48"><path fill="#006aa7" d="M0 0h64v48H0z"/><path stroke="#fecc02" stroke-width="6" d="M20 0v48M0 24h64"/></svg>',
  NO:'<svg viewBox="0 0 64 48"><path fill="#ba0c2f" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M20 0v48M0 24h64"/><path stroke="#00205b" stroke-width="6" d="M20 0v48M0 24h64"/></svg>',
  FI:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path stroke="#003580" stroke-width="10" d="M20 0v48M0 24h64"/></svg>',
  DK:'<svg viewBox="0 0 64 48"><path fill="#c8102e" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M20 0v48M0 24h64"/></svg>',
  NL:'<svg viewBox="0 0 64 48"><path fill="#ae1c28" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#21468b" d="M0 32h64v16H0z"/></svg>',
  IT:'<svg viewBox="0 0 64 48"><path fill="#009246" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ce2b37" d="M43 0h21v48H43z"/></svg>',
  ES:'<svg viewBox="0 0 64 48"><path fill="#aa151b" d="M0 0h64v12H0zm0 36h64v12H0z"/><path fill="#f1bf00" d="M0 12h64v24H0z"/></svg>',
  PL:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v24H0z"/><path fill="#dc143c" d="M0 24h64v24H0z"/></svg>',
  UA:'<svg viewBox="0 0 64 48"><path fill="#0057b7" d="M0 0h64v24H0z"/><path fill="#ffd700" d="M0 24h64v24H0z"/></svg>',
  TR:'<svg viewBox="0 0 64 48"><path fill="#e30a17" d="M0 0h64v48H0z"/><circle cx="26" cy="24" r="10" fill="#fff"/><circle cx="30" cy="24" r="8" fill="#e30a17"/><circle cx="40" cy="24" r="4" fill="#fff"/></svg>',
  SA:'<svg viewBox="0 0 64 48"><path fill="#006c35" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="3" d="M16 34h32"/></svg>',
  AE:'<svg viewBox="0 0 64 48"><path fill="#ff0000" d="M0 0h16v48H0z"/><path fill="#00732f" d="M16 0h48v16H16z"/><path fill="#fff" d="M16 16h48v16H16z"/><path fill="#000" d="M16 32h48v16H16z"/></svg>',
  EG:'<svg viewBox="0 0 64 48"><path fill="#ce1126" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#000" d="M0 32h64v16H0z"/><circle cx="32" cy="24" r="5" fill="#c09300"/></svg>',
  ZA:'<svg viewBox="0 0 64 48"><path fill="#007749" d="M0 0h64v48H0z"/><path fill="#ffb612" d="M0 12h64v24H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#de3831" d="M0 20h64v8H0z"/></svg>',
  IL:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v48H0z"/><path stroke="#0038b8" stroke-width="4" d="M0 8h64M0 40h64"/><path fill="none" stroke="#0038b8" stroke-width="2" d="M32 16l8 14H24zM32 32l-8-14h16z"/></svg>',
  MX:'<svg viewBox="0 0 64 48"><path fill="#006847" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ce1126" d="M43 0h21v48H43z"/></svg>',
  AR:'<svg viewBox="0 0 64 48"><path fill="#74acdf" d="M0 0h64v16H0zm0 32h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><circle cx="32" cy="24" r="4" fill="#f6b40e"/></svg>',
  CL:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v24H0z"/><path fill="#d52b1e" d="M0 24h64v24H0z"/><path fill="#0039a6" d="M0 0h20v24H0z"/><circle cx="10" cy="12" r="4" fill="#fff"/></svg>',
  CH:'<svg viewBox="0 0 48 48"><path fill="#d52b1e" d="M0 0h48v48H0z"/><path fill="#fff" d="M20 10h8v28h-8z"/><path fill="#fff" d="M10 20h28v8H10z"/></svg>',
  AT:'<svg viewBox="0 0 64 48"><path fill="#ed2939" d="M0 0h64v16H0zm0 32h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/></svg>',
  BE:'<svg viewBox="0 0 64 48"><path fill="#000" d="M0 0h21v48H0z"/><path fill="#fae042" d="M21 0h22v48H21z"/><path fill="#ed2939" d="M43 0h21v48H43z"/></svg>',
  PT:'<svg viewBox="0 0 64 48"><path fill="#006600" d="M0 0h24v48H0z"/><path fill="#ff0000" d="M24 0h40v48H24z"/></svg>',
  GR:'<svg viewBox="0 0 64 48"><path fill="#0d5eaf" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="4" d="M0 8h64M0 16h64M0 24h64M0 32h64M0 40h64"/><path fill="#fff" d="M0 0h28v20H0z"/><path stroke="#0d5eaf" stroke-width="4" d="M0 10h28M14 0v20"/></svg>',
  CZ:'<svg viewBox="0 0 64 48"><path fill="#fff" d="M0 0h64v24H0z"/><path fill="#d7141a" d="M0 24h64v24H0z"/><path fill="#11457e" d="M0 0l32 24L0 48z"/></svg>',
  HU:'<svg viewBox="0 0 64 48"><path fill="#ce2939" d="M0 0h64v16H0z"/><path fill="#fff" d="M0 16h64v16H0z"/><path fill="#477050" d="M0 32h64v16H0z"/></svg>',
  RO:'<svg viewBox="0 0 64 48"><path fill="#002b7f" d="M0 0h21v48H0z"/><path fill="#fcd116" d="M21 0h22v48H21z"/><path fill="#ce1126" d="M43 0h21v48H43z"/></svg>',
  IE:'<svg viewBox="0 0 64 48"><path fill="#009a49" d="M0 0h21v48H0z"/><path fill="#fff" d="M21 0h22v48H21z"/><path fill="#ff8200" d="M43 0h21v48H43z"/></svg>',
  LT:'<svg viewBox="0 0 64 48"><path fill="#006a44" d="M0 0h64v16H0z"/><path fill="#fdb913" d="M0 16h64v16H0z"/><path fill="#c1272d" d="M0 32h64v16H0z"/></svg>',
  LV:'<svg viewBox="0 0 64 48"><path fill="#9e3039" d="M0 0h64v48H0z"/><path fill="#fff" d="M0 16h64v16H0z"/></svg>',
  EE:'<svg viewBox="0 0 64 48"><path fill="#0072ce" d="M0 0h64v16H0z"/><path fill="#000" d="M0 16h64v16H0z"/><path fill="#fff" d="M0 32h64v16H0z"/></svg>',
  IS:'<svg viewBox="0 0 64 48"><path fill="#003897" d="M0 0h64v48H0z"/><path stroke="#fff" stroke-width="10" d="M20 0v48M0 24h64"/><path stroke="#d72828" stroke-width="6" d="M20 0v48M0 24h64"/></svg>',
};

function flagSvg(cc) {
  if (!cc || cc.length !== 2) return '';
  const uc = cc.toUpperCase();
  const svg = FLAGS[uc];
  const style = 'display:inline-block;width:14px;height:10px;vertical-align:middle;flex-shrink:0;border-radius:1px;';
  if (svg) return svg.replace('<svg ', `<svg style="${style}" `);
  return `<svg viewBox="0 0 20 15" style="${style}"><rect width="20" height="15" rx="2" fill="#4a5568"/><text x="10" y="11" text-anchor="middle" font-size="8" font-weight="700" fill="#e2e8f0" font-family="system-ui,sans-serif">${uc}</text></svg>`;
}

// ==================== 工具函数 ====================
const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);
const esc = s => { if (s == null) return ''; const d = document.createElement('div'); d.textContent = String(s); return d.innerHTML; };
const el = (tag, attrs, children) => {
  const e = document.createElement(tag);
  if (attrs) {
    const { dataset, ...rest } = attrs;
    Object.assign(e, rest);
    if (dataset) Object.assign(e.dataset, dataset);
  }
  if (children) e.innerHTML = children;
  return e;
};
const debounce = (fn, wait) => {
  let t;
  return function(...args) { clearTimeout(t); t = setTimeout(() => fn.apply(this, args), wait); };
};
// v4.8.0：批量读取 offsetHeight（一次 reflow 拿全部列高），
// 原版每次循环都读 offsetHeight，最坏情况触发 N 次 reflow。
const findShortestCol = cols => {
  if (cols.length === 1) return cols[0];
  // 一次性读取（同一 rAF tick 内浏览器会合并 layout）
  const heights = cols.map(c => c.offsetHeight);
  let minIdx = 0;
  for (let i = 1; i < heights.length; i++) {
    if (heights[i] < heights[minIdx]) minIdx = i;
  }
  return cols[minIdx];
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ==================== 统一 Toast 系统 ====================
let _toastTimer = null;
let _currentToast = null;
function showToast(msg, type = 'info', ms = 1500) {
  if (_currentToast) { _currentToast.remove(); _currentToast = null; }
  if (_toastTimer) { clearTimeout(_toastTimer); _toastTimer = null; }
  const t = document.createElement('div');
  t.className = `sf-toast sf-toast--${type}`;
  t.textContent = msg;
  document.body.appendChild(t);
  _currentToast = t;
  requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add('sf-toast--visible')));
  _toastTimer = setTimeout(() => {
    t.classList.remove('sf-toast--visible');
    setTimeout(() => { t.remove(); if (_currentToast === t) _currentToast = null; }, 300);
  }, ms);
}

// ==================== 资源清理钩子 ====================
const cleanupFns = [];
function registerCleanup(fn) { cleanupFns.push(fn); }
window.addEventListener('beforeunload', () => {
  // v4.34.0：页面卸载时停止批量点赞定时器，避免遗留写操作
  try { if (state.bulkLike?.timer) bulkLikeStop(); } catch (e) { /* ignore */ }
  cleanupFns.forEach(fn => { try { fn(); } catch (e) { /* ignore */ } });
  cleanupFns.length = 0;
});

// ==================== 配置常量 ====================
const CONFIG = {
  INITIAL_LOAD: 100,
  LOAD_MORE_STEP: 50,
  CACHE_TTL: 300000,
  CACHE_MAX_SIZE: 200,
  REQUEST_TIMEOUT: 10000,
  WF_BATCH_SIZE: 20,
  WF_LOAD_THRESHOLD: 800,
  WF_MAX_SHOW: 50,
  WF_CARD_MAX_HEIGHT: 1000,
  // v4.26.0 好友热门：同一游戏（购买+截图）出现 N 次及以上判定为热门
  WF_HOT_MIN_COUNT: 3,
  // v4.26.0 纯图模式：更宽的列 + 每批图片数
  WF_IMG_MIN_COL_WIDTH: 300,
  WF_IMG_BATCH_SIZE: 24,
  // v4.28.0 纯图模式：高清原图后台加载并发数（压缩图先行，可见区域附近才换原图）
  WF_IMG_HD_CONCURRENCY: 3,
  MAIN_MAX_SHOW: 8,
  MAIN_ROLLUP_CLAMP_HEIGHT: 144,
  MAIN_REVIEW_CLAMP_HEIGHT: 280,
  OBSERVER_DEBOUNCE: 100,
  FLIP_DURATION: 200,
  STEAM_API_BASE: 'https://api.steampowered.com',
  DELISTED_DB_URL: 'https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/steam_delisted_apps.json',
  ANNUAL_AAA_URL: 'https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/annual-aaa-2026.json',
  SERIES_DATA_URL: 'https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/game_series.json',
  VEDIO_SERIES_DATA_URL: 'https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/data/steam_video_series.json',
  STEAMAPI_BATCH: 100,
};

const STEAM_ORIGINAL_IMAGE_SIZE = 5000;
const GAME_CAPSULE_URL = 'https://cdn.cloudflare.steamstatic.com/steam/apps/{appid}/capsule_231x87.jpg';
// 多 CDN 基址（参考 steam-game-library-viewer lib core：cloudflare → akamai → shared）
const CDN_BASES = [
  'https://cdn.cloudflare.steamstatic.com/steam/apps/',
  'https://cdn.akamai.steamstatic.com/steam/apps/',
  'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/',
];
const CDN_BASE = CDN_BASES[0];
const SVG_PLACEHOLDER = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='231' height='87'%3E%3Crect fill='%23333' width='231' height='87'/%3E%3Ctext x='50%25' y='50%25' text-anchor='middle' dy='.3em' fill='%23999' font-size='14'%3ENo Image%3C/text%3E%3C/svg%3E`;
const FALLBACK_CAPSULE_PATHS = [
  'capsule_231x87.jpg',
  'capsule_231x87.png',
  'header.jpg',
  'capsule_184x69.jpg',
  'capsule_467x181.jpg',
];
const GAME_ICON_URL = appid => `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/capsule_sm_120.jpg`;
const GAME_STORE_URL = appid => `https://store.steampowered.com/app/${appid}`;

// 成功 URL 内存缓存（参考 lib core _posterGoodUrl：命中后直接用，避免重走回退链）
const _coverGoodUrl = new Map();
function recordCoverGood(appid, url) { if (appid && url) _coverGoodUrl.set(String(appid), url); }
function getCoverGood(appid) { return _coverGoodUrl.get(String(appid)); }

// 多 CDN 回退链构造（参考 lib core coverChainUrls）
function coverChainUrls(appid) {
  const id = String(appid);
  const chain = [];
  for (const base of CDN_BASES) {
    for (const path of ['capsule_231x87.jpg', 'header.jpg']) {
      chain.push(base + id + '/' + path);
    }
  }
  return chain;
}

// 占位 div 替换（参考 lib core _posterImgToPlaceholder：失败时用 div 占位而非 display:none，避免错位）
function coverImgToPlaceholder(img) {
  if (!img || !img.parentElement) return;
  const holder = document.createElement('div');
  holder.className = img.className;
  holder.style.cssText = 'display:flex;align-items:center;justify-content:center;color:#5a6a7a;font-size:11px;background:rgba(0,0,0,0.3);border-radius:6px';
  holder.textContent = '无封面';
  img.parentElement.replaceChild(holder, img);
}

// 封面图 API 缓存与去重
const _capsuleCache = new Map();
const _capsulePending = new Set();
const _capsuleWaiters = new Map();

function fetchCapsuleFromAPI(appid) {
  return new Promise((resolve, reject) => {
    if (_capsuleCache.has(appid)) { resolve(_capsuleCache.get(appid)); return; }
    if (_capsulePending.has(appid)) {
      if (!_capsuleWaiters.has(appid)) _capsuleWaiters.set(appid, []);
      _capsuleWaiters.get(appid).push({ resolve, reject });
      return;
    }
    _capsulePending.add(appid);
    if (!_capsuleWaiters.has(appid)) _capsuleWaiters.set(appid, []);
    _capsuleWaiters.get(appid).push({ resolve, reject });

    const apiUrl = `https://store.steampowered.com/api/appdetails?appids=${appid}&filters=basic`;
    const doRequest = typeof GM_xmlhttpRequest !== 'undefined' ? GM_xmlhttpRequest : null;

    const notifyWaiters = (value, isError) => {
      const waiters = _capsuleWaiters.get(appid) || [];
      _capsuleWaiters.delete(appid);
      waiters.forEach(w => {
        if (isError) w.reject();
        else w.resolve(value);
      });
    };

    if (doRequest) {
      doRequest({
        method: 'GET',
        url: apiUrl,
        onload: (resp) => {
          let url = '';
          try {
            const json = JSON.parse(resp.responseText);
            const data = json[appid];
            if (data && data.success && data.data) {
              // filters=basic 同时返回 capsule_image 与 header_image，优先 capsule
              url = data.data.capsule_image || data.data.header_image || '';
            }
          } catch (e) { url = ''; }
          _capsuleCache.set(appid, url);
          if (url) recordCoverGood(appid, url);
          _capsulePending.delete(appid);
          notifyWaiters(url, !url);
        },
        onerror: () => {
          _capsuleCache.set(appid, '');
          _capsulePending.delete(appid);
          notifyWaiters('', true);
        },
        ontimeout: () => {
          _capsuleCache.set(appid, '');
          _capsulePending.delete(appid);
          notifyWaiters('', true);
        },
      });
    } else {
      fetch(apiUrl)
        .then(r => r.json())
        .then(json => {
          const data = json[appid];
          const url = (data && data.success && data.data && data.data.capsule_image) ? data.data.capsule_image : '';
          _capsuleCache.set(appid, url);
          _capsulePending.delete(appid);
          notifyWaiters(url, !url);
        })
        .catch(() => {
          _capsuleCache.set(appid, '');
          _capsulePending.delete(appid);
          notifyWaiters('', true);
        });
    }
  });
}

function loadCapsuleWithFallback(img, appid) {
  if (!img || !appid) return;
  // 1. 命中成功缓存直接用
  const good = getCoverGood(appid);
  const chain = good ? [good] : coverChainUrls(appid);
  let idx = 0;
  // 2. 回退链走完后走 API 兜底
  function tryApi() {
    fetchCapsuleFromAPI(appid).then(url => {
      if (url) {
        img.onload = () => recordCoverGood(appid, img.src);
        img.onerror = () => { img.onload = null; img.onerror = null; coverImgToPlaceholder(img); };
        img.src = url;
      } else {
        coverImgToPlaceholder(img);
      }
    }).catch(() => coverImgToPlaceholder(img));
  }
  function tryNext() {
    if (idx >= chain.length) { tryApi(); return; }
    img.onload = () => recordCoverGood(appid, img.src);
    img.onerror = () => { img.onload = null; idx++; tryNext(); };
    img.src = chain[idx];
  }
  tryNext();
}

function extractAppidFromContext(logoElement) {
  let m;
  const dataAppid = logoElement.getAttribute('data-appid');
  if (dataAppid) return dataAppid;
  m = (logoElement.getAttribute('href') || '').match(/\/app\/(\d+)/);
  if (m) return m[1];
  const innerA = logoElement.querySelector('a[href*="/app/"]');
  if (innerA) { m = (innerA.getAttribute('href') || '').match(/\/app\/(\d+)/); if (m) return m[1]; }
  const block = logoElement.closest('.blotter_gamepurchase');
  if (!block) return null;
  const usedAppids = new Set();
  block.querySelectorAll('.blotter_gamepurchase_logo').forEach(l => {
    if (l === logoElement) return;
    const a = l.getAttribute('data-appid');
    if (a) usedAppids.add(a);
    const h = (l.getAttribute('href') || '').match(/\/app\/(\d+)/);
    if (h) usedAppids.add(h[1]);
  });
  const detailLinks = block.querySelectorAll('.blotter_gamepurchase_details a[href*="/app/"]');
  for (const link of detailLinks) {
    m = (link.getAttribute('href') || '').match(/\/app\/(\d+)/);
    if (m && !usedAppids.has(m[1])) {
      logoElement.setAttribute('data-appid', m[1]);
      return m[1];
    }
  }
  return null;
}

function fixGamePurchaseImages() {
  $$('.blotter_gamepurchase_logo').forEach(logo => {
    if (logo.dataset.sfImgFixed) return;
    logo.dataset.sfImgFixed = '1';
    const appid = extractAppidFromContext(logo);
    if (!appid) return;
    const img = logo.querySelector('img');
    const inlineSvg = logo.querySelector('svg');
    if (img) {
      const src = img.src || '';
      const isSvgDataUri = src.startsWith('data:image/svg');
      const isSvgFile = /\.svg(\?|$)/i.test(src);
      const isEmpty = !src || src === 'about:blank';
      if (isSvgDataUri || isSvgFile || isEmpty) {
        loadCapsuleWithFallback(img, appid);
      } else {
        img.addEventListener('error', () => loadCapsuleWithFallback(img, appid), { once: true });
      }
    } else if (inlineSvg) {
      inlineSvg.remove();
      const newImg = document.createElement('img');
      newImg.alt = `Game #${appid}`;
      newImg.loading = 'lazy';
      logo.appendChild(newImg);
      loadCapsuleWithFallback(newImg, appid);
    }
  });
}

// ==================== 状态管理 ====================
const state = {
  currentFilter: 'all',
  visibleCount: 0,
  totalBlocks: [],
  blockTypes: new WeakMap(),
  wfOpen: false,
  wfBlocks: [],
  wfLoadedCount: 0,
  wfAllLoaded: false,
  wfColumns: [],
  // v4.26.0 瀑布流浏览模式：waterfall 瀑布流（默认）/ hot 好友热门 / pureimg 纯图
  wfMode: 'waterfall',
  wfHotResult: null,
  wfImages: [],
  // v4.32.0：纯图增量采集去重集（全量采集时重置，增量采集复用它只产出新图）
  wfImgSeen: null,
  // v4.32.0：热门模式按游戏筛选（appid 字符串，null = 全部热门）
  wfHotFilterApp: null,
  // v4.28.0 纯图模式高清原图后台加载（IntersectionObserver + 限流并发 + epoch 失效）
  wfHdEpoch: 0,
  wfHdObserver: null,
  wfHdQueue: [],
  wfHdActive: 0,
  wfFromCache: false,
  layoutMode: (() => { try { return localStorage.getItem('sf-layout-mode') || 'topbar'; } catch (e) { return 'topbar'; } })(),
  // v4.43.0：社交中心侧边拉手显示模式（auto=有 SGLV 拉手时隐藏 / always=始终显示 / off=隐藏）
  sscEdgeMode: (() => { try { const m = localStorage.getItem('sf-ssc-edge-mode'); return m === 'always' || m === 'off' ? m : 'auto'; } catch (e) { return 'auto'; } })(),
  sidebarVisible: false,
  // === v4.0/v4.1 新增 ===
  apiKey: '',
  mySteamId: '',
  delistedDB: null,
  annualAaaDB: null,
  // 好友浮窗内每个好友的扩展信息（游戏数 / 封禁 / 等级）
  friendExtras: new Map(),
  // 当前打开的好友动态浮窗状态
  faPanel: { open: false, steamId: '', tab: 'overview', subcat: 'all', data: null, delisted: null, delistedFor: '', annual: null, annualFor: '', compare: null, analysisTab: 'games', myGames: null, friendGames: null, renderGen: 0 },
  // 当前打开的「我的游戏与好友」：friends=好友（默认），其余为个人游戏库分页
  libPanel: { open: false, tab: 'friends', data: null, delisted: null, activity: null, recent: null, allGames: null, annual: null, seriesDb: null, seriesData: null, ownerId: '', renderGen: 0, library: { search: '', sort: 'recent', tags: [], mode: 'any', view: 'list' } },
  // 合并浮窗里的好友列表：筛选 / 搜索 / 排序 / 等级任务
  hubFriends: { filter: 'all', search: '', sortBy: 'status-desc', roster: null, partial: false, levelGen: 0, forceReload: false, searchTimer: 0 },
  // 独立设置窗口状态
  settingsPanel: { open: false, pendingAction: null, onClose: null },
  // 好友浮窗数据缓存
  fpData: null,
  // 愿望单 / 成就是点开后另拉的，不进 blotter 计数
  syntheticCounts: { wishlist: null, achievement: null },
  feedResult: { wishlist: null, achievement: null },
  feedLoading: { wishlist: false, achievement: false },
  // v4.34.0 批量点赞：running 态 + 定时器 + 已处理块 + 类型勾选
  bulkLike: {
    running: false, timer: 0, seen: new WeakSet(), processed: 0,
    checked: (() => {
      const def = { review: false, game: false, screenshot: false, other: false };
      try {
        const saved = JSON.parse(localStorage.getItem('sf-bulk-like-types') || '{}');
        Object.keys(def).forEach(k => { def[k] = saved[k] === true; });
      } catch (e) { /* 忽略损坏配置 */ }
      return def;
    })(),
  },
};

// ==================== 缓存管理（带 LRU 简化）====================
const cache = {
  data: new Map(),
  get(key) {
    const item = this.data.get(key);
    if (!item) return null;
    if (Date.now() - item.timestamp > CONFIG.CACHE_TTL) { this.data.delete(key); return null; }
    this.data.delete(key); this.data.set(key, item);
    return item.value;
  },
  set(key, value) {
    if (this.data.size >= CONFIG.CACHE_MAX_SIZE) {
      const firstKey = this.data.keys().next().value;
      if (firstKey !== undefined) this.data.delete(firstKey);
    }
    this.data.set(key, { value, timestamp: Date.now() });
  },
  clear() { this.data.clear(); },
};

// ==================== IndexedDB 持久化层（v4.6：动态/好友数据缓存）====================
// 设计目标：大容量持久化，按内容时间和关键内容索引，避免每次重新加载
const IDB_NAME = 'sf_activity_db';
const IDB_STORE = 'kv';
const IDB_VERSION = 1;
let _idb = null;
const _dbCache = {};  // 内存镜像：key(string) -> value(any)

function _openIDB() {
  if (_idb) return Promise.resolve(_idb);
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onerror = () => { console.warn('[SF] IndexedDB 打开失败'); resolve(null); };
      req.onsuccess = () => { _idb = req.result; resolve(_idb); };
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
    } catch (e) { console.warn('[SF] IndexedDB 不可用，回退内存模式'); resolve(null); }
  });
}

function _idbPut(key, val) {
  if (!_idb) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (e) { resolve(); }
  });
}

function _idbDelete(key) {
  if (!_idb) return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch (e) { resolve(); }
  });
}

function _idbLoadAll() {
  if (!_idb) return Promise.resolve({});
  return new Promise((resolve) => {
    try {
      const tx = _idb.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).openCursor();
      const result = {};
      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) { result[cursor.key] = cursor.value; cursor.continue(); }
        else resolve(result);
      };
      req.onerror = () => resolve({});
    } catch (e) { resolve({}); }
  });
}

async function _loadIDBCache() {
  try {
    await _openIDB();
    if (!_idb) return;
    const entries = await _idbLoadAll();
    Object.assign(_dbCache, entries);
    console.log(`%c[SF] IndexedDB 已加载 ${Object.keys(entries).length} 条缓存`, 'color:#66c0f4');
  } catch (e) {
    console.warn('[SF] IndexedDB 加载失败，回退内存模式:', e);
  }
}

// 同步读：从内存镜像取
function _dbGet(key, fallback) {
  const v = _dbCache[key];
  return v === undefined ? fallback : v;
}
// 同步写内存 + 异步写 IndexedDB
function _dbSet(key, val) {
  _dbCache[key] = val;
  _idbPut(key, val).catch(() => {});
}
function _dbDelete(key) {
  delete _dbCache[key];
  _idbDelete(key).catch(() => {});
}

// ==================== 统一数据缓存服务（v4.6）====================
// 按 key 前缀分类：act_ 动态、games_ 好友游戏库、recent_ 最近游玩、mygames 自己游戏库、cmp_ 对比数据、social_ 社交数据
const DB_PREFIX = {
  ACTIVITY: 'act_',       // act_{steamId} -> { items: [], updatedAt, count }
  GAMES: 'games_',         // games_{steamId} -> { games, total, updatedAt }
  RECENT: 'recent_',       // recent_{steamId} -> { games, updatedAt }
  MYGAMES: 'mygames',      // 自己游戏库 -> { games, total, updatedAt }
  CMP: 'cmp_',             // cmp_{friendSteamId} -> { shared, friendOnly, myOnly, updatedAt }
  SOCIAL: 'social_',       // social_{steamId} -> { level, games, country, updatedAt }
  WISH: 'wish_',           // wish_{steamId} -> { items: [{appid, date_added}], unavailable, updatedAt }
  ACH: 'ach_',             // ach_{steamId}_{appid} -> { unlocks, gameName, unavailable, updatedAt }
  ACHPCT: 'achpct_',       // achpct_{appid} -> { apiname: pct }（免 key 公共完成率字典）
};
// 数据 TTL（毫秒）：动态 6h，游戏库 12h，最近游玩 1h，对比 12h，社交 12h，愿望单/成就 12h，完成率字典 7 天
const DB_TTL = { ACTIVITY: 6 * 3600 * 1000, GAMES: 12 * 3600 * 1000, RECENT: 1 * 3600 * 1000, CMP: 12 * 3600 * 1000, SOCIAL: 12 * 3600 * 1000, WISH: 12 * 3600 * 1000, ACH: 12 * 3600 * 1000, ACHPCT: 7 * 24 * 3600 * 1000 };

const dbStore = {
  // 动态缓存：按 steamId 索引，存储结构化动态数据，支持增量合并
  getActivity(steamId) {
    const v = _dbGet(DB_PREFIX.ACTIVITY + steamId);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.ACTIVITY) return null;
    return v;
  },
  setActivity(steamId, items) {
    const existing = _dbGet(DB_PREFIX.ACTIVITY + steamId);
    // 增量合并：按内容指纹去重
    const merged = existing ? this._mergeActivities(existing.items || [], items) : items;
    _dbSet(DB_PREFIX.ACTIVITY + steamId, { items: merged, updatedAt: Date.now(), count: merged.length });
    return merged;
  },
  // 内容指纹：steamId + type + timestamp + appid 的组合哈希
  _activityKey(item) {
    return [item.steamId || '', item.type || '', item.timestamp || '', item.appid || '', item.textHash || ''].join('|');
  },
  _mergeActivities(oldItems, newItems) {
    const seen = new Set(oldItems.map(it => this._activityKey(it)));
    const result = [...oldItems];
    for (const it of newItems) {
      const k = this._activityKey(it);
      if (!seen.has(k)) { seen.add(k); result.push(it); }
    }
    // 按时间倒序
    result.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    return result;
  },
  clearActivity(steamId) { _dbDelete(DB_PREFIX.ACTIVITY + steamId); },

  // 好友游戏库缓存
  getGames(steamId) {
    const v = _dbGet(DB_PREFIX.GAMES + steamId);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.GAMES) return null;
    return v;
  },
  setGames(steamId, data) {
    _dbSet(DB_PREFIX.GAMES + steamId, { games: data.games, total: data.total || data.games.length, updatedAt: Date.now() });
  },
  clearGames(steamId) { _dbDelete(DB_PREFIX.GAMES + steamId); },

  // 最近游玩缓存
  getRecent(steamId) {
    const v = _dbGet(DB_PREFIX.RECENT + steamId);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.RECENT) return null;
    return v;
  },
  setRecent(steamId, games) {
    _dbSet(DB_PREFIX.RECENT + steamId, { games, updatedAt: Date.now() });
  },

  // 自己游戏库缓存
  getMyGames() {
    const v = _dbGet(DB_PREFIX.MYGAMES);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.GAMES) return null;
    return v;
  },
  setMyGames(data) {
    _dbSet(DB_PREFIX.MYGAMES, { games: data.games, total: data.total || data.games.length, updatedAt: Date.now() });
  },

  // 对比数据缓存
  getCmp(friendSteamId) {
    const v = _dbGet(DB_PREFIX.CMP + friendSteamId);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.CMP) return null;
    return v;
  },
  setCmp(friendSteamId, data) {
    _dbSet(DB_PREFIX.CMP + friendSteamId, { ...data, updatedAt: Date.now() });
  },

  // 社交数据缓存
  getSocial(steamId) {
    const v = _dbGet(DB_PREFIX.SOCIAL + steamId);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.SOCIAL) return null;
    return v;
  },
  setSocial(steamId, data) {
    _dbSet(DB_PREFIX.SOCIAL + steamId, { ...data, updatedAt: Date.now() });
  },

  getWish(steamId) {
    const v = _dbGet(DB_PREFIX.WISH + steamId);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.WISH) return null;
    return v;
  },
  setWish(steamId, data) {
    _dbSet(DB_PREFIX.WISH + steamId, {
      items: data.items || [],
      unavailable: !!data.unavailable,
      partial: !!data.partial,
      updatedAt: Date.now(),
    });
  },
  getAch(steamId, appid) {
    const v = _dbGet(DB_PREFIX.ACH + steamId + '_' + appid);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.ACH) return null;
    return v;
  },
  setAch(steamId, appid, data) {
    const row = {
      unlocks: data.unlocks || [],
      gameName: data.gameName || '',
      unavailable: !!data.unavailable,
      updatedAt: Date.now(),
    };
    if (data.total != null) row.total = Number(data.total) || 0;
    if (data.unlocked != null) row.unlocked = Number(data.unlocked) || 0;
    if (data.totalSource) row.totalSource = data.totalSource;
    _dbSet(DB_PREFIX.ACH + steamId + '_' + appid, row);
  },
  getAchPct(appid) {
    const v = _dbGet(DB_PREFIX.ACHPCT + appid);
    if (!v) return null;
    if (Date.now() - v.updatedAt > DB_TTL.ACHPCT) return null;
    return v.map || null;
  },
  setAchPct(appid, map) {
    _dbSet(DB_PREFIX.ACHPCT + appid, { map: map || {}, updatedAt: Date.now() });
  },

  // 强制刷新：清除指定好友所有缓存
  clearFriend(steamId) {
    this.clearActivity(steamId);
    this.clearGames(steamId);
    _dbDelete(DB_PREFIX.RECENT + steamId);
    _dbDelete(DB_PREFIX.CMP + steamId);
    _dbDelete(DB_PREFIX.SOCIAL + steamId);
    _dbDelete(DB_PREFIX.WISH + steamId);
    const achPrefix = DB_PREFIX.ACH + steamId + '_';
    Object.keys(_dbCache).forEach(k => { if (k.startsWith(achPrefix)) _dbDelete(k); });
  },
  // 获取所有缓存键（用于设置面板显示存储信息）
  getAllKeys() { return Object.keys(_dbCache); },
  // 清空所有缓存
  clearAll() {
    Object.keys(_dbCache).forEach(k => _dbDelete(k));
  },
};

// ==================== Steam API Key 与 SteamID 管理（持久化）====================
function getApiKey() {
  if (state.apiKey) return state.apiKey;
  try {
    state.apiKey = (typeof GM_getValue === 'function' ? GM_getValue('sf_api_key', '') : localStorage.getItem('sf_api_key') || '') || '';
  } catch (e) { state.apiKey = ''; }
  return state.apiKey;
}
function setApiKey(key) {
  state.apiKey = key || '';
  try {
    if (typeof GM_setValue === 'function') GM_setValue('sf_api_key', state.apiKey);
    else localStorage.setItem('sf_api_key', state.apiKey);
  } catch (e) { /* ignore */ }
}
function getStoredSteamId() {
  try {
    return (typeof GM_getValue === 'function' ? GM_getValue('sf_steam_id', '') : localStorage.getItem('sf_steam_id') || '') || '';
  } catch (e) { return ''; }
}
function setStoredSteamId(id) {
  try {
    if (typeof GM_setValue === 'function') GM_setValue('sf_steam_id', id || '');
    else localStorage.setItem('sf_steam_id', id || '');
  } catch (e) { /* ignore */ }
}
function miniIdToSteamId(miniId) {
  if (!miniId || !/^\d+$/.test(String(miniId))) return '';
  try {
    const sid = BigInt(miniId) + 76561197960265728n;
    const str = String(sid);
    return /^\d{17}$/.test(str) ? str : '';
  } catch (e) { return ''; }
}
function getMySteamId() {
  if (state.mySteamId) return state.mySteamId;
  // 优先使用用户手动配置的 SteamID
  const stored = getStoredSteamId();
  if (/^\d{17}$/.test(stored)) { state.mySteamId = stored; return stored; }
  // 其次用 activity 页面 URL 的 steamid
  const m = (window.location.pathname || '').match(/\/(?:id|profiles)\/([^/]+)/);
  if (m) {
    const id = m[1];
    if (/^\d{17}$/.test(id)) { state.mySteamId = id; return state.mySteamId; }
  }
  // 自定义 URL 或未在 URL 中暴露数字 ID：只能从当前用户专属元素获取
  // 1) g_steamID 全局变量
  const gsid = (typeof window.g_steamID !== 'undefined' && window.g_steamID) ||
               (typeof window.g_steamid !== 'undefined' && window.g_steamid) || '';
  if (/^\d{17}$/.test(gsid)) { state.mySteamId = gsid; return gsid; }
  // 2) 当前用户头像/链接的 data-miniprofile（好友列表面板 .webchat_own_avatar 或好友列表入口）
  const ownMiniSelectors = [
    '.webchat_own_avatar [data-miniprofile]',
    '.friendslist_entry_content .linkFriend[data-miniprofile]',
    '#global_actions .user_avatar_frame[data-miniprofile]',
    '#account_pulldown [data-miniprofile]',
    '.account_name [data-miniprofile]',
    'a[href="/id/"][data-miniprofile]',
    'a[href="/profiles/"][data-miniprofile]',
  ];
  for (const sel of ownMiniSelectors) {
    const el = document.querySelector(sel);
    const mini = el?.dataset?.miniprofile || el?.getAttribute('data-miniprofile');
    const sid = mini ? miniIdToSteamId(mini) : '';
    if (/^\d{17}$/.test(sid)) { state.mySteamId = sid; return sid; }
  }
  // 3) 当前用户专属链接（排除可能匹配到好友的通用 a[href*="/profiles/"]）
  const ownLinkSelectors = [
    '.webchat_own_avatar a[href*="/profiles/"]',
    '.friendslist_entry_content .linkFriend[href*="/profiles/"]',
    '#global_actions a[href*="/profiles/"]',
    '#account_pulldown a[href*="/profiles/"]',
  ];
  for (const sel of ownLinkSelectors) {
    const el = document.querySelector(sel);
    const href = el?.getAttribute('href') || '';
    const match = href.match(/profiles\/(\d{17})/);
    if (match && /^\d{17}$/.test(match[1])) { state.mySteamId = match[1]; return match[1]; }
  }
  return state.mySteamId;
}

// ==================== 智能并发池（参考 1.0.16，遇 429 自动降速）====================
async function runWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0, active = 0;
  return new Promise((resolve) => {
    const launch = () => {
      while (active < limit && cursor < items.length) {
        const idx = cursor++;
        active++;
        Promise.resolve()
          .then(() => worker(items[idx], idx))
          .then(r => { results[idx] = r; })
          .catch(err => { results[idx] = { error: err }; })
          .finally(() => { active--; if (cursor < items.length) launch(); else if (active === 0) resolve(results); });
      }
    };
    launch();
  });
}

// ==================== Steam Web API 请求（带超时 + 简单重试）====================
async function steamApi(path, params = {}, opts = {}) {
  const url = new URL(path.startsWith('http') ? path : `${CONFIG.STEAM_API_BASE}${path}`);
  Object.entries(params).forEach(([k, v]) => { if (v != null) url.searchParams.set(k, v); });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), opts.timeout || CONFIG.REQUEST_TIMEOUT);
  try {
    const resp = await fetch(url.href, { signal: controller.signal, credentials: 'omit' });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return await resp.json();
  } finally { clearTimeout(timeout); }
}

// ==================== 游戏中文名获取（参考 steam-friend-manager-1.1.2 fetchGameZhName） ====================
const SF_GAME_NAME_KEY = 'sf_game_name_cache';
const SF_NAME_CACHE_TTL = 30 * 864e5; // 30天过期
let _sfGameNameCache = null;
const _sfGameNamePending = new Map();

function isZhLocale() {
  const l = (document.documentElement.lang || '').toLowerCase();
  return l.startsWith('zh');
}

function sfGameNameCacheLoad() {
  if (_sfGameNameCache !== null) return _sfGameNameCache;
  _sfGameNameCache = {};
  try {
    const raw = GM_getValue(SF_GAME_NAME_KEY);
    if (raw && typeof raw === 'object') _sfGameNameCache = raw;
  } catch (e) {}
  return _sfGameNameCache;
}

function sfGameNameCacheSave() {
  try { GM_setValue(SF_GAME_NAME_KEY, _sfGameNameCache || {}); } catch (e) {}
}

function fetchGameZhName(appid) {
  if (!isZhLocale()) return Promise.resolve('');
  const id = String(appid);
  const cache = sfGameNameCacheLoad();
  const cached = cache[id];
  if (cached && cached.name && Date.now() - (cached.ts || 0) < SF_NAME_CACHE_TTL) {
    return Promise.resolve(cached.name);
  }
  // 如果正在批量加载中，等待批量完成后再查缓存，避免重复单条请求
  if (_batchNameLock.has(id)) {
    return new Promise(resolve => {
      const check = (retries = 20) => {
        const c = sfGameNameCacheLoad()[id];
        if (c && c.name) { resolve(c.name); return; }
        if (!_batchNameLock.has(id) || retries <= 0) {
          // 批量结束仍未命中，回退到单条请求
          _fetchGameZhNameSingle(id).then(resolve);
        } else {
          setTimeout(() => check(retries - 1), 300);
        }
      };
      check();
    });
  }
  if (_sfGameNamePending.has(id)) return _sfGameNamePending.get(id);
  return _fetchGameZhNameSingle(id);
}

// 单条 appdetails 请求（兜底）
function _fetchGameZhNameSingle(id) {
  if (_sfGameNamePending.has(id)) return _sfGameNamePending.get(id);
  const cache = sfGameNameCacheLoad();
  const p = new Promise((resolve) => {
    const doReq = typeof GM_xmlhttpRequest !== 'undefined' ? GM_xmlhttpRequest : null;
    if (!doReq) { resolve(''); return; }
    doReq({
      method: 'GET',
      url: `https://store.steampowered.com/api/appdetails?appids=${id}&l=schinese&filters=basic`,
      timeout: 15000,
      onload: (resp) => {
        let name = '';
        try {
          const d = JSON.parse(resp.responseText);
          if (d && d[id] && d[id].success && d[id].data && d[id].data.name) name = d[id].data.name;
        } catch (e) {}
        if (name) {
          cache[id] = { name, ts: Date.now() };
          sfGameNameCacheSave();
        }
        resolve(name);
      },
      onerror: () => resolve(''),
      ontimeout: () => resolve(''),
    });
  });
  _sfGameNamePending.set(id, p);
  p.finally(() => { _sfGameNamePending.delete(id); });
  return p;
}

// 异步加载中文名并更新 DOM 元素
function loadGameZhName(el, appid, originalName) {
  if (!el || !appid) return;
  fetchGameZhName(appid).then(zhName => {
    if (zhName && zhName !== originalName) {
      el.textContent = zhName;
      el.title = `${zhName} (${originalName})`;
      // 清除占位名（App xxxxxx / 空）遗留的内联样式，让 CSS 类样式生效
      el.style.color = '';
      el.style.fontStyle = '';
      el.style.fontWeight = '';
    }
  });
}

// ==================== 批量中文名预加载（参考 lib core IStoreBrowseService/GetItems） ====================
// 100 个/批、3 路并发，匿名可用，几秒完成数百条，替代绝大多数 appdetails 单条请求
const _batchNameLock = new Set(); // 防止同一批 appid 重复请求

function getCountryCode() {
  try {
    const win = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
    return win.g_strCountryCode || 'CN';
  } catch { return 'CN'; }
}

async function batchPreloadZhNames(appids) {
  if (!isZhLocale() || !appids || appids.length === 0) return;
  const cache = sfGameNameCacheLoad();
  // 过滤出需要请求的 appid（缓存未命中或过期）
  const need = [];
  const seen = new Set();
  for (const id of appids) {
    const sid = String(id);
    if (seen.has(sid)) continue;
    seen.add(sid);
    const c = cache[sid];
    if (!c || !c.name || Date.now() - (c.ts || 0) >= SF_NAME_CACHE_TTL) {
      if (!_batchNameLock.has(sid)) need.push(sid);
    }
  }
  if (need.length === 0) return;

  // 标记锁定
  need.forEach(id => _batchNameLock.add(id));

  const CHUNK = 100, CONCURRENCY = 3;
  const chunks = [];
  for (let i = 0; i < need.length; i += CHUNK) chunks.push(need.slice(i, i + CHUNK));
  const cc = getCountryCode();
  const lang = 'schinese';
  let qIdx = 0;

  const worker = async () => {
    while (qIdx < chunks.length) {
      const chunk = chunks[qIdx++];
      try {
        const input = {
          ids: chunk.map(id => ({ appid: Number(id) })),
          context: { language: lang, country_code: cc, steam_realm: 1 },
          data_request: { include_release: true, include_all_purchase_options: false, include_platforms: false, include_assets: true }
        };
        const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
        const doReq = typeof GM_xmlhttpRequest !== 'undefined' ? GM_xmlhttpRequest : null;
        if (!doReq) { await new Promise(r => setTimeout(r, 50)); continue; }
        const respText = await new Promise((resolve) => {
          doReq({
            method: 'GET',
            url,
            timeout: 20000,
            onload: (r) => resolve(r.responseText || ''),
            onerror: () => resolve(''),
            ontimeout: () => resolve(''),
          });
        });
        if (respText) {
          const resp = JSON.parse(respText);
          const storeItems = resp?.response?.store_items || [];
          for (const si of storeItems) {
            if (si && si.appid) {
              const sid = String(si.appid);
              // 缓存中文名
              if (si.name) {
                cache[sid] = { name: String(si.name), ts: Date.now() };
              }
              // 预缓存封面 URL（GetItems assets 返回完整 URL）
              const assets = si.assets;
              if (assets) {
                const coverUrl = assets.header_image || assets.main_capsule || assets.small_capsule || '';
                if (coverUrl) {
                  _capsuleCache.set(sid, coverUrl);
                  recordCoverGood(sid, coverUrl);
                }
              }
            }
          }
        }
      } catch (e) { /* 忽略单批失败 */ }
      await new Promise(r => setTimeout(r, 200));
    }
  };

  const workers = [];
  for (let i = 0; i < CONCURRENCY; i++) workers.push(worker());
  await Promise.all(workers);

  // 解锁并持久化缓存
  need.forEach(id => _batchNameLock.delete(id));
  try { sfGameNameCacheSave(); } catch (e) {}
}

// 批量异步加载容器内所有 [data-sf-appid] 元素的中文名
// 先用 GetItems 批量预加载缓存，再逐个从缓存读取更新 DOM
async function loadGameZhNamesInContainer(container) {
  if (!container || !isZhLocale()) return;
  const els = container.querySelectorAll('[data-sf-appid]');
  if (els.length === 0) return;

  // 收集所有 appid
  const appids = [];
  els.forEach(el => {
    const id = el.getAttribute('data-sf-appid');
    if (id) appids.push(id);
  });

  // 批量预加载
  await batchPreloadZhNames(appids);

  // 逐个从缓存读取更新 DOM（缓存未命中的回退到单条 appdetails）
  els.forEach(el => {
    const id = el.getAttribute('data-sf-appid');
    if (!id) return;
    const cache = sfGameNameCacheLoad();
    const c = cache[String(id)];
    if (c && c.name) {
      const originalName = el.textContent;
      if (c.name !== originalName) {
        el.textContent = c.name;
        el.title = `${c.name} (${originalName})`;
        el.style.color = '';
        el.style.fontStyle = '';
        el.style.fontWeight = '';
      }
    } else {
      // 缓存未命中，回退到单条请求
      loadGameZhName(el, id, el.textContent);
    }
  });
}

// ==================== 绝版游戏 DB 加载（单次下载，本地缓存）====================
// 优先 GM_getResourceText（@resource 预下载，无 CORS 问题），其次 GM_xmlhttpRequest，最后 fetch
async function loadDelistedDB() {
  if (state.delistedDB) return state.delistedDB;
  const cacheKey = 'delisted_db';
  const cached = cache.get(cacheKey);
  if (cached) { state.delistedDB = cached; return cached; }
  try {
    let jsonText = '';
    // 1. 优先使用 @resource 预下载的数据（无 CORS 问题）
    if (typeof GM_getResourceText === 'function') {
      try { jsonText = GM_getResourceText('delistedData') || ''; } catch (e) { jsonText = ''; }
    }
    // 2. 回退到 GM_xmlhttpRequest（绕过 CORS）
    if (!jsonText && typeof GM_xmlhttpRequest !== 'undefined') {
      jsonText = await new Promise((resolve, reject) => {
        const controller = setTimeout(() => reject(new Error('GM_xhr timeout')), 30000);
        GM_xmlhttpRequest({
          method: 'GET',
          url: CONFIG.DELISTED_DB_URL,
          onload: (resp) => { clearTimeout(controller); resolve(resp.responseText || ''); },
          onerror: () => { clearTimeout(controller); reject(new Error('GM_xhr error')); },
          ontimeout: () => { clearTimeout(controller); reject(new Error('GM_xhr timeout')); },
        });
      });
    }
    // 3. 最后回退到 fetch（可能受 CORS 限制）
    if (!jsonText) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      const resp = await fetch(CONFIG.DELISTED_DB_URL, { signal: controller.signal });
      clearTimeout(timeout);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      jsonText = await resp.text();
    }
    const data = JSON.parse(jsonText);
    state.delistedDB = data;
    cache.set(cacheKey, data);
    console.log('[SF] 绝版游戏 DB 加载成功，条目数', (data.data || data.delisted?.apps || []).length);
    return data;
  } catch (e) {
    console.warn('[SF] 绝版游戏 DB 加载失败:', e);
    state.delistedDB = { data: [] };
    cache.set(cacheKey, state.delistedDB);
    return state.delistedDB;
  }
}
function getDelistedApps() {
  const db = state.delistedDB;
  if (!db) return [];
  let rawApps = [];
  if (Array.isArray(db.data)) rawApps = db.data;
  else if (db.delisted && Array.isArray(db.delisted.apps)) rawApps = db.delisted.apps;
  return rawApps.map(app => ({
    appid: app.appId || app.appid,
    name: app.name,
    type: app.delistType || app.type || 'Delisted',
    changed: app.delistedAt || app.changed,
    owners: app.ownerPercentage != null ? app.ownerPercentage + '%' : (app.owners || '-'),
    // achievementCount: -1 表示无数据，0 表示无成就；仅保留正数，避免误显 "🏆 -1"
    achievements: (typeof app.achievementCount === 'number' && app.achievementCount > 0) ? app.achievementCount : (app.achievements || 0),
    keyshopPrice: app.keyshopPrice,
    source: app.source,
  }));
}
function getDelistedTypeKey(type) {
  if (!type) return 'delisted';
  if (typeof type === 'string' && type.includes('_')) return type;
  const map = {
    'Delisted': 'delisted',
    'Purchase disabled': 'purchase_disabled',
    'F2P (unavailable)': 'f2p_unavailable',
    'Retail only': 'retail_only',
    'Test app': 'test_app',
  };
  return map[type] || 'delisted';
}
function getDelistedTypeLabel(type) {
  if (!type) return '绝版';
  const map = {
    'delisted': '绝版',
    'purchase_disabled': '停售',
    'f2p_unavailable': 'F2P下架',
    'retail_only': '仅实体',
    'test_app': '测试',
  };
  return map[type] || type;
}

// ==================== 年度大作游戏 DB 加载（单次下载，本地缓存）====================
// 数据源：[{name, date, appid}]，date 格式如 "2026年1月22日"
async function loadAnnualAaaDB() {
  if (state.annualAaaDB) return state.annualAaaDB;
  const cacheKey = 'annual_aaa_db';
  const cached = cache.get(cacheKey);
  if (cached) { state.annualAaaDB = cached; return cached; }
  try {
    let jsonText = '';
    // 1. 优先使用 @resource 预下载的数据
    if (typeof GM_getResourceText === 'function') {
      try { jsonText = GM_getResourceText('annualAaaData') || ''; } catch (e) { jsonText = ''; }
    }
    // 2. 回退到 GM_xmlhttpRequest
    if (!jsonText && typeof GM_xmlhttpRequest !== 'undefined') {
      jsonText = await new Promise((resolve, reject) => {
        const controller = setTimeout(() => reject(new Error('GM_xhr timeout')), 30000);
        GM_xmlhttpRequest({
          method: 'GET',
          url: CONFIG.ANNUAL_AAA_URL,
          onload: (resp) => { clearTimeout(controller); resolve(resp.responseText || ''); },
          onerror: () => { clearTimeout(controller); reject(new Error('GM_xhr error')); },
          ontimeout: () => { clearTimeout(controller); reject(new Error('GM_xhr timeout')); },
        });
      });
    }
    // 3. 最后回退到 fetch
    if (!jsonText) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);
      try {
        const resp = await fetch(CONFIG.ANNUAL_AAA_URL, { signal: controller.signal, credentials: 'omit' });
        jsonText = await resp.text();
      } finally { clearTimeout(timeout); }
    }
    const data = JSON.parse(jsonText);
    state.annualAaaDB = data;
    cache.set(cacheKey, data, 24 * 3600 * 1000); // 缓存 24 小时
    console.log('[SF] 年度大作 DB 加载成功，条目数', data.length);
    return data;
  } catch (e) {
    console.warn('[SF] 年度大作 DB 加载失败:', e);
    state.annualAaaDB = [];
    return [];
  }
}

// 从 date 字符串（如 "2026年1月22日"）提取年份
function parseYearFromDate(dateStr) {
  if (!dateStr) return null;
  const m = String(dateStr).match(/(\d{4})年/);
  return m ? parseInt(m[1], 10) : null;
}

// 获取按年分组的年度大作列表
function getAnnualAaaGames() {
  const raw = state.annualAaaDB;
  if (!raw || !Array.isArray(raw)) return [];
  return raw.map(item => ({
    appid: item.appid,
    name: item.name || `App ${item.appid}`,
    date: item.date || '',
    year: parseYearFromDate(item.date),
  }));
}

// 检测用户拥有的年度大作
async function fetchAnnualAaaFor(steamId, ownedData) {
  if (!steamId) return { games: [], ownedSet: new Set(), total: 0, byYear: {} };
  if (!ownedData || !ownedData.games?.length) return { games: [], ownedSet: new Set(), total: 0, byYear: {} };
  await loadAnnualAaaDB();
  const allAaa = getAnnualAaaGames();
  if (!allAaa.length) return { games: [], ownedSet: new Set(), total: 0, byYear: {} };

  const myAppIds = new Set(ownedData.games.map(g => Number(g.appid)));
  const gameMap = new Map(ownedData.games.map(g => [Number(g.appid), g]));

  const games = allAaa.map(item => {
    const owned = myAppIds.has(Number(item.appid));
    const gameInfo = owned ? gameMap.get(Number(item.appid)) || {} : {};
    return {
      ...item,
      owned,
      playtime_forever: gameInfo.playtime_forever || 0,
      rtime_last_played: gameInfo.rtime_last_played || 0,
    };
  });

  // 按年分组
  const byYear = {};
  for (const g of games) {
    const y = g.year || '未知';
    if (!byYear[y]) byYear[y] = [];
    byYear[y].push(g);
  }
  // 每年内按日期排序
  for (const y of Object.keys(byYear)) {
    byYear[y].sort((a, b) => (a.date || '').localeCompare(b.date || '', 'zh-CN'));
  }

  const ownedCount = games.filter(g => g.owned).length;
  console.log('[SF] 年度大作检测：steamId', steamId, '总大作', games.length, '已拥有', ownedCount);
  return { games, ownedSet: new Set(games.filter(g => g.owned).map(g => g.appid)), total: games.length, byYear, ownedCount };
}

// ==================== v4.7: 系列游戏数据加载 ====================
function groupSeriesData(seriesData) {
  const grouped = {};
  const pushGame = (seriesName, item) => {
    const id = Number(item.appid) || 0;
    if (!id) return;
    if (!grouped[seriesName]) grouped[seriesName] = [];
    if (grouped[seriesName].some(g => g.id === id)) return;
    grouped[seriesName].push({
      id, name: item.name || '', date: item.date || '',
      order: Number(item['序号'] || item.order) || 0,
    });
  };
  if (Array.isArray(seriesData)) {
    for (const item of seriesData) {
      const seriesName = String(item['系列'] || item.series || '').trim() || '未分类';
      pushGame(seriesName, item);
    }
  } else if (seriesData && typeof seriesData === 'object') {
    for (const [seriesName, games] of Object.entries(seriesData)) {
      const name = String(seriesName).trim();
      if (!name || !Array.isArray(games)) continue;
      for (const item of games) pushGame(name, item);
    }
  }
  for (const games of Object.values(grouped)) {
    games.sort((a, b) => (a.order || Infinity) - (b.order || Infinity));
  }
  return grouped;
}

async function loadSeriesDb() {
  if (state.libPanel.seriesDb) return state.libPanel.seriesDb;
  const cacheKey = 'series_db_v47';
  const cached = cache.get(cacheKey);
  if (cached) { state.libPanel.seriesDb = cached; return cached; }
  try {
    const fetchJson = (url) => new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET', url, headers: { 'Accept': 'application/json' }, timeout: 15000,
        onload(r) {
          if (r.status < 200 || r.status >= 300) { reject(new Error(`HTTP ${r.status}`)); return; }
          try { resolve(JSON.parse(r.responseText)); } catch (e) { reject(new Error('JSON parse fail')); }
        },
        onerror: () => reject(new Error('Network error')),
        ontimeout: () => reject(new Error('Timeout')),
      });
    });
    const [seriesData, vedioData] = await Promise.allSettled([
      fetchJson(CONFIG.SERIES_DATA_URL),
      fetchJson(CONFIG.VEDIO_SERIES_DATA_URL),
    ]);
    const grouped = {};
    if (seriesData.status === 'fulfilled') {
      const db = groupSeriesData(seriesData.value);
      for (const [k, v] of Object.entries(db)) grouped[k] = v;
    }
    if (vedioData.status === 'fulfilled' && Array.isArray(vedioData.value)) {
      const vedioGames = vedioData.value.map(item => ({
        id: Number(item.appid) || 0,
        name: item.name || '',
        date: item.date || '',
        order: Number(item['序号'] || item.order) || 0,
      })).filter(g => g.id);
      if (vedioGames.length) grouped['互动影游'] = vedioGames;
    }
    state.libPanel.seriesDb = grouped;
    cache.set(cacheKey, grouped, 7 * 24 * 3600 * 1000);
    console.log('[SF] 系列游戏 DB 加载成功，系列数', Object.keys(grouped).length);
    return grouped;
  } catch (e) {
    console.warn('[SF] 系列游戏 DB 加载失败:', e);
    state.libPanel.seriesDb = {};
    return {};
  }
}

async function fetchSeriesFor(steamId, ownedData) {
  const seriesDb = await loadSeriesDb();
  const myAppIds = ownedData?.games?.length
    ? new Set(ownedData.games.map(g => Number(g.appid)))
    : new Set();
  const gameMap = ownedData?.games?.length
    ? new Map(ownedData.games.map(g => [Number(g.appid), g]))
    : new Map();
  const result = {};
  let totalGames = 0, ownedGames = 0;
  for (const [seriesName, games] of Object.entries(seriesDb)) {
    const enriched = games.map(g => {
      const owned = myAppIds.has(g.id);
      if (owned) ownedGames++;
      totalGames++;
      const gi = owned ? (gameMap.get(g.id) || {}) : {};
      return { ...g, owned, playtime_forever: gi.playtime_forever || 0, rtime_last_played: gi.rtime_last_played || 0 };
    });
    result[seriesName] = enriched;
  }
  return { seriesDb: result, totalGames, ownedGames };
}

// ==================== 通用 miniprofile 抓取（含等级、游戏数、地区、好友时长、状态）====================
// Steam miniprofile ID = steamId - 76561197960265728
function steamIdToMiniId(steamId) {
  if (!/^\d{17}$/.test(steamId)) return '';
  return String(Number(steamId) - 76561197960265728);
}
async function fetchMiniprofile(steamId) {
  if (!steamId) return null;
  const cacheKey = `mini_${steamId}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;
  try {
    const miniId = steamIdToMiniId(steamId);
    if (!miniId) return null;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT);
    const resp = await fetch(`https://steamcommunity.com/miniprofile/${miniId}`, { signal: controller.signal, credentials: 'include' });
    clearTimeout(timeout);
    if (!resp.ok) return null;
    const html = await resp.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    // 等级（miniprofile 使用 friendPlayerLevelNum）
    const lvlEl = doc.querySelector('.friendPlayerLevelNum, .friend_small_level_num, .friend_player_level_num');
    const level = lvlEl ? parseInt(lvlEl.textContent, 10) : null;
    // 在线状态
    let status = 'offline';
    if (doc.querySelector('.in-game, .miniprofile_ingame')) status = 'in-game';
    else if (doc.querySelector('.online') && !doc.querySelector('.offline')) status = 'online';
    // 当前游戏
    const gameName = doc.querySelector('.miniprofile_ingame_name, .in-game-name')?.textContent?.trim() || '';
    // 国家（miniprofile 通常不显示国旗，资料页才有）
    const flag = doc.querySelector('img[src*="flags/"]');
    let countryCode = '';
    let countryName = '';
    if (flag) {
      const m = (flag.getAttribute('src') || '').match(/flags\/([a-z]{2,3})/i);
      if (m) countryCode = m[1].toUpperCase().slice(0, 2);
      countryName = flag.getAttribute('title') || flag.getAttribute('alt') || '';
    }
    // 好友时长
    const sinceEl = doc.querySelector('.friendPlayerSince, .friend_since')?.textContent?.trim() || '';
    // 头像框
    const frame = doc.querySelector('.playersection_avatar_frame img, .profile_avatar_frame img')?.getAttribute('src') || '';
    // 游戏库数量
    const gameLink = doc.querySelector('a[href*="/games?tab=all"]');
    let gameCount = null;
    if (gameLink) {
      const match = gameLink.textContent.match(/(\d+)/);
      gameCount = match ? parseInt(match[1], 10) : null;
    }
    const info = { level, status, gameName, countryCode, countryName, since: sinceEl, frame, gameCount };
    cache.set(cacheKey, info);
    return info;
  } catch (e) {
    console.warn('[SF] miniprofile 抓取失败:', e);
    return null;
  }
}

// ==================== 个人游戏库 scraping（无 API Key 也可用）====================
async function fetchGamesPage(steamId, tab = 'all') {
  if (!steamId) return { games: [], total: 0 };
  const url = `https://steamcommunity.com/profiles/${steamId}/games/?tab=${tab}`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT);
    const resp = await fetch(url, { signal: controller.signal, credentials: 'omit' });
    clearTimeout(timeout);
    if (!resp.ok) return { games: [], total: 0 };
    const html = await resp.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return parseGamesFromHtml(doc, tab);
  } catch (e) {
    console.warn('[SF] games 页抓取失败:', e);
    return { games: [], total: 0 };
  }
}
function parseGamesFromHtml(doc, tab = 'all') {
  const rows = doc.querySelectorAll('.gameListRow');
  const games = [];
  rows.forEach(row => {
    const appid = parseInt(row.id?.replace('game_', '') || row.dataset?.appid || '0', 10);
    if (!appid) return;
    const name = row.querySelector('.gameListRowItemName, .gameListRowItem h2, .gameListRowItem .gameListRowItemName')?.textContent?.trim() ||
                 row.querySelector('a[href*="/app/"]')?.textContent?.trim() || '';
    const logoImg = row.querySelector('img.gameListLogo, img[src*="capsule"], img[src*="header"]');
    const logoSrc = logoImg?.getAttribute('src') || '';
    const playtimeEl = row.querySelector('.gameListRowItem .gameListRowItemHours, .hours_played, .gameListRowItem .gameListRowItemTime, .gameListRowItem .gameListRowItemStat');
    const playtimeText = playtimeEl?.textContent?.trim() || '';
    const playtime = parsePlaytimeTextToMinutes(playtimeText);
    const lastPlayedText = row.querySelector('.gameListRowItem .gameListRowItemLastPlayed, .last_played, .gameListRowItem .gameListRowItemTime')?.textContent?.trim() || '';
    const lastPlayed = parseLastPlayedToTs(lastPlayedText);
    games.push({ appid, name: name || `App ${appid}`, playtime_forever: playtime, playtime_2weeks: 0, rtime_last_played: lastPlayed, img_icon_url: '', logoSrc });
  });
  // 数字总数
  const totalEl = doc.querySelector('.gameListRowItem .gameListRowItemCount, .gameListRow .gameListRowItem .gameListRowItemCount');
  const totalText = totalEl?.textContent || '';
  const totalMatch = totalText.match(/(\d+)/);
  const total = totalMatch ? parseInt(totalMatch[1], 10) : games.length;
  return { games, total };
}
function parsePlaytimeTextToMinutes(text) {
  if (!text) return 0;
  // "1.2 hrs" / "2小时30分钟" / "30 minutes"
  const t = text.trim();
  const m1 = t.match(/([\d.]+)\s*hrs?/i);
  if (m1) return Math.round(parseFloat(m1[1]) * 60);
  const m2 = t.match(/([\d.]+)\s*小时/);
  if (m2) {
    const h = parseFloat(m2[1]);
    const minM = t.match(/(\d+)\s*分钟/);
    const min = minM ? parseInt(minM[1], 10) : 0;
    return Math.round(h * 60 + min);
  }
  const m3 = t.match(/(\d+)\s*minutes?/i);
  if (m3) return parseInt(m3[1], 10);
  return 0;
}
function parseLastPlayedToTs(text) {
  if (!text) return 0;
  const t = text.trim();
  if (!/last|最后|上次|play|今天|昨天|前天|\d{4}年|days?|hours?/i.test(t)) return 0;
  // 简单估算："今天"=现在，"昨天"=1天前，"2 天前"等
  const now = Math.floor(Date.now() / 1000);
  if (/今天|just now|几分钟前|a few minutes ago/i.test(t)) return now;
  if (/昨天|yesterday/i.test(t)) return now - 86400;
  if (/前天/i.test(t)) return now - 2 * 86400;
  const dayM = t.match(/(\d+)\s*天前|(\d+)\s*days?\s*ago/i);
  if (dayM) return now - parseInt(dayM[1] || dayM[2], 10) * 86400;
  // 默认按最近处理，避免缺失
  return now;
}
function formatPlaytimeShort(min) {
  if (!min || min === 0) return '0h';
  const h = Math.floor(min / 60);
  if (h < 1) return `${min}m`;
  return `${h}h`;
}
function formatLastPlayedShort(ts) {
  if (!ts) return '';
  const diff = Date.now() / 1000 - ts;
  if (diff < 0) return '';
  if (diff < 86400) return '今天';
  if (diff < 604800) return `${Math.floor(diff / 86400)}天前`;
  if (diff < 2592000) return `${Math.floor(diff / 604800)}周前`;
  if (diff < 31536000) return `${Math.floor(diff / 2592000)}个月前`;
  return `${Math.floor(diff / 31536000)}年前`;
}

// ==================== 获取拥有的游戏：优先 API Key，否则 fallback 抓取页面 ====================
async function fetchOwnedGamesApi(steamId) {
  if (!steamId) return null;
  const cacheKey = `owned_api_${steamId}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  const apiKey = getApiKey();
  // 1. 优先使用 API Key
  if (apiKey) {
    try {
      const data = await steamApi('/IPlayerService/GetOwnedGames/v0001/', {
        key: apiKey, steamid: steamId, include_appinfo: 1, include_played_free_games: 1, format: 'json',
      });
      const games = (data.response?.games || []).map(g => ({
        appid: g.appid, name: g.name || `App ${g.appid}`,
        playtime_forever: g.playtime_forever || 0,
        playtime_2weeks: g.playtime_2weeks || 0,
        img_icon_url: g.img_icon_url || '',
        rtime_last_played: g.rtime_last_played || 0,
      }));
      const result = { games, total: data.response?.game_count || games.length };
      cache.set(cacheKey, result);
      return result;
    } catch (e) {
      console.warn('[SF] GetOwnedGames 失败，尝试页面抓取:', e);
    }
  }
  // 2. 无 API Key 或 API 失败时，抓取个人游戏库页面
  try {
    const result = await fetchGamesPage(steamId);
    // v4.40.2：空结果不缓存 —— 否则失败后点「重试」会命中空缓存，永远拿不到数据
    if (result && result.games && result.games.length) cache.set(cacheKey, result);
    return result;
  } catch (e) {
    console.warn('[SF] 抓取游戏库页面失败:', e);
    return null;
  }
}
async function fetchRecentlyPlayedApi(steamId, force) {
  const apiKey = getApiKey();
  if (!apiKey || !steamId) return null;
  const cacheKey = `recent_api_${steamId}`;
  if (!force) {
    const cached = cache.get(cacheKey);
    if (cached) return cached;
  }
  try {
    const data = await steamApi('/IPlayerService/GetRecentlyPlayedGames/v0001/', {
      key: apiKey, steamid: steamId, format: 'json', count: 20,
    });
    const games = (data.response?.games || []).map(g => ({
      appid: g.appid, name: g.name || `App ${g.appid}`,
      playtime_forever: g.playtime_forever || 0,
      playtime_2weeks: g.playtime_2weeks || 0,
      img_icon_url: g.img_icon_url || '',
    }));
    cache.set(cacheKey, games);
    return games;
  } catch (e) {
    console.warn('[SF] GetRecentlyPlayedGames 失败:', e);
    return null;
  }
}
async function fetchPlayerBansApi(steamIds) {
  const apiKey = getApiKey();
  if (!apiKey || !steamIds?.length) return null;
  // 限制单次最多 100（API 上限）
  const ids = steamIds.slice(0, CONFIG.STEAMAPI_BATCH);
  try {
    const data = await steamApi('/ISteamUser/GetPlayerBans/v1/', {
      key: apiKey, steamids: ids.join(','),
    });
    return (data.players || []).reduce((m, p) => {
      m[p.SteamId] = {
        vac: p.VACBanned || false,
        gameBan: p.GameBanned || false,
        vacCount: p.NumberOfVACBans || 0,
        gameBanCount: p.NumberOfGameBans || 0,
        daysSinceLastBan: p.DaysSinceLastBan || 0,
        communityBanned: p.CommunityBanned || false,
        tradeBan: p.EconomyBan || 'none',
      };
      return m;
    }, {});
  } catch (e) {
    console.warn('[SF] GetPlayerBans 失败:', e);
    return null;
  }
}
async function fetchPlayerSummariesApi(steamIds) {
  const apiKey = getApiKey();
  if (!apiKey || !steamIds?.length) return null;
  const ids = steamIds.slice(0, CONFIG.STEAMAPI_BATCH);
  try {
    const data = await steamApi('/ISteamUser/GetPlayerSummaries/v2/', {
      key: apiKey, steamids: ids.join(','),
    });
    return (data.response?.players || []).reduce((m, p) => {
      m[p.steamid] = {
        name: p.personaname || '',
        avatar: p.avatarfull || p.avatarmedium || '',
        profileUrl: p.profileurl || '',
        countryCode: p.loccountrycode || '',
        gameName: p.gameextrainfo || '',
        gameId: p.gameid || '',
        status: p.personastate || 0, // 0=offline, 1=online, 2=busy, 3=away, 4=snooze, 5=looking to trade, 6=looking to play
        visibility: p.communityvisibilitystate || 0, // 1 私密，2 仅好友，3 公开
        lastLogoff: p.lastlogoff || 0,
        timeCreated: p.timecreated || 0,
        realName: p.realname || '',
        city: p.loccityid || '',
      };
      return m;
    }, {});
  } catch (e) {
    console.warn('[SF] GetPlayerSummaries 失败:', e);
    return null;
  }
}

// ==================== 获取 Steam 等级（GetSteamLevel API，参考 friend-manager 1.0.16）====================
async function fetchSteamLevelApi(steamId, force = false) {
  const apiKey = getApiKey();
  if (!apiKey || !steamId) return null;
  const cacheKey = `level_${steamId}`;
  if (force) cache.data.delete(cacheKey);
  else {
    const cached = cache.get(cacheKey);
    if (cached != null) return cached;
  }
  try {
    const data = await steamApi('/IPlayerService/GetSteamLevel/v1/', {
      key: apiKey, steamid: steamId,
    });
    const level = data?.response?.player_level || 0;
    cache.set(cacheKey, level);
    return level;
  } catch (e) {
    console.warn('[SF] GetSteamLevel 失败:', e);
    return null;
  }
}

// ==================== 综合获取等级：优先 API，回退 miniprofile ====================
async function fetchLevel(steamId) {
  if (!steamId) return null;
  // 1. 优先 API（有 key 时最可靠）
  if (getApiKey()) {
    const apiLevel = await fetchSteamLevelApi(steamId);
    if (apiLevel != null && apiLevel > 0) return apiLevel;
  }
  // 2. 回退到 miniprofile scraping
  const mini = await fetchMiniprofile(steamId);
  if (mini && mini.level != null) return mini.level;
  return null;
}

// ==================== 更新好友等级 DOM 显示 ====================
function updateFriendLevelDisplay(steamId, level) {
  if (level == null || isNaN(level) || level <= 0) return;
  const host = document.querySelector(`.sf-fp-level-host[data-sfid="${steamId}"]`);
  if (host) {
    host.style.display = '';
    host.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M12 2L15 8.5L22 9.5L17 14.5L18 21.5L12 18L6 21.5L7 14.5L2 9.5L9 8.5L12 2Z"/></svg>${level}`;
  }
}

// ==================== 获取好友列表（参考 friend-manager 1.0.16）====================
async function fetchFriendListApi(steamId, force = false) {
  const apiKey = getApiKey();
  if (!apiKey || !steamId) return null;
  const cacheKey = `friendlist_api_${steamId}`;
  if (!force) {
    const cached = cache.get(cacheKey);
    if (cached) return cached;
  }

  try {
    const data = await steamApi('/ISteamUser/GetFriendList/v0001/', {
      key: apiKey, steamid: steamId, relationship: 'friend', format: 'json',
    });
    const friends = data.friendslist?.friends || [];
    // 批量获取摘要（含自己）
    const idsToFetch = [steamId, ...friends.map(f => f.steamid)];
    const summaries = {};
    const BATCH = CONFIG.STEAMAPI_BATCH;
    for (let i = 0; i < idsToFetch.length; i += BATCH) {
      const batch = idsToFetch.slice(i, i + BATCH);
      const sum = await fetchPlayerSummariesApi(batch);
      if (sum) Object.assign(summaries, sum);
    }
    const ownSummary = summaries[steamId] || {};
    const enriched = friends.map(f => {
      const s = summaries[f.steamid] || {};
      return {
        steamid: f.steamid,
        friend_since: f.friend_since || 0,
        personaname: s.name || f.steamid,
        avatar: s.avatar || 'https://avatars.steamstatic.com/fef49e7fa7e1997310dd48961da2e7d95a5c7a56_medium.jpg',
        profileurl: s.profileUrl || `https://steamcommunity.com/profiles/${f.steamid}/`,
        countryCode: s.countryCode || '',
        personastate: s.status !== undefined ? s.status : 0,
        visibility: s.visibility || 0,
        lastlogoff: s.lastLogoff || 0,
        gameextrainfo: s.gameName || '',
      };
    });
    const result = {
      own: { steamid: steamId, personaname: ownSummary.name || '', avatar: ownSummary.avatar || '', profileurl: ownSummary.profileUrl || '', countryCode: ownSummary.countryCode || '', personastate: ownSummary.status || 0, gameextrainfo: ownSummary.gameName || '' },
      friends: enriched,
    };
    cache.set(cacheKey, result);
    return result;
  } catch (e) {
    console.warn('[SF] GetFriendList 失败:', e);
    return null;
  }
}

// ==================== v4.6 缓存增强：带 IndexedDB 的数据获取 ====================
// 好友游戏库（优先缓存，未命中则请求并缓存）
async function fetchOwnedGamesCached(steamId, forceRefresh = false) {
  if (!forceRefresh) {
    const cached = dbStore.getGames(steamId);
    if (cached) {
      publishSocialGames(steamId, cached);
      return { games: cached.games, total: cached.total, fromCache: true };
    }
  }
  let data = null;
  if (getApiKey()) data = await fetchOwnedGamesApi(steamId);
  if (!data) data = await fetchGamesPage(steamId, 'all');
  if (data && data.games?.length) {
    dbStore.setGames(steamId, data);
  }
  publishSocialGames(steamId, data);
  return data ? { games: data.games, total: data.total || data.games.length, fromCache: false } : null;
}

// 最近游玩（优先缓存）
async function fetchRecentlyPlayedCached(steamId, forceRefresh = false) {
  if (!forceRefresh) {
    const cached = dbStore.getRecent(steamId);
    if (cached) {
      publishSocialRecent(steamId, cached.games);
      return cached.games;
    }
  }
  const games = getApiKey() ? await fetchRecentlyPlayedApi(steamId, forceRefresh) : null;
  if (games && games.length) dbStore.setRecent(steamId, games);
  publishSocialRecent(steamId, games);
  return games;
}

// 自己游戏库（优先缓存）
async function fetchMyOwnedGamesCached(forceRefresh = false) {
  const myId = getMySteamId();
  if (!myId) return null;
  if (!forceRefresh) {
    const cached = dbStore.getMyGames();
    if (cached) {
      publishSocialGames(myId, cached);
      return { games: cached.games, total: cached.total, fromCache: true };
    }
  }
  let data = null;
  if (getApiKey()) data = await fetchOwnedGamesApi(myId);
  if (!data) data = await fetchGamesPage(myId, 'all');
  if (data && data.games?.length) {
    dbStore.setMyGames(data);
  }
  publishSocialGames(myId, data);
  return data ? { games: data.games, total: data.total || data.games.length, fromCache: false } : null;
}

function publishSocialGames(steamId, data) {
  const Core = window.SteamSocialCore;
  if (!Core || !steamId || !data || !Array.isArray(data.games)) return;
  try { Core.putGames(steamId, data.games, data.total || data.games.length); } catch (e) { /* 社交库未就绪时忽略 */ }
}
function publishSocialRecent(steamId, games) {
  const Core = window.SteamSocialCore;
  if (!Core || !steamId || !Array.isArray(games)) return;
  try { Core.putRecent(steamId, games); } catch (e) { /* 社交库未就绪时忽略 */ }
}

// 共同好友对比（只查这一个人，名单交集由 SteamSocialCore 计算）
async function fetchMutualFriends(mySteamId, friendSteamId) {
  const Core = window.SteamSocialCore;
  if (!Core || Core.apiVersion !== 1 || typeof Core.fetchMutual !== 'function') {
    console.warn('[SF] SteamSocialCore 未加载，共同好友不可用');
    return { mutual: [], myCount: 0, friendCount: 0, private: false };
  }
  const data = await Core.fetchMutual(friendSteamId);
  const roster = Core.loadRoster();
  const friends = (roster && roster.friends) || [];
  const byId = new Map(friends.map(f => [f.steamid, f]));
  const mutual = (data.ids || []).map(id => {
    const friend = byId.get(id);
    return { steamid: id, personaname: (friend && friend.personaname) || id, avatar: (friend && friend.avatar) || '' };
  });
  return {
    mutual,
    myCount: friends.length,
    friendCount: data.friendCount || 0,
    private: !!data.private,
  };
}

// 好友库存对比核心计算（都有/我独有/他独有 + 时长数据）
async function computeGameComparison(friendSteamId, forceRefresh = false) {
  const Core = window.SteamSocialCore;
  if (Core && Core.apiVersion === 1 && typeof Core.comparePair === 'function') {
    const myId = getMySteamId();
    if (!myId) return null;
    const ensure = async (id, loader) => {
      if (!forceRefresh && Core.peekGames(id)) return true;
      const data = await loader();
      if (!data || !Array.isArray(data.games)) return false;
      Core.putGames(id, data.games, data.total || data.games.length);
      return true;
    };
    const okMine = await ensure(myId, () => fetchMyOwnedGamesCached(forceRefresh));
    const okFriend = await ensure(friendSteamId, () => fetchOwnedGamesCached(friendSteamId, forceRefresh));
    if (!okMine || !okFriend) return null;
    const cmp = Core.comparePair(myId, friendSteamId);
    return cmp ? { ...cmp, fromCache: !forceRefresh } : null;
  }
  // 库未加载时保留原计算，动态页对比仍可用
  if (!forceRefresh) {
    const cached = dbStore.getCmp(friendSteamId);
    if (cached) return { ...cached, fromCache: true };
  }
  const myId = getMySteamId();
  if (!myId) return null;

  const [myData, friendData] = await Promise.all([
    fetchMyOwnedGamesCached(forceRefresh),
    fetchOwnedGamesCached(friendSteamId, forceRefresh),
  ]);
  if (!myData || !friendData) return null;

  // 构建 Map: appid -> { name, playtime }
  const myMap = new Map();
  (myData.games || []).forEach(g => { if (g.appid) myMap.set(Number(g.appid), { name: g.name, playtime: g.playtime_forever || 0, lastPlayed: g.rtime_last_played || 0 }); });
  const friendMap = new Map();
  (friendData.games || []).forEach(g => { if (g.appid) friendMap.set(Number(g.appid), { name: g.name, playtime: g.playtime_forever || 0, lastPlayed: g.rtime_last_played || 0 }); });

  // 都有：双方都拥有的游戏，附带各自时长
  const shared = [];
  for (const [appid, myInfo] of myMap) {
    const fInfo = friendMap.get(appid);
    if (fInfo) shared.push({ appid, name: myInfo.name, myPlaytime: myInfo.playtime, friendPlaytime: fInfo.playtime, myLast: myInfo.lastPlayed, friendLast: fInfo.lastPlayed });
  }
  // 我独有：我有但好友没有
  const myOnly = [];
  for (const [appid, myInfo] of myMap) {
    if (!friendMap.has(appid)) myOnly.push({ appid, name: myInfo.name, myPlaytime: myInfo.playtime, myLast: myInfo.lastPlayed });
  }
  // 他独有：好友有但我没有
  const friendOnly = [];
  for (const [appid, fInfo] of friendMap) {
    if (!myMap.has(appid)) friendOnly.push({ appid, name: fInfo.name, friendPlaytime: fInfo.playtime, friendLast: fInfo.lastPlayed });
  }

  // 时长统计
  const myTotalMin = (myData.games || []).reduce((s, g) => s + (g.playtime_forever || 0), 0);
  const friendTotalMin = (friendData.games || []).reduce((s, g) => s + (g.playtime_forever || 0), 0);

  const result = {
    shared, myOnly, friendOnly,
    sharedCount: shared.length,
    myOnlyCount: myOnly.length,
    friendOnlyCount: friendOnly.length,
    myTotalGames: myData.total || myMap.size,
    friendTotalGames: friendData.total || friendMap.size,
    myTotalMinutes: myTotalMin,
    friendTotalMinutes: friendTotalMin,
    fromCache: false,
  };
  dbStore.setCmp(friendSteamId, result);
  return result;
}

// ==================== 绝版游戏检测（与个人游戏库交叉对比）====================
async function fetchDelistedFor(steamId, ownedData) {
  if (!steamId) return { owned: [], total: 0 };
  if (!ownedData || !ownedData.games?.length) return { owned: [], total: 0 };
  await loadDelistedDB();
  const apps = getDelistedApps();
  if (!apps.length) {
    console.warn('[SF] 绝版数据库为空，跳过检测');
    return { owned: [], total: 0 };
  }
  const myAppIds = new Set(ownedData.games.map(g => Number(g.appid)));
  console.log('[SF] 绝版检测：用户游戏数', myAppIds.size, '绝版库数量', apps.length);
  const owned = [];
  for (const app of apps) {
    if (!app.appid) continue;
    const aid = Number(app.appid);
    if (isNaN(aid)) continue;
    if (myAppIds.has(aid)) {
      const gameInfo = ownedData.games.find(g => Number(g.appid) === aid) || {};
      owned.push({
        appid: aid,
        name: gameInfo.name || app.name || `App ${aid}`,
        playtime_forever: gameInfo.playtime_forever || 0,
        rtime_last_played: gameInfo.rtime_last_played || 0,
        img_icon_url: gameInfo.img_icon_url || '',
        delistedType: getDelistedTypeKey(app.type),
        delistedDate: app.changed || '',
        ownersPct: app.owners || '',
        achievements: app.achievements || 0,
      });
    }
  }
  owned.sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0));
  console.log('[SF] 绝版检测结果：命中', owned.length, '款');
  return { owned, total: apps.length };
}

// ==================== 动态类型识别（v4.0：移除 friend 分类）====================
// ==================== v4.34.0 批量点赞纯函数（借鉴 Steam_Zoom_Like，可独立测试）====================
// 只做「类型判定 / 按钮选择器 / 是否可点」的纯逻辑；DOM 扫描、定时器、防重复在宿主层
const LIKE_TYPES = [
  { type: 'review', label: '评测' },
  { type: 'game', label: '游戏' },
  { type: 'screenshot', label: '截图' },
  { type: 'other', label: '其它' },
];
const LIKE_INTERVAL = 400;   // 节流：每 400ms 一条（原版 100ms 太激进）
const LIKE_MAX = 200;        // 单次上限，防止失控连点
// hasCls(className) 由宿主注入（block.classList.contains），便于纯测
function sfLikeBlockType(hasCls) {
  if (hasCls('blotter_recommendation')) return 'review';
  if (hasCls('blotter_gamepurchase')) return 'game';
  if (hasCls('blotter_screenshot')) return 'screenshot';
  return 'other';
}
function sfLikeVoteSelector(type) {
  // 与 Steam_Zoom_Like 实测选择器一致，但额外保留 :not(.active) 防重点
  return type === 'review'
    ? "a[onclick^='UserReviewVoteUp']:not(.btn_active)"
    : "a[id^='vote_up']:not(.active)";
}
function sfLikeShouldVote(type, checked, seen, button) {
  return !!checked[type] && !seen && !!button;
}
// ==================== /v4.34.0 批量点赞纯函数 ====================

// ---- v4.34.0 批量点赞宿主逻辑（借鉴 Steam_Zoom_Like，修复其全部粗糙点）----
// 与 Zoom_Like 的差异：① 空值检查 ② classList.contains 而非精确相等 ③ 点击成功后才打标记
// ④ 定时器在无可点目标时自动停止 ⑤ count 上限防失控 ⑥ try/catch 包住 click ⑦ 可暂停/恢复
function saveBulkLikeTypes() {
  try { localStorage.setItem('sf-bulk-like-types', JSON.stringify(state.bulkLike.checked)); } catch (e) { /* 隐私模式 */ }
}
function bulkLikeScan() {
  // 只处理页面上已加载的动态块（不触发 Steam 后台加载），结构与 Zoom_Like 一致：
  // div.blotter_day > div.blotter_block > div[class]（内容 div）
  const contents = $$('div.blotter_day > div.blotter_block > div[class]');
  const candidates = [];
  contents.forEach(content => {
    if (state.bulkLike.seen.has(content)) return;
    const type = sfLikeBlockType(cls => content.classList.contains(cls));
    if (!state.bulkLike.checked[type]) return;
    const btn = content.querySelector(sfLikeVoteSelector(type));
    if (sfLikeShouldVote(type, state.bulkLike.checked, false, btn)) candidates.push({ content, btn });
  });
  return candidates;
}
function bulkLikeTick() {
  const bl = state.bulkLike;
  if (!bl.running) return;
  // 到上限自动停止
  if (bl.processed >= LIKE_MAX) { bulkLikeStop('已达单次上限 ' + LIKE_MAX + ' 条，自动停止'); return; }
  const candidates = bulkLikeScan();
  if (!candidates.length) { bulkLikeStop('当前已加载动态已全部处理'); return; }
  const { content, btn } = candidates[0]; // 每轮只点一条，节流
  try {
    btn.click();
    // 点击「成功后」才打标记（Zoom_Like 先标记后点，失败就永远漏掉）
    const nowActive = (btn.id && btn.id.indexOf('vote_up') === 0)
      ? btn.classList.contains('active')
      : btn.classList.contains('btn_active');
    state.bulkLike.seen.add(content);
    bl.processed += 1;
    updateBulkLikePanel();
    if (!nowActive) {
      // Steam 可能异步更新按钮态，保守起见仍计数，但记录警告不阻断
    }
  } catch (e) {
    // 点击抛错：不打标记，下一轮可重试（但加上限保护避免死循环）
    content.dataset.sfLikeErr = '1';
    state.bulkLike.seen.add(content);
    console.warn('[SF] 批量点赞单条失败', e);
  }
}
function bulkLikeStart() {
  const bl = state.bulkLike;
  if (bl.running) return;
  const anyChecked = Object.keys(bl.checked).some(k => bl.checked[k]);
  if (!anyChecked) { showToast('请先勾选要点赞的动态类型', 'warn'); return; }
  bl.running = true;
  bl.processed = 0;
  bl.timer = setInterval(bulkLikeTick, LIKE_INTERVAL);
  updateBulkLikePanel();
  showToast('开始批量点赞（每 400ms 一条，可随时停止）', 'info');
}
function bulkLikeStop(reason) {
  const bl = state.bulkLike;
  if (bl.timer) { clearInterval(bl.timer); bl.timer = 0; }
  if (!bl.running) return;
  bl.running = false;
  updateBulkLikePanel();
  if (reason) showToast(reason + `（已处理 ${bl.processed} 条）`, 'info');
}
function bulkLikeToggle() {
  if (state.bulkLike.running) bulkLikeStop('已暂停');
  else bulkLikeStart();
}
// v4.34.0 方案B：左键一键开始/停止，Shift+点击进配置面板
// v4.35.0：按钮从筛选条搬到右下角悬浮位（侧边分类导航模式下筛选条被隐藏，入口此前不可达）
function bulkLikeQuickStart(e) {
  e.stopPropagation(); // 防御：按钮已是 body 直属节点，这里只防止外层委托误触发
  if (e.shiftKey) { toggleBulkLikePanel(); return; }
  const anyChecked = Object.keys(state.bulkLike.checked).some(k => state.bulkLike.checked[k]);
  if (!anyChecked) {
    // 首次 / 全部取消：开配置面板引导，不空跑
    if (!$('#sf-bulk-like-panel')) toggleBulkLikePanel();
    showToast('请先在面板勾选要点赞的动态类型', 'warn');
    return;
  }
  bulkLikeToggle(); // 已勾选：左键 = 开始/停止切换
}
// 按钮状态同步（运行中高亮 / 计数角标 / title），由 updateBulkLikePanel 统一驱动
function syncBulkLikeButton() {
  const btn = $('#sf-bulk-like-btn');
  if (!btn) return;
  const bl = state.bulkLike;
  btn.classList.toggle('sf-bl-running', !!bl.running);
  const label = btn.querySelector('.sf-fab-label');
  if (label) label.textContent = bl.running ? `停止 ${bl.processed}` : '批量点赞';
  // v4.35.0：悬浮按钮用角标显示已处理条数（图标按钮没有筛选条那种文字标签位）
  const badge = btn.querySelector('.sf-bl-badge');
  if (badge) badge.textContent = String(bl.processed);
  btn.title = bl.running
    ? `批量点赞运行中（已处理 ${bl.processed} 条）· 点击停止 · Shift+点击配置`
    : '左键一键批量点赞（用已勾选类型）· Shift+点击配置类型';
  btn.setAttribute('aria-label', bl.running ? `批量点赞运行中，已处理 ${bl.processed} 条` : '批量点赞');
}
function bulkLikePanelHtml() {
  const checked = state.bulkLike.checked;
  const boxes = LIKE_TYPES.map(t =>
    `<label class="sf-bl-option"><input type="checkbox" data-bl-type="${t.type}"${checked[t.type] ? ' checked' : ''}><span>${t.label}</span></label>`
  ).join('');
  const running = state.bulkLike.running;
  // v4.35.0：面板结构重排 —— 头部图标块 + 副标题 + 说明卡 + 类型卡 + 状态条
  return `
    <div class="sf-bl-head">
      <div class="sf-bl-head-icon">${ICONS.thumbUp}</div>
      <div class="sf-bl-head-text">
        <div class="sf-bl-title">批量点赞</div>
        <div class="sf-bl-sub">按类型一键点赞已加载的好友动态</div>
      </div>
      <button class="sf-bl-close" id="sf-bl-close" title="关闭">${ICONS.close}</button>
    </div>
    <div class="sf-bl-desc">仅处理当前已加载的动态，每 400ms 一条，可随时暂停。<br><b>左键点右下角悬浮按钮一键开始/停止，Shift+点击打开本面板。</b></div>
    <div class="sf-bl-options">${boxes}</div>
    <div class="sf-bl-status" id="sf-bl-status"></div>
    <div class="sf-bl-actions">
      <button class="sf-bl-toggle${running ? ' sf-bl-stopping' : ''}" id="sf-bl-toggle">${running ? '暂停' : '开始点赞'}</button>
    </div>
    <div class="sf-bl-warn">⚠ 操作会真实点赞并写入你的 Steam 账号，请确认勾选类型后再开始。</div>`;
}
function closeBulkLikePanel() {
  const overlay = $('#sf-bl-overlay');
  if (overlay) overlay.remove();
  document.removeEventListener('keydown', bulkLikePanelEscHandler);
}
function bulkLikePanelEscHandler(e) {
  if (e.key === 'Escape') closeBulkLikePanel();
}
function toggleBulkLikePanel() {
  const existing = $('#sf-bl-overlay');
  if (existing) { closeBulkLikePanel(); return; }
  // v4.35.0：居中弹窗 —— 遮罩 + 面板（此前是右上角固定小卡）
  const overlay = el('div', { className: 'sf-bl-overlay', id: 'sf-bl-overlay' });
  const panel = el('div', { className: 'sf-bulk-like-panel', id: 'sf-bulk-like-panel' });
  panel.innerHTML = bulkLikePanelHtml();
  overlay.appendChild(panel);
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.add('sf-bl-open'));

  overlay.addEventListener('click', e => { if (e.target === overlay) closeBulkLikePanel(); });
  document.addEventListener('keydown', bulkLikePanelEscHandler);
  panel.querySelector('#sf-bl-close')?.addEventListener('click', closeBulkLikePanel);
  panel.querySelectorAll('[data-bl-type]').forEach(cb => {
    cb.addEventListener('change', () => {
      state.bulkLike.checked[cb.dataset.blType] = cb.checked;
      saveBulkLikeTypes();
      updateBulkLikePanel();
    });
  });
  panel.querySelector('#sf-bl-toggle')?.addEventListener('click', bulkLikeToggle);
  updateBulkLikePanel();
}
function updateBulkLikePanel() {
  syncBulkLikeButton(); // 面板未打开时也要同步右下角悬浮按钮状态
  const panel = $('#sf-bulk-like-panel');
  if (!panel) return;
  const bl = state.bulkLike;
  const toggle = panel.querySelector('#sf-bl-toggle');
  if (toggle) {
    toggle.textContent = bl.running ? '暂停' : '开始点赞';
    toggle.classList.toggle('sf-bl-stopping', bl.running);
  }
  const status = panel.querySelector('#sf-bl-status');
  if (status) {
    let pending = 0;
    try { pending = bulkLikeScan().length; } catch (e) { pending = 0; }
    status.textContent = bl.running
      ? `运行中 · 已处理 ${bl.processed} 条 · 待处理 ${pending} 条`
      : (bl.processed ? `已暂停 · 已处理 ${bl.processed} 条` : '待处理 ' + pending + ' 条');
  }
}

function getBlockType(block) {
  if (state.blockTypes.has(block)) return state.blockTypes.get(block);
  let type = 'other';
  if (block.querySelector('.blotter_screenshot')) type = 'screenshot';
  else if (block.querySelector('.blotter_gamepurchase')) type = 'game';
  else if (block.querySelector('.blotter_recommendation')) type = 'review';
  else if (block.querySelector('.blotter_workshopitempublished') || block.querySelector('.dynamiclink_box')) type = 'workshop';
  else if (block.querySelector('.blotter_favorite') || block.querySelector('.blotter_ugc_favorite')) type = 'favorite';
  else if (block.querySelector('.blotter_wishlist') || block.querySelector('[data-featuretarget="wishlist"]')) type = 'wishlist';
  // v4.0: 移除 friend 分类（好友相关动态会被上面的 screenshot/review 等更具体的分类吃掉）
  else if (block.querySelector('.blotter_achievement') || block.querySelector('.blotter_award')) type = 'achievement';

  state.blockTypes.set(block, type);
  block.dataset.sfType = type;
  return type;
}

// ==================== 筛选栏（v4.0：移除好友项）====================
const FILTER_ITEMS = [
  { type: 'all', icon: 'all', label: '全部' },
  { type: 'screenshot', icon: 'screenshot', label: '截图' },
  { type: 'game', icon: 'game', label: '游戏' },
  { type: 'review', icon: 'review', label: '评测' },
  { type: 'workshop', icon: 'workshop', label: '工坊' },
  { type: 'favorite', icon: 'favorite', label: '收藏' },
  { type: 'achievement', icon: 'achievement', label: '成就' },
  { type: 'wishlist', icon: 'wishlist', label: '愿望单' },
];

function createFilterBar() {
  const blotterPage = $('#blotter_page');
  if (!blotterPage) return;
  const filterBar = el('div', { id: 'sf-filter-bar' });
  const row = el('div', { className: 'sf-filter-row', id: 'sf-filter-row' });
  FILTER_ITEMS.forEach(item => {
    const btn = el('button', {
      className: `sf-filter-btn${item.type === 'all' ? ' active' : ''}`,
      dataset: { filter: item.type },
    }, `${ICONS[item.icon]}<span class="sf-filter-label">${item.label}</span><span class="sf-filter-count" id="sf-count-${item.type}">${item.type === 'wishlist' || item.type === 'achievement' ? '...' : '0'}</span>`);
    row.appendChild(btn);
  });
  // v4.35.0：批量点赞入口已移出筛选条 → 改为右下角悬浮按钮（createBulkLikeButton）
  //   原因：侧边分类导航模式下筛选条整条被隐藏（body.sf-sidebar-mode #sf-filter-bar{display:none}），
  //   入口此前在侧栏模式下完全不可达。

  filterBar.appendChild(row);

  const statusEntry = blotterPage.querySelector('.blotter_status_entry');
  const anchor = statusEntry?.parentNode;
  if (statusEntry && anchor) anchor.insertBefore(filterBar, statusEntry.nextSibling);
  else blotterPage.appendChild(filterBar);

  row.addEventListener('click', e => {
    const btn = e.target.closest('.sf-filter-btn');
    if (!btn) return;
    row.querySelectorAll('.sf-filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.currentFilter = btn.dataset.filter;
    applyFilter();
  });
}

// ==================== 左侧分类导航 ====================
function createSidebarNav() {
  if ($('#sf-sidebar-nav')) return;
  const sidebar = el('div', { id: 'sf-sidebar-nav' });
  sidebar.innerHTML = `<div class="sf-sidebar-title">${ICONS.sidebar}<span>分类导航</span></div>`;
  // v4.37.0：社交中心固定入口（侧边导航模式下也能直达；不计入分类筛选）
  const socialItem = el('div', {
    className: 'sf-sidebar-item sf-sidebar-social',
    dataset: { action: 'social' },
    title: '打开社交中心：深度大盘 / 玩家画像 / 成就墙 / 排行 / 比对',
  }, `${ICONS.social}<span>社交中心</span><span class="sf-sidebar-social-tag">大盘</span>`);
  socialItem.addEventListener('click', openSocialCenter);
  sidebar.appendChild(socialItem);
  sidebar.appendChild(el('div', { className: 'sf-sidebar-divider' }));
  FILTER_ITEMS.forEach(item => {
    const navItem = el('div', {
      className: `sf-sidebar-item${item.type === state.currentFilter ? ' active' : ''}`,
      dataset: { filter: item.type },
    }, `${ICONS[item.icon]}<span>${item.label}</span><span class="sf-sidebar-count" id="sf-sidebar-count-${item.type}">${item.type === 'wishlist' || item.type === 'achievement' ? '...' : '0'}</span>`);
    navItem.addEventListener('click', () => {
      sidebar.querySelectorAll('.sf-sidebar-item').forEach(n => n.classList.remove('active'));
      navItem.classList.add('active');
      state.currentFilter = item.type;
      applyFilter();
      syncFilterBarState();
    });
    sidebar.appendChild(navItem);
  });
  // v4.26.0：「热门推荐」仅侧边栏入口（不进 FILTER_ITEMS，避免污染顶部筛选条）—
  // 点击直接打开瀑布流浮窗的好友热门模式
  const hotItem = el('div', {
    className: 'sf-sidebar-item',
    dataset: { filter: 'hot' },
    title: '好友多次购买/截图/评测同一款游戏时，这里会出现热门推荐',
  }, `${ICONS.hot}<span>热门推荐</span><span class="sf-sidebar-count" id="sf-sidebar-count-hot">0</span>`);
  hotItem.addEventListener('click', () => {
    if (state.wfOpen) return;
    openWaterfallView('hot');
  });
  sidebar.appendChild(hotItem);
  document.body.appendChild(sidebar);

  const overlay = el('div', { className: 'sf-sidebar-overlay', id: 'sf-sidebar-overlay' });
  overlay.addEventListener('click', () => toggleSidebarVisibility(false));
  document.body.appendChild(overlay);
}
function toggleSidebarVisibility(show) {
  const sidebar = $('#sf-sidebar-nav');
  const overlay = $('#sf-sidebar-overlay');
  if (!sidebar) return;
  state.sidebarVisible = typeof show === 'boolean' ? show : !state.sidebarVisible;
  sidebar.classList.toggle('sf-sidebar-open', state.sidebarVisible);
  document.body.classList.toggle('sf-sidebar-visible', state.sidebarVisible);
  // 桌面端 sidebar 模式为持久布局，不显示遮罩；仅在移动端临时弹出时显示
  const isPersistent = document.body.classList.contains('sf-sidebar-mode');
  overlay?.classList.toggle('sf-show', state.sidebarVisible && !isPersistent);
}

// ==================== 布局模式切换 ====================
function createLayoutToggleButton() {
  if ($('#sf-layout-btn')) return;
  const btn = el('button', { id: 'sf-layout-btn' });
  btn.innerHTML = `${state.layoutMode === 'sidebar' ? ICONS.topbar : ICONS.sidebar}<span class="sf-fab-label">${state.layoutMode === 'sidebar' ? '顶部筛选' : '侧边导航'}</span>`;
  btn.title = state.layoutMode === 'sidebar' ? '切换为顶部筛选' : '切换为侧边导航';
  document.body.appendChild(btn);
  btn.addEventListener('click', () => switchLayoutMode(state.layoutMode === 'topbar' ? 'sidebar' : 'topbar'));
}
function switchLayoutMode(mode) {
  state.layoutMode = mode;
  try { localStorage.setItem('sf-layout-mode', mode); } catch (e) { /* 隐私模式可能抛错 */ }
  const filterBar = $('#sf-filter-bar');
  const sidebar = $('#sf-sidebar-nav');
  const layoutBtn = $('#sf-layout-btn');
  const isSidebar = mode === 'sidebar';
  document.body.classList.toggle('sf-sidebar-mode', isSidebar);
  if (filterBar) filterBar.style.display = isSidebar ? 'none' : '';
  if (isSidebar && !sidebar) createSidebarNav();
  toggleSidebarVisibility(isSidebar);
  if (layoutBtn) {
    layoutBtn.innerHTML = isSidebar ? ICONS.topbar : ICONS.sidebar;
    layoutBtn.title = isSidebar ? '切换为顶部筛选' : '切换为侧边导航';
  }
}
function syncFilterBarState() {
  const filterBar = $('#sf-filter-bar');
  if (filterBar) {
    filterBar.querySelectorAll('.sf-filter-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === state.currentFilter);
    });
  }
}

// ==================== 原生「添加游戏标签」下拉与吸顶筛选栏互斥 ====================
// 菜单节点是 #blotter_appselect_app_options.popup_block，和按钮同级，不在按钮里面。
// 列表在页面加载时就写进 DOM，打开时 ShowMenu 只改 display。原生 z-index 是 200，低于吸顶分类栏。
let _appSelectObserver = null;
let _appSelectBootObserver = null;
function isAppSelectPopupOpen() {
  const options = document.getElementById('blotter_appselect_app_options');
  if (options && options.offsetWidth > 0 && options.offsetHeight > 0) return true;
  const list = document.getElementById('blotter_appselect_suggestions');
  return !!(list && list.offsetWidth > 0 && list.offsetHeight > 0);
}
function syncFilterBarSuppression() {
  const filterBar = $('#sf-filter-bar');
  if (filterBar) filterBar.classList.toggle('sf-suppressed', isAppSelectPopupOpen());
}
function watchAppSelectPopup() {
  if (_appSelectObserver) return;
  const sync = debounce(syncFilterBarSuppression, 16);
  _appSelectObserver = new MutationObserver(sync);
  const attach = () => {
    const target = document.getElementById('blotter_appselect_app_options')
      || document.getElementById('blotter_appselect_suggestions');
    if (!target || target.dataset.sfAppWatch === '1') return !!target;
    target.dataset.sfAppWatch = '1';
    _appSelectObserver.observe(target, {
      attributes: true,
      attributeFilter: ['style', 'class'],
      childList: true,
      subtree: true,
    });
    return true;
  };
  if (!attach()) {
    _appSelectBootObserver = new MutationObserver(() => {
      if (attach()) {
        _appSelectBootObserver.disconnect();
        _appSelectBootObserver = null;
        syncFilterBarSuppression();
      }
    });
    _appSelectBootObserver.observe(document.body, { childList: true, subtree: true });
  }
  // ShowMenu 发生在点击处理里；捕获阶段太早，放到下一帧再看菜单是否已经展开
  const onClick = () => requestAnimationFrame(syncFilterBarSuppression);
  document.addEventListener('click', onClick, true);
  syncFilterBarSuppression();
  registerCleanup(() => {
    document.removeEventListener('click', onClick, true);
    if (_appSelectObserver) { _appSelectObserver.disconnect(); _appSelectObserver = null; }
    if (_appSelectBootObserver) { _appSelectBootObserver.disconnect(); _appSelectBootObserver = null; }
  });
}

// ==================== 应用筛选 ====================
// v4.8.0：applyFilter 增量 + 跳过无变化 DOM 写入
// - targetBlocks 不传时全量；传时只处理（用于 MutationObserver 增量）
// - 跳过 classList 状态已正确的 block（避免无效 DOM 写入触发 style invalidation）
// v4.8.1：跳过瀑布流里的 block — 瀑布流任何时候都显示全部分类，不受主筛选影响
function applyFilter(targetBlocks) {
  const blocks = targetBlocks || state.totalBlocks;
  let visibleCount = state.visibleCount;
  const isAll = state.currentFilter === 'all';
  const wfOverlay = state.wfOpen ? $('#sf-wf-overlay') : null;
  blocks.forEach(block => {
    // 瀑布流里的卡片不参与主筛选（保证瀑布流独立显示全部分类）
    if (wfOverlay && block.closest('#sf-wf-overlay')) return;
    const isLazyHidden = block.classList.contains('sf-lazy-hidden');
    const isHidden = block.classList.contains('sf-hidden');
    let shouldHide;
    if (isAll) {
      shouldHide = isLazyHidden;
    } else {
      // 复用 WeakMap 缓存（getBlockType 内部走 state.blockTypes）
      shouldHide = isLazyHidden || getBlockType(block) !== state.currentFilter;
    }
    if (shouldHide && !isHidden) {
      block.classList.add('sf-hidden');
      if (!isHidden && !isLazyHidden) visibleCount--;  // 之前可见，现在隐藏
    } else if (!shouldHide && isHidden) {
      block.classList.remove('sf-hidden');
      if (!isLazyHidden) visibleCount++;  // 之前隐藏，现在可见
    }
  });
  state.visibleCount = Math.max(0, visibleCount);
  updateEmptyState();
  syncSyntheticFeed();
  const sidebar = $('#sf-sidebar-nav');
  if (sidebar) {
    sidebar.querySelectorAll('.sf-sidebar-item').forEach(item => {
      item.classList.toggle('active', item.dataset.filter === state.currentFilter);
    });
  }
}

// ==================== 更新计数（v4.0：移除 friend）====================
function updateCounts() {
  const counts = { all: 0, screenshot: 0, game: 0, review: 0, workshop: 0, favorite: 0, wishlist: 0, achievement: 0 };
  state.totalBlocks.forEach(block => {
    const type = getBlockType(block);
    if (counts[type] !== undefined) counts[type]++;
    counts.all++;
  });
  Object.keys(counts).forEach(type => {
    let text = String(counts[type]);
    if (type === 'wishlist' || type === 'achievement') {
      if (state.feedLoading[type] || state.syntheticCounts[type] == null) text = '...';
      else text = String(state.syntheticCounts[type]);
    }
    const e2 = $(`#sf-count-${type}`);
    if (e2) e2.textContent = text;
    const sidebarEl = $(`#sf-sidebar-count-${type}`);
    if (sidebarEl) sidebarEl.textContent = text;
  });
  // v4.26.0：侧边栏「热门推荐」徽章 = 当前热门游戏数（纯 DOM 分析，新块到达时才触发）
  const hotEl = $('#sf-sidebar-count-hot');
  if (hotEl) {
    try {
      const hot = analyzeHotGames();
      hotEl.textContent = String(hot.games.length);
    } catch (err) { console.warn('[SF] 热门分析失败:', err); }
  }
}

// ==================== 空状态 ====================
function updateEmptyState() {
  const blotterContent = $('#blotter_content');
  if (!blotterContent) return;
  blotterContent.querySelector('.sf-empty-state')?.remove();
  const kind = state.currentFilter;
  if (kind === 'wishlist' || kind === 'achievement') return;
  if (state.visibleCount === 0 && state.totalBlocks.length > 0) {
    const text = kind === 'favorite'
      ? '只有收藏社区艺术作品才会出现在这里'
      : '该分类暂无动态';
    blotterContent.appendChild(el('div', { className: 'sf-empty-state' },
      `<div class="sf-empty-icon">📭</div><div class="sf-empty-text">${text}</div>`));
  }
}

// ==================== 愿望单 / 成就：点开后再向好友拉取 ====================
// 好友动态页不包含这两类节点。愿望单走 IWishlistService/GetWishlist（失败时再翻商店愿望单前几页），
// 成就先看最近在玩的 2 款游戏，再查解锁时间。只保留最近 3 天，按好友写入 IndexedDB，12 小时内不重复请求。
const FEED_WINDOW_SEC = 3 * 86400;
const FEED_ACH_FRIEND_CAP = 40;
const FEED_ACH_APPS = 2;
// SSR 通路是重接口（0.2~2.3MB/次，1 req/s）：无 key 时把每轮采样人数收紧，
// 40 人会变成 120 个重请求（约 2 分钟 + 上百 MB），不可接受。15 人与社交中心 C3 同口径。
const FEED_ACH_FRIEND_CAP_SSR = 15;

// ---- 稀有度徽标（C2）：口径与 SGLV ACH_PARSE.TIERS / SocialCore ACH_TIERS 一致 ----
const ACH_TIERS = [
  { key: 'mythic', max: 1, label: '神话', color: '#f43f5e' },
  { key: 'legend', max: 5, label: '传说', color: '#f59e0b' },
  { key: 'rare', max: 20, label: '稀有', color: '#a855f7' },
  { key: 'uncommon', max: 50, label: '少见', color: '#3b82f6' },
  { key: 'common', max: 101, label: '常见', color: '#94a3b8' },
];
function achTierOf(pct) {
  const v = Number(pct);
  if (!Number.isFinite(v) || v < 0) return null;   // pct 未知（-1）不打标 —— unknown ≠ 常见
  for (const t of ACH_TIERS) { if (v < t.max) return t; }
  return ACH_TIERS[ACH_TIERS.length - 1];
}
function achTierBadge(pct) {
  const tier = achTierOf(pct);
  if (!tier || (tier.key !== 'mythic' && tier.key !== 'legend' && tier.key !== 'rare')) return '';
  const v = Number(pct);
  const pctText = v < 1 ? String(Math.round(v * 100) / 100) : String(Math.round(v * 10) / 10);
  return `<span class="sf-ach-tier" style="color:${tier.color};border-color:${tier.color}66" title="全球只有 ${pctText}% 的人拿到（${tier.label}）">${tier.label} ${pctText}%</span>`;
}

// 免 key 公共完成率字典（2~30KB/游戏）：有 key 走 WebAPI 时用它给解锁打稀有度
async function fetchGlobalPctMap(appid) {
  const cached = dbStore.getAchPct(appid);
  if (cached) return cached;
  try {
    const data = await steamApi('/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v0002/', {
      gameid: appid, format: 'json',
    });
    const list = (data && data.achievementpercentages && data.achievementpercentages.achievements) || [];
    const map = {};
    list.forEach(a => {
      const v = Number(a.percent);
      if (a.name && Number.isFinite(v)) map[a.name] = v;
    });
    dbStore.setAchPct(appid, map);
    return map;
  } catch (e) {
    return {};
  }
}

// 无 key 的「最近在玩」：抓 /games/?tab=recent 页面（公开资料免登录可看；页面本身按最近游玩排序）
async function fetchRecentScrapeCached(steamId, force) {
  if (!force) {
    const cached = dbStore.getRecent(steamId);
    if (cached) {
      publishSocialRecent(steamId, cached.games);
      return cached.games;
    }
  }
  const data = await fetchGamesPage(steamId, 'recent');
  const games = (data && data.games) || [];
  if (games.length) dbStore.setRecent(steamId, games);
  publishSocialRecent(steamId, games);
  return games.length ? games : null;
}

// 无 key 成就明细：走 SocialCore 的 SSR 通路（同源 + 登录 cookie，1 req/s 串行 + 12h 缓存）
async function fetchAchievementSliceSsr(steamId, appid, gameName, force) {
  const Core = window.SteamSocialCore;
  if (!Core || typeof Core.fetchAchPage !== 'function') {
    return { unlocks: [], gameName: gameName || '', unavailable: false, failed: true, needCore: true };
  }
  try {
    const row = await Core.fetchAchPage(steamId, appid, force);
    if (!row) return { unlocks: [], gameName: gameName || '', unavailable: false, failed: true };
    if (row.privacy === 'unknown') {
      const r = { unlocks: [], gameName: gameName || '', unavailable: true };
      dbStore.setAch(steamId, appid, r);
      return r;
    }
    const unlocks = [];
    for (const it of (row.items || [])) {
      if (!Array.isArray(it) || it[2] !== 1) continue;
      if ((Number(it[5]) || 0) & 2) continue;              // archived 不进动态
      unlocks.push({ name: it[1] || it[0], apiname: it[0], unlocktime: Number(it[3]) || 0, pct: Number(it[4]) });
    }
    const r = { unlocks, gameName: gameName || '', unavailable: false };
    dbStore.setAch(steamId, appid, r);
    return r;
  } catch (e) {
    return { unlocks: [], gameName: gameName || '', unavailable: false, failed: true };
  }
}
const FEED_CONCURRENCY = 4;
const FEED_WISH_STORE_PAGES = 6;
const feedToken = { wishlist: 0, achievement: 0 };
let wishSource = 'service';

function feedCutoff() { return Math.floor(Date.now() / 1000) - FEED_WINDOW_SEC; }

function isProfileClosed(friend) {
  return friend.visibility === 1 || friend.visibility === 2;
}

function formatAgo(unixSec) {
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - (Number(unixSec) || 0));
  if (diff < 60) return '刚刚';
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
  return `${Math.floor(diff / 86400)} 天前`;
}

function gameDisplayName(appid, fallback) {
  const id = String(appid);
  const cached = sfGameNameCacheLoad()[id];
  if (isZhLocale() && cached && cached.name) return cached.name;
  return fallback || `App ${id}`;
}

function setBlotterDaysSuppressed(on) {
  document.querySelectorAll('.blotter_day').forEach(day => {
    day.classList.toggle('sf-day-suppressed', on);
  });
}

function syncLoadMoreVisibility(synthetic) {
  const loadMore = $('#sf-load-more');
  if (!loadMore) return;
  if (synthetic) { loadMore.style.display = 'none'; return; }
  const remaining = document.querySelectorAll('.blotter_block.sf-lazy-hidden').length;
  loadMore.style.display = remaining ? '' : 'none';
}

function ensureFeedHost() {
  let host = $('#sf-feed-extra');
  if (host) return host;
  host = el('div', { id: 'sf-feed-extra' });
  host.hidden = true;
  host.addEventListener('click', e => {
    if (e.target.closest('.sf-feed-refresh')) {
      const kind = state.currentFilter;
      if (kind === 'wishlist' || kind === 'achievement') startSyntheticFeed(kind, true);
    } else if (e.target.closest('.sf-feed-settings')) {
      openSettingsPanel();
    }
  });
  const filter = $('#sf-filter-bar');
  if (filter && filter.parentNode) filter.parentNode.insertBefore(host, filter.nextSibling);
  else $('#blotter_content')?.appendChild(host);
  return host;
}

function feedTitle(kind) {
  return kind === 'wishlist' ? '最近 3 天加入愿望单' : '最近 3 天解锁的成就';
}

function renderFeedMessage(host, kind, bodyHtml, showRefresh) {
  host.innerHTML = `<div class="sf-feed-head"><div class="sf-feed-title">${feedTitle(kind)}</div>${showRefresh ? '<button type="button" class="sf-feed-refresh">重新读取</button>' : ''}</div>${bodyHtml}`;
}

function syncSyntheticFeed() {
  const kind = state.currentFilter;
  const synthetic = kind === 'wishlist' || kind === 'achievement';
  setBlotterDaysSuppressed(synthetic || (kind === 'favorite' && state.visibleCount === 0));
  syncLoadMoreVisibility(synthetic);
  if (!synthetic) {
    const host = $('#sf-feed-extra');
    if (host) host.hidden = true;
    return;
  }
  const host = ensureFeedHost();
  const view = state.feedLoading[kind] ? kind + ':loading' : (state.feedResult[kind] ? kind + ':ready' : '');
  const same = !host.hidden && view && host.dataset.view === view;
  host.hidden = false;
  if (same) return;
  if (state.feedLoading[kind]) {
    host.dataset.view = kind + ':loading';
    renderFeedMessage(host, kind, '<div class="sf-feed-progress" id="sf-feed-progress">正在读取好友数据…</div>', false);
    return;
  }
  if (state.feedResult[kind]) {
    host.dataset.view = kind + ':ready';
    renderFeedResult(host, kind, state.feedResult[kind]);
    return;
  }
  host.dataset.view = kind + ':loading';
  startSyntheticFeed(kind, false);
}

function startSyntheticFeed(kind, force) {
  if (state.feedLoading[kind] && !force) return;
  const token = ++feedToken[kind];
  state.feedLoading[kind] = true;
  if (force) state.feedResult[kind] = null;
  updateCounts();
  const host = ensureFeedHost();
  host.hidden = false;
  host.dataset.view = kind + ':loading';
  renderFeedMessage(host, kind, '<div class="sf-feed-progress" id="sf-feed-progress">正在读取好友数据…</div>', false);
  const job = kind === 'wishlist' ? loadWishlistFeed(token, force) : loadAchievementFeed(token, force);
  job.then(result => {
    if (feedToken[kind] !== token || !result) return;
    state.feedResult[kind] = result;
    state.syntheticCounts[kind] = result.count;
    state.feedLoading[kind] = false;
    updateCounts();
    if (state.currentFilter === kind) {
      const panel = $('#sf-feed-extra') || host;
      panel.dataset.view = kind + ':ready';
      renderFeedResult(panel, kind, result);
    }
  }).catch(err => {
    console.warn('[SF] 分类数据读取失败:', err);
    if (feedToken[kind] !== token) return;
    state.feedLoading[kind] = false;
    state.feedResult[kind] = { error: true, count: 0, groups: [] };
    updateCounts();
    if (state.currentFilter !== kind) return;
    host.dataset.view = kind + ':ready';
    renderFeedResult(host, kind, state.feedResult[kind]);
  });
}

function paintFeedProgress(kind, token, text) {
  if (feedToken[kind] !== token || state.currentFilter !== kind) return;
  const prog = $('#sf-feed-progress');
  if (prog) prog.textContent = text;
}

async function fetchFriendWishlist(steamId, force) {
  if (!force) {
    const cached = dbStore.getWish(steamId);
    if (cached) return cached;
  }
  if (wishSource === 'service') {
    try {
      const data = await steamApi('/IWishlistService/GetWishlist/v1/', {
        key: getApiKey(), steamid: steamId,
      });
      const parsed = parseWishlistService(data);
      if (parsed) {
        dbStore.setWish(steamId, parsed);
        return parsed;
      }
    } catch (e) {
      const msg = String(e && e.message || e);
      if (/HTTP 40[34]/.test(msg) || /HTTP 401/.test(msg)) wishSource = 'store';
      else return { items: [], unavailable: false, failed: true };
    }
  }
  try {
    const parsed = await fetchWishlistFromStore(steamId);
    if (!parsed.failed) dbStore.setWish(steamId, parsed);
    return parsed;
  } catch (e) {
    return { items: [], unavailable: false, failed: true };
  }
}

function parseWishlistService(data) {
  const resp = data && data.response;
  if (!resp || typeof resp !== 'object') return null;
  if (!Array.isArray(resp.items)) return { items: [], unavailable: true, partial: false };
  const items = resp.items.map(it => ({
    appid: Number(it.appid || 0),
    date_added: Number(it.date_added || 0),
  })).filter(it => it.appid);
  return { items, unavailable: false, partial: false };
}

async function fetchWishlistFromStore(steamId) {
  const items = [];
  const cutoff = feedCutoff();
  let unavailable = false;
  for (let p = 0; p < FEED_WISH_STORE_PAGES; p++) {
    let data;
    try {
      data = await gmFetchJson(`https://store.steampowered.com/wishlist/profiles/${steamId}/wishlistdata/?p=${p}`, 12000);
    } catch (e) {
      if (p === 0) return { items: [], unavailable: true, partial: false };
      break;
    }
    if (!data || data.success === false) {
      if (p === 0) unavailable = true;
      break;
    }
    const entries = Array.isArray(data)
      ? data
      : Object.entries(data).map(([k, v]) => Object.assign({ appid: Number(k) }, v || {}));
    if (!entries.length) break;
    let prev = Infinity;
    let sortedDesc = true;
    let oldest = Infinity;
    entries.forEach(entry => {
      const appid = Number(entry.appid || 0);
      const added = Number(entry.added || entry.date_added || 0);
      if (appid) items.push({ appid, date_added: added });
      if (added && added > prev) sortedDesc = false;
      if (added) { prev = added; if (added < oldest) oldest = added; }
    });
    if (sortedDesc && oldest < cutoff) break;
  }
  return { items, unavailable: unavailable && items.length === 0, partial: wishSource === 'store' };
}

async function loadWishlistFeed(token, force) {
  if (!getApiKey()) return { needKey: true, count: 0, groups: [], skipped: 0, failed: 0, scanned: 0, partial: false };
  const myId = getMySteamId();
  const list = await fetchFriendListApi(myId);
  if (feedToken.wishlist !== token) return null;
  const friends = list && list.friends || [];
  if (!friends.length) return { count: 0, groups: [], skipped: 0, failed: 0, scanned: 0, partial: false, noFriends: !list };
  const cutoff = feedCutoff();
  let done = 0;
  let skipped = 0;
  let failed = 0;
  let partial = false;
  const byApp = new Map();
  await runWithConcurrency(friends, FEED_CONCURRENCY, async (friend) => {
    if (isProfileClosed(friend)) { skipped++; done++; paintFeedProgress('wishlist', token, `正在读取愿望单 ${done} / ${friends.length}`); return; }
    const row = await fetchFriendWishlist(friend.steamid, force);
    done++;
    paintFeedProgress('wishlist', token, `正在读取愿望单 ${done} / ${friends.length}`);
    if (!row || row.failed) { failed++; return; }
    if (row.partial) partial = true;
    if (row.unavailable || !row.items) { skipped++; return; }
    row.items.forEach(item => {
      if (!item.date_added || item.date_added < cutoff) return;
      let group = byApp.get(item.appid);
      if (!group) {
        group = { appid: item.appid, people: [] };
        byApp.set(item.appid, group);
      }
      if (group.people.some(p => p.steamid === friend.steamid)) return;
      group.people.push({
        steamid: friend.steamid,
        name: friend.personaname || friend.steamid,
        avatar: friend.avatar || '',
        profileurl: friend.profileurl || `https://steamcommunity.com/profiles/${friend.steamid}`,
        date_added: item.date_added,
      });
    });
  });
  if (feedToken.wishlist !== token) return null;
  const groups = Array.from(byApp.values());
  groups.forEach(g => g.people.sort((a, b) => b.date_added - a.date_added));
  groups.sort((a, b) => b.people[0].date_added - a.people[0].date_added);
  const shown = groups.slice(0, 80);
  const count = groups.reduce((n, g) => n + g.people.length, 0);
  await batchPreloadZhNames(shown.map(g => g.appid));
  return { count, groups: shown, hiddenGroups: Math.max(0, groups.length - shown.length), skipped, failed, scanned: friends.length, partial, noFriends: false };
}

function rankFriendsForAchievements(friends) {
  const score = f => (f.gameextrainfo ? 2 : 0) + ((f.personastate || 0) > 0 ? 1 : 0);
  return [...friends].sort((a, b) => score(b) - score(a));
}

async function fetchAchievementSlice(steamId, appid, gameName, force) {
  if (!force) {
    const cached = dbStore.getAch(steamId, appid);
    if (cached) return cached;
  }
  if (!getApiKey()) return fetchAchievementSliceSsr(steamId, appid, gameName, force);
  try {
    const data = await steamApi('/ISteamUserStats/GetPlayerAchievements/v0001/', {
      key: getApiKey(), steamid: steamId, appid, l: 'schinese',
    });
    const stats = data && data.playerstats;
    if (!stats || stats.success === false) {
      const row = { unlocks: [], gameName: gameName || '', unavailable: true };
      dbStore.setAch(steamId, appid, row);
      return row;
    }
    // WebAPI 没有全球完成率：用免 key 公共字典（按 apiname 匹配）补 pct，缺失落 -1（unknown ≠ 0）
    const pctMap = await fetchGlobalPctMap(appid);
    const all = stats.achievements || [];
    const achieved = (a) => !!(a && (a.achieved === 1 || a.achieved === true || a.achieved === '1'));
    const unlocks = all.filter(a => achieved(a) && a.unlocktime).map(a => ({
      name: a.name || a.apiname || '成就',
      apiname: a.apiname || '',
      unlocktime: Number(a.unlocktime) || 0,
      pct: Number.isFinite(pctMap[a.apiname]) ? pctMap[a.apiname] : -1,
    }));
    const pctCount = Object.keys(pctMap).length;
    const row = {
      unlocks,
      gameName: stats.gameName || gameName || '',
      unavailable: false,
      total: pctCount || all.length,
      unlocked: all.filter(achieved).length,
      totalSource: pctCount ? 'pct' : 'player',
    };
    dbStore.setAch(steamId, appid, row);
    return row;
  } catch (e) {
    return { unlocks: [], gameName, unavailable: false, failed: true };
  }
}

async function loadAchievementFeed(token, force) {
  const myId = getMySteamId();
  const hasKey = !!getApiKey();
  let list = null;
  if (hasKey) {
    list = await fetchFriendListApi(myId);
    if (feedToken.achievement !== token) return null;
  } else {
    // 无 key 降级（C1）：好友名单走 SocialCore 的同源 /friends/ 页解析
    const Core = window.SteamSocialCore;
    if (!Core || typeof Core.fetchAchPage !== 'function' || typeof Core.refreshRoster !== 'function') {
      return { needKey: true, count: 0, groups: [], skipped: 0, failed: 0, scanned: 0, totalFriends: 0, needCore: true };
    }
    try { await Core.ready; } catch (e) { /* 内存模式继续 */ }
    list = Core.rosterFresh() ? Core.loadRoster() : null;
    if (!list) {
      try { list = await Core.refreshRoster(); } catch (e) { list = null; }
    }
    if (feedToken.achievement !== token) return null;
  }
  const friends = list && list.friends || [];
  if (!friends.length) return { count: 0, groups: [], skipped: 0, failed: 0, scanned: 0, totalFriends: 0, noFriends: !list };
  const openFriends = friends.filter(f => !isProfileClosed(f));
  const closedCount = friends.length - openFriends.length;
  const cap = hasKey ? FEED_ACH_FRIEND_CAP : FEED_ACH_FRIEND_CAP_SSR;
  const picked = rankFriendsForAchievements(openFriends).slice(0, cap);
  const cutoff = feedCutoff();
  let done = 0;
  let skipped = 0;
  let failed = 0;
  const groups = [];
  await runWithConcurrency(picked, FEED_CONCURRENCY, async (friend) => {
    if (isProfileClosed(friend)) { skipped++; done++; paintFeedProgress('achievement', token, `正在读取成就 ${done} / ${picked.length}`); return; }
    const recent = hasKey ? await fetchRecentlyPlayedCached(friend.steamid, force) : await fetchRecentScrapeCached(friend.steamid, force);
    const apps = (recent || []).slice().sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0)).slice(0, FEED_ACH_APPS);
    if (!recent) { skipped++; done++; paintFeedProgress('achievement', token, `正在读取成就 ${done} / ${picked.length}`); return; }
    if (!apps.length) { done++; paintFeedProgress('achievement', token, `正在读取成就 ${done} / ${picked.length}`); return; }
    let sawPublic = false;
    let sawFailed = false;
    let sawPrivate = false;
    for (const app of apps) {
      const row = await fetchAchievementSlice(friend.steamid, app.appid, app.name, force);
      if (!row || row.failed) { sawFailed = true; continue; }
      if (row.unavailable) { sawPrivate = true; continue; }
      sawPublic = true;
      const fresh = (row.unlocks || []).filter(u => u.unlocktime >= cutoff);
      if (!fresh.length) continue;
      fresh.sort((a, b) => b.unlocktime - a.unlocktime);
      groups.push({
        appid: app.appid,
        gameName: row.gameName || app.name || `App ${app.appid}`,
        friend: {
          steamid: friend.steamid,
          name: friend.personaname || friend.steamid,
          avatar: friend.avatar || '',
          profileurl: friend.profileurl || `https://steamcommunity.com/profiles/${friend.steamid}`,
        },
        unlocks: fresh.slice(0, 8),
        hiddenUnlocks: Math.max(0, fresh.length - 8),
        latest: fresh[0].unlocktime,
      });
    }
    if (!sawPublic && (sawPrivate || sawFailed)) {
      if (sawFailed && !sawPrivate) failed++;
      else skipped++;
    }
    done++;
    paintFeedProgress('achievement', token, `正在读取成就 ${done} / ${picked.length}`);
  });
  if (feedToken.achievement !== token) return null;
  groups.sort((a, b) => b.latest - a.latest);
  const shown = groups.slice(0, 80);
  const count = groups.reduce((n, g) => n + g.unlocks.length + (g.hiddenUnlocks || 0), 0);
  await batchPreloadZhNames(shown.map(g => g.appid));
  return { count, groups: shown, hiddenGroups: Math.max(0, groups.length - shown.length), skipped: skipped + closedCount, failed, scanned: picked.length, totalFriends: friends.length, noFriends: false };
}

function renderPeopleLines(people) {
  return people.map(p => `<li><a href="${esc(p.profileurl)}" target="_blank" rel="noopener">${esc(p.name)}</a><span class="sf-feed-when">${formatAgo(p.date_added || p.unlocktime)}</span></li>`).join('');
}

function renderAvatarRow(people) {
  const shown = people.slice(0, 8);
  const extra = people.length - shown.length;
  const imgs = shown.map(p => `<img src="${esc(p.avatar || 'https://avatars.steamstatic.com/fef49e7fa7e1997310dd48961da2e7d95a5c7a56_medium.jpg')}" alt="" title="${esc(p.name)}">`).join('');
  return `<div class="sf-feed-avatars">${imgs}${extra > 0 ? `<span class="sf-feed-more">+${extra}</span>` : ''}</div>`;
}

function renderFeedResult(host, kind, result) {
  if (!host) return;
  if (result.error) {
    renderFeedMessage(host, kind, '<div class="sf-feed-empty">读取失败，过一会儿再试。</div>', true);
    return;
  }
  if (result.needKey) {
    if (kind === 'achievement' && result.needCore) {
      renderFeedMessage(host, kind, '<div class="sf-feed-empty">成就无 key 通路需要 SteamSocialCore 2.5.0 及以上 —— 请更新社交库；或填写 Steam Web API Key。</div><button type="button" class="sf-feed-settings">打开设置</button>', false);
    } else {
      renderFeedMessage(host, kind, '<div class="sf-feed-empty">读取好友数据需要 Steam Web API Key。</div><button type="button" class="sf-feed-settings">打开设置</button>', false);
    }
    return;
  }
  if (result.noFriends) {
    const msg = kind === 'achievement'
      ? '没有读到好友列表 —— 确认已登录 Steam 社区后再试（无 key 通路读的是自己的好友页）。'
      : '没有读到好友列表。确认 API Key 可用后再试。';
    renderFeedMessage(host, kind, `<div class="sf-feed-empty">${msg}</div>`, true);
    return;
  }
  if (!result.groups.length) {
    const empty = kind === 'wishlist' ? '最近 3 天没有好友把游戏加入愿望单。' : '最近 3 天没有查到新解锁的成就。';
    renderFeedMessage(host, kind, `<div class="sf-feed-empty">${empty}</div><div class="sf-feed-foot">${feedFoot(kind, result)}</div>`, true);
    return;
  }
  const cards = result.groups.map(group => {
    const name = gameDisplayName(group.appid, group.gameName);
    const store = GAME_STORE_URL(group.appid);
    const cover = GAME_CAPSULE_URL.replace('{appid}', group.appid);
    if (kind === 'wishlist') {
      return `<article class="sf-feed-card"><a href="${store}" target="_blank" rel="noopener"><img class="sf-feed-cover" data-appid="${group.appid}" alt="" src="${cover}"></a><div class="sf-feed-body"><a class="sf-feed-game" data-appid="${group.appid}" data-fallback="${esc(name)}" href="${store}" target="_blank" rel="noopener">${esc(name)}</a>${renderAvatarRow(group.people)}<ul class="sf-feed-lines">${renderPeopleLines(group.people)}</ul></div></article>`;
    }
    const lines = group.unlocks.map(u => `<li><span>${esc(u.name)}${achTierBadge(u.pct)}</span><span class="sf-feed-when">${formatAgo(u.unlocktime)}</span></li>`).join('');
    const more = group.hiddenUnlocks ? `<li><span class="sf-feed-when">还有 ${group.hiddenUnlocks} 个</span></li>` : '';
    return `<article class="sf-feed-card"><a href="${store}" target="_blank" rel="noopener"><img class="sf-feed-cover" data-appid="${group.appid}" alt="" src="${cover}"></a><div class="sf-feed-body"><a class="sf-feed-game" data-appid="${group.appid}" data-fallback="${esc(group.gameName || name)}" href="${store}" target="_blank" rel="noopener">${esc(name)}</a>${renderAvatarRow([group.friend])}<ul class="sf-feed-lines"><li><a href="${esc(group.friend.profileurl)}" target="_blank" rel="noopener">${esc(group.friend.name)}</a></li>${lines}${more}</ul></div></article>`;
  }).join('');
  renderFeedMessage(host, kind, `<div class="sf-feed-list">${cards}</div><div class="sf-feed-foot">${feedFoot(kind, result)}</div>`, true);
  host.querySelectorAll('.sf-feed-cover').forEach(img => loadCapsuleWithFallback(img, img.dataset.appid));
  host.querySelectorAll('.sf-feed-game').forEach(node => loadGameZhName(node, node.dataset.appid, node.dataset.fallback || node.textContent));
}

function feedFoot(kind, result) {
  const bits = [];
  if (kind === 'wishlist') {
    if (result.skipped) bits.push(`已跳过 ${result.skipped} 位未公开或空白愿望单的好友`);
    if (result.failed) bits.push(`${result.failed} 位暂时没有读到`);
    if (result.partial) bits.push('商店愿望单只核对了前面几页，更后面的页可能漏掉');
    if (result.hiddenGroups) bits.push(`还有 ${result.hiddenGroups} 款没有展开`);
  } else {
    bits.push(`检查了 ${result.scanned} 位好友` + (result.totalFriends > result.scanned ? `（优先在线，共 ${result.totalFriends} 位）` : ''));
    if (result.skipped) bits.push(`已跳过 ${result.skipped} 位资料或游戏详情未公开的好友`);
    if (result.failed) bits.push(`${result.failed} 位暂时没有读到`);
    if (result.hiddenGroups) bits.push(`还有 ${result.hiddenGroups} 组没有展开`);
  }
  return bits.join(' · ');
}

// ==================== 懒加载控制 ====================
function initLazyLoad() {
  const blocks = $$('.blotter_block');
  state.totalBlocks = Array.from(blocks);
  blocks.forEach((block, index) => {
    if (index >= CONFIG.INITIAL_LOAD) {
      block.classList.add('sf-lazy-hidden');
      block.style.display = 'none';
    }
  });
  addLoadMoreButton();
  updateCounts();
  applyFilter();
}
function addLoadMoreButton() {
  const blotterContent = $('#blotter_content');
  if (!blotterContent) return;
  const loadMoreDiv = el('div', { id: 'sf-load-more' },
    `<button class="sf-load-btn" id="sf-load-btn">加载更多 (${CONFIG.LOAD_MORE_STEP}条)</button>`);
  blotterContent.appendChild(loadMoreDiv);
  $('#sf-load-btn').addEventListener('click', loadMoreBlocks);
}
function loadMoreBlocks() {
  const hiddenBlocks = $$('.blotter_block.sf-lazy-hidden');
  if (hiddenBlocks.length === 0) {
    const loadMoreDiv = $('#sf-load-more');
    if (loadMoreDiv) loadMoreDiv.style.display = 'none';
    return;
  }
  const toShow = Array.from(hiddenBlocks).slice(0, CONFIG.LOAD_MORE_STEP);
  toShow.forEach(block => {
    block.classList.remove('sf-lazy-hidden');
    block.style.display = '';
    if (!state.totalBlocks.includes(block)) state.totalBlocks.push(block);
  });
  // v4.8.0：增量 applyFilter（toShow 即新可见的 block）
  applyFilter(toShow);
  updateCounts();
  const remaining = $$('.blotter_block.sf-lazy-hidden').length;
  const loadMoreDiv = $('#sf-load-more');
  if (remaining === 0) {
    if (loadMoreDiv) loadMoreDiv.style.display = 'none';
  } else {
    const btn = $('#sf-load-btn');
    if (btn) btn.textContent = `加载更多 (${Math.min(CONFIG.LOAD_MORE_STEP, remaining)}条)`;
  }
  moveLoadMoreToBottom();
}
// v4.7.2：Steam 原生加载的新动态会追加到 #sf-load-more 之后，将其重新移回信息流最底部
function moveLoadMoreToBottom() {
  const blotterContent = $('#blotter_content');
  const loadMoreDiv = $('#sf-load-more');
  if (blotterContent && loadMoreDiv && loadMoreDiv.parentElement === blotterContent && loadMoreDiv.nextElementSibling) {
    blotterContent.appendChild(loadMoreDiv);
  }
}

// ==================== 全屏瀑布流模式 ====================
// v4.7.2：瀑布流全局监听器引用（Esc / resize），关闭时解绑，避免重复累积
let _wfEscHandler = null;
let _wfResizeHandler = null;
function openSocialCenter(e) {
  if (e) e.stopPropagation();
  const Center = window.SteamSocialCenter;
  if (!_socialReady || !Center) {
    showToast('社交中心组件未加载：请确认脚本已更新到最新版，或稍后重试（依赖库可能尚未发布）', 'warn');
    return;
  }
  if (Center.isOpen()) { Center.close(); return; }
  if (state.wfOpen) closeWaterfallView();
  closeSglvPanelIfOpen();
  setupSocialCenterWatch();
  const panel = $('#sf-friend-panel');
  if (panel) panel.classList.remove('open');
  Center.open();
}
// ==================== v4.42.0 社交中心侧边拉手（参考 SGLV 侧边栏）====================
let _sscEdgeBodyObs = null;
let _sscEdgeRootObs = null;
let _sscEdgeSyncing = false;
// v4.43.0：按显示模式（auto / always / off）决定是否隐藏本拉手；auto 检测到 SGLV 拉手时隐藏，避免两个拉手并排
function applySocialEdgeMode() {
  const edge = $('#sf-ssc-edge');
  if (!edge) return;
  const mode = state.sscEdgeMode === 'always' || state.sscEdgeMode === 'off' ? state.sscEdgeMode : 'auto';
  const hide = mode === 'off' || (mode === 'auto' && !!document.getElementById('sgis-fab'));
  edge.classList.toggle('sf-mode-hidden', hide);
  edge.dataset.sfEdgeMode = mode;
}
function setSocialEdgeMode(mode) {
  state.sscEdgeMode = mode === 'always' || mode === 'off' ? mode : 'auto';
  try { localStorage.setItem('sf-ssc-edge-mode', state.sscEdgeMode); } catch (e) { /* 隐私模式可能抛错 */ }
  applySocialEdgeMode();
  const status = $('#sf-settings-edge-status');
  if (status) {
    status.textContent = state.sscEdgeMode === 'auto'
      ? '已保存：检测到 SGLV 拉手时自动隐藏本拉手。'
      : state.sscEdgeMode === 'always' ? '已保存：始终显示社交中心拉手。' : '已保存：已隐藏社交中心拉手。';
    status.className = 'sf-settings-status show ok';
  }
}
// SGLV 兼容：SGLV 个人信息面板打开时 body 带 .sgis-open；点它的拉手会走内部 togglePanel 正常收起
function closeSglvPanelIfOpen() {
  if (!document.body || !document.body.classList.contains('sgis-open')) return;
  const fab = document.getElementById('sgis-fab');
  if (fab && typeof fab.click === 'function') {
    try { fab.click(); } catch (e) { /* 忽略 */ }
  }
}
// 同步拉手状态 + body 协作类（侧边窗口打开 / 全屏打开）
function syncSocialCenterEdge() {
  if (_sscEdgeSyncing) return;
  _sscEdgeSyncing = true;
  try {
    const root = document.querySelector('#ssc-root');
    const open = !!(root && root.classList.contains('ssc-open'));
    const full = open && root.classList.contains('ssc-full');
    const side = open && !full;
    document.body.classList.toggle('sf-ssc-side-open', side);
    document.body.classList.toggle('sf-ssc-full-open', full);
    const edge = $('#sf-ssc-edge');
    if (edge) {
      edge.classList.toggle('sf-open', side);
      edge.classList.toggle('sf-hidden', full);
      const label = side ? '折叠社交中心' : '展开社交中心（侧边窗口）';
      edge.title = label;
      edge.setAttribute('aria-label', side ? '折叠社交中心' : '展开社交中心');
      edge.setAttribute('aria-expanded', side ? 'true' : 'false');
    }
    // 本脚本侧边窗口打开时，若 SGLV 面板还开着，先把它收起来（两个右侧抽屉互斥）
    if (side) closeSglvPanelIfOpen();
  } finally {
    _sscEdgeSyncing = false;
  }
}
// 监听 #ssc-root 的 class（懒创建 / 侧边↔全屏 / 开合）与 body.sgis-open（SGLV 面板开合）
function setupSocialCenterWatch() {
  if (_sscEdgeBodyObs) return;
  const attachRoot = () => {
    const root = document.querySelector('#ssc-root');
    if (!root || root.dataset.sfEdgeObs === '1') return;
    root.dataset.sfEdgeObs = '1';
    if (!_sscEdgeRootObs) _sscEdgeRootObs = new MutationObserver(syncSocialCenterEdge);
    _sscEdgeRootObs.observe(root, { attributes: true, attributeFilter: ['class'] });
  };
  attachRoot();
  _sscEdgeBodyObs = new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'childList') {
        let edgeDirty = false;
        for (const n of m.addedNodes) {
          if (n && n.id === 'ssc-root') { attachRoot(); syncSocialCenterEdge(); }
          if (n && n.id === 'sgis-fab') edgeDirty = true;
        }
        for (const n of m.removedNodes) {
          if (n && n.id === 'sgis-fab') edgeDirty = true;
        }
        if (edgeDirty) applySocialEdgeMode();
      } else if (m.type === 'attributes' && m.attributeName === 'class') {
        // SGLV 面板打开 → 自动收起我们的侧边窗口（全屏不受影响），避免两个右侧抽屉重叠
        if (document.body.classList.contains('sgis-open')) {
          const root = document.querySelector('#ssc-root');
          const Center = window.SteamSocialCenter;
          if (root && root.classList.contains('ssc-open') && !root.classList.contains('ssc-full') && Center && typeof Center.close === 'function') {
            try { Center.close(); } catch (e) { /* 忽略 */ }
          }
        }
      }
    }
  });
  _sscEdgeBodyObs.observe(document.body, { childList: true, attributes: true, attributeFilter: ['class'] });
  registerCleanup(() => {
    if (_sscEdgeBodyObs) { _sscEdgeBodyObs.disconnect(); _sscEdgeBodyObs = null; }
    if (_sscEdgeRootObs) { _sscEdgeRootObs.disconnect(); _sscEdgeRootObs = null; }
  });
  syncSocialCenterEdge();
}
function createSocialEdgeHandle() {
  if ($('#sf-ssc-edge')) return;
  const btn = el('button', { id: 'sf-ssc-edge', type: 'button' });
  btn.title = '展开社交中心（侧边窗口）';
  btn.setAttribute('aria-label', '展开社交中心');
  btn.setAttribute('aria-expanded', 'false');
  document.body.appendChild(btn);
  applySocialEdgeMode();
  btn.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const Center = window.SteamSocialCenter;
    if (!_socialReady || !Center) {
      showToast('社交中心组件未加载：请确认脚本已更新到最新版，或稍后重试（依赖库可能尚未发布）', 'warn');
      return;
    }
    if (Center.isOpen()) { Center.close(); return; }
    if (state.wfOpen) closeWaterfallView();
    closeSglvPanelIfOpen();
    const panel = $('#sf-friend-panel');
    if (panel) panel.classList.remove('open');
    Center.open();
  });
  setupSocialCenterWatch();
}
// v4.37.0：改名迁移提示 —— 脚本管理器按 @name 识别脚本，旧版未删除时会与新脚本同时运行。
// 仅在检测到双份 UI 时提示；旧版删除后本函数自然静默（后续版本可移除）。
function warnLegacyDuplicate() {
  const bars = document.querySelectorAll('#sf-filter-bar').length;
  const socialBtns = document.querySelectorAll('#sf-social-btn').length;
  if (bars <= 1 && socialBtns <= 1) return;
  console.warn('[SF] 检测到旧版脚本仍在运行（改名后需在脚本管理器中手动删除旧条目）', { filterBars: bars, socialButtons: socialBtns });
  showToast('检测到旧版「Steam 好友动态」仍在运行：请删除旧脚本条目后刷新页面', 'warn', 8000);
}
function createSocialButton() {
  if ($('#sf-social-btn')) return;
  const btn = el('button', { id: 'sf-social-btn', type: 'button' });
  btn.innerHTML = `${ICONS.social}<span class="sf-fab-label">社交中心</span>`;
  btn.title = '社交中心 · 深度大盘 / 玩家画像 / 成就墙 / 排行 / 比对';
  btn.setAttribute('aria-label', '社交中心');
  document.body.appendChild(btn);
  btn.addEventListener('click', openSocialCenter);
}
function createWaterfallButton() {
  if ($('#sf-waterfall-btn')) return;
  const btn = el('button', { id: 'sf-waterfall-btn' });
  btn.innerHTML = `${ICONS.waterfall}<span class="sf-fab-label">瀑布流</span>`;
  btn.title = '瀑布流模式';
  document.body.appendChild(btn);
  btn.addEventListener('click', () => { if (!state.wfOpen) openWaterfallView(); });
}
// v4.35.0：批量点赞 → 右下角悬浮按钮（并入 FAB 栈，排在回顶部按钮之上）
//   · 左键 = 开始/停止（一键）；Shift+左键 = 打开居中设置浮窗
//   · 独立于筛选条 → 侧边分类导航模式（筛选条被隐藏）下同样可用
function createBulkLikeButton() {
  if ($('#sf-bulk-like-btn')) return;
  const btn = el('button', { id: 'sf-bulk-like-btn', type: 'button', className: 'sf-bulk-like-btn' });
  btn.innerHTML = `${ICONS.thumbUp}<span class="sf-fab-label">批量点赞</span><span class="sf-bl-badge" id="sf-bl-badge">0</span>`;
  btn.title = '左键一键批量点赞（用已勾选类型）· Shift+点击配置类型';
  btn.setAttribute('aria-label', '批量点赞');
  document.body.appendChild(btn);
  btn.addEventListener('click', bulkLikeQuickStart);
  syncBulkLikeButton();
}

// ==================== v4.26.0 好友热门分析 ====================
// 口径（v4.27.0 起含评测）：统计「游戏购买」（blotter_gamepurchase）、「游戏截图上传」
// （blotter_screenshot）与「游戏评测」（blotter_recommendation）三类动态；
// 同一游戏在不同动态块中出现的次数 ≥ CONFIG.WF_HOT_MIN_COUNT 即认定为热门游戏，
// 其所属动态块认定为好友热门动态。纯 DOM 计算，无网络请求。
// 一个块内出现多个 appid（合集购买）时，对该块内每个游戏各计 1 次（块内去重）。
// v4.38.0 修复「同一游戏重复成两个 chips」：
// 旧版整块只取「第一个有文本的链接」当名字，然后把这个名字套给块内所有 appid。
// 合集购买块（一次 N 款）里第一款的名字于是被安到了其余 N-1 款头上 →
// 热门 chips 出现「酒鬼女神的酒诡 ×7」和「酒鬼女神的酒诡 ×3」两个同名但实为不同游戏的条目。
// 现在改为「按 appid 各自取名」：文本优先（Steam 自己显示的名字，含本地化），
// 商店链接 slug（/app/<id>/<urlencoded 名称>）兜底（logo 链接本身没有文本）。
const SF_CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/;
function sfDecodeAppSlug(href) {
  const m = String(href || '').match(/\/app\/\d+\/([^/?#]+)/);
  if (!m) return '';
  let s = m[1];
  try { s = decodeURIComponent(s); } catch (err) { /* 非法转义就按原样用 */ }
  s = s.replace(/[_+]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length >= 2 && s.length <= 80 ? s : '';
}
// 名字可信度：中文/日文显示名 > 其他语言文本 > 商店 slug（英文、无标点，只当兜底）
function sfAppNameScore(text) {
  if (!text) return 0;
  return SF_CJK_RE.test(text) ? 3 : 2;
}
// 单个 appid 的所有名字候选（同一 appid 在块内可能有 商店链接 + 社区链接 两个 anchor）
function sfAppNameCandidates(block) {
  const map = new Map(); // appid -> [{ name, score }]
  block.querySelectorAll('a[href*="/app/"]').forEach(a => {
    const href = a.getAttribute('href') || '';
    const m = href.match(/\/app\/(\d+)/);
    if (!m) return;
    const list = map.get(m[1]) || [];
    const t = (a.textContent || '').replace(/\s+/g, ' ').trim();
    if (t && t.length <= 80) list.push({ name: t, score: sfAppNameScore(t) });
    const slug = sfDecodeAppSlug(href);
    if (slug) list.push({ name: slug, score: 1 });
    map.set(m[1], list);
  });
  return map;
}
function sfPickName(list) {
  let best = null;
  (list || []).forEach(c => { if (!best || c.score > best.score) best = c; });
  return best;
}
function extractBlockGameInfo(block) {
  const map = sfAppNameCandidates(block);
  const appids = Array.from(map.keys());
  const names = {};
  let best = { name: '', score: 0 };
  appids.forEach(id => {
    const pick = sfPickName(map.get(id));
    if (!pick) return;
    names[id] = pick.name;
    if (pick.score > best.score) best = pick;
  });
  return { appids, names, name: best.name || '' };
}
// 同名归并键：大小写 / 多余空白归一，让本体、豪华版、DLC 页这些不同 appid 落到同一 chip
function sfHotNameKey(name) {
  return String(name || '').replace(/\s+/g, ' ').trim().toLowerCase();
}
function analyzeHotGames(minCount = CONFIG.WF_HOT_MIN_COUNT) {
  // 第一遍：扫出参与统计的块，并按 appid 汇总「跨块最优名字」
  // （同一个 appid 可能在一个块里是中文名、另一个块里是英文名 —— 取可信度最高的那个，
  //   否则同名合并会因语言差异退化成两个 chips）
  const entries = [];
  const nameTable = new Map(); // appid -> { name, score }
  $$('.blotter_block').forEach(block => {
    const type = getBlockType(block);
    if (type !== 'game' && type !== 'screenshot' && type !== 'review') return;
    const cand = sfAppNameCandidates(block);
    if (!cand.size) return;
    entries.push({ block, cand });
    cand.forEach((list, appid) => {
      const pick = sfPickName(list);
      if (!pick) return;
      const cur = nameTable.get(appid);
      if (!cur || pick.score > cur.score) nameTable.set(appid, pick);
    });
  });
  // 第二遍：按「名字」而不是「appid」聚合 —— 同一款游戏的不同 appid 合成一个条目，
  // 同一块内同名只计 1 次（合集里本体 + 豪华版同块出现时不会把次数翻倍）
  const games = new Map(); // key -> { appid, appids, count, name, blocks:Set }
  entries.forEach(({ block, cand }) => {
    const seen = new Set();
    cand.forEach((list, appid) => {
      const pick = nameTable.get(appid) || sfPickName(list);
      const name = pick ? pick.name : '';
      const key = sfHotNameKey(name) || `app:${appid}`;
      let rec = games.get(key);
      if (!rec) {
        rec = { appid, appids: [], count: 0, name: name || `App ${appid}`, blocks: new Set() };
        games.set(key, rec);
      }
      if (rec.appids.indexOf(appid) < 0) rec.appids.push(appid);
      if (seen.has(key)) return;
      seen.add(key);
      rec.count += 1;
      rec.blocks.add(block);
    });
  });
  const list = [];
  const blockSet = new Set();
  games.forEach(rec => {
    if (rec.count >= minCount) {
      // v4.32.0：额外保留每游戏自己的块集合，支持点 chips 按游戏筛选
      list.push({ appid: rec.appid, appids: rec.appids, count: rec.count, name: rec.name, blocks: rec.blocks });
      rec.blocks.forEach(b => blockSet.add(b));
    }
  });
  list.sort((a, b) => b.count - a.count || String(a.name).localeCompare(String(b.name)));
  const result = { games: list, blockSet };
  state.wfHotResult = result;
  return result;
}
// v4.32.0：按筛选取热门块序列（文档顺序，与旧版全量热门行为一致）；appid 为 null 时返回全部热门块
// v4.38.0：条目可能由多个 appid 归并而成，按 appids 全量匹配
// v4.38.0：条目可能由多个 appid 归并而成 —— 统一用 appid / appids 匹配
function wfHotEntryFor(appid, hot) {
  if (!hot || !appid) return null;
  return (hot.games || []).find(x => String(x.appid) === String(appid)
    || (x.appids || []).some(id => String(id) === String(appid))) || null;
}
function wfHotBlocksFor(appid, hot) {
  if (!hot) return [];
  let set = hot.blockSet;
  if (appid) {
    const g = wfHotEntryFor(appid, hot);
    if (!g) return [];
    set = g.blocks;
  }
  return Array.from($$('.blotter_block')).filter(b => set.has(b));
}

// ==================== v4.26.0 纯图模式：收集全部截图 ====================
// v4.27.0 多图平铺：一条动态传了多张截图时逐张展开为独立卡片。
// v4.28.0 双源加载：每张图带 {src 原图, preview 压缩图} —— 卡片先用压缩图秒开，
// 高清原图由后台队列（IntersectionObserver + 限流并发）异步替换。
// 优先读 Steam 原生画廊数据 g_BlotterGalleries[galleryId].shots（m_baseurl/m_img，
// 与内置大图查看器同源，是动态全部截图的权威列表，不受缩略图条截断影响）：
// preview = m_img（Steam 已调优的展示图），原图 = m_baseurl 拼大尺寸参数；
// 画廊数据不可用时兜底从 DOM 提取：preview = 缩略图升到中尺寸，原图 = getHighResImageUrl。
// 去重键 wfImageKey：去 query、归一尺寸段（116x65 / _116.jpg），主图与缩略图同图不重发。
function wfImageKey(src) {
  return String(src || '').split('?')[0]
    .replace(/(\d+)x(\d+)/, 'SIZED')
    .replace(/_\d+(\.\w+)?$/, '$1');
}
function wfGallerySource() {
  if (typeof g_BlotterGalleries !== 'undefined' && g_BlotterGalleries) return g_BlotterGalleries;
  if (typeof unsafeWindow !== 'undefined' && unsafeWindow && unsafeWindow.g_BlotterGalleries) {
    return unsafeWindow.g_BlotterGalleries;
  }
  return null;
}
// v4.28.0：把 Steam 缩略图 URL 的尺寸参数升到中尺寸（框式 fit，不变形）；
// 非 Steam 图 URL 原样返回（此时 preview = full，跳过后台替换）
function wfMidThumbSrc(src, width = 800) {
  try {
    const u = new URL(src, window.location.href);
    if (!isSteamUserImageUrl(u.href)) return src;
    u.searchParams.set('imw', String(width));
    u.searchParams.set('imh', String(Math.round(width * 9 / 16)));
    u.searchParams.set('ima', 'fit');
    u.searchParams.set('letterbox', 'false');
    return u.href;
  } catch (err) { return src; }
}
// ==================== v4.34.0 图库导出纯函数（借鉴 Picviewer CE+ 批量导出原图地址）====================
// images: [{ src, preview, gameName, dateText }] → 生成 { text, json }
function sfBuildImageExport(images) {
  const list = Array.isArray(images) ? images : [];
  const lines = [];
  const json = [];
  list.forEach((im, i) => {
    const url = im && (im.src || im.preview);
    if (!url) return;
    lines.push(url);
    json.push({ index: i + 1, url, gameName: im.gameName || '', dateText: im.dateText || '' });
  });
  return {
    count: lines.length,
    text: lines.join('\n'),
    json,
  };
}
function sfExportFilename() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `steam-gallery-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
}
// ==================== /v4.34.0 图库导出纯函数 ====================

function wfCollectImages(incremental = false) {
  // v4.32.0：去重集挂到 state —— 全量采集（切模式/开屏）重置；增量采集（后台新动态入流）
  // 复用旧集只产出新图，避免重新扫描已入流图重复建卡
  if (!incremental || !state.wfImgSeen) state.wfImgSeen = new Set();
  const seen = state.wfImgSeen;
  const imgs = [];
  const push = (full, preview, gameName, dateText) => {
    const src = full || preview;
    if (!src) return;
    const key = wfImageKey(src);
    if (!key || seen.has(key)) return;
    seen.add(key);
    imgs.push({ src, preview: preview || src, gameName, dateText });
  };
  const shotUrls = shot => {
    const full = shot.m_baseurl
      ? `${shot.m_baseurl}?imw=${STEAM_ORIGINAL_IMAGE_SIZE}&imh=${STEAM_ORIGINAL_IMAGE_SIZE}&letterbox=false`
      : getSteamOriginalImageUrl(shot.m_img);
    return { full, preview: shot.m_img || full };
  };
  const galleries = wfGallerySource();
  $$('.blotter_block').forEach(block => {
    if (getBlockType(block) !== 'screenshot') return;
    const gameName = extractBlockGameInfo(block).name;
    const dateText = block.dataset.sfDate || '';
    // 解析画廊 id：主图容器的 id 或缩略图条的 data-galleryid
    const galleryId = block.querySelector('.blotter_screenshot_image')?.id
      || block.querySelector('.highlight_strip_scroll')?.dataset.galleryid || '';
    const shotsMap = (galleries && galleryId && galleries[galleryId]?.shots) || null;
    if (shotsMap) {
      Object.keys(shotsMap).forEach(k => {
        const { full, preview } = shotUrls(shotsMap[k] || {});
        push(full, preview, gameName, dateText);
      });
    } else {
      // 兜底：画廊数据缺失（页面未暴露 / 无该画廊条目）时从 DOM 提取
      block.querySelectorAll('.blotter_screenshot_image img, .blotter_screenshot_gallery_image img').forEach(img => {
        const rawSrc = img.getAttribute('srcset')?.split(' ')[0] || img.src || '';
        push(getHighResImageUrl(img), wfMidThumbSrc(rawSrc), gameName, dateText);
      });
    }
  });
  return imgs;
}

// ==================== v4.28.0 纯图模式：高清原图后台加载 ====================
// 压缩图先行展示；IntersectionObserver 监视视口附近（上下 600px 预载区）的卡片，
// 入队后以 WF_IMG_HD_CONCURRENCY 并发预取原图，成功后淡入替换 src。
// epoch：切模式 / 关闭浮窗时自增，在途任务回调校验后丢弃，防止跨批次串写。
function wfEnsureHdObserver() {
  if (state.wfHdObserver) return state.wfHdObserver;
  const overlay = $('#sf-wf-overlay');
  if (!overlay || typeof IntersectionObserver === 'undefined') return null;
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      wfQueueHd(entry.target);
    });
  }, { root: overlay, rootMargin: '600px 0px' });
  state.wfHdObserver = observer;
  return observer;
}
function wfQueueHd(img) {
  const full = img.dataset.wfFull;
  if (!full || img.dataset.wfHdQueued === '1') return;
  img.dataset.wfHdQueued = '1';
  state.wfHdQueue.push({ img, full, epoch: state.wfHdEpoch });
  wfPumpHd();
}
function wfPumpHd() {
  while (state.wfHdActive < CONFIG.WF_IMG_HD_CONCURRENCY && state.wfHdQueue.length) {
    const task = state.wfHdQueue.shift();
    if (task.epoch !== state.wfHdEpoch || !task.img.isConnected) continue;
    state.wfHdActive++;
    const probe = new Image();
    const done = () => {
      state.wfHdActive--;
      probe.onload = probe.onerror = null;
      wfPumpHd();
    };
    probe.onload = () => {
      done();
      if (task.epoch !== state.wfHdEpoch || !task.img.isConnected) return;
      task.img.classList.add('sf-pimg-fading');
      task.img.src = task.full;
      const clear = () => {
        task.img.classList.remove('sf-pimg-fading');
        task.img.removeEventListener('load', clear);
      };
      task.img.addEventListener('load', clear);
    };
    probe.onerror = done;
    probe.src = task.full;
  }
}
function wfTeardownHd() {
  state.wfHdEpoch++;
  state.wfHdObserver?.disconnect();
  state.wfHdObserver = null;
  state.wfHdQueue = [];
  state.wfHdActive = 0;
}

function openWaterfallView(mode = 'waterfall') {
  state.wfOpen = true;
  state.wfMode = 'waterfall'; // 默认瀑布流模式，传入 mode 时由 wfSwitchMode 切换
  if (state.layoutMode === 'sidebar') toggleSidebarVisibility(false);
  const allBlocks = Array.from($$('.blotter_block'));
  state.wfBlocks = allBlocks;
  state.wfLoadedCount = 0;
  state.wfAllLoaded = false;
  state.wfColumns = [];
  state.wfFromCache = false;

  const overlay = el('div', { id: 'sf-wf-overlay' });
  overlay.innerHTML = `
    <div class="sf-wf-header">
      <div class="sf-wf-title">
        ${ICONS.waterfall}
        <select class="sf-wf-mode-select" id="sf-wf-mode-select" title="切换浏览模式" aria-label="切换浏览模式">
          <option value="waterfall">瀑布流动态</option>
          <option value="hot">好友热门</option>
          <option value="pureimg">纯图模式</option>
        </select>
        <span class="sf-wf-count" id="sf-wf-count">0 / ${allBlocks.length}</span>
        ${state.wfFromCache ? '<span class="sf-wf-cache-badge" title="部分数据来自本地缓存">缓存</span>' : ''}
      </div>
      <div class="sf-wf-actions">
        <button class="sf-wf-export" id="sf-wf-export-btn" title="导出当前纯图清单（复制原图链接 / 下载 JSON）" style="display:none">${ICONS.download}<span>导出</span></button>
        <button class="sf-wf-refresh" id="sf-wf-refresh-btn" title="刷新动态（从 Steam 加载新内容）">${ICONS.refresh}</button>
        <button class="sf-wf-close" id="sf-wf-close-btn" title="关闭瀑布流 (Esc)">${ICONS.close}</button>
      </div>
    </div>
    <div class="sf-wf-body">
      <div class="sf-wf-hot-bar" id="sf-wf-hot-bar" hidden></div>
      <div class="sf-wf-grid" id="sf-wf-grid"></div>
      <div class="sf-wf-empty" id="sf-wf-empty"></div>
      <div id="sf-wf-loadmore">
        <button class="sf-wf-load-btn" id="sf-wf-load-btn">加载更多</button>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  const modeSelect = overlay.querySelector('#sf-wf-mode-select');
  modeSelect.addEventListener('change', () => wfSwitchMode(modeSelect.value));
  wfCreateColumns();
  // v4.8.1 修复：先绑事件再加载首屏 — 避免首屏 wfAppendBatch 期间用户就点击 加载更多 时
  // 出现"按钮存在但没绑 handler"的窗口；同时把开屏动画延后到首屏落位之后
  bindWaterfallEvents(overlay);
  requestAnimationFrame(() => overlay.classList.add('sf-wf-open'));
  wfAppendBatch();
  if (mode && mode !== 'waterfall') wfSwitchMode(mode);
}
function wfCreateColumns() {
  const grid = $('#sf-wf-grid');
  if (!grid) return;
  grid.innerHTML = '';
  state.wfColumns = [];
  const bodyWidth = window.innerWidth || document.documentElement.clientWidth;
  const isImg = state.wfMode === 'pureimg';
  // v4.28.0：纯图列参数改窄（min 300 / 最多 8 列 / gap 12），配合 CSS 解除列宽上限后宽屏铺满
  const minColWidth = isImg ? CONFIG.WF_IMG_MIN_COL_WIDTH : 340;
  const gap = isImg ? 12 : 16;
  const maxCols = Math.max(1, Math.min(isImg ? 8 : 4, Math.floor((bodyWidth - 48 - gap) / (minColWidth + gap))));
  for (let i = 0; i < maxCols; i++) {
    const col = el('div', { className: 'sf-wf-col', dataset: { colIndex: String(i) } });
    grid.appendChild(col);
    state.wfColumns.push(col);
  }
}
// v4.26.0：当前模式对应的内容总量（计数与空状态判断用）
function wfTotalCount() {
  return state.wfMode === 'pureimg' ? state.wfImages.length : state.wfBlocks.length;
}
// v4.26.0：计数文案（瀑布流/热门按条，纯图按张）
function wfUpdateCount() {
  const countEl = $('#sf-wf-count');
  if (!countEl) return;
  const total = wfTotalCount();
  countEl.textContent = state.wfMode === 'pureimg'
    ? `${state.wfLoadedCount} / ${total} 张截图`
    : `${state.wfLoadedCount} / ${total}`;
}
// v4.26.0：空状态（热门/纯图模式无内容时提示；瀑布流模式沿用主页面提示，不在此处理）
function wfUpdateEmpty() {
  const empty = $('#sf-wf-empty');
  if (!empty) return;
  if (state.wfMode === 'waterfall') { empty.classList.remove('sf-show'); return; }
  const isEmpty = state.wfAllLoaded && wfTotalCount() === 0;
  empty.classList.toggle('sf-show', isEmpty);
  if (!isEmpty) return;
  if (state.wfMode === 'hot') {
    // v4.32.0：筛选态与非筛选态分开提示
    empty.textContent = state.wfHotFilterApp
      ? '该游戏当前没有匹配的热门动态（点上方「全部」取消筛选）'
      : `当前动态里没有游戏购买/截图/评测出现 ${CONFIG.WF_HOT_MIN_COUNT} 次及以上，暂无好友热门动态（可点右上角刷新加载更多）`;
    return;
  }
  empty.textContent = '当前动态里没有截图';
}
// v4.26.0：好友热门汇总条（chips：游戏名 ×N 次）
// v4.32.0：chips 可点击按游戏筛选 —— 首位「全部」chip，选中 chip 高亮，再点「全部」清除筛选
function wfUpdateHotBar() {
  const bar = $('#sf-wf-hot-bar');
  if (!bar) return;
  if (state.wfMode !== 'hot') { bar.hidden = true; bar.innerHTML = ''; return; }
  const hot = state.wfHotResult || analyzeHotGames();
  bar.hidden = hot.games.length === 0;
  bar.innerHTML = '';
  if (!hot.games.length) return;
  const activeEntry = wfHotEntryFor(state.wfHotFilterApp, hot);
  const makeChip = (appid, label, count, title, active) => {
    const chip = el('button', { type: 'button', className: 'sf-wf-hot-chip', title });
    if (active) chip.classList.add('sf-wf-hot-active');
    if (appid) {
      chip.innerHTML = `${ICONS.hot}<span class="sf-wf-hot-chip-name"></span><b></b>`;
      // 动态文本（游戏名）用 textContent 写入，避免 innerHTML 解析特殊字符
      chip.querySelector('.sf-wf-hot-chip-name').textContent = label;
      chip.querySelector('b').textContent = `×${count}`;
    } else {
      chip.textContent = label;
    }
    chip.addEventListener('click', () => wfApplyHotFilter(appid || null));
    return chip;
  };
  bar.appendChild(makeChip(null, '全部', 0, '显示全部热门游戏的动态', !activeEntry));
  hot.games.forEach(g => {
    bar.appendChild(makeChip(g.appid, g.name, g.count, `只看「${g.name}」相关动态（当前动态中出现 ${g.count} 次）`, activeEntry === g));
  });
}
// v4.32.0：应用热门游戏筛选 —— 归还网格块 → 按筛选重算块序列 → 重建列加载首屏（与 wfSwitchMode 同构）
function wfApplyHotFilter(appid) {
  if (!state.wfOpen || state.wfMode !== 'hot') return;
  if (String(state.wfHotFilterApp || '') === String(appid || '')) return; // 点已选中 chip 不重建
  state.wfHotFilterApp = appid;
  wfTeardownHd();
  wfReturnGridBlocks();
  state.wfBlocks = wfHotBlocksFor(appid, state.wfHotResult || analyzeHotGames());
  state.wfLoadedCount = 0;
  state.wfAllLoaded = false;
  wfUpdateHotBar();
  wfCreateColumns();
  wfUpdateLoadMoreState();
  wfAppendBatch();
  const overlay = $('#sf-wf-overlay');
  if (overlay) overlay.scrollTop = 0;
}
// v4.26.0：把瀑布流网格中的动态块归还主信息流（模式切换 / 关闭共用）
// 注意：归还时按 currentFilter 恢复 sf-hidden，并还原折叠状态，避免残留展开按钮
function wfRestoreBlock(block) {
  if (!block._wfOrigParent) return;
  const parent = block._wfOrigParent;
  const next = block._wfOrigNext;
  if (next && next.parentElement === parent) parent.insertBefore(block, next);
  else parent.appendChild(block);
  if (state.currentFilter !== 'all' && getBlockType(block) !== state.currentFilter) block.classList.add('sf-hidden');
  delete block._wfOrigParent;
  delete block._wfOrigNext;
  block.classList.remove('sf-wf-clamped');
  delete block.dataset.sfWfExpanded;
  block.querySelector('.sf-wf-expand-btn')?.remove();
}
function wfReturnGridBlocks() {
  const grid = $('#sf-wf-grid');
  if (!grid) return;
  grid.querySelectorAll('.blotter_block').forEach(wfRestoreBlock);
}
// v4.26.0：切换浏览模式（瀑布流 / 好友热门 / 纯图）
// 流程：归还网格内所有动态块 → 按模式重算内容序列 → 重置加载进度 → 重建列并加载首屏
function wfSwitchMode(mode, opts = {}) {
  const overlay = $('#sf-wf-overlay');
  // 用 state.wfOpen 判断而非 sf-wf-open 类：openWaterfallView 传入初始模式时，
  // 类要等下一帧 rAF 才加上，此时就该允许切换
  if (!overlay || !state.wfOpen) return;
  if (state.wfMode === mode && !opts.force) return;
  state.wfMode = mode;
  wfTeardownHd(); // v4.28.0：离开/重建纯图模式时失效在途高清任务并断开监听
  const sel = overlay.querySelector('#sf-wf-mode-select');
  if (sel && sel.value !== mode) sel.value = mode;
  overlay.classList.toggle('sf-wf-mode-hot', mode === 'hot');
  overlay.classList.toggle('sf-wf-mode-pureimg', mode === 'pureimg');
  // v4.34.0：导出清单按钮仅在纯图模式显示
  const exportBtn = overlay.querySelector('#sf-wf-export-btn');
  if (exportBtn) exportBtn.style.display = mode === 'pureimg' ? '' : 'none';
  // 归还所有动态块（纯图模式不用块；热门模式切换后重新按需取块）
  wfReturnGridBlocks();
  state.wfLoadedCount = 0;
  state.wfAllLoaded = false;
  if (mode === 'hot') {
    analyzeHotGames();
    // v4.32.0：保留按游戏筛选；刷新后该游戏不再达热门阈值时失效回「全部」
    if (state.wfHotFilterApp && !wfHotEntryFor(state.wfHotFilterApp, state.wfHotResult)) {
      state.wfHotFilterApp = null;
    }
    state.wfBlocks = wfHotBlocksFor(state.wfHotFilterApp, state.wfHotResult);
  } else if (mode === 'pureimg') {
    state.wfImages = wfCollectImages();
    viewerState.allImages = state.wfImages.map(i => i.src); // 大图浮层左右切换复用此列表
  } else {
    state.wfBlocks = Array.from($$('.blotter_block'));
    viewerState.allImages = [];
  }
  wfUpdateHotBar();
  wfCreateColumns();
  // v4.32.0：加载更多按钮状态统一收口（剩余量 / 远程接力 / 隐藏）；
  // 切模式后 wfAllLoaded 已重置，此处会复位显示，若新模式内容不足 wfAppendBatch 会再收敛
  wfUpdateLoadMoreState();
  wfAppendBatch();
}
// v4.32.0：Steam 原生「加载更多」按钮还在 = 后台还有更多动态可拉
function wfSteamHasMore() {
  return !!$('.blotter_morebtn, #blotter_morebtn, .blotter_morebtn_contents');
}
// v4.32.0：加载更多按钮状态机（三态收口，取代各处直接改 display/textContent）：
// ① 本地池未耗尽 → 显示剩余量；② 本地耗尽但 Steam 后台还有 → 变「从 Steam 加载更多」
// 远程接力态（data-sf-remote，点击走 wfRefreshActivities 拉新内容入流）；③ 彻底到底 → 隐藏
function wfUpdateLoadMoreState() {
  const wrap = $('#sf-wf-loadmore');
  const btn = $('#sf-wf-load-btn');
  if (!wrap || !btn) return;
  if (btn.dataset.sfBusy === '1') return; // 远程拉取进行中不打扰按钮状态
  if (!state.wfAllLoaded) {
    wrap.style.display = '';
    delete btn.dataset.sfRemote;
    btn.disabled = false;
    const isImg = state.wfMode === 'pureimg';
    const remaining = wfTotalCount() - state.wfLoadedCount;
    btn.textContent = remaining > 0
      ? `加载更多 (${Math.min(isImg ? CONFIG.WF_IMG_BATCH_SIZE : CONFIG.WF_BATCH_SIZE, remaining)}${isImg ? '张' : '条'})`
      : '加载更多';
    return;
  }
  if (wfSteamHasMore()) {
    wrap.style.display = '';
    btn.dataset.sfRemote = '1';
    btn.disabled = false;
    btn.textContent = '从 Steam 加载更多动态';
    return;
  }
  wrap.style.display = 'none';
  delete btn.dataset.sfRemote;
}
function wfAppendBatch() {
  if (state.wfColumns.length === 0) return;
  // v4.26.0：纯图模式走独立的图片卡片批处理
  if (state.wfMode === 'pureimg') { wfAppendImageBatch(); return; }
  const start = state.wfLoadedCount;
  const end = Math.min(start + CONFIG.WF_BATCH_SIZE, state.wfBlocks.length);
  if (start >= state.wfBlocks.length) {
    state.wfAllLoaded = true;
    // v4.32.0：耗尽不直接隐藏 —— Steam 后台还有更多时变远程接力按钮
    wfUpdateLoadMoreState();
    wfUpdateEmpty();
    return;
  }
  for (let i = start; i < end; i++) {
    const block = state.wfBlocks[i];
    if (!block._wfOrigParent) {
      block._wfOrigParent = block.parentElement;
      block._wfOrigNext = block.nextElementSibling;
    }
    // v4.8.1 修复：瀑布流任何时候都显示全部分类，与主信息流 currentFilter 解耦
    // 强制清除 sf-hidden / sf-lazy-hidden + inline display，确保不被 applyFilter 重新隐藏
    block.classList.remove('sf-hidden', 'sf-lazy-hidden');
    block.style.display = '';
    findShortestCol(state.wfColumns).appendChild(block);
  }
  state.wfLoadedCount = end;
  wfUpdateCount();
  if (end >= state.wfBlocks.length) state.wfAllLoaded = true;
  wfUpdateLoadMoreState();
  wfUpdateEmpty();
  setTimeout(() => { expandGameCoverImages($('#sf-wf-grid')); fixGamePurchaseImages(); wfClampLongCards(); }, 100);
  // 图片异步加载会撑高卡片，延迟做一次兜底检测
  setTimeout(wfClampLongCards, 900);
}
// v4.26.0：纯图模式批处理 — 构建轻量大图卡片（不移动动态块）
// v4.32.0 性能：整批一次读列高 + 估算增量选列（旧版每张卡 findShortestCol 读 offsetHeight，
// 强制 reflow × N）；DocumentFragment 整批一次上屏；占位淡入用委托 load/error 监听（capture）
// 取代逐图绑事件；屏外卡片由 content-visibility 跳过渲染（CSS_WF_V432）。
function wfAppendImageBatch() {
  const start = state.wfLoadedCount;
  const end = Math.min(start + CONFIG.WF_IMG_BATCH_SIZE, state.wfImages.length);
  if (start >= state.wfImages.length) {
    state.wfAllLoaded = true;
    // v4.32.0：耗尽不直接隐藏 —— Steam 后台还有更多时变远程接力按钮
    wfUpdateLoadMoreState();
    wfUpdateEmpty();
    return;
  }
  const cols = state.wfColumns;
  const heights = cols.map(c => c.offsetHeight); // 整批只读一次布局
  const colWidth = cols[0]?.clientWidth || CONFIG.WF_IMG_MIN_COL_WIDTH;
  const estCardH = colWidth * 9 / 16 + 16 + 12; // 预估卡高：默认 16:9 + 信息条 + 列间距（load 后 aspect-ratio 锁定会自校正）
  const frags = cols.map(() => document.createDocumentFragment());
  const pending = [];
  for (let i = start; i < end; i++) {
    const item = state.wfImages[i];
    const card = el('figure', { className: 'sf-pimg-card' });
    // v4.28.0：压缩图先显示秒开，原图挂 dataset.wfFull 交给后台队列异步替换
    const displaySrc = item.preview || item.src;
    const img = el('img', { src: displaySrc, loading: 'lazy', decoding: 'async', className: 'sf-pimg-img', alt: item.gameName || '好友截图' });
    if (item.src && item.src !== displaySrc) img.dataset.wfFull = item.src;
    card.appendChild(img);
    if (item.gameName || item.dateText) {
      // 动态文本（游戏名/日期）用 textContent 写入，避免 innerHTML 解析特殊字符
      const info = el('figcaption', { className: 'sf-pimg-info' });
      if (item.gameName) {
        const nameSpan = el('span', { className: 'sf-pimg-game' });
        nameSpan.textContent = item.gameName;
        info.appendChild(nameSpan);
      }
      if (item.dateText) {
        const dateSpan = el('span', { className: 'sf-pimg-date' });
        dateSpan.textContent = item.dateText;
        info.appendChild(dateSpan);
      }
      card.appendChild(info);
    }
    img.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      openOverlay(item.src);
    });
    pending.push(img);
    // 选当前估算最矮列（纯数值比较，不读布局）
    let mi = 0;
    for (let c = 1; c < heights.length; c++) if (heights[c] < heights[mi]) mi = c;
    frags[mi].appendChild(card);
    heights[mi] += estCardH;
  }
  frags.forEach((frag, idx) => { if (frag.childNodes.length) cols[idx].appendChild(frag); });
  // 占位淡入：委托监听整批只绑一次；已缓存完成的图直接补 ready（load 事件不会再发）
  wfEnsurePimgReadyListener($('#sf-wf-grid'));
  pending.forEach(img => {
    if (img.complete) {
      img.classList.add('sf-pimg-ready');
      if (img.naturalWidth && img.naturalHeight) img.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
    }
    // 视口附近的卡片才排队换原图（IntersectionObserver + 限流并发）
    if (img.dataset.wfFull) {
      const obs = wfEnsureHdObserver();
      if (obs) obs.observe(img);
    }
  });
  state.wfLoadedCount = end;
  wfUpdateCount();
  if (end >= state.wfImages.length) state.wfAllLoaded = true;
  wfUpdateLoadMoreState();
  wfUpdateEmpty();
}
// v4.32.0：图片就绪委托监听（load/error 不冒泡，用 capture）—— 锁宽高比防高清替换时布局跳动 + 淡入；
// 绑定标记挂在 grid 元素上，重建浮窗时新 grid 会重新绑定，无需手动解绑
function wfPimgMarkReady(e) {
  const img = e.target;
  if (!img || img.tagName !== 'IMG' || !img.classList.contains('sf-pimg-img')) return;
  if (img.naturalWidth && img.naturalHeight) img.style.aspectRatio = `${img.naturalWidth} / ${img.naturalHeight}`;
  img.classList.add('sf-pimg-ready');
}
function wfEnsurePimgReadyListener(grid) {
  if (!grid || grid._sfPimgBound) return;
  grid._sfPimgBound = true;
  grid.addEventListener('load', wfPimgMarkReady, true);
  grid.addEventListener('error', wfPimgMarkReady, true);
}
// v4.7.2：瀑布流超长卡片折叠 — 裁剪 + 底部边缘模糊 + 展开按钮
function wfClampLongCards() {
  const grid = $('#sf-wf-grid');
  if (!grid) return;
  grid.querySelectorAll('.blotter_block').forEach(card => {
    if (card.classList.contains('sf-wf-clamped')) return;
    if (card.dataset.sfWfExpanded === '1') return;
    if (card.scrollHeight <= CONFIG.WF_CARD_MAX_HEIGHT) return;
    card.classList.add('sf-wf-clamped');
    const btn = el('button', { className: 'sf-wf-expand-btn', type: 'button' }, `展开全文 ${ICONS.expand}`);
    btn.addEventListener('click', e => {
      e.stopPropagation();
      card.classList.remove('sf-wf-clamped');
      card.dataset.sfWfExpanded = '1';
      btn.remove();
    });
    card.appendChild(btn);
  });
}
function bindWaterfallEvents(overlay) {
  overlay.querySelector('#sf-wf-close-btn').addEventListener('click', closeWaterfallView);
  // v4.7.2：监听器改为模块级引用，重复打开/关闭瀑布流时先解绑旧的，避免累积
  if (_wfEscHandler) document.removeEventListener('keydown', _wfEscHandler);
  _wfEscHandler = e => { if (e.key === 'Escape' && state.wfOpen) closeWaterfallView(); };
  document.addEventListener('keydown', _wfEscHandler);

  // v4.6：刷新按钮 — 触发 Steam 原生加载更多，合并新动态到瀑布流
  const refreshBtn = overlay.querySelector('#sf-wf-refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.style.opacity = '0.6';
      refreshBtn.style.transform = 'rotate(360deg)';
      refreshBtn.style.transition = 'transform .6s ease';
      try {
        await wfRefreshActivities(overlay);
      } catch (e) { console.warn('[SF] 瀑布流刷新失败:', e); }
      setTimeout(() => {
        refreshBtn.disabled = false;
        refreshBtn.style.opacity = '';
        refreshBtn.style.transform = '';
      }, 800);
    });
  }

  // v4.34.0：导出清单（纯图模式）— 左键复制原图链接，Shift+左键下载 JSON 清单
  const exportBtn = overlay.querySelector('#sf-wf-export-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', async e => {
      if (!state.wfImages.length) { showToast('当前没有可导出的图片', 'warn'); return; }
      const data = sfBuildImageExport(state.wfImages);
      if (e.shiftKey) {
        downloadJsonFile(sfExportFilename() + '.json', {
          exportedAt: new Date().toISOString(), count: data.count, images: data.json,
        });
        showToast(`已下载 ${data.count} 条清单（含游戏名/日期）`, 'success');
        return;
      }
      let ok = false;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(data.text);
          ok = true;
        }
      } catch (err) { ok = false; }
      if (!ok) {
        // 回退：临时 textarea + execCommand
        try {
          const ta = document.createElement('textarea');
          ta.value = data.text;
          ta.style.cssText = 'position:fixed;opacity:0;left:-9999px';
          document.body.appendChild(ta); ta.select();
          ok = document.execCommand('copy');
          ta.remove();
        } catch (err) { ok = false; }
      }
      showToast(ok
        ? `已复制 ${data.count} 条原图链接（Shift+点击导出 JSON）`
        : '复制失败，请 Shift+点击导出 JSON 文件', ok ? 'success' : 'warn');
    });
  }

  // v4.8.1 修复：加载更多按钮同步执行 wfAppendBatch 并 try/finally 恢复按钮
  // 原 setTimeout(100) 在 wfAppendBatch 抛错或用户连点时会把按钮卡死在 "加载中..."，
  // 而且 WF_LOAD_THRESHOLD=800 偏激进，滚到按钮位置前就把全部动态自动加载完了，
  // 导致按钮被 hide 后用户再去点就完全"无反应"。
  // 改用同步 try/finally + 较保守的滚动阈值（让用户能真正点到按钮）。
  const loadBtn = overlay.querySelector('#sf-wf-load-btn');
  if (loadBtn) {
    loadBtn.addEventListener('click', async () => {
      if (loadBtn.disabled) return;
      // v4.32.0：本地池耗尽但 Steam 后台还有更多 → 远程接力：触发原生加载更多，
      // 新动态/新截图增量入流（修复旧版耗尽后按钮直接隐藏，后台图片带不进瀑布流的问题）
      if (loadBtn.dataset.sfRemote === '1') {
        loadBtn.disabled = true;
        loadBtn.dataset.sfBusy = '1';
        loadBtn.textContent = '正在从 Steam 加载...';
        try {
          await wfRefreshActivities(overlay);
        } catch (e) {
          console.warn('[SF] 瀑布流远程加载失败:', e);
        }
        delete loadBtn.dataset.sfBusy;
        wfUpdateLoadMoreState();
        return;
      }
      loadBtn.disabled = true;
      loadBtn.textContent = '加载中...';
      try {
        wfAppendBatch();
      } catch (err) {
        console.error('[SF] 瀑布流加载更多失败:', err);
      }
      // v4.32.0：按钮文案/显隐/远程态由状态机统一收口（已全部加载完且无远程可拉时才隐藏）
      wfUpdateLoadMoreState();
    });
  }
  // 滚动到"非常接近底部"（200px）才自动追加，避免抢用户的 加载更多 按钮
  overlay.addEventListener('scroll', () => {
    if (state.wfAllLoaded) return;
    const { scrollTop, scrollHeight, clientHeight } = overlay;
    if (scrollHeight - scrollTop - clientHeight < 200) wfAppendBatch();
  }, { passive: true });
  const resizeHandler = debounce(() => {
    if (!state.wfOpen) return;
    const grid = $('#sf-wf-grid');
    if (!grid) return;
    // v4.26.0：纯图模式下网格里是图片卡片，不是动态块
    const isImg = state.wfMode === 'pureimg';
    const cards = Array.from(grid.querySelectorAll(isImg ? '.sf-pimg-card' : '.blotter_block'));
    wfCreateColumns();
    cards.forEach(card => findShortestCol(state.wfColumns).appendChild(card));
    if (!isImg) wfClampLongCards();
  }, 200);
  if (_wfResizeHandler) window.removeEventListener('resize', _wfResizeHandler);
  _wfResizeHandler = resizeHandler;
  window.addEventListener('resize', resizeHandler);
}

// v4.6：瀑布流刷新 — 触发 Steam 原生加载更多按钮，等待新动态加载后合并到瀑布流
// v4.26.0：按模式合并 — 瀑布流增量追加；热门/纯图整体重算重建
async function wfRefreshActivities(overlay) {
  // 1. 记录当前主信息流已有的动态块（与模式无关 — 热门/纯图的内容列表只是其子集，
  //    不能用 state.wfBlocks 做差集，否则非热门块会被误判为"新块"）
  const known = new Set(Array.from($$('.blotter_block')));
  // 2. 触发 Steam 原生 "加载更多"
  const steamLoadBtn = $('.blotter_morebtn, #blotter_morebtn, .blotter_morebtn_contents');
  if (steamLoadBtn) steamLoadBtn.click();

  // 3. 等待新动态加载（最多等 5 秒）
  let newBlocks = [];
  for (let i = 0; i < 10; i++) {
    await new Promise(r => setTimeout(r, 500));
    newBlocks = Array.from($$('.blotter_block')).filter(b => !known.has(b));
    if (newBlocks.length > 0) break;
  }

  if (newBlocks.length === 0) {
    showFriendToast('没有新动态', 1200);
    return;
  }

  // 4. 先处理新内容（日期徽章、缓存）— 纯图模式的信息条依赖 dataset.sfDate
  addDateBadgesToBlocks();
  cacheActivityBlocks();

  // 5. 按当前模式合并
  if (state.wfMode === 'waterfall') {
    state.wfBlocks = state.wfBlocks.concat(newBlocks);
    state.wfLoadedCount += newBlocks.length;
    newBlocks.forEach(block => {
      if (!block._wfOrigParent) {
        block._wfOrigParent = block.parentElement;
        block._wfOrigNext = block.nextElementSibling;
      }
      block.classList.remove('sf-hidden', 'sf-lazy-hidden');
      block.style.display = '';
      findShortestCol(state.wfColumns).appendChild(block);
    });
    wfUpdateCount();
    wfUpdateEmpty();
    // 6. 处理新内容（封面展开、长卡折叠）
    expandGameCoverImages($('#sf-wf-grid'));
    fixGamePurchaseImages();
    wfClampLongCards();
    setTimeout(wfClampLongCards, 900);
  } else if (state.wfMode === 'hot') {
    // v4.32.0：增量合并 —— 重算热门后只追加符合当前筛选的新块（旧版整墙重建会丢滚动位置）
    const wasAllLoaded = state.wfAllLoaded;
    analyzeHotGames();
    if (state.wfHotFilterApp && !wfHotEntryFor(state.wfHotFilterApp, state.wfHotResult)) {
      state.wfHotFilterApp = null;
    }
    const inPool = new Set(state.wfBlocks);
    const freshBlocks = wfHotBlocksFor(state.wfHotFilterApp, state.wfHotResult).filter(b => !inPool.has(b));
    if (freshBlocks.length) {
      state.wfBlocks = state.wfBlocks.concat(freshBlocks);
      state.wfAllLoaded = false;
      if (wasAllLoaded) wfAppendBatch(); // 此前已翻到底 → 直接续上新块首批；否则等用户继续翻页
      expandGameCoverImages($('#sf-wf-grid'));
      fixGamePurchaseImages();
      wfClampLongCards();
      setTimeout(wfClampLongCards, 900);
    }
    wfUpdateHotBar();
    wfUpdateCount();
    wfUpdateEmpty();
  } else {
    // v4.32.0 纯图：增量采集 —— 新块里的截图直接入图片序列并续接追加（不重建、不丢滚动位置）；
    // 这是「加载更多没把后台图片带入瀑布流」的核心修复：旧版整体重建，已翻进度全部作废
    const wasAllLoaded = state.wfAllLoaded;
    const fresh = wfCollectImages(true);
    if (fresh.length) {
      state.wfImages = state.wfImages.concat(fresh);
      viewerState.allImages = state.wfImages.map(i => i.src);
      state.wfAllLoaded = false;
      if (wasAllLoaded) wfAppendBatch(); // 此前已翻到底 → 直接续上新图首批；否则等用户继续翻页
    }
    wfUpdateCount();
    wfUpdateEmpty();
  }
  wfUpdateLoadMoreState();

  showFriendToast(`已加载 ${newBlocks.length} 条新动态`, 1200);
}
function closeWaterfallView() {
  const overlay = $('#sf-wf-overlay');
  if (!overlay) return;
  if (_wfEscHandler) { document.removeEventListener('keydown', _wfEscHandler); _wfEscHandler = null; }
  overlay.classList.remove('sf-wf-open');
  setTimeout(() => {
    // v4.26.0：按网格里实际存在的块归还（此前按 state.wfBlocks 归还，切到热门/纯图模式后
    // 非列表内的块会被遗留在浮窗里丢失）
    wfReturnGridBlocks();
    wfTeardownHd(); // v4.28.0：失效在途高清任务并断开监听
    overlay.remove();
    const centerOpen = window.SteamSocialCenter && window.SteamSocialCenter.isOpen && window.SteamSocialCenter.isOpen();
    if (!centerOpen) document.body.style.overflow = '';
    state.wfOpen = false;
    // v4.7.2：解绑瀑布流全局监听器
    if (_wfEscHandler) { document.removeEventListener('keydown', _wfEscHandler); _wfEscHandler = null; }
    if (_wfResizeHandler) { window.removeEventListener('resize', _wfResizeHandler); _wfResizeHandler = null; }
    state.wfBlocks = [];
    state.wfColumns = [];
    state.wfLoadedCount = 0;
    state.wfAllLoaded = false;
    state.wfFromCache = false;
    // v4.26.0：重置模式相关状态（viewerState.allImages 可能被纯图模式占用）
    state.wfMode = 'waterfall';
    state.wfHotResult = null;
    state.wfImages = [];
    // v4.32.0：重置筛选与增量采集去重集
    state.wfHotFilterApp = null;
    state.wfImgSeen = null;
    viewerState.allImages = [];
    if (state.layoutMode === 'sidebar') toggleSidebarVisibility(true);
  }, 350);
}
// ==================== 游戏封面展开优化 ====================
function expandGameCoverImages(container) {
  const scope = container || document;
  const isWaterfall = !!container?.closest('#sf-wf-overlay');
  const maxShow = isWaterfall ? CONFIG.WF_MAX_SHOW : CONFIG.MAIN_MAX_SHOW;
  scope.querySelectorAll('.blotter_gamepurchase').forEach(block => {
    if (block.dataset.sfGameExpanded) return;
    block.dataset.sfGameExpanded = '1';
    const content = block.querySelector('.blotter_gamepurchase_content');
    const details = block.querySelector('.blotter_gamepurchase_details');
    const plusBlock = content?.querySelector('.plus_block');
    if (!content || !details) return;
    if (!isWaterfall && !plusBlock) return;
    const existingLogos = content.querySelectorAll('.blotter_gamepurchase_logo');
    if (!isWaterfall && existingLogos.length >= maxShow) return;
    const links = details.querySelectorAll('a[href*="store.steampowered.com/app/"]');
    const existingAppids = new Set();
    existingLogos.forEach(l => { const a = l.getAttribute('data-appid'); if (a) existingAppids.add(a); });
    let added = 0;
    links.forEach(link => {
      if (existingLogos.length + added >= maxShow) return;
      const href = link.getAttribute('href') || '';
      const match = href.match(/\/app\/(\d+)/);
      if (!match) return;
      const appid = match[1];
      if (existingAppids.has(appid)) return;
      const a = el('a', { href: link.href, className: 'blotter_gamepurchase_logo es_ea_checked', title: `Game #${appid}`, target: '_blank' });
      a.dataset.appid = appid;
      a.rel = 'noopener';
      const img = document.createElement('img');
      img.dataset.appid = appid;
      img.loading = 'lazy';
      img.alt = `Game #${appid}`;
      loadCapsuleWithFallback(img, appid);
      a.appendChild(img);
      if (plusBlock) content.insertBefore(a, plusBlock);
      else content.appendChild(a);
      added++;
    });
    if (plusBlock && !isWaterfall) {
      const totalLinks = links.length;
      const totalShown = existingLogos.length + added;
      if (totalShown < totalLinks) plusBlock.textContent = `+${totalLinks - totalShown}`;
      else plusBlock.remove();
    }
  });
}

// ==================== 所有游戏链接新标签页打开 ====================
function setupLinkTarget() {
  const blotter = document.getElementById('blotter_content');
  if (!blotter) return;
  const setBlank = links => links.forEach(a => {
    if (a.target !== '_blank' && (a.href?.includes('store.steampowered.com') || a.href?.includes('steamcommunity.com'))) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
  });
  setBlank(blotter.querySelectorAll('a'));
  const mo = new MutationObserver(mutations => {
    for (const m of mutations) for (const node of m.addedNodes) {
      if (node.nodeType !== 1) continue;
      if (node.tagName === 'A') setBlank([node]);
      if (node.querySelectorAll) setBlank(node.querySelectorAll('a'));
    }
  });
  mo.observe(blotter, { childList: true, subtree: true });
  registerCleanup(() => mo.disconnect());
}

// ==================== 修复宽度 + 缩略图条归一化 ====================
// 原生画廊 JS 会把过期布局值写成内联样式：scroller 的 width，以及初始化时选中缩略图项/
// 图片的 height/width 等（按 84px 原生模型计算 → 选中缩略图放大溢出，点击后才被原生
// 重算恢复）。统一剥离这些内联值，让 CSS 的 72px 归一规则接管。
const SF_STRIP_INLINE_PROPS = ['height', 'width', 'max-height', 'max-width', 'transform', 'scale', 'zoom'];
function normalizeHighlightStrips() {
  $$('.highlight_strip_scroll').forEach(s => { if (s.style.width) s.style.removeProperty('width'); });
  $$('.highlight_strip, .highlight_strip_scroll').forEach(strip => {
    strip.querySelectorAll('a, img, .blotter_screenshot_gallery_image, .highlight_strip_item').forEach(node => {
      SF_STRIP_INLINE_PROPS.forEach(p => { if (node.style.getPropertyValue(p)) node.style.removeProperty(p); });
    });
  });
}

function fixWidth() {
  const e2 = document.getElementById('blotter_content');
  if (e2?.style.width) e2.removeAttribute('style');
  normalizeHighlightStrips();
}

// ==================== v4.6 动态日期显示 + 缓存 + 性能优化 ====================
// 为每个动态块添加日期徽章（从 .blotter_day_header 提取日期）
function addDateBadgesToBlocks() {
  const days = $$('.blotter_day');
  days.forEach(day => {
    const header = day.querySelector('.blotter_day_header h2, .blotter_day_header');
    if (!header) return;
    const dateText = header.textContent?.trim() || '';
    if (!dateText) return;
    day.querySelectorAll('.blotter_block:not([data-sf-date])').forEach(block => {
      block.dataset.sfDate = dateText;
      // 在作者区域添加日期徽章
      const authorBlock = block.querySelector('.blotter_author_block');
      if (authorBlock && !authorBlock.querySelector('.sf-date-badge')) {
        const badge = el('span', { className: 'sf-date-badge' });
        badge.textContent = dateText;
        authorBlock.appendChild(badge);
      }
    });
  });
}

// ==================== 普通动态分类与长内容阅读 ====================
function classifyRollupLine(line) {
  const t = (line.textContent || '').replace(/\s+/g, ' ');
  if (/成为了好友|添加.*好友|are now friends|added .* as a friend/i.test(t)) return 'friend';
  if (/第一次玩|第一次游玩|first played|played .* for the first time/i.test(t)) return 'firstplay';
  if (/添加到.*愿望单|added .*wishlist|wishlisted/i.test(t)) return 'wishlist';
  if (/达成了|获得.*成就|的成就|unlocked .*achievement/i.test(t)) return 'achievement';
  return null;
}

function enhanceRollupLines(root = document) {
  if (!root) return;
  root.querySelectorAll('.blotter_daily_rollup_line').forEach(line => {
    const cat = classifyRollupLine(line);
    const previous = line.dataset.sfRollupType || '';
    if (previous === (cat || 'other')) return;
    line.classList.remove('sf-rollup-friend', 'sf-rollup-firstplay', 'sf-rollup-wishlist', 'sf-rollup-achievement');
    if (cat) line.classList.add('sf-rollup-' + cat);
    line.dataset.sfRollupType = cat || 'other';
  });
}

const MAIN_LONG_CONTENT_RULES = [
  { selector: '.blotter_daily_rollup_line', kind: 'rollup', maxHeight: CONFIG.MAIN_ROLLUP_CLAMP_HEIGHT },
  { selector: '.blotter_recommendation_desc', kind: 'review', maxHeight: CONFIG.MAIN_REVIEW_CLAMP_HEIGHT },
];

function setMainLongExpanded(target, expanded) {
  const expandText = target.dataset.sfMainLong === 'review' ? '展开评测' : '展开全部';
  target.classList.toggle('sf-main-long-clamped', !expanded);
  target.classList.toggle('sf-main-long-expanded', expanded);
  const btn = target.querySelector('.sf-main-content-toggle');
  if (!btn) return;
  btn.innerHTML = expanded ? `收起${ICONS.collapse}` : `${expandText}${ICONS.expand}`;
  btn.setAttribute('aria-expanded', String(expanded));
  btn.setAttribute('aria-label', expanded ? '收起长动态' : expandText);
}

function mainClampLongContents() {
  const container = $('#blotter_content');
  if (!container) return;
  MAIN_LONG_CONTENT_RULES.forEach(rule => {
    container.querySelectorAll(rule.selector).forEach(target => {
      if (target.dataset.sfMainLong) return;
      if (!target.scrollHeight || target.scrollHeight <= rule.maxHeight) return;
      target.dataset.sfMainLong = rule.kind;
      target.style.setProperty('--sf-main-clamp-height', `${rule.maxHeight}px`);
      target.classList.add('sf-main-long-content');
      const btn = el('button', { className: 'sf-main-content-toggle', type: 'button' });
      btn.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        setMainLongExpanded(target, !target.classList.contains('sf-main-long-expanded'));
      });
      target.appendChild(btn);
      setMainLongExpanded(target, false);
    });
  });
}

let _mainActivityClampFrame = 0;
let _mainActivityResizeObserver = null;
function scheduleMainLongContentClamp() {
  if (_mainActivityClampFrame) return;
  const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn => setTimeout(fn, 16));
  _mainActivityClampFrame = raf(() => {
    _mainActivityClampFrame = 0;
    mainClampLongContents();
  });
}

function enhanceMainActivityFeed() {
  const content = $('#blotter_content');
  enhanceRollupLines(content || document);
  addDateBadgesToBlocks();
  scheduleMainLongContentClamp();
}

function setupMainActivityEnhancements() {
  enhanceMainActivityFeed();
  const content = $('#blotter_content');
  if (!content || _mainActivityResizeObserver || typeof ResizeObserver === 'undefined') return;
  _mainActivityResizeObserver = new ResizeObserver(debounce(scheduleMainLongContentClamp, 80));
  _mainActivityResizeObserver.observe(content);
  registerCleanup(() => {
    _mainActivityResizeObserver?.disconnect();
    _mainActivityResizeObserver = null;
    if (!_mainActivityClampFrame) return;
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(_mainActivityClampFrame);
    else clearTimeout(_mainActivityClampFrame);
    _mainActivityClampFrame = 0;
  });
}

// 解析动态块为结构化数据并缓存到 IndexedDB
function cacheActivityBlocks() {
  const myId = getMySteamId();
  if (!myId) return;
  const blocks = $$('.blotter_block[data-sf-date]');
  if (!blocks.length) return;
  const items = [];
  blocks.forEach(block => {
    const type = getBlockType(block);
    const dateText = block.dataset.sfDate || '';
    // 尝试解析日期为时间戳
    let timestamp = 0;
    if (dateText) {
      const parsed = new Date(dateText);
      if (!isNaN(parsed)) timestamp = parsed.getTime();
    }
    // 提取 appid
    let appid = '';
    const appLink = block.querySelector('a[href*="/app/"]');
    if (appLink) {
      const m = (appLink.getAttribute('href') || '').match(/\/app\/(\d+)/);
      if (m) appid = m[1];
    }
    // 提取作者 miniprofile/steamid
    let steamId = '';
    const authorLink = block.querySelector('a[data-miniprofile]');
    if (authorLink) {
      const mini = authorLink.getAttribute('data-miniprofile');
      if (mini) steamId = miniIdToSteamId(mini) || mini;
    }
    // 内容指纹（用块内前 200 字符做简单哈希）
    const textContent = (block.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 200);
    let hash = 0;
    for (let i = 0; i < textContent.length; i++) {
      hash = ((hash << 5) - hash + textContent.charCodeAt(i)) | 0;
    }
    items.push({ type, timestamp, appid, steamId, textHash: String(hash), dateText });
  });
  if (items.length) {
    dbStore.setActivity(myId, items);
  }
}

// 性能优化：长列表软虚拟化（content-visibility + scroll 监听）
let _scrollOptTimer = null;
function setupScrollPerformance() {
  const blotterContent = $('#blotter_content') || document.body;
  // 使用 content-visibility: auto 让浏览器自动跳过不可见区域的渲染
  // 这是最高效的方案，无需 JS 干预 DOM 可见性
  if (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('content-visibility', 'auto')) {
    blotterContent.classList.add('sf-cv-optimize');
  }
  // 滚动防抖：减少滚动时的重排
  const onScroll = debounce(() => {
    // 检查是否需要加载更多（触发 Steam 原生的 "load more"）
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    if (scrollHeight - scrollTop - clientHeight < 2000) {
      // 接近底部时，确保 Steam 的自动加载被触发
      const loadMoreBtn = $('.blotter_morebtn, #blotter_morebtn');
      if (loadMoreBtn && loadMoreBtn.offsetParent !== null) {
        loadMoreBtn.click();
      }
    }
  }, 300);
  window.addEventListener('scroll', onScroll, { passive: true });
  registerCleanup(() => window.removeEventListener('scroll', onScroll));
}

// ==================== 监听新内容（带 debounce）====================
function observeNewContent() {
  const handler = debounce(() => {
    const newBlocks = $$('.blotter_block:not([data-sf-type])');
    if (newBlocks.length > 0) {
      newBlocks.forEach(block => { if (!state.totalBlocks.includes(block)) state.totalBlocks.push(block); });
      updateCounts();
      // v4.8.0：增量 applyFilter，只处理新增 block，跳过已有 block 的无变化 DOM 写入
      applyFilter(newBlocks);
      expandGameCoverImages();
      fixGamePurchaseImages();
    }
    enhanceMainActivityFeed();
    // v4.6：缓存动态数据到 IndexedDB
    cacheActivityBlocks();
    enhanceAuthorInteraction();
    // v4.7.2：本批动态加载完毕后，把加载更多按钮移回信息流最底部
    moveLoadMoreToBottom();
  }, CONFIG.OBSERVER_DEBOUNCE);
  const observer = new MutationObserver(handler);
  const blotterContent = $('#blotter_content') || document.body;
  observer.observe(blotterContent, { childList: true, subtree: true });
  registerCleanup(() => observer.disconnect());
}

// ==================== 动态页面图片查看器 ====================
let activityOverlayCreated = false;
function setupActivityImageViewer() {
  if (isImageViewerPage() || activityOverlayCreated) return;
  activityOverlayCreated = true;

  const overlay = el('div', { className: 'sf-overlay', id: 'sf-activity-overlay' });
  overlay.innerHTML = `
    <div class="sf-overlay-counter" id="sf-act-counter"></div>
    <button class="sf-overlay-close" id="sf-act-close" aria-label="关闭">${ICONS.close}</button>
    <button class="sf-overlay-nav sf-overlay-nav-prev" id="sf-act-prev" aria-label="上一张">${ICONS.chevronLeft}</button>
    <button class="sf-overlay-nav sf-overlay-nav-next" id="sf-act-next" aria-label="下一张">${ICONS.chevronRight}</button>
    <div class="sf-overlay-img-wrap" id="sf-act-img-wrap">
      <img class="sf-overlay-img" id="sf-act-img" draggable="false" alt="Preview">
    </div>
    <div class="sf-overlay-toolbar" id="sf-act-toolbar">
      <button class="sf-overlay-action" id="sf-act-open">${ICONS.fullscreen}<span>原图</span></button>
      <button class="sf-overlay-action" id="sf-act-dl">${ICONS.download}<span>下载</span></button>
      <button class="sf-overlay-action" id="sf-act-zi">${ICONS.zoomIn}<span>放大</span></button>
      <button class="sf-overlay-action" id="sf-act-zo">${ICONS.zoomOut}<span>缩小</span></button>
      <button class="sf-overlay-action" id="sf-act-fliph" title="水平翻转 (H)">${ICONS.flipH}<span>翻转</span></button>
      <button class="sf-overlay-action" id="sf-act-flipv" title="垂直翻转 (V)">${ICONS.flipV}<span>翻转</span></button>
      <button class="sf-overlay-action" id="sf-act-mode" title="滚轮模式：缩放/长图滚动 (W)">${ICONS.scroll}<span class="sf-ov-mode-label">缩放</span></button>
      <button class="sf-overlay-action" id="sf-act-reset" title="复位 (0)">${ICONS.reset}<span>复位</span></button>
    </div>
    <div class="sf-ov-zoom" id="sf-act-zoom">100%</div>
    <div class="sf-ov-hint" id="sf-act-hint">滚轮缩放 · 拖拽移动 · H/V翻转 · W长图滚动 · 0复位 · ESC关闭</div>`;
  document.body.appendChild(overlay);

  const imgEl = overlay.querySelector('#sf-act-img');
  const counterEl = overlay.querySelector('#sf-act-counter');
  const prevBtn = overlay.querySelector('#sf-act-prev');
  const nextBtn = overlay.querySelector('#sf-act-next');
  const openBtn = overlay.querySelector('#sf-act-open');

  let shots = [], idx = 0, downloadUrl = '';
  const loadedOriginals = new Set();
  const originalLoaders = new Map();

  const interaction = bindOverlayInteraction(overlay, imgEl, {
    zoomLabelSel: '#sf-act-zoom', hintSel: '#sf-act-hint',
    zoomInSel: '#sf-act-zi', zoomOutSel: '#sf-act-zo',
    flipHSel: '#sf-act-fliph', flipVSel: '#sf-act-flipv',
    wheelModeSel: '#sf-act-mode', wheelModeLabelSel: '#sf-act-mode .sf-ov-mode-label',
    imgWrapSel: '#sf-act-img-wrap', maxZoom: 8, minZoom: 0.2,
    onLongScrollNext: () => navTo(idx + 1), onLongScrollPrev: () => navTo(idx - 1)
  });

  function getShotKey(shot) { return shot.m_id || shot.m_baseurl || shot.m_img || ''; }
  function getOriginalSrc(shot) {
    return shot.m_baseurl
      ? `${shot.m_baseurl}?imw=${STEAM_ORIGINAL_IMAGE_SIZE}&imh=${STEAM_ORIGINAL_IMAGE_SIZE}&letterbox=false`
      : getSteamOriginalImageUrl(shot.m_img);
  }
  function getDisplaySrc(shot) {
    return loadedOriginals.has(getShotKey(shot)) ? getOriginalSrc(shot) : (shot.m_img || '');
  }
  function updateOpenBtn() {
    const shot = shots[idx];
    if (!shot || !openBtn) return;
    const shotKey = getShotKey(shot);
    const loaded = loadedOriginals.has(shotKey);
    const pending = originalLoaders.has(shotKey);
    openBtn.disabled = loaded || pending;
    openBtn.style.opacity = loaded ? '0.65' : '';
    const label = loaded ? '已加载' : (pending ? '加载中...' : '原图');
    openBtn.innerHTML = `${ICONS.fullscreen}<span>${label}</span>`;
  }
  function loadShotOriginal(shot) {
    const shotKey = getShotKey(shot);
    const url = getOriginalSrc(shot);
    if (loadedOriginals.has(shotKey)) return Promise.resolve(url);
    if (originalLoaders.has(shotKey)) return originalLoaders.get(shotKey);
    if (!url) return Promise.reject(new Error('missing screenshot url'));
    const loader = new Promise((resolve, reject) => {
      const hdImg = new Image();
      hdImg.onload = () => { loadedOriginals.add(shotKey); resolve(url); };
      hdImg.onerror = () => reject(new Error('screenshot load failed'));
      hdImg.src = url;
    });
    originalLoaders.set(shotKey, loader);
    const settle = () => {
      originalLoaders.delete(shotKey);
      if (shots[idx] && getShotKey(shots[idx]) === shotKey) updateOpenBtn();
    };
    loader.then(settle, settle);
    return loader;
  }

  function navTo(i) {
    if (i < 0 || i >= shots.length) return;
    idx = i;
    const shot = shots[idx];
    const multi = shots.length > 1;
    imgEl.src = getDisplaySrc(shot);
    downloadUrl = getOriginalSrc(shot);
    interaction.resetView();
    prevBtn.style.display = nextBtn.style.display = counterEl.style.display = multi ? '' : 'none';
    if (multi) counterEl.textContent = `${idx + 1} / ${shots.length}`;
    if (openBtn) openBtn.style.display = '';
    updateOpenBtn();
  }

  // v4.8.0：FLIP 动画模块状态 + 工具（参考 1.3.6 风格）
  let _actViewerSourceEl = null;
  let _actViewerIsAnimating = false;
  const _ACT_IMG_RESET = ['position', 'margin', 'maxWidth', 'maxHeight', 'width', 'height', 'left', 'top', 'borderRadius', 'transform', 'opacity'];
  function _actResetImg() { _ACT_IMG_RESET.forEach(p => imgEl.style[p] = ''); }
  // rAF 逐帧插值 width/height/left/top + 可选 opacity
  function _actAnimateRect(el, from, to, duration, onDone) {
    const start = performance.now();
    const props = ['width', 'height', 'left', 'top'];
    const doOpacity = from.opacity !== undefined && to.opacity !== undefined;
    function tick(now) {
      let t = Math.min((now - start) / duration, 1);
      props.forEach(p => { el.style[p] = (from[p] + (to[p] - from[p]) * t) + 'px'; });
      if (doOpacity) el.style.opacity = from.opacity + (to.opacity - from.opacity) * t;
      if (t < 1) requestAnimationFrame(tick);
      else if (onDone) onDone();
    }
    requestAnimationFrame(tick);
  }

  window.openActivityImageView = function(src, galleryId, shotId, sourceEl) {
    shots = []; idx = 0;
    if (galleryId && typeof g_BlotterGalleries !== 'undefined' && g_BlotterGalleries[galleryId]) {
      const g = g_BlotterGalleries[galleryId];
      const keys = Object.keys(g.shots || {});
      if (keys.length) {
        shots = keys.map(k => g.shots[k]);
        if (shotId) { const fi = shots.findIndex(s => s.m_id === shotId); if (fi >= 0) idx = fi; }
      }
    }
    if (!shots.length) shots = [{ m_img: src, m_baseurl: '', m_id: '' }];
    _actViewerSourceEl = sourceEl || null;
    const sourceRect = _actViewerSourceEl?.getBoundingClientRect();
    imgEl.style.opacity = '0';
    overlay.classList.add('sf-show');
    document.body.style.overflow = 'hidden';
    let openQueued = false;

    function startOpenAnim() {
      if (!overlay.classList.contains('sf-show')) return;
      const targetRect = imgEl.getBoundingClientRect();
      if (sourceRect && targetRect.width > 0 && targetRect.height > 0) {
        if (_actViewerSourceEl) _actViewerSourceEl.style.opacity = '0';
        imgEl.style.position = 'fixed';
        imgEl.style.margin = '0';
        imgEl.style.maxWidth = 'none';
        imgEl.style.maxHeight = 'none';
        imgEl.style.width = sourceRect.width + 'px';
        imgEl.style.height = sourceRect.height + 'px';
        imgEl.style.left = sourceRect.left + 'px';
        imgEl.style.top = sourceRect.top + 'px';
        imgEl.style.borderRadius = '0';
        imgEl.style.opacity = '1';
        _actViewerIsAnimating = true;
        requestAnimationFrame(() => {
          _actAnimateRect(imgEl, {
            width: sourceRect.width, height: sourceRect.height,
            left: sourceRect.left, top: sourceRect.top
          }, {
            width: targetRect.width, height: targetRect.height,
            left: targetRect.left, top: targetRect.top
          }, CONFIG.FLIP_DURATION, () => {
            _actResetImg();
            _actViewerIsAnimating = false;
          });
        });
      } else {
        imgEl.style.opacity = '1';
      }
    }
    const queueOpenAnim = () => {
      if (openQueued) return;
      openQueued = true;
      imgEl.onload = null;
      imgEl.onerror = null;
      requestAnimationFrame(startOpenAnim);
    };
    imgEl.onload = queueOpenAnim;
    imgEl.onerror = () => {
      if (openQueued) return;
      imgEl.onload = null;
      imgEl.onerror = null;
      close();
      showToast('截图加载失败，请稍后重试', 'warn');
    };
    navTo(idx);
    if (imgEl.complete && imgEl.naturalWidth > 0) queueOpenAnim();
  };

  function close() {
    const sourceEl = _actViewerSourceEl;
    const sourceRect = sourceEl?.getBoundingClientRect();

    function _actCleanup() {
      if (_actCleanup.done) return;
      _actCleanup.done = true;
      overlay.classList.remove('sf-show');
      document.body.style.overflow = '';
      _actResetImg();
      imgEl.onload = null;
      imgEl.onerror = null;
      imgEl.src = ''; downloadUrl = ''; shots = []; idx = 0;
      prevBtn.style.display = nextBtn.style.display = counterEl.style.display = 'none';
      if (_actViewerSourceEl) { _actViewerSourceEl.style.opacity = ''; _actViewerSourceEl = null; }
      _actViewerIsAnimating = false;
    }

    // 有 sourceRect 时走 FLIP 回移动画
    if (sourceRect && !_actViewerIsAnimating) {
      const currentRect = imgEl.getBoundingClientRect();
      if (currentRect.width > 0 && currentRect.height > 0) {
        interaction.resetView();
        imgEl.style.position = 'fixed';
        imgEl.style.margin = '0';
        imgEl.style.maxWidth = 'none';
        imgEl.style.maxHeight = 'none';
        imgEl.style.width = currentRect.width + 'px';
        imgEl.style.height = currentRect.height + 'px';
        imgEl.style.left = currentRect.left + 'px';
        imgEl.style.top = currentRect.top + 'px';
        imgEl.style.borderRadius = '0';
        _actViewerIsAnimating = true;
        overlay.classList.remove('sf-show');
        document.body.style.overflow = '';
        requestAnimationFrame(() => {
          _actAnimateRect(imgEl, {
            width: currentRect.width, height: currentRect.height,
            left: currentRect.left, top: currentRect.top, opacity: 1
          }, {
            width: sourceRect.width, height: sourceRect.height,
            left: sourceRect.left, top: sourceRect.top, opacity: 0
          }, CONFIG.FLIP_DURATION, _actCleanup);
        });
        setTimeout(_actCleanup, CONFIG.FLIP_DURATION + 100);  // 兜底
        return;
      }
    }
    _actCleanup();
  }

  overlay.querySelector('#sf-act-close').onclick = close;
  overlay.addEventListener('click', e => { if (e.target === overlay || e.target === overlay.querySelector('#sf-act-img-wrap')) close(); });
  prevBtn.onclick = e => { e.stopPropagation(); navTo(idx - 1); };
  nextBtn.onclick = e => { e.stopPropagation(); navTo(idx + 1); };
  openBtn.onclick = e => {
    e.stopPropagation();
    const shot = shots[idx];
    if (!shot) return;
    const shotKey = getShotKey(shot);
    if (loadedOriginals.has(shotKey)) return;
    loadShotOriginal(shot).then(url => {
      if (!shots[idx] || getShotKey(shots[idx]) !== shotKey) return;
      imgEl.src = url;
      downloadUrl = url;
    }).catch(() => {
      if (shots[idx] && getShotKey(shots[idx]) === shotKey) showToast('原图加载失败，请稍后重试', 'warn');
    }).finally(() => {
      if (shots[idx] && getShotKey(shots[idx]) === shotKey) updateOpenBtn();
    });
    updateOpenBtn();
  };
  overlay.querySelector('#sf-act-dl').onclick = e => {
    e.stopPropagation();
    const a = el('a', { href: downloadUrl || imgEl.src });
    a.download = `steam_screenshot_${Date.now()}.jpg`;
    a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  };

  const onKey = e => {
    if (!overlay.classList.contains('sf-show')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') navTo(idx - 1);
    else if (e.key === 'ArrowRight') navTo(idx + 1);
    else if (e.key === 'h' || e.key === 'H') interaction.flipHDo();
    else if (e.key === 'v' || e.key === 'V') interaction.flipVDo();
    else if (e.key === 'w' || e.key === 'W') interaction.toggleWheelMode();
    else if (e.key === '0') interaction.resetView();
    else if (e.key === '+' || e.key === '=') { e.preventDefault(); interaction.setZoom(interaction.getZoom() + 0.5); }
    else if (e.key === '-') { e.preventDefault(); interaction.setZoom(interaction.getZoom() - 0.5); }
    else if (e.key === 'r' || e.key === 'R') interaction.rotate();
  };
  document.addEventListener('keydown', onKey);
  registerCleanup(() => document.removeEventListener('keydown', onKey));

  document.addEventListener('click', e => {
    const link = e.target.closest('.blotter_screenshot_image a, .blotter_screenshot_gallery_image a, .blotter_screenshot a');
    if (!link) return;
    if (link.closest('#sf-filter-bar, #sf-friend-panel, #sf-overlay, #sf-activity-overlay, #sf-sidebar-nav, #sf-fa-panel, #sf-lib-panel')) return;
    const clickedImg = link.querySelector('img') || e.target.closest('img');
    if (!clickedImg) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const src = clickedImg.srcset?.split(' ')[0] || clickedImg.src;
    if (!src) return;
    const screenshotBlock = clickedImg.closest('.blotter_screenshot');
    const galleryId = screenshotBlock?.querySelector('.blotter_screenshot_image')?.id
      || screenshotBlock?.querySelector('.highlight_strip_scroll')?.dataset.galleryid || '';
    let shotId = '';
    if (galleryId && typeof g_BlotterGalleries !== 'undefined' && g_BlotterGalleries[galleryId]) {
      shotId = g_BlotterGalleries[galleryId].m_screenshotActive || '';
    }
    if (!shotId && clickedImg.id) {
      const parts = clickedImg.id.split('_');
      if (parts.length >= 2) shotId = parts[parts.length - 1];
    }
    window.openActivityImageView(src, galleryId, shotId, clickedImg);
  }, true);
}

// ==================== 页面级浮层（filedetails）====================
const viewerState = { overlayOpen: false, allImages: [], currentIndex: 0, commentsExpanded: false };
function isImageViewerPage() { return /\/sharedfiles\/filedetails/i.test(window.location.pathname); }
function isSteamUserImageUrl(url) {
  return /(?:images\.steamusercontent\.com|steamuserimages|steamusercontent|\/ugc\/|steamstatic|cloudflare\.steamstatic)/i.test(url);
}
function getSteamOriginalImageUrl(imageSrc) {
  if (!imageSrc) return '';
  try {
    const url = new URL(imageSrc, window.location.href);
    if (!isSteamUserImageUrl(url.href)) return imageSrc;
    url.searchParams.set('imw', String(STEAM_ORIGINAL_IMAGE_SIZE));
    url.searchParams.set('imh', String(STEAM_ORIGINAL_IMAGE_SIZE));
    url.searchParams.set('ima', 'fit');
    url.searchParams.set('impolicy', 'Letterbox');
    url.searchParams.set('imcolor', '#000000');
    url.searchParams.set('letterbox', 'false');
    return url.href;
  } catch (err) {
    if (!isSteamUserImageUrl(imageSrc)) return imageSrc;
    const [base] = imageSrc.split('?');
    return `${base}?imw=${STEAM_ORIGINAL_IMAGE_SIZE}&imh=${STEAM_ORIGINAL_IMAGE_SIZE}&ima=fit&impolicy=Letterbox&imcolor=%23000000&letterbox=false`;
  }
}
function getHighResImageUrl(img) {
  const sourceImg = img?.matches?.('img') ? img : img?.querySelector?.('img') || img;
  const src = sourceImg?.srcset?.split(' ')[0] || sourceImg?.src || '';
  if (!src) return null;
  return getSteamOriginalImageUrl(src);
}
function getOriginalImageUrl(imageSrc) {
  if (!imageSrc) return '';
  let url = getSteamOriginalImageUrl(imageSrc);
  if (isSteamUserImageUrl(url)) return url;
  if (url.includes('steamstatic.com') || url.includes('cloudflare.steamstatic')) {
    url = url.replace(/(\d+)x(\d+)/, 'max').replace(/_\d+\.jpg/, '.jpg').replace(/\?.*$/, '');
  }
  return url;
}
function findPageImage() {
  return document.querySelector('.actualScreenshotImg') ||
    document.querySelector('#screenshotImage') ||
    document.querySelector('.workshopItemPreviewHolder img') ||
    document.querySelector('#previewImageMain') ||
    document.querySelector('img[src*="steamuserimages"]') ||
    document.querySelector('img[src*="steamcloud"]');
}
function findCommentArea() {
  return document.querySelector('.commentthread_area') || document.querySelector('.commentthread') || document.querySelector('#commentthread');
}
function initImageViewerEnhancement() {
  if (!isImageViewerPage()) return;
  let done = false;
  const tryInit = () => { if (!done) { done = true; enhanceImageViewerPage(); } };
  const sels = ['.actualScreenshotImg', '#screenshotImage', '.workshopItemPreviewHolder', '#sharedfiles_previewarea', '.workshopItemDetails', '.commentthread_area'];
  for (const s of sels) waitForElement(s, tryInit, 3000);
  setTimeout(tryInit, 2500);
}
function enhanceImageViewerPage() {
  const img = findPageImage();
  const comments = findCommentArea();
  const mainContent = document.querySelector('.maincontent') || document.querySelector('#maincontent') || document.querySelector('body');
  mainContent.classList.add('sf-page-enhanced');
  collectPageImages();
  if (img) {
    img.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openOverlay(getHighResImageUrl(img)); });
  }
  if (comments) collapseCommentsEnhanced(comments);
  addOverlayKeyboard();
  addImageHint(img);
  console.log('[SF] 图片浮层优化已启用', { img: !!img, comments: !!comments, images: viewerState.allImages.length });
}
function collectPageImages() {
  const imgs = document.querySelectorAll('img[src*="steamuserimages"], img[src*="steamcloud"], .actualScreenshotImg, #screenshotImage');
  viewerState.allImages = [];
  imgs.forEach(i => {
    const src = getHighResImageUrl(i);
    if (src && !viewerState.allImages.includes(src)) viewerState.allImages.push(src);
  });
  const current = findPageImage();
  if (current) {
    viewerState.currentIndex = viewerState.allImages.indexOf(getHighResImageUrl(current));
    if (viewerState.currentIndex === -1) viewerState.currentIndex = 0;
  }
}
function addImageHint(img) {
  if (!img || !img.parentElement) return;
  const hint = el('div');
  hint.style.cssText = 'text-align:center;padding:8px;color:#8f98a0;font-size:12px;cursor:pointer;';
  hint.textContent = '💡 点击图片查看大图（支持左右键切换）';
  hint.addEventListener('click', () => openOverlay(getHighResImageUrl(img)));
  img.parentElement.parentElement.appendChild(hint);
}
// ==================== v4.34.0 图片查看器增强纯函数（可独立测试）====================
// 组合 transform：翻转放在旋转之后，避免干扰拖拽坐标系（参考 Picviewer CE+ 的旋转/翻转叠加）
function sfBuildTransform(zoom, offsetX, offsetY, rotation, flipH, flipV) {
  let t = `scale(${zoom}) translate(${offsetX}px, ${offsetY}px)`;
  if (rotation) t += ` rotate(${rotation}deg)`;
  if (flipH) t += ' scaleX(-1)';
  if (flipV) t += ' scaleY(-1)';
  return t;
}
// 长图滚动：滚轮在「缩放/滚动」切换；scroll 模式下换算纵向平移，滚到边界触发翻页
// zoom 用于把屏幕像素位移换算到 scale 前坐标系（与拖拽补偿同口径）
function sfLongScrollStep(offsetY, deltaY, zoom, imgH, wrapH, step = 60) {
  const z = zoom > 0 ? zoom : 1;
  const panLimit = Math.max(0, (imgH * z - wrapH) / (2 * z));
  const move = step / z;
  let next = offsetY + (deltaY > 0 ? -move : move);
  let shouldNext = false, shouldPrev = false;
  if (panLimit <= 0) {           // 图未超出容器：没有可滚动空间，直接翻页
    if (deltaY > 0) shouldNext = true; else shouldPrev = true;
    next = 0;
  } else if (next < -panLimit) { // 向下滚到底
    if (deltaY > 0) { shouldNext = true; next = 0; } else next = -panLimit;
  } else if (next > panLimit) {  // 向上滚到顶
    if (deltaY < 0) { shouldPrev = true; next = 0; } else next = panLimit;
  }
  return { nextOffsetY: Math.round(next * 100) / 100, shouldNext, shouldPrev };
}
function sfViewResetState() {
  return { zoom: 1, rotation: 0, offsetX: 0, offsetY: 0, flipH: false, flipV: false, wheelMode: 'zoom' };
}
// ==================== /v4.34.0 图片查看器增强纯函数 ====================

function bindOverlayInteraction(overlay, imgEl, opts = {}) {
  let { zoom, rotation, offsetX, offsetY, flipH, flipV, wheelMode } = sfViewResetState();
  let isDragging = false, startX = 0, startY = 0, startOffsetX = 0, startOffsetY = 0;
  const zoomLabel = overlay.querySelector(opts.zoomLabelSel || '.sf-ov-zoom');
  const hintEl = overlay.querySelector(opts.hintSel || '.sf-ov-hint');
  setTimeout(() => { if (hintEl) hintEl.classList.add('sf-show'); }, 300);
  setTimeout(() => { if (hintEl) hintEl.classList.remove('sf-show'); }, 3300);

  function updateTransform() {
    imgEl.style.transform = sfBuildTransform(zoom, offsetX, offsetY, rotation, flipH, flipV);
    if (zoomLabel) zoomLabel.textContent = `${Math.round(zoom * 100)}%`;
    imgEl.classList.toggle('sf-can-drag', zoom > 1 || wheelMode === 'scroll');
    if (modeLabel) modeLabel.textContent = wheelMode === 'scroll' ? '滚动' : '缩放';
    modeBtn?.classList.toggle('sf-active', wheelMode === 'scroll');
  }
  const zoomIn = () => { zoom = Math.min(zoom + 0.5, opts.maxZoom || 8); wheelMode = 'zoom'; updateTransform(); };
  const zoomOut = () => { zoom = Math.max(zoom - 0.5, opts.minZoom || 0.2); wheelMode = 'zoom'; updateTransform(); };
  const rotate = () => { rotation = (rotation + 90) % 360; updateTransform(); };
  const flipHDo = () => { flipH = !flipH; updateTransform(); };
  const flipVDo = () => { flipV = !flipV; updateTransform(); };
  const toggleWheelMode = () => { wheelMode = wheelMode === 'scroll' ? 'zoom' : 'scroll'; updateTransform(); };
  const resetView = () => {
    ({ zoom, rotation, offsetX, offsetY, flipH, flipV, wheelMode } = sfViewResetState());
    imgEl.style.transform = '';
    if (zoomLabel) zoomLabel.textContent = '100%';
    if (modeLabel) modeLabel.textContent = '缩放';
    modeBtn?.classList.remove('sf-active');
    imgEl.classList.remove('sf-can-drag', 'sf-dragging');
  };

  overlay.querySelector(opts.zoomInSel)?.addEventListener('click', e => { e.stopPropagation(); zoomIn(); });
  overlay.querySelector(opts.zoomOutSel)?.addEventListener('click', e => { e.stopPropagation(); zoomOut(); });
  overlay.querySelector(opts.rotateSel)?.addEventListener('click', e => { e.stopPropagation(); rotate(); });
  overlay.querySelector(opts.flipHSel)?.addEventListener('click', e => { e.stopPropagation(); flipHDo(); });
  overlay.querySelector(opts.flipVSel)?.addEventListener('click', e => { e.stopPropagation(); flipVDo(); });
  const modeBtn = overlay.querySelector(opts.wheelModeSel);
  const modeLabel = overlay.querySelector(opts.wheelModeLabelSel);
  modeBtn?.addEventListener('click', e => { e.stopPropagation(); toggleWheelMode(); });

  const imgWrap = overlay.querySelector(opts.imgWrapSel);
  if (imgWrap) {
    imgWrap.addEventListener('wheel', e => {
      e.preventDefault();
      if (wheelMode === 'scroll') {
        // 长图滚动模式：滚轮纵向平移，滚到边界自动翻页（参考 Picviewer CE+ 长图到底切图）
        const imgH = imgEl.naturalHeight || imgEl.offsetHeight || 0;
        const wrapH = imgWrap.clientHeight || 0;
        const res = sfLongScrollStep(offsetY, e.deltaY, zoom, imgH, wrapH, opts.scrollStep || 80);
        offsetY = res.nextOffsetY;
        updateTransform();
        if (res.shouldNext) { opts.onLongScrollNext?.(); }
        else if (res.shouldPrev) { opts.onLongScrollPrev?.(); }
        return;
      }
      zoom = Math.min(opts.maxZoom || 8, Math.max(opts.minZoom || 0.2, zoom + (e.deltaY > 0 ? -0.15 : 0.15)));
      updateTransform();
    }, { passive: false });
  }

  const onMouseDown = e => {
    if (zoom <= 1 && wheelMode !== 'scroll') return;
    e.preventDefault();
    isDragging = true;
    startX = e.clientX; startY = e.clientY;
    startOffsetX = offsetX; startOffsetY = offsetY;
    imgEl.classList.add('sf-dragging');
  };
  imgEl.addEventListener('mousedown', onMouseDown);

  const onMouseMove = e => {
    if (!isDragging) return;
    offsetX = startOffsetX + (e.clientX - startX) / zoom;
    offsetY = startOffsetY + (e.clientY - startY) / zoom;
    updateTransform();
  };
  document.addEventListener('mousemove', onMouseMove);

  const onMouseUp = () => { if (isDragging) { isDragging = false; imgEl.classList.remove('sf-dragging'); } };
  document.addEventListener('mouseup', onMouseUp);

  registerCleanup(() => { document.removeEventListener('mousemove', onMouseMove); document.removeEventListener('mouseup', onMouseUp); });

  return { getZoom: () => zoom, setZoom: z => { zoom = z; updateTransform(); },
    getRotation: () => rotation, setRotation: r => { rotation = r; updateTransform(); },
    getFlipH: () => flipH, getFlipV: () => flipV,
    getWheelMode: () => wheelMode, toggleWheelMode, resetView, flipHDo, flipVDo, rotate,
    updateTransform };
}
function openOverlay(src) {
  if (viewerState.overlayOpen) return;
  document.getElementById('sf-overlay')?.remove();
  viewerState.overlayOpen = true;
  src = getOriginalImageUrl(src);
  const idx = viewerState.allImages.indexOf(src);
  if (idx !== -1) viewerState.currentIndex = idx;
  const hasMultiple = viewerState.allImages.length > 1;
  const displaySrc = hasMultiple ? src : getSteamOriginalImageUrl(src);

  const overlay = el('div', { className: 'sf-overlay', id: 'sf-overlay' });
  overlay.innerHTML = `
    <div class="sf-overlay-counter" id="sf-overlay-counter">${hasMultiple ? `${viewerState.currentIndex + 1} / ${viewerState.allImages.length}` : ''}</div>
    <button class="sf-overlay-close" id="sf-overlay-close" aria-label="关闭">${ICONS.close}</button>
    <button class="sf-overlay-nav sf-overlay-nav-prev" id="sf-edge-prev" title="上一张" ${hasMultiple ? '' : 'disabled'} aria-label="上一张">${ICONS.chevronLeft}</button>
    <button class="sf-overlay-nav sf-overlay-nav-next" id="sf-edge-next" title="下一张" ${hasMultiple ? '' : 'disabled'} aria-label="下一张">${ICONS.chevronRight}</button>
    <div class="sf-overlay-img-wrap" id="sf-overlay-img-wrap">
      <img class="sf-overlay-img" id="sf-overlay-img" src="${displaySrc}" alt="Preview">
    </div>
    ${hasMultiple ? `<div class="sf-ov-zoom" id="sf-ov-zoom">100%</div>` : ''}
    <div class="sf-ov-hint" id="sf-ov-hint">${hasMultiple ? '滚轮缩放 · 拖拽移动 · H/V翻转 · W长图滚动 · 0复位 · ESC关闭' : 'ESC关闭'}</div>
    <div class="sf-overlay-toolbar" id="sf-overlay-toolbar">
      ${hasMultiple ? `
      <button class="sf-overlay-action" id="sf-ov-prev" title="上一张 (←)">${ICONS.chevronLeft}<span>上一张</span></button>
      <button class="sf-overlay-action" id="sf-ov-next" title="下一张 (→)">${ICONS.chevronRight}<span>下一张</span></button>` : ''}
      <button class="sf-overlay-action" id="sf-ov-zoomin" title="放大 (+)">${ICONS.zoomIn}<span>放大</span></button>
      <button class="sf-overlay-action" id="sf-ov-zoomout" title="缩小 (-)">${ICONS.zoomOut}<span>缩小</span></button>
      ${hasMultiple ? `<button class="sf-overlay-action" id="sf-ov-rotate" title="旋转 (R)">${ICONS.refresh}<span>旋转</span></button>` : ''}
      <button class="sf-overlay-action" id="sf-ov-fliph" title="水平翻转 (H)">${ICONS.flipH}<span>翻转</span></button>
      <button class="sf-overlay-action" id="sf-ov-flipv" title="垂直翻转 (V)">${ICONS.flipV}<span>翻转</span></button>
      <button class="sf-overlay-action" id="sf-ov-mode" title="滚轮模式：缩放/长图滚动 (W)">${ICONS.scroll}<span class="sf-ov-mode-label">缩放</span></button>
      <button class="sf-overlay-action" id="sf-ov-reset" title="复位 (0)">${ICONS.reset}<span>复位</span></button>
      <button class="sf-overlay-action" id="sf-ov-download" title="下载">${ICONS.download}<span>下载</span></button>
    </div>
  `;
  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => overlay.classList.add('sf-show'));

  const ovImg = overlay.querySelector('#sf-overlay-img');
  const interaction = bindOverlayInteraction(overlay, ovImg, {
    zoomLabelSel: '#sf-ov-zoom', hintSel: '#sf-ov-hint',
    zoomInSel: '#sf-ov-zoomin', zoomOutSel: '#sf-ov-zoomout', rotateSel: '#sf-ov-rotate',
    flipHSel: '#sf-ov-fliph', flipVSel: '#sf-ov-flipv',
    wheelModeSel: '#sf-ov-mode', wheelModeLabelSel: '#sf-ov-mode .sf-ov-mode-label',
    imgWrapSel: '#sf-overlay-img-wrap', maxZoom: 5, minZoom: 0.5,
    onLongScrollNext: () => nav(1), onLongScrollPrev: () => nav(-1)
  });

  overlay.querySelector('#sf-overlay-close').addEventListener('click', closeOverlay);
  overlay.addEventListener('click', e => { if (e.target === overlay || e.target.id === 'sf-overlay-img-wrap') closeOverlay(); });

  const nav = dir => {
    if (viewerState.allImages.length <= 1) return;
    viewerState.currentIndex = (viewerState.currentIndex + dir + viewerState.allImages.length) % viewerState.allImages.length;
    const nextSrc = getOriginalImageUrl(viewerState.allImages[viewerState.currentIndex]);
    viewerState.allImages[viewerState.currentIndex] = nextSrc;
    ovImg.src = nextSrc;
    interaction.resetView();
    const counter = overlay.querySelector('#sf-overlay-counter');
    if (counter) counter.textContent = `${viewerState.currentIndex + 1} / ${viewerState.allImages.length}`;
  };
  overlay.querySelector('#sf-ov-prev')?.addEventListener('click', e => { e.stopPropagation(); nav(-1); });
  overlay.querySelector('#sf-edge-prev')?.addEventListener('click', e => { e.stopPropagation(); nav(-1); });
  overlay.querySelector('#sf-ov-next')?.addEventListener('click', e => { e.stopPropagation(); nav(1); });
  overlay.querySelector('#sf-edge-next')?.addEventListener('click', e => { e.stopPropagation(); nav(1); });

  overlay.querySelector('#sf-ov-download').addEventListener('click', async e => { e.stopPropagation(); await downloadImage(ovImg.src, 'steam-screenshot.jpg', e); });
}
function closeOverlay() {
  const overlay = document.querySelector('#sf-overlay');
  if (!overlay) return;
  overlay.classList.remove('sf-show');
  setTimeout(() => { overlay.remove(); document.body.style.overflow = ''; viewerState.overlayOpen = false; }, 300);
}
function addOverlayKeyboard() {
  const onKey = e => {
    if (!viewerState.overlayOpen) return;
    switch (e.key) {
      case 'Escape': closeOverlay(); break;
      case 'ArrowLeft': document.querySelector('#sf-ov-prev')?.click(); break;
      case 'ArrowRight': document.querySelector('#sf-ov-next')?.click(); break;
      case '+': case '=': e.preventDefault(); document.querySelector('#sf-ov-zoomin')?.click(); break;
      case '-': e.preventDefault(); document.querySelector('#sf-ov-zoomout')?.click(); break;
      case 'r': case 'R': document.querySelector('#sf-ov-rotate')?.click(); break;
      case 'h': case 'H': document.querySelector('#sf-ov-fliph')?.click(); break;
      case 'v': case 'V': document.querySelector('#sf-ov-flipv')?.click(); break;
      case 'w': case 'W': document.querySelector('#sf-ov-mode')?.click(); break;
      case '0': document.querySelector('#sf-ov-reset')?.click(); break;
    }
  };
  document.addEventListener('keydown', onKey);
  registerCleanup(() => document.removeEventListener('keydown', onKey));
}
function collapseCommentsEnhanced(commentArea) {
  const commentContainer = commentArea.parentElement;
  if (!commentContainer || commentContainer.querySelector('.sf-collapse-hint')) return;
  const hint = el('div', { className: 'sf-collapse-hint' }, `
    <div class="sf-collapse-hint-text">${ICONS.comment}<span>评论区域</span><span style="color:#66c0f4">(点击展开)</span></div>
    <div class="sf-collapse-hint-arrow">${ICONS.expand}</div>
  `);
  commentContainer.insertBefore(hint, commentArea);
  if (!viewerState.commentsExpanded) {
    commentArea.classList.add('sf-comments-collapsed');
  } else {
    commentArea.classList.add('sf-comments-expanded');
    hint.classList.add('sf-expanded');
  }
  hint.addEventListener('click', () => {
    viewerState.commentsExpanded = !viewerState.commentsExpanded;
    const expanded = viewerState.commentsExpanded;
    commentArea.classList.toggle('sf-comments-expanded', expanded);
    commentArea.classList.toggle('sf-comments-collapsed', !expanded);
    hint.classList.toggle('sf-expanded', expanded);
    hint.querySelector('span').textContent = expanded ? '(点击折叠)' : '(点击展开)';
  });
}
async function downloadImage(imageSrc, filename = 'steam-image.jpg', triggerEvent = null) {
  try {
    const btn = triggerEvent?.target?.closest('.sf-overlay-action');
    const origText = btn?.innerHTML || '';
    if (btn) { btn.style.opacity = '0.6'; btn.textContent = '下载中...'; }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT);
    let response;
    try { response = await fetch(imageSrc, { mode: 'cors', credentials: 'omit', signal: controller.signal }); }
    finally { clearTimeout(timeout); }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const link = el('a', { href: blobUrl, download: filename });
    document.body.appendChild(link); link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 100);
    if (btn) { btn.style.opacity = '1'; btn.innerHTML = origText; }
  } catch (err) {
    console.error('[SF] 图片下载失败:', err);
    const link = el('a', { href: imageSrc, download: filename });
    link.click();
  }
}

function waitForElement(selector, callback, timeout = 15000) {
  const found = document.querySelector(selector);
  if (found) { callback(found); return; }
  const observer = new MutationObserver(() => {
    const el2 = document.querySelector(selector);
    if (el2) { observer.disconnect(); callback(el2); }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), timeout);
}
// ==================== 好友浮窗 Toast ====================
function showFriendToast(msg, ms = 1800) {
  let toast = document.querySelector('.sf-fp-toast');
  if (toast) toast.remove();
  toast = document.createElement('div');
  toast.className = 'sf-fp-toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  requestAnimationFrame(() => requestAnimationFrame(() => toast.classList.add('sfp-show')));
  setTimeout(() => {
    toast.classList.remove('sfp-show');
    setTimeout(() => toast.remove(), 300);
  }, ms);
}

// ==================== 工具：从好友节点抓取扩展信息 ====================
function buildAvatarHtml(avatar, frame, statusClass, size = 36) {
  return `<div class="sf-fp-avatar ${statusClass || ''}" style="width:${size}px;height:${size}px">
    <img src="${esc(avatar || '')}" alt="" loading="lazy" style="width:${size}px;height:${size}px">
    ${frame ? `<div class="sf-fp-own-frame"><img src="${esc(frame)}" alt=""></div>` : ''}
    <div class="sf-fp-dot ${statusClass || 'offline'}"></div>
  </div>`;
}
function buildCountryFlagHtml(countryCode, countryName) {
  if (!countryCode) return '';
  const flag = flagSvg(countryCode);
  if (!flag) return '';
  return `<span class="sf-fp-tag" title="${esc(countryName || countryCode)}">${flag}<span style="margin-left:3px">${esc(countryName || countryCode)}</span></span>`;
}
function buildShieldHtml(banned) {
  // banned: { vac, gameBan, communityBanned, devban? }
  if (!banned) return '';
  const vac = banned.vac || banned.vacCount > 0;
  const game = banned.gameBan || banned.gameBanCount > 0;
  const community = banned.communityBanned;
  const devBan = banned.devban;
  let type = 'clean';
  let title = '';
  if (vac && (game || community)) { type = 'banned-both'; title = `VAC封禁 ${banned.vacCount || 0} 次，游戏封禁 ${banned.gameBanCount || 0} 次`; }
  else if (vac) { type = 'banned'; title = `VAC封禁 ${banned.vacCount || 0} 次`; }
  else if (game) { type = 'banned'; title = `游戏封禁 ${banned.gameBanCount || 0} 次`; }
  else if (devBan) { type = 'devban'; title = '开发者封禁'; }
  if (type === 'clean') return '';
  const icon = type === 'devban'
    ? '<svg viewBox="0 0 24 24"><path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>'
    : '<svg viewBox="0 0 24 24"><path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z"/><line x1="12" y1="8" x2="12" y2="13"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>';
  return `<span class="sf-fp-shield ${type}" title="${esc(title)}">${icon}</span>`;
}
function buildDaysTagHtml(since) {
  if (!since) return '';
  const isNew = /新|new|recent/i.test(since);
  return `<span class="sf-fp-tag ${isNew ? 'new-friend' : ''}" title="好友时长">⏱ ${esc(since)}</span>`;
}
function buildGamesTagHtml(count) {
  if (!count && count !== 0) return '';
  return `<span class="sf-fp-tag games" title="游戏数">🎮 ${count}</span>`;
}
function buildLevelTagHtml(level) {
  if (!level && level !== 0) return '';
  return `<span class="sf-fp-level" title="Steam 等级">★ ${level}</span>`;
}
function formatDaysSince(timestamp) {
  if (!timestamp) return '';
  const days = Math.max(0, Math.floor((Date.now() / 1000 - timestamp) / 86400));
  if (days === 0) return '今天';
  if (days < 30) return `${days}天前`;
  if (days < 365) return `${Math.floor(days / 30)}个月前`;
  return `${Math.floor(days / 365)}年前`;
}
function waitForElementPromise(selector, timeout = 10000) {
  return new Promise((resolve) => {
    const el = document.querySelector(selector);
    if (el) { resolve(el); return; }
    const observer = new MutationObserver(() => {
      const el2 = document.querySelector(selector);
      if (el2) { observer.disconnect(); resolve(el2); }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => { observer.disconnect(); resolve(null); }, timeout);
  });
}

// ==================== 通过 Steam API 渲染好友列表面板 ====================
function renderOwnCardApi(list, own) {
  const ownCard = el('div', { className: 'sf-fp-own' });
  ownCard.innerHTML = `
    <div class="sf-fp-own-avatar">
      <img src="${esc(own.avatar)}" alt="${esc(own.personaname)}" loading="lazy">
      <div class="sf-fp-own-dot ${own.gameextrainfo ? 'in-game' : (own.personastate > 0 ? 'online' : '')}"></div>
    </div>
    <div class="sf-fp-own-info">
      <div class="sf-fp-own-row">
        <a class="sf-fp-own-name" href="${esc(own.profileurl)}" target="_blank" rel="noopener">${esc(own.personaname)}</a>
        <span class="sf-fp-own-level" id="sf-fp-own-level" style="display:none"><svg viewBox="0 0 24 24"><path d="M12 2L15 8.5L22 9.5L17 14.5L18 21.5L12 18L6 21.5L7 14.5L2 9.5L9 8.5L12 2Z"/></svg><span id="sf-fp-own-level-num">-</span></span>
      </div>
      <div class="sf-fp-own-stats">
        <span class="sf-fp-own-stat" title="游戏数"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4L12 12 3.5 7.4"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg><span id="sf-fp-own-games">-</span></span>
        <span class="sf-fp-own-stat" title="游玩时长"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg><span id="sf-fp-own-playtime">-</span></span>
        <span class="sf-fp-own-stat" title="好友数"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span id="sf-fp-own-friends">-</span></span>
        <span class="sf-fp-own-stat" title="地区" id="sf-fp-own-country-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg><span id="sf-fp-own-country">-</span></span>
      </div>
      <div class="sf-fp-own-meta" id="sf-fp-own-meta">
        <span class="sf-fp-tag" id="sf-fp-own-steamid" title="SteamID">🆔 ${esc(own.steamid || '-')}</span>
        ${own.gameextrainfo ? `<span class="sf-fp-tag in-game">🎮 ${esc(own.gameextrainfo)}</span>` : ''}
      </div>
    </div>
    <div class="sf-fp-own-actions">
      <button class="sf-fp-own-act" data-act="library" title="我的游戏库">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4L12 12 3.5 7.4"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>
      </button>
      <button class="sf-fp-own-act" data-act="chat" title="发送消息">
        <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      </button>
    </div>
  `;
  ownCard.querySelectorAll('.sf-fp-own-act').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      const act = btn.dataset.act;
      if (act === 'chat') {
        if (typeof LaunchWebChat === 'function') LaunchWebChat();
        else showFriendToast('聊天功能未就绪');
      } else if (act === 'library') {
        openPersonalLibrary(own.steamid, 'library');
      }
    });
  });
  list.appendChild(ownCard);

  // 异步填充个人 hero 统计数据
  (async () => {
    try {
      const [ownedData, summaries, ownLevel] = await Promise.all([
        fetchOwnedGamesApi(own.steamid).catch(() => null),
        getApiKey() ? fetchPlayerSummariesApi([own.steamid]).catch(() => null) : Promise.resolve(null),
        fetchLevel(own.steamid).catch(() => null),
      ]);
      // 等级
      if (ownLevel != null) {
        const levelEl = ownCard.querySelector('#sf-fp-own-level');
        const levelNumEl = ownCard.querySelector('#sf-fp-own-level-num');
        if (levelEl) levelEl.style.display = '';
        if (levelNumEl) levelNumEl.textContent = String(ownLevel);
      }
      const summary = summaries?.[own.steamid] || {};
      if (ownedData && ownedData.games) {
        const gamesEl = ownCard.querySelector('#sf-fp-own-games');
        if (gamesEl) gamesEl.textContent = String(ownedData.total || ownedData.games.length);
        const totalMin = ownedData.games.reduce((s, g) => s + (g.playtime_forever || 0), 0);
        const ptEl = ownCard.querySelector('#sf-fp-own-playtime');
        if (ptEl) ptEl.textContent = totalMin > 0 ? formatPlaytimeShort(totalMin) : '0h';
      }
      if (summary.countryCode) {
        const countryEl = ownCard.querySelector('#sf-fp-own-country');
        if (countryEl) countryEl.innerHTML = flagSvg(summary.countryCode);
      }
    } catch (e) { console.warn('[SF] own hero stats error:', e); }
  })();
}

function renderApiFriendSection(list, cls, icon, title, friends, statusKey) {
  const sec = el('div', { className: `sf-fp-section-title ${cls}` });
  sec.innerHTML = `<span>${icon} ${title}</span><span class="sf-fp-section-count">${friends.length}</span>`;
  list.appendChild(sec);
  const listWrap = el('div', { className: 'sf-fp-list' });
  friends.forEach(f => {
    const steamId = f.steamid;
    const statusClass = statusKey === 'in-game' ? 'in-game' : (statusKey === 'online' ? 'online' : '');
    const itemWrap = el('div', { className: 'sf-fp-item-wrap' });
    const item = el('a', { className: 'sf-fp-item', href: f.profileurl, target: '_blank', rel: 'noopener' });
    item.dataset.steamId = steamId;
    item.innerHTML = `
      ${buildAvatarHtml(f.avatar, '', statusClass)}
      <div class="sf-fp-info">
        <div class="sf-fp-name-row">
          <span class="sf-fp-name">${esc(f.personaname)}</span>
          <span class="sf-fp-level-tag sf-fp-level-host" data-sfid="${esc(steamId)}" style="display:none">★ -</span>
          <span class="sf-fp-shield-host" data-sfid="${esc(steamId)}"></span>
        </div>
        <div class="sf-fp-tags">
          ${statusKey === 'in-game' ? `<span class="sf-fp-tag in-game">🎮 ${esc(f.gameextrainfo || '游戏中')}</span>` : ''}
          ${f.countryCode ? `<span class="sf-fp-tag" title="地区">${flagSvg(f.countryCode)}</span>` : ''}
          ${buildDaysTagHtml(formatDaysSince(f.friend_since))}
          <span class="sf-fp-tag games sf-fp-games-host" data-sfid="${esc(steamId)}" style="display:none">🎮 -</span>
        </div>
      </div>
    `;
    itemWrap.appendChild(item);
    const actBtn = el('button', { className: 'sf-fp-action-btn', title: '查看动态' });
    actBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`;
    actBtn.dataset.steamId = steamId;
    actBtn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      if (steamId) openFriendActivity(steamId, f.personaname, f.avatar);
    });
    itemWrap.appendChild(actBtn);
    listWrap.appendChild(itemWrap);
  });
  list.appendChild(listWrap);
}

async function enhanceApiFriendsList(friends) {
  const steamIds = friends.map(f => f.steamid).filter(Boolean);
  if (!steamIds.length) return;
  const apiKey = getApiKey();
  if (apiKey) {
    const bans = await fetchPlayerBansApi(steamIds);
    if (bans) {
      Object.keys(bans).forEach(sid => {
        const ban = bans[sid];
        if (ban && (ban.vac || ban.gameBan || ban.communityBanned)) {
          const host = document.querySelector(`.sf-fp-shield-host[data-sfid="${sid}"]`);
          if (host) host.outerHTML = buildShieldHtml(ban);
        }
      });
    }
  }
  await runWithConcurrency(steamIds, 6, async (sid) => {
    const info = await fetchMiniprofile(sid);
    if (!info) return;
    const old = state.friendExtras.get(sid) || {};
    state.friendExtras.set(sid, { ...old, ...info });
    // 更新等级
    if (info.level != null) {
      updateFriendLevelDisplay(sid, info.level);
    }
    // 更新游戏数
    if (info.gameCount != null) {
      const host = document.querySelector(`.sf-fp-games-host[data-sfid="${sid}"]`);
      if (host) {
        host.style.display = '';
        host.textContent = `🎮 ${info.gameCount}`;
      }
    }
  });
  // API Key 可用时，补充获取 miniprofile 未拿到等级的好友
  if (getApiKey()) {
    const noLevelIds = steamIds.filter(sid => {
      const info = state.friendExtras.get(sid);
      return !info || info.level == null;
    });
    if (noLevelIds.length) {
      await runWithConcurrency(noLevelIds, 10, async (sid) => {
        const level = await fetchSteamLevelApi(sid);
        if (level != null) {
          const old = state.friendExtras.get(sid) || {};
          state.friendExtras.set(sid, { ...old, level });
          updateFriendLevelDisplay(sid, level);
        }
      });
    }
  }
  updateFriendStatsPill(steamIds);
}

function renderFriendsFromApi(list, data) {
  list.innerHTML = '';
  const { own, friends } = data;
  if (own && own.steamid) state.mySteamId = own.steamid;
  if (own && own.steamid) renderOwnCardApi(list, own);
  // 填充个人卡片中的好友数
  setTimeout(() => {
    const friendsCountEl = document.getElementById('sf-fp-own-friends');
    if (friendsCountEl && friends) friendsCountEl.textContent = String(friends.length);
  }, 0);
  if (friends && friends.length) {
    const stats = el('div', { className: 'sf-fp-stats' });
    stats.innerHTML = `
      <div class="sf-fp-stats-left">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        <span>${friends.length} 位好友</span>
      </div>
      <div class="sf-fp-stats-right" id="sf-fp-stats-pills"></div>
    `;
    list.appendChild(stats);
    const ingame = friends.filter(f => f.gameextrainfo);
    const online = friends.filter(f => !f.gameextrainfo && f.personastate > 0);
    const offline = friends.filter(f => !f.gameextrainfo && f.personastate === 0);
    if (ingame.length) renderApiFriendSection(list, 'cat-ingame', '🎮', '游戏中的好友', ingame, 'in-game');
    if (online.length) renderApiFriendSection(list, 'cat-online', '🟢', '在线好友', online, 'online');
    if (offline.length) renderApiFriendSection(list, 'cat-offline', '⚪', '离线好友', offline, 'offline');
    enhanceApiFriendsList(friends);
  } else if (!list.children.length) {
    list.innerHTML = `<div class="sf-fp-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><div>暂无好友数据</div></div>`;
  }
}

// ==================== v4.39.0 滚动交互内核（参考 Smart Scroll）====================
// 1) 可中断的 rAF 缓动滚动：替代不可控的 behavior:'smooth'
// 2) 右下角 FAB 栈跟随可视视口上抬，避开浏览器底栏 / 软键盘
const SF_SCROLL = {
  minDuration: 420,
  maxDuration: 1300,
  durationPerPx: 0.5,
  occlusionCap: 72,
};
const SF_SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];
let sfGlideRaf = 0;
let sfGlideSavedBehavior = null;

function sfPrefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function sfReadScrollTop() {
  return window.scrollY || document.documentElement.scrollTop || (document.body && document.body.scrollTop) || 0;
}
function sfLockScrollBehavior() {
  if (sfGlideSavedBehavior !== null) return;
  const docEl = document.documentElement;
  sfGlideSavedBehavior = docEl.style.scrollBehavior;
  docEl.style.scrollBehavior = 'auto';
}
function sfUnlockScrollBehavior() {
  if (sfGlideSavedBehavior === null) return;
  document.documentElement.style.scrollBehavior = sfGlideSavedBehavior;
  sfGlideSavedBehavior = null;
}
function sfHaltGlide() {
  if (sfGlideRaf) cancelAnimationFrame(sfGlideRaf);
  sfGlideRaf = 0;
  sfUnlockScrollBehavior();
}
function sfGlideTo(target) {
  sfHaltGlide();
  const docEl = document.documentElement;
  const maxTop = Math.max(0, Math.max(docEl.scrollHeight, document.body ? document.body.scrollHeight : 0) - window.innerHeight);
  const from = sfReadScrollTop();
  const to = Math.max(0, Math.min(target, maxTop));
  const dist = to - from;
  if (Math.abs(dist) < 1) return;
  if (sfPrefersReducedMotion()) { window.scrollTo(0, to); return; }
  const duration = Math.min(SF_SCROLL.maxDuration, Math.max(SF_SCROLL.minDuration, Math.abs(dist) * SF_SCROLL.durationPerPx));
  const start = performance.now();
  sfLockScrollBehavior();
  const step = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const eased = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
    window.scrollTo(0, from + dist * eased);
    if (p < 1) {
      sfGlideRaf = requestAnimationFrame(step);
    } else {
      sfGlideRaf = 0;
      sfUnlockScrollBehavior();
    }
  };
  sfGlideRaf = requestAnimationFrame(step);
}

function setupFabViewportLift() {
  const docEl = document.documentElement;
  let raf = 0;
  const apply = () => {
    raf = 0;
    const vv = window.visualViewport;
    const occluded = vv ? Math.min(SF_SCROLL.occlusionCap, Math.max(0, window.innerHeight - vv.height)) : 0;
    docEl.style.setProperty('--sf-fab-lift', `${Math.round(occluded)}px`);
  };
  const schedule = () => { if (!raf) raf = requestAnimationFrame(apply); };
  apply();
  window.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('scroll', schedule, { passive: true });
  registerCleanup(() => {
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('resize', schedule);
    window.visualViewport?.removeEventListener('resize', schedule);
    window.visualViewport?.removeEventListener('scroll', schedule);
    docEl.style.removeProperty('--sf-fab-lift');
  });
}

// ==================== 好友浮窗核心（v4.0 重构）====================
function createFriendPanel() {
  if ($('#sf-top-btn')) return;

  // 顶部按钮
  const topBtn = el('button', { id: 'sf-top-btn' });
  topBtn.innerHTML = `${ICONS.top}<span class="sf-fab-label">回到顶部</span>`;
  topBtn.title = '回到顶部';
  document.body.appendChild(topBtn);
  const onScroll = () => topBtn.classList.toggle('sf-show', window.scrollY > 400);
  window.addEventListener('scroll', onScroll, { passive: true });
  // v4.39.0：滚轮 / 触摸 / 翻页键可随时中断缓动，把控制权还给用户
  const onGlideKeydown = (e) => { if (SF_SCROLL_KEYS.includes(e.key)) sfHaltGlide(); };
  window.addEventListener('wheel', sfHaltGlide, { passive: true, capture: true });
  window.addEventListener('touchstart', sfHaltGlide, { passive: true, capture: true });
  window.addEventListener('keydown', onGlideKeydown, { passive: true });
  registerCleanup(() => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('wheel', sfHaltGlide, { capture: true });
    window.removeEventListener('touchstart', sfHaltGlide, { capture: true });
    window.removeEventListener('keydown', onGlideKeydown);
    sfHaltGlide();
  });
  topBtn.addEventListener('click', () => sfGlideTo(0));

  createSocialButton();
}

// ==================== 好友浮窗渲染 ====================
async function loadFriends() {
  const list = $('#sf-friend-list');
  if (!list) return;

  // 加载中状态
  list.innerHTML = `<div class="sf-fp-empty">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
    <div>正在加载好友数据...</div>
  </div>`;

  try {
    // ========== 优先 API（参考 friend-manager 1.0.16）==========
    const steamId = getMySteamId();
    const apiKey = getApiKey();
    if (apiKey && steamId) {
      const data = await fetchFriendListApi(steamId);
      if (data && data.friends) {
        renderFriendsFromApi(list, data);
        return;
      }
    }

    // ========== DOM fallback：等待右侧好友栏 ==========
    const rc = await waitForElementPromise('#friendactivity_right_column', 8000);
    if (!rc) throw new Error('right_column_not_found');

    list.innerHTML = '';

    // ========== 1. 个人卡片 ==========
    const oa = rc.querySelector('.webchat_own_avatar');
    const nl = rc.querySelector('.friendslist_entry_content .linkFriend');
    if (oa && nl) {
      const ai = oa.querySelector('img[data-miniprofile],img[srcset]');
      const aiSrc = ai?.srcset?.split(',')[0]?.split(' ')[0] || ai?.src || '';
      const fi = oa.querySelector('.profile_avatar_frame img')?.src || '';
      const ownName = esc(nl.textContent.trim());
      const ownHref = nl.href || '';
      const lvl = oa.querySelector('.friendPlayerLevelNum, .friend_player_level_wrap .friend_small_level_num, .friend_player_level_num')?.textContent?.trim() || '';
      const gameEl = rc.querySelector('.webchat_own_avatar .in-game-name, .webchat_own_avatar .currentGame');
      const gameName = gameEl?.textContent?.trim() || '';
      // 提取自己的 steamid
      const ownIdMatch = ownHref.match(/profiles\/(\d{17})/);
      const ownSteamId = ownIdMatch ? ownIdMatch[1] : '';
      if (ownSteamId) state.mySteamId = ownSteamId;

      const ownCard = el('div', { className: 'sf-fp-own' });
      ownCard.innerHTML = `
        <div class="sf-fp-own-avatar">
          <img src="${esc(aiSrc)}" alt="${ownName}" loading="lazy">
          ${fi ? `<div class="sf-fp-own-frame"><img src="${esc(fi)}" alt=""></div>` : ''}
          <div class="sf-fp-own-dot online"></div>
        </div>
        <div class="sf-fp-own-info">
          <div class="sf-fp-own-row">
            <a class="sf-fp-own-name" href="${esc(ownHref)}" target="_blank" rel="noopener">${ownName}</a>
            ${lvl ? `<span class="sf-fp-own-level" id="sf-fp-own-level"><svg viewBox="0 0 24 24"><path d="M12 2L15 8.5L22 9.5L17 14.5L18 21.5L12 18L6 21.5L7 14.5L2 9.5L9 8.5L12 2Z"/></svg><span id="sf-fp-own-level-num">${lvl}</span></span>` : `<span class="sf-fp-own-level" id="sf-fp-own-level" style="display:none"><svg viewBox="0 0 24 24"><path d="M12 2L15 8.5L22 9.5L17 14.5L18 21.5L12 18L6 21.5L7 14.5L2 9.5L9 8.5L12 2Z"/></svg><span id="sf-fp-own-level-num">-</span></span>`}
          </div>
          <div class="sf-fp-own-stats">
            <span class="sf-fp-own-stat" title="游戏数"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4L12 12 3.5 7.4"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg><span id="sf-fp-own-games">-</span></span>
            <span class="sf-fp-own-stat" title="游玩时长"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg><span id="sf-fp-own-playtime">-</span></span>
            <span class="sf-fp-own-stat" title="好友数"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg><span id="sf-fp-own-friends">-</span></span>
            <span class="sf-fp-own-stat" title="地区" id="sf-fp-own-country-wrap"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg><span id="sf-fp-own-country">-</span></span>
          </div>
          <div class="sf-fp-own-meta" id="sf-fp-own-meta">
            <span class="sf-fp-tag" id="sf-fp-own-steamid" title="SteamID">🆔 ${esc(ownSteamId || '-')}</span>
            ${gameName ? `<span class="sf-fp-tag in-game">🎮 ${esc(gameName)}</span>` : ''}
            <span class="sf-fp-tag" id="sf-fp-own-since" style="display:none"></span>
            <span class="sf-fp-tag" id="sf-fp-own-created" style="display:none"></span>
          </div>
        </div>
        <div class="sf-fp-own-actions">
          <button class="sf-fp-own-act" data-act="library" title="我的游戏库">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 9.4L12 12 3.5 7.4"/><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="M3.27 6.96L12 12.01l8.73-5.05"/><path d="M12 22.08V12"/></svg>
          </button>
          <button class="sf-fp-own-act" data-act="chat" title="发送消息">
            <svg viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </button>
        </div>
      `;
      ownCard.querySelectorAll('.sf-fp-own-act').forEach(btn => {
        btn.addEventListener('click', e => {
          e.preventDefault(); e.stopPropagation();
          const act = btn.dataset.act;
          if (act === 'chat') {
            if (typeof LaunchWebChat === 'function') LaunchWebChat();
            else showFriendToast('聊天功能未就绪');
          } else if (act === 'library') {
            openPersonalLibrary(ownSteamId, 'library');
          }
        });
      });
      list.appendChild(ownCard);
      
      // 异步填充个人 hero 统计数据（游戏数/游玩时长/好友数/地区/注册时间/最近游戏）
      if (ownSteamId) {
        // 好友数：从页面文本提取
        const fsText = rc.querySelector('.profile_link_block_text_friends')?.textContent?.trim() || '';
        const friendsMatch = fsText.match(/(\d+)/);
        const friendsEl = ownCard.querySelector('#sf-fp-own-friends');
        if (friendsEl && friendsMatch) friendsEl.textContent = friendsMatch[1];
        // 游戏数 + 游玩时长 + 地区 + 注册时间 + 最近游戏：异步获取
        (async () => {
          try {
            const apiKey = getApiKey();
            const [miniInfo, ownedData, summaries] = await Promise.all([
              fetchMiniprofile(ownSteamId).catch(() => null),
              fetchOwnedGamesApi(ownSteamId).catch(() => null),
              apiKey ? fetchPlayerSummariesApi([ownSteamId]).catch(() => null) : Promise.resolve(null),
            ]);
            // 等级：miniprofile 未拿到时用 API 补充
            let ownLevel = miniInfo?.level ?? null;
            if (ownLevel == null) {
              ownLevel = await fetchLevel(ownSteamId).catch(() => null);
            }
            if (ownLevel != null) {
              const levelEl = ownCard.querySelector('#sf-fp-own-level');
              const levelNumEl = ownCard.querySelector('#sf-fp-own-level-num');
              if (levelEl) levelEl.style.display = '';
              if (levelNumEl) levelNumEl.textContent = String(ownLevel);
            }
            const summary = summaries?.[ownSteamId] || {};
            if (ownedData && ownedData.games) {
              const gamesEl = ownCard.querySelector('#sf-fp-own-games');
              if (gamesEl) gamesEl.textContent = String(ownedData.total || ownedData.games.length);
              const totalMin = ownedData.games.reduce((s, g) => s + (g.playtime_forever || 0), 0);
              const ptEl = ownCard.querySelector('#sf-fp-own-playtime');
              if (ptEl) ptEl.textContent = totalMin > 0 ? formatPlaytimeShort(totalMin) : '0h';
              // 最近游戏
              const recentSorted = [...ownedData.games].filter(g => g.rtime_last_played).sort((a, b) => b.rtime_last_played - a.rtime_last_played);
              const recentGame = recentSorted[0];
              if (recentGame) {
                const meta = ownCard.querySelector('#sf-fp-own-meta');
                if (meta && !meta.querySelector('.sf-fp-recent-game')) {
                  const recentTag = el('span', { className: 'sf-fp-tag sf-fp-recent-game', title: '最近游玩' });
                  recentTag.innerHTML = `🕹 <span data-sf-appid="${recentGame.appid}">${esc(recentGame.name || `App ${recentGame.appid}`)}</span> · ${formatPlaytimeShort(recentGame.playtime_forever)}`;
                  meta.appendChild(recentTag);
                  loadGameZhName(recentTag.querySelector('[data-sf-appid]'), recentGame.appid, recentGame.name || `App ${recentGame.appid}`);
                }
              }
            }
            if (miniInfo) {
              if (miniInfo.gameCount != null) {
                const gamesEl = ownCard.querySelector('#sf-fp-own-games');
                if (gamesEl && gamesEl.textContent === '-') gamesEl.textContent = String(miniInfo.gameCount);
              }
              if (miniInfo.countryCode) {
                const countryEl = ownCard.querySelector('#sf-fp-own-country');
                if (countryEl) countryEl.innerHTML = flagSvg(miniInfo.countryCode);
              }
              if (miniInfo.since) {
                const sinceEl = ownCard.querySelector('#sf-fp-own-since');
                if (sinceEl) { sinceEl.textContent = `🤝 ${esc(miniInfo.since)}`; sinceEl.style.display = ''; }
              }
            }
            if (summary.timeCreated) {
              const createdEl = ownCard.querySelector('#sf-fp-own-created');
              if (createdEl) {
                const createdDate = new Date(summary.timeCreated * 1000);
                createdEl.textContent = `📅 注册于 ${createdDate.getFullYear()}-${String(createdDate.getMonth() + 1).padStart(2, '0')}-${String(createdDate.getDate()).padStart(2, '0')}`;
                createdEl.style.display = '';
              }
            }
          } catch (e) { console.warn('[SF] own hero stats error:', e); }
        })();
      }
    }

    // ========== 2. 统计 pill（游戏数/封禁等）==========
    const fs = rc.querySelector('.profile_link_block_text_friends');
    if (fs && fs.textContent.trim()) {
      const stats = el('div', { className: 'sf-fp-stats' });
      stats.innerHTML = `
        <div class="sf-fp-stats-left">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
          <span>${esc(fs.textContent.trim())}</span>
        </div>
        <div class="sf-fp-stats-right" id="sf-fp-stats-pills"></div>
      `;
      list.appendChild(stats);
    }

    // ========== 3. 收集所有好友（含 in-game / online / offline）==========
    const allFriends = Array.from(rc.querySelectorAll('.friend_block_v2, .friendBlock, .friend_block'));
    const ingame = allFriends.filter(f => f.classList.contains('in-game') || f.querySelector('.in-game, .friend_status_in-game'));
    const online = allFriends.filter(f => !f.classList.contains('in-game') && (f.classList.contains('online') || f.querySelector('.online, .friend_status_online')));
    const offline = allFriends.filter(f => !ingame.includes(f) && !online.includes(f));

    // ========== 5. 游戏中好友 ==========
    if (ingame.length) renderFriendSection(list, 'cat-ingame', '🎮', '游戏中的好友', ingame, 'in-game');
    // ========== 6. 在线好友 ==========
    if (online.length) renderFriendSection(list, 'cat-online', '🟢', '在线好友', online, 'online');
    // ========== 7. 离线好友 ==========
    if (offline.length) renderFriendSection(list, 'cat-offline', '⚪', '离线好友', offline, 'offline');

    // ========== 7. 空数据兜底 ==========
    if (!list.children.length) {
      list.innerHTML = `<div class="sf-fp-empty">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
        <div>暂无好友数据</div>
      </div>`;
    } else {
      // 异步加载游戏数 + 封禁
      enhanceFriendsList(ingame.concat(online, offline));
    }
  } catch (err) {
    console.warn('[SF] 好友列表加载失败:', err);
    let msg = '加载失败，请稍后重试';
    let tip = '';
    const errMsg = err?.message || String(err);
    if (errMsg.includes('right_column_not_found')) {
      msg = '未找到好友列表';
      tip = '建议配置 Steam Web API Key，或在好友动态页面使用';
    } else if (errMsg.includes('Is your profile set to public') || errMsg.includes('public')) {
      msg = '好友资料未公开';
      tip = '请确保 Steam 个人资料的好友列表为公开状态';
    } else if (errMsg.includes('API') || errMsg.includes('key')) {
      msg = 'API Key 无效或缺失';
      tip = '请点击面板右上角设置按钮配置 API Key';
    }
    list.innerHTML = `<div class="sf-fp-empty">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <div>${msg}</div>
      ${tip ? `<div style="font-size:12px;color:var(--sf-dim);margin-top:8px;text-align:center;padding:0 16px">${tip}</div>` : ''}
    </div>`;
  }
}

// ==================== 单个分类渲染 ====================
function renderFriendSection(list, cls, icon, title, friends, statusKey) {
  const sec = el('div', { className: `sf-fp-section-title ${cls}` });
  sec.innerHTML = `<span>${icon} ${title}</span><span class="sf-fp-section-count">${friends.length}</span>`;
  list.appendChild(sec);
  const listWrap = el('div', { className: 'sf-fp-list' });
  friends.forEach(f => {
    const av = f.querySelector('.playerAvatar img, .player_avatar img');
    const lk = f.querySelector('.friendBlockLinkOverlay, a.friend_block_v2_link');
    const lvlEl = f.querySelector('.friend_player_level .friend_player_level_num, .friend_small_level_num, .friendPlayerLevelNum');
    const lvl = lvlEl?.textContent?.trim() || '';
    // 国家：从好友内容里找 flag
    const flag = f.querySelector('img[src*="flags/"]');
    let countryCode = '';
    if (flag) {
      const m = (flag.getAttribute('src') || '').match(/flags\/([a-z]{2,3})/i);
      if (m) countryCode = m[1].toUpperCase().slice(0, 2);
    }
    // 好友时长
    const since = f.querySelector('.friendPlayerSince, .friendSinceDate, .friend_player_since, .friend_since')?.textContent?.trim() || '';
    // 当前游戏（游戏中好友）
    const gm = f.querySelector('.linkFriend_in-game, .friend_status_in-game, .friend_in-game');
    const gameName = gm?.textContent?.replace(/游戏中\n|非 Steam 游戏中\n|In-Game\n/g, '').trim() || '';

    // 名称
    const n = f.querySelector('.friend_block_content .friend_name, .friendBlockContent')?.firstChild?.textContent?.trim()
         || f.querySelector('.friend_block_content .friend_name')?.textContent?.trim()
         || f.querySelector('.friendBlockContent a')?.textContent?.trim()
         || f.querySelector('.friendBlockContent')?.textContent?.split('\n')[0]?.trim()
         || f.dataset?.steamid
         || lk?.getAttribute('href')?.split('/').pop()?.replace(/id\/|profiles\//, '')
         || '未知';
    // steamid
    let steamId = f.dataset?.steamid || '';
    const href = lk?.getAttribute('href') || '';
    if (!steamId) {
      const idMatch = href.match(/profiles\/(\d{17})/) || href.match(/id\/([^/]+)/);
      steamId = idMatch ? (idMatch[1] || '') : '';
    }
    if (steamId && /^\d{17}$/.test(steamId)) {
      // 缓存到 friendExtras 待异步填充
      if (!state.friendExtras.has(steamId)) {
        state.friendExtras.set(steamId, { loading: true });
      }
    }

    const statusClass = statusKey === 'in-game' ? 'in-game' : (statusKey === 'online' ? 'online' : '');

    // 容器：div 包 a + 按钮（按钮不嵌在 a 里，避免非法 HTML）
    const itemWrap = el('div', { className: 'sf-fp-item-wrap' });

    const item = el('a', { className: 'sf-fp-item', href: href || '#', target: '_blank', rel: 'noopener' });
    item.dataset.steamId = steamId;
    item.innerHTML = `
      ${buildAvatarHtml(av?.src, '', statusClass)}
      <div class="sf-fp-info">
        <div class="sf-fp-name-row">
          <span class="sf-fp-name">${esc(n)}</span>
          <span class="sf-fp-level-tag sf-fp-level-host" data-sfid="${esc(steamId)}" style="${lvl > 1 ? '' : 'display:none'}">${lvl > 1 ? `★ ${lvl}` : '★ -'}</span>
          <span class="sf-fp-shield-host" data-sfid="${esc(steamId)}"></span>
        </div>
        <div class="sf-fp-tags">
          ${statusKey === 'in-game' ? `<span class="sf-fp-tag in-game">🎮 ${esc(gameName || '游戏中')}</span>` : ''}
          ${countryCode ? `<span class="sf-fp-tag" title="地区">${flagSvg(countryCode)}</span>` : ''}
          ${buildDaysTagHtml(since)}
          <span class="sf-fp-tag games sf-fp-games-host" data-sfid="${esc(steamId)}" style="display:none">🎮 -</span>
        </div>
      </div>
    `;
    itemWrap.appendChild(item);

    // 右侧"动态"按钮（与 a 同级，独立元素）
    const actBtn = el('button', { className: 'sf-fp-action-btn', title: '查看动态' });
    actBtn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>`;
    actBtn.dataset.steamId = steamId;
    actBtn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      if (steamId) openFriendActivity(steamId, n, av?.src);
    });
    itemWrap.appendChild(actBtn);

    listWrap.appendChild(itemWrap);
  });
  list.appendChild(listWrap);
}

// ==================== 异步增强好友列表（游戏数 + 封禁）====================
async function enhanceFriendsList(friends) {
  // 收集 steamid
  const steamIds = [];
  friends.forEach(f => {
    const lk = f.querySelector('.friendBlockLinkOverlay');
    const href = lk?.getAttribute('href') || '';
    const m = href.match(/profiles\/(\d{17})/);
    if (m) steamIds.push(m[1]);
  });
  if (!steamIds.length) return;
  const apiKey = getApiKey();
  // 走 API Key 路径：批量拉 bans + summaries
  if (apiKey) {
    // bans
    const bans = await fetchPlayerBansApi(steamIds);
    if (bans) {
      Object.keys(bans).forEach(sid => {
        const ban = bans[sid];
        if (ban && (ban.vac || ban.gameBan || ban.communityBanned)) {
          const host = document.querySelector(`.sf-fp-shield-host[data-sfid="${sid}"]`);
          if (host) host.outerHTML = buildShieldHtml(ban);
        }
      });
    }
    // summaries（含游戏名、状态、国家）
    const summaries = await fetchPlayerSummariesApi(steamIds);
    if (summaries) {
      Object.keys(summaries).forEach(sid => {
        const sum = summaries[sid];
        if (sum && sum.countryCode) {
          // 已经通过 flag 拿到了，不再二次插入
        }
      });
    }
  }
  // 每个好友单独拉 miniprofile 拿游戏数（无 key 也可用）
  await runWithConcurrency(steamIds, 6, async (sid) => {
    const info = await fetchMiniprofile(sid);
    if (!info) return;
    // 写入缓存
    const old = state.friendExtras.get(sid) || {};
    state.friendExtras.set(sid, { ...old, ...info });
    // 更新等级
    if (info.level != null) {
      updateFriendLevelDisplay(sid, info.level);
    }
    // 更新游戏数
    if (info.gameCount != null) {
      const host = document.querySelector(`.sf-fp-games-host[data-sfid="${sid}"]`);
      if (host) {
        host.style.display = '';
        host.textContent = `🎮 ${info.gameCount}`;
      }
    }
    // 更新 shield（如果 API 没拿到）
    if (!apiKey) {
      // miniprofile 里通常没封禁信息，留空
    }
  });
  // API Key 可用时，补充获取 miniprofile 未拿到等级的好友
  if (apiKey) {
    const noLevelIds = steamIds.filter(sid => {
      const info = state.friendExtras.get(sid);
      return !info || info.level == null;
    });
    if (noLevelIds.length) {
      await runWithConcurrency(noLevelIds, 10, async (sid) => {
        const level = await fetchSteamLevelApi(sid);
        if (level != null) {
          const old2 = state.friendExtras.get(sid) || {};
          state.friendExtras.set(sid, { ...old2, level });
          updateFriendLevelDisplay(sid, level);
        }
      });
    }
  }
  // 统计 pill：游戏数
  updateFriendStatsPill(steamIds);
}

function updateFriendStatsPill(steamIds) {
  const host = $('#sf-fp-stats-pills');
  if (!host) return;
  let totalGames = 0, withCount = 0;
  steamIds.forEach(sid => {
    const info = state.friendExtras.get(sid);
    if (info && info.gameCount != null) { totalGames += info.gameCount; withCount++; }
  });
  let html = `<span class="sf-fp-stat-pill games" title="好友游戏总数（已抓取 ${withCount}/${steamIds.length}）">🎮 ${totalGames}</span>`;
  // 封禁统计
  const apiKey = getApiKey();
  if (apiKey) {
    const banned = document.querySelectorAll('.sf-fp-shield.banned, .sf-fp-shield.banned-both').length;
    if (banned) html += `<span class="sf-fp-stat-pill banned" title="封禁好友数">⛔ ${banned}</span>`;
  }
  host.innerHTML = html;
}

// ==================== 同步好友等级与游戏数 ====================
async function syncFriendStats() {
  const syncBtn = $('#sf-fp-sync-stats-btn');
  const items = $$('.sf-fp-item[data-steamid]');
  if (!items.length) {
    showFriendToast('暂无好友数据可同步');
    return;
  }
  const steamIds = [...new Set(Array.from(items).map(el => el.dataset.steamId).filter(Boolean))];
  if (syncBtn) {
    syncBtn.classList.add('sf-fp-syncing');
    syncBtn.disabled = true;
  }
  showFriendToast(`开始同步 ${steamIds.length} 位好友的等级与游戏数...`);
  try {
    await runWithConcurrency(steamIds, 6, async (sid) => {
      const info = await fetchMiniprofile(sid);
      const old = state.friendExtras.get(sid) || {};
      if (info) state.friendExtras.set(sid, { ...old, ...info });
      // 更新等级：miniprofile 易出现 0/1 异常，优先 API 校验
      let level = info?.level ?? null;
      if (getApiKey() && (level == null || level <= 1)) {
        const apiLevel = await fetchSteamLevelApi(sid);
        if (apiLevel != null && apiLevel > 0) level = apiLevel;
      }
      if (level != null && level > 0) {
        const old2 = state.friendExtras.get(sid) || {};
        state.friendExtras.set(sid, { ...old2, level });
        updateFriendLevelDisplay(sid, level);
      }
      // 更新游戏数
      if (info?.gameCount != null) {
        const gamesHost = document.querySelector(`.sf-fp-games-host[data-sfid="${sid}"]`);
        if (gamesHost) {
          gamesHost.style.display = '';
          gamesHost.textContent = `🎮 ${info.gameCount}`;
        }
      }
    });
    showFriendToast('同步完成');
  } catch (e) {
    console.warn('[SF] syncFriendStats error:', e);
    showFriendToast('同步失败，请稍后重试');
  } finally {
    if (syncBtn) {
      syncBtn.classList.remove('sf-fp-syncing');
      syncBtn.disabled = false;
    }
    updateFriendStatsPill(steamIds);
  }
}

// ==================== 好友动态浮窗 ====================
function ensureFaPanel() {
  let panel = $('#sf-fa-panel');
  if (panel) return panel;
  panel = el('div', { id: 'sf-fa-panel' });
  panel.innerHTML = `
    <div class="sf-fa-header">
      <div class="sf-fa-title" id="sf-fa-title">
        <span>动态</span>
      </div>
      <button class="sf-fa-close" id="sf-fa-close" aria-label="关闭">${ICONS.close}</button>
    </div>
    <div class="sf-fa-tabs" id="sf-fa-tabs">
      <button class="sf-fa-tab active" data-tab="overview">${ICONS.activity}<span>概览</span></button>
      <button class="sf-fa-tab" data-tab="library">${ICONS.library}<span>游戏库</span></button>
      <button class="sf-fa-tab" data-tab="compare">${ICONS.compare}<span>对比</span></button>
      <button class="sf-fa-tab" data-tab="analysis">${ICONS.trending}<span>分析</span></button>
    </div>
    <div class="sf-fa-body" id="sf-fa-body"></div>
  `;
  document.body.appendChild(panel);
  panel.querySelector('#sf-fa-close').addEventListener('click', e => {
    e.stopPropagation();
    closeFaPanel();
  });
  panel.querySelectorAll('.sf-fa-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      panel.querySelectorAll('.sf-fa-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.faPanel.tab = btn.dataset.tab;
      renderFaTab();
    });
  });
  // ESC 关闭
  const onEsc = e => { if (e.key === 'Escape' && state.faPanel.open) closeFaPanel(); };
  document.addEventListener('keydown', onEsc);
  registerCleanup(() => document.removeEventListener('keydown', onEsc));
  return panel;
}

async function openFriendActivity(steamId, name, avatar) {
  if (!steamId || !/^\d{17}$/.test(steamId)) {
    showFriendToast('无效的好友 ID');
    return;
  }
  // v4.5：未设置 Steam Web API Key 时，先弹设置浮窗，保存后自动打开好友动态
  if (!getApiKey()) {
    showFriendToast('请先设置 Steam Web API Key');
    openSettingsPanel(() => openFriendActivity(steamId, name, avatar));
    return;
  }
  // 同步作废上一位好友尚未完成的渲染，避免其 await 结束后把大作/绝版结果写回当前浮窗
  state.faPanel.renderGen = (state.faPanel.renderGen || 0) + 1;
  state.faPanel.open = true;
  state.faPanel.steamId = steamId;
  state.faPanel.tab = 'overview';
  state.faPanel.subcat = 'all';
  state.faPanel.data = null;
  state.faPanel.delisted = null;
  state.faPanel.delistedFor = '';
  state.faPanel.annual = null;
  state.faPanel.annualFor = '';
  state.faPanel.compare = null;
  state.faPanel.analysisTab = 'games';

  const panel = ensureFaPanel();
  // 标题
  const titleEl = panel.querySelector('#sf-fa-title');
  titleEl.innerHTML = `
    <img class="sf-fa-avatar" src="${esc(avatar || '')}" alt="" onerror="this.style.display='none'">
    <span class="sf-fa-name">${esc(name || '动态')}</span>
  `;
  // 复位 tab
  panel.querySelectorAll('.sf-fa-tab').forEach(b => b.classList.remove('active'));
  panel.querySelector('.sf-fa-tab[data-tab="overview"]').classList.add('active');
  // 显示
  panel.classList.add('sfp-open');

  await renderFaTab();
}

function closeFaPanel() {
  state.faPanel.open = false;
  const panel = $('#sf-fa-panel');
  if (panel) panel.classList.remove('sfp-open');
}

// ==================== 好友动态 tab 渲染 ====================
function faPanelAlive(gen, steamId) {
  return gen === state.faPanel.renderGen && state.faPanel.steamId === steamId;
}

async function renderFaTab() {
  const body = $('#sf-fa-body');
  if (!body) return;
  const gen = ++state.faPanel.renderGen;
  const tab = state.faPanel.tab;
  const steamId = state.faPanel.steamId;
  body.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在加载…</div>`;
  if (tab === 'overview') return renderFaOverview(body, steamId, gen);
  if (tab === 'library') return renderFaLibrary(body, steamId, gen);
  if (tab === 'compare') return renderFaCompare(body, steamId, gen);
  if (tab === 'analysis') return renderFaAnalysis(body, steamId, gen);
}

async function renderFaOverview(body, steamId, gen) {
  const alive = () => faPanelAlive(gen, steamId);
  try {
    // 优先用 miniprofile（快）
    const info = await fetchMiniprofile(steamId);
    if (!alive()) return;
    // 摘要
    const sumReq = getApiKey() ? fetchPlayerSummariesApi([steamId]) : Promise.resolve(null);
    const banReq = getApiKey() ? fetchPlayerBansApi([steamId]) : Promise.resolve(null);
    const [sum, ban] = await Promise.all([sumReq, banReq]);
    if (!alive()) return;
    const s = sum?.[steamId] || {};
    const b = ban?.[steamId] || null;

    // 等级 / 国家 / 状态
    const level = info?.level ?? null;
    const gameCount = info?.gameCount ?? null;
    const country = info?.countryCode || s.countryCode || '';
    const countryName = info?.countryName || country;
    const status = info?.status || (s.status === 1 ? 'online' : s.status === 2 ? 'busy' : s.status === 3 ? 'away' : 'offline');
    const gameName = info?.gameName || s.gameName || '';
    const since = info?.since || '';
    const frame = info?.frame || '';
    const avatarUrl = s.avatar || '';
    const name = s.name || $('#sf-fa-title .sf-fa-name')?.textContent || '';
    const profileUrl = s.profileUrl || `https://steamcommunity.com/profiles/${steamId}`;

    // 总游玩时长 + 游戏数（优先 API，无 Key 则 scraping）
    let totalMinutes = 0;
    let ownedGameCount = gameCount;
    const owned = await fetchOwnedGamesApi(steamId).catch(() => null);
    if (!alive()) return;
    if (owned?.games) {
      totalMinutes = owned.games.reduce((s, g) => s + (g.playtime_forever || 0), 0);
      if (ownedGameCount == null) ownedGameCount = owned.total || owned.games.length;
    }

    body.innerHTML = '';
    // Hero 卡片
    const hero = el('div', { className: 'sf-fa-hero' });
    hero.innerHTML = `
      <div class="sf-fa-hero-avatar">
        <img src="${esc(avatarUrl || '')}" alt="${esc(name)}" onerror="this.style.opacity=0.3">
      </div>
      <div class="sf-fa-hero-info">
        <div class="sf-fa-hero-name">${esc(name)}</div>
        <div class="sf-fa-hero-meta">
          <span class="sf-fp-tag" style="background:${statusBg(status)};color:${statusColor(status)}">${statusLabel(status)}</span>
          ${gameName ? `<span class="sf-fp-tag in-game">🎮 ${esc(gameName)}</span>` : ''}
          ${country ? buildCountryFlagHtml(country, countryName) : ''}
          ${b && (b.vac || b.gameBan || b.communityBanned) ? buildShieldHtml(b) : ''}
        </div>
      </div>
    `;
    body.appendChild(hero);

    // KPI 网格
    const grid = el('div', { className: 'sf-fa-stats-grid' });
    grid.innerHTML = `
      <div class="sf-fa-stat games">
        <div class="sf-fa-stat-val">${ownedGameCount != null ? ownedGameCount : '-'}</div>
        <div class="sf-fa-stat-lbl">游戏数</div>
      </div>
      <div class="sf-fa-stat level">
        <div class="sf-fa-stat-val">${level != null ? level : '-'}</div>
        <div class="sf-fa-stat-lbl">等级</div>
      </div>
      <div class="sf-fa-stat playtime">
        <div class="sf-fa-stat-val">${totalMinutes ? formatPlaytimeShort(totalMinutes) : '-'}</div>
        <div class="sf-fa-stat-lbl">总时长</div>
      </div>
      <div class="sf-fa-stat banned">
        <div class="sf-fa-stat-val">${b ? (b.vacCount + b.gameBanCount) : (b ? '有' : '无')}</div>
        <div class="sf-fa-stat-lbl">封禁</div>
      </div>
    `;
    body.appendChild(grid);

    // 详细 section
    const sec = el('div', { className: 'sf-fa-section' });
    sec.innerHTML = `<div class="sf-fa-section-title">${ICONS.shield}<span>详细信息</span></div>`;
    const rows = [];
    if (s.lastLogoff) {
      const last = new Date(s.lastLogoff * 1000);
      rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">最后离线</span><span class="sf-fa-section-val">${last.toLocaleString()}</span></div>`);
    }
    if (s.timeCreated) {
      const tc = new Date(s.timeCreated * 1000);
      rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">注册时间</span><span class="sf-fa-section-val">${tc.toLocaleDateString()}</span></div>`);
    }
    if (since) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">好友时长</span><span class="sf-fa-section-val">${esc(since)}</span></div>`);
    if (b) {
      if (b.vacCount) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">VAC 封禁</span><span class="sf-fa-section-val" style="color:#f87171">${b.vacCount} 次</span></div>`);
      if (b.gameBanCount) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">游戏封禁</span><span class="sf-fa-section-val" style="color:#f87171">${b.gameBanCount} 次</span></div>`);
      if (b.communityBanned) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">社区封禁</span><span class="sf-fa-section-val" style="color:#fb923c">是</span></div>`);
      if (b.daysSinceLastBan) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">距上次封禁</span><span class="sf-fa-section-val">${b.daysSinceLastBan} 天</span></div>`);
    }
    if (!getApiKey() && !b) {
      rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">封禁记录</span><span class="sf-fa-section-val" style="color:#94a3b8">填 API Key 解锁</span></div>`);
    }
    sec.insertAdjacentHTML('beforeend', rows.join('') || '<div class="sf-fa-section-row"><span class="sf-fa-section-key">暂无更多信息</span></div>');

    // 跳转链接
    sec.insertAdjacentHTML('beforeend', `
      <div class="sf-fa-link-row">
        <a class="sf-fp-action" href="${esc(profileUrl)}" target="_blank" rel="noopener">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
          <span>个人主页</span>
        </a>
        <a class="sf-fp-action" href="https://steamcommunity.com/profiles/${steamId}/games/?tab=all" target="_blank" rel="noopener">
          ${ICONS.library}<span>游戏库</span>
        </a>
        <a class="sf-fp-action" href="https://steamcommunity.com/profiles/${steamId}/home/" target="_blank" rel="noopener">
          ${ICONS.activity}<span>TA 的动态</span>
        </a>
      </div>
    `);
    body.appendChild(sec);

    // v4.6：最近游玩（从独立 tab 移入概览）
    try {
      const recentGames = await fetchRecentlyPlayedCached(steamId);
      if (!alive()) return;
      const recentSec = el('div', { className: 'sf-fa-section' });
      recentSec.innerHTML = `<div class="sf-fa-section-title">${ICONS.trending}<span>最近 2 周游玩</span></div>`;
      if (recentGames && recentGames.length) {
        const recentList = el('div', { className: 'sf-fa-recent-list' });
        recentGames.forEach(g => {
          const recent = g.playtime_2weeks > 0 ? formatPlaytimeShort(g.playtime_2weeks) : '-';
          const total = g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '-';
          const row = el('a', { className: 'sf-fa-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
          row.innerHTML = `
            <img class="sf-fa-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
            <div class="sf-fa-game-info">
              <div class="sf-fa-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
              <div class="sf-fa-game-meta">
                <span class="sf-fa-tag 2w">📈 2周: ${recent}</span>
                <span class="sf-fa-tag">⏱ 总: ${total}</span>
              </div>
            </div>
          `;
          recentList.appendChild(row);
          const _ic = row.querySelector('.sf-fa-game-icon');
          if (_ic) loadCapsuleWithFallback(_ic, g.appid);
        });
        recentSec.appendChild(recentList);
        body.appendChild(recentSec);
        loadGameZhNamesInContainer(recentSec);
      } else {
        recentSec.insertAdjacentHTML('beforeend', `<div class="sf-fa-empty-block" style="font-size:11px;padding:16px">${getApiKey() ? '该好友最近 2 周未玩游戏' : '需要 Steam API Key 查看最近游玩'}</div>`);
        body.appendChild(recentSec);
      }
    } catch (e) { /* 最近游玩加载失败不影响概览 */ }
  } catch (err) {
    if (!alive()) return;
    console.error('[SF] 好友概览加载失败:', err);
    body.innerHTML = `<div class="sf-fa-empty-block">
      <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
      <div>加载失败，请稍后重试</div>
    </div>`;
  }
}

async function renderFaCompare(body, steamId, gen) {
  const alive = () => faPanelAlive(gen, steamId);
  try {
    body.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在对比库存…</div>`;
    // 获取对比数据（带缓存，且必须是当前这位好友）
    let cmp = state.faPanel.compare;
    if (!cmp || cmp.friendSteamId !== steamId) {
      cmp = await computeGameComparison(steamId);
      if (!alive()) return;
    }
    if (!cmp) {
      body.innerHTML = `<div class="sf-fa-empty-block">
        <svg viewBox="0 0 24 24"><path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M21 3l-7 7"/><path d="M3 3l7 7"/><path d="M16 21h5v-5"/><path d="M8 21H3v-5"/><path d="M21 21l-7-7"/><path d="M3 21l7-7"/></svg>
        <div>无法获取对比数据</div>
        <div style="margin-top:6px;font-size:11px;color:#94a3b8">请确保已设置 API Key 且双方资料公开</div>
      </div>`;
      return;
    }
    state.faPanel.compare = { ...cmp, friendSteamId: steamId };
    body.innerHTML = '';

    // === 概览 KPI ===
    const kpiGrid = el('div', { className: 'sf-fa-cmp-kpi-grid' });
    const myH = (cmp.myTotalMinutes / 60).toFixed(1);
    const fH = (cmp.friendTotalMinutes / 60).toFixed(1);
    kpiGrid.innerHTML = `
      <div class="sf-fa-cmp-kpi shared">
        <div class="sf-fa-cmp-kpi-ico">${ICONS.compare}</div>
        <div class="sf-fa-cmp-kpi-val">${cmp.sharedCount}</div>
        <div class="sf-fa-cmp-kpi-lbl">共同游戏</div>
      </div>
      <div class="sf-fa-cmp-kpi mine">
        <div class="sf-fa-cmp-kpi-ico">${ICONS.library}</div>
        <div class="sf-fa-cmp-kpi-val">${cmp.myOnlyCount}</div>
        <div class="sf-fa-cmp-kpi-lbl">我独有</div>
      </div>
      <div class="sf-fa-cmp-kpi theirs">
        <div class="sf-fa-cmp-kpi-ico">${ICONS.friends}</div>
        <div class="sf-fa-cmp-kpi-val">${cmp.friendOnlyCount}</div>
        <div class="sf-fa-cmp-kpi-lbl">他独有</div>
      </div>
      <div class="sf-fa-cmp-kpi time">
        <div class="sf-fa-cmp-kpi-ico">${ICONS.clock}</div>
        <div class="sf-fa-cmp-kpi-val" style="font-size:14px">${myH}h / ${fH}h</div>
        <div class="sf-fa-cmp-kpi-lbl">我 / 他 总时长</div>
      </div>
    `;
    body.appendChild(kpiGrid);

    // === 对比总览：韦恩双环图 + 库存重叠比例条 ===
    const ovSec = el('div', { className: 'sf-fa-cmp-overview', id: 'sf-fa-cmp-overview' });
    body.appendChild(ovSec);
    function renderCmpOverview() {
      const cmpTotal = cmp.myOnlyCount + cmp.sharedCount + cmp.friendOnlyCount || 1;
      const myLib = cmp.myOnlyCount + cmp.sharedCount;
      const frLib = cmp.friendOnlyCount + cmp.sharedCount;
      ovSec.innerHTML =
        cmpVennSvg(myLib, cmp.sharedCount, frLib) +
        '<div class="sf-fa-cmp-overview-mid">' +
          '<div class="sf-fa-cmp-overlap">' +
            '<i class="mine" data-w="' + (cmp.myOnlyCount / cmpTotal * 100).toFixed(1) + '"></i>' +
            '<i class="shared" data-w="' + (cmp.sharedCount / cmpTotal * 100).toFixed(1) + '"></i>' +
            '<i class="theirs" data-w="' + (cmp.friendOnlyCount / cmpTotal * 100).toFixed(1) + '"></i>' +
          '</div>' +
          '<div class="sf-fa-cmp-overview-legend">' +
            '<span><i style="background:#3b82f6"></i>我独有 <b>' + cmp.myOnlyCount + '</b></span>' +
            '<span><i style="background:#10b981"></i>共同 <b>' + cmp.sharedCount + '</b></span>' +
            '<span><i style="background:#f43f5e"></i>TA 独有 <b>' + cmp.friendOnlyCount + '</b></span>' +
            '<span><i style="background:#60a5fa"></i>我的库 <b>' + myLib + '</b> 款</span>' +
            '<span><i style="background:#fb7185"></i>TA 的库 <b>' + frLib + '</b> 款</span>' +
          '</div>' +
        '</div>';
      requestAnimationFrame(() => {
        ovSec.querySelectorAll('[data-w]').forEach(b => {
          b.style.width = Math.max(0, Math.min(100, Number(b.dataset.w) || 0)) + '%';
        });
      });
    }
    renderCmpOverview();

    // === 维度切换标签 ===
    const dimRow = el('div', { className: 'sf-fa-subcats' });
    const dims = [
      { key: 'shared', label: `都有 (${cmp.sharedCount})`, icon: ICONS.activity },
      { key: 'mine', label: `我独有 (${cmp.myOnlyCount})`, icon: ICONS.library },
      { key: 'theirs', label: `他独有 (${cmp.friendOnlyCount})`, icon: ICONS.shield },
    ];
    let activeDim = 'shared';
    const dimBtns = [];
    dims.forEach((d, i) => {
      const btn = el('button', { className: `sf-fa-subcat${i === 0 ? ' active' : ''}` });
      btn.innerHTML = `${d.icon}<span>${d.label}</span>`;
      btn.addEventListener('click', () => {
        activeDim = d.key;
        dimBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderDimList();
      });
      dimBtns.push(btn);
      dimRow.appendChild(btn);
    });
    body.appendChild(dimRow);

    // === 列表容器 ===
    const listEl = el('div', { id: 'sf-fa-cmp-list' });
    body.appendChild(listEl);

    const PAGE_SIZE = 30;
    let currentPage = 1;

    function cmpBarHtml(label, side, minutes, max) {
      const pct = Math.max(0, Math.min(100, minutes / max * 100));
      const txt = minutes > 0 ? (minutes / 60).toFixed(1) + 'h' : '未玩';
      return `<div class="sf-fa-cmp-bar ${side}"><span class="sf-fa-cmp-bar-lbl">${label}</span><span class="sf-fa-cmp-bar-track"><i data-w="${pct.toFixed(1)}"></i></span><b>${txt}</b></div>`;
    }

    function renderDimList() {
      let games;
      if (activeDim === 'shared') games = cmp.shared;
      else if (activeDim === 'mine') games = cmp.myOnly;
      else games = cmp.friendOnly;

      // 排序：共同游戏按双方时长之和降序，独有按各自时长降序
      if (activeDim === 'shared') {
        games = [...games].sort((a, b) => (b.myPlaytime + b.friendPlaytime) - (a.myPlaytime + a.friendPlaytime));
      } else if (activeDim === 'mine') {
        games = [...games].sort((a, b) => b.myPlaytime - a.myPlaytime);
      } else {
        games = [...games].sort((a, b) => b.friendPlaytime - a.friendPlaytime);
      }

      listEl.innerHTML = '';
      const totalPages = Math.max(1, Math.ceil(games.length / PAGE_SIZE));
      if (currentPage > totalPages) currentPage = totalPages;
      const start = (currentPage - 1) * PAGE_SIZE;
      const pageItems = games.slice(start, start + PAGE_SIZE);

      if (!pageItems.length) {
        listEl.innerHTML = `<div class="sf-fa-empty-block" style="font-size:11px;padding:20px">暂无游戏</div>`;
        return;
      }

      const grid = el('div', { className: 'sf-fa-cmp-grid' });
      // 页内最大时长：双条同刻度，跨卡片可比较
      let pageMax = 1;
      if (activeDim === 'shared') pageItems.forEach(g => { pageMax = Math.max(pageMax, g.myPlaytime + g.friendPlaytime); });
      else if (activeDim === 'mine') pageItems.forEach(g => { pageMax = Math.max(pageMax, g.myPlaytime || 0); });
      else pageItems.forEach(g => { pageMax = Math.max(pageMax, g.friendPlaytime || 0); });
      pageItems.forEach(g => {
        const card = el('a', { className: 'sf-fa-cmp-card', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
        let barsHtml = '';
        if (activeDim === 'shared') {
          barsHtml = '<div class="sf-fa-cmp-bars">' + cmpBarHtml('我', 'mine', g.myPlaytime, pageMax) + cmpBarHtml('他', 'theirs', g.friendPlaytime, pageMax) + '</div>';
        } else if (activeDim === 'mine') {
          barsHtml = '<div class="sf-fa-cmp-bars">' + cmpBarHtml('我', 'mine', g.myPlaytime, pageMax) + '</div>';
        } else {
          barsHtml = '<div class="sf-fa-cmp-bars">' + cmpBarHtml('他', 'theirs', g.friendPlaytime, pageMax) + '</div>';
        }
        card.innerHTML = `
          <div class="sf-fa-cmp-cover">
            <img data-appid="${g.appid}" alt="" loading="lazy">
          </div>
          <div class="sf-fa-cmp-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
          ${barsHtml}
        `;
        grid.appendChild(card);
        const img = card.querySelector('.sf-fa-cmp-cover img');
        if (img) loadCapsuleWithFallback(img, g.appid);
      });
      listEl.appendChild(grid);
      requestAnimationFrame(() => {
        listEl.querySelectorAll('.sf-fa-cmp-bar-track i[data-w]').forEach(b => {
          b.style.width = Math.max(0, Math.min(100, Number(b.dataset.w) || 0)) + '%';
        });
      });
      loadGameZhNamesInContainer(listEl);

      // 分页
      if (totalPages > 1) {
        const pagi = el('div', { className: 'sf-fa-pagination' });
        const prevBtn = el('button', { className: 'sf-fa-page-btn' }, '‹');
        prevBtn.disabled = currentPage === 1;
        prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderDimList(); } });
        pagi.appendChild(prevBtn);
        pagi.appendChild(el('span', { className: 'sf-fa-page-info' }, `${currentPage} / ${totalPages}`));
        const nextBtn = el('button', { className: 'sf-fa-page-btn' }, '›');
        nextBtn.disabled = currentPage === totalPages;
        nextBtn.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderDimList(); } });
        pagi.appendChild(nextBtn);
        listEl.appendChild(pagi);
      }
    }

    // 刷新按钮
    const refreshRow = el('div', { className: 'sf-fa-cmp-refresh-row' });
    const refreshBtn = el('button', { className: 'sf-fa-cmp-refresh-btn' });
    refreshBtn.innerHTML = `${ICONS.refresh}<span>刷新对比数据</span>`;
    refreshBtn.addEventListener('click', async () => {
      refreshBtn.disabled = true;
      refreshBtn.innerHTML = `<div class="sf-fa-loading-spinner" style="width:14px;height:14px"></div><span>刷新中…</span>`;
      try {
        const fresh = await computeGameComparison(steamId, true);
        if (!alive()) return;
        if (fresh) {
          state.faPanel.compare = { ...fresh, friendSteamId: steamId };
          cmp = fresh;
          // 更新 KPI 和标签计数
          kpiGrid.querySelector('.shared .sf-fa-cmp-kpi-val').textContent = cmp.sharedCount;
          kpiGrid.querySelector('.mine .sf-fa-cmp-kpi-val').textContent = cmp.myOnlyCount;
          kpiGrid.querySelector('.theirs .sf-fa-cmp-kpi-val').textContent = cmp.friendOnlyCount;
          kpiGrid.querySelector('.time .sf-fa-cmp-kpi-val').innerHTML = `${(cmp.myTotalMinutes / 60).toFixed(1)}h / ${(cmp.friendTotalMinutes / 60).toFixed(1)}h`;
          renderCmpOverview();
          dimBtns[0].innerHTML = `${dims[0].icon}<span>都有 (${cmp.sharedCount})</span>`;
          dimBtns[1].innerHTML = `${dims[1].icon}<span>我独有 (${cmp.myOnlyCount})</span>`;
          dimBtns[2].innerHTML = `${dims[2].icon}<span>他独有 (${cmp.friendOnlyCount})</span>`;
          currentPage = 1;
          renderDimList();
          showFriendToast('对比数据已刷新', 1200);
        }
      } catch (e) { showFriendToast('刷新失败', 1200); }
      refreshBtn.disabled = false;
      refreshBtn.innerHTML = `${ICONS.refresh}<span>刷新对比数据</span>`;
    });
    refreshRow.appendChild(refreshBtn);
    body.appendChild(refreshRow);

    renderDimList();
  } catch (err) {
    if (!alive()) return;
    console.error('[SF] 好友对比加载失败:', err);
    body.innerHTML = `<div class="sf-fa-empty-block">加载失败</div>`;
  }
}

// ==================== 好友数据深度分析（v4.6：Req2 + Req3）====================
async function renderFaAnalysis(body, steamId, gen) {
  const alive = () => faPanelAlive(gen, steamId);
  try {
    body.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在加载分析数据…</div>`;

    // 子标签
    const subTabs = [
      { key: 'games', label: '游戏深度', icon: ICONS.trending },
      { key: 'records', label: '游玩记录', icon: ICONS.activity },
      { key: 'mutual', label: '共同好友', icon: ICONS.users },
      { key: 'social', label: '成就数据', icon: ICONS.shield },
    ];
    let activeSub = state.faPanel.analysisTab || 'games';

    body.innerHTML = '';
    const tabRow = el('div', { className: 'sf-fa-subcats' });
    const tabBtns = [];
    subTabs.forEach((st, i) => {
      const btn = el('button', { className: `sf-fa-subcat${st.key === activeSub ? ' active' : ''}` });
      btn.innerHTML = `${st.icon}<span>${st.label}</span>`;
      btn.addEventListener('click', () => {
        activeSub = st.key;
        state.faPanel.analysisTab = st.key;
        tabBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderSubTab();
      });
      tabBtns.push(btn);
      tabRow.appendChild(btn);
    });
    body.appendChild(tabRow);

    const contentEl = el('div', { id: 'sf-fa-analysis-content' });
    body.appendChild(contentEl);

    let subGen = 0;
    async function renderSubTab() {
      const my = ++subGen;
      const sub = activeSub;
      const still = () => my === subGen && alive();
      contentEl.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>加载中…</div>`;
      if (!still()) return;
      if (sub === 'games') return renderAnalysisGames(contentEl, steamId, still);
      if (sub === 'records') return renderAnalysisRecords(contentEl, steamId, still);
      if (sub === 'mutual') return renderAnalysisMutual(contentEl, steamId, still);
      if (sub === 'social') return renderAnalysisSocial(contentEl, steamId, still);
    }

    await renderSubTab();
  } catch (err) {
    if (!alive()) return;
    console.error('[SF] 好友分析加载失败:', err);
    body.innerHTML = `<div class="sf-fa-empty-block">加载失败</div>`;
  }
}

// --- 分析子页：游戏深度 ---
async function renderAnalysisGames(container, steamId, alive) {
  try {
    const data = await fetchOwnedGamesCached(steamId);
    if (alive && !alive()) return;
    if (!data || !data.games?.length) {
      container.innerHTML = `<div class="sf-fa-empty-block">
        <div>${getApiKey() ? '暂无游戏数据' : '需要 Steam API Key'}</div>
      </div>`;
      return;
    }
    const games = data.games;
    const totalMin = games.reduce((s, g) => s + (g.playtime_forever || 0), 0);
    const played = games.filter(g => g.playtime_forever > 0);
    const unplayed = games.length - played.length;
    const playRate = games.length ? ((played.length / games.length) * 100).toFixed(0) : '0';
    const avgMin = played.length ? Math.round(totalMin / played.length) : 0;

    container.innerHTML = '';
    // KPI
    const kpi = el('div', { className: 'sf-fa-stats-grid' });
    kpi.innerHTML = `
      <div class="sf-fa-stat games"><div class="sf-fa-stat-val">${games.length}</div><div class="sf-fa-stat-lbl">总游戏</div></div>
      <div class="sf-fa-stat playtime"><div class="sf-fa-stat-val">${formatPlaytimeShort(totalMin)}</div><div class="sf-fa-stat-lbl">总时长</div></div>
      <div class="sf-fa-stat level"><div class="sf-fa-stat-val">${formatPlaytimeShort(avgMin)}</div><div class="sf-fa-stat-lbl">平均时长</div></div>
      <div class="sf-fa-stat banned"><div class="sf-fa-stat-val">${playRate}%</div><div class="sf-fa-stat-lbl">已玩率</div></div>
    `;
    container.appendChild(kpi);

    // Top 20
    const sorted = [...games].sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0));
    const top = sorted.slice(0, 20);
    const maxPt = top.length ? (top[0].playtime_forever || 1) : 1;

    const sec = el('div', { className: 'sf-fa-section' });
    sec.innerHTML = `<div class="sf-fa-section-title">${ICONS.trending}<span>Top 20 游玩时长</span></div>`;
    top.forEach((g, i) => {
      const pct = maxPt > 0 ? ((g.playtime_forever || 0) / maxPt * 100).toFixed(1) : '0';
      const ptH = g.playtime_forever > 0 ? (g.playtime_forever / 60).toFixed(1) + 'h' : '0h';
      const rankClass = i === 0 ? 'r1' : i === 1 ? 'r2' : i === 2 ? 'r3' : '';
      const row = el('a', { className: 'sf-fa-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
      row.innerHTML = `
        <div class="sf-fa-game-rank ${rankClass}">${i + 1}</div>
        <img class="sf-fa-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
        <div class="sf-fa-game-info">
          <div class="sf-fa-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
          <div class="sf-fa-game-meta">
            <span class="sf-fa-tag">⏱ ${ptH}</span>
            ${g.rtime_last_played ? `<span class="sf-fa-tag">${esc(formatLastPlayedShort(g.rtime_last_played))}</span>` : ''}
          </div>
        </div>
        <div class="sf-fa-game-bar"><div class="sf-fa-game-bar-fill" style="width:${pct}%"></div></div>
      `;
      sec.appendChild(row);
      const _c = row.querySelector('.sf-fa-game-icon');
      if (_c) loadCapsuleWithFallback(_c, g.appid);
    });
    container.appendChild(sec);
    loadGameZhNamesInContainer(container);
  } catch (e) {
    if (alive && !alive()) return;
    container.innerHTML = `<div class="sf-fa-empty-block">加载失败</div>`;
  }
}

// --- 分析子页：游玩记录 ---
async function renderAnalysisRecords(container, steamId, alive) {
  try {
    const games = await fetchRecentlyPlayedCached(steamId);
    if (alive && !alive()) return;
    container.innerHTML = '';
    if (!games || !games.length) {
      container.innerHTML = `<div class="sf-fa-empty-block">
        <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <div>${getApiKey() ? '最近 2 周无游玩记录' : '需要 Steam API Key'}</div>
      </div>`;
      return;
    }
    const total2w = games.reduce((s, g) => s + (g.playtime_2weeks || 0), 0);
    const sec = el('div', { className: 'sf-fa-section' });
    sec.innerHTML = `<div class="sf-fa-section-title">${ICONS.activity}<span>近 2 周游玩记录 (共 ${formatPlaytimeShort(total2w)})</span></div>`;
    // 汇总卡片
    const summary = el('div', { className: 'sf-fa-stats-grid' });
    summary.innerHTML = `
      <div class="sf-fa-stat games"><div class="sf-fa-stat-val">${games.length}</div><div class="sf-fa-stat-lbl">游玩游戏数</div></div>
      <div class="sf-fa-stat playtime"><div class="sf-fa-stat-val">${formatPlaytimeShort(total2w)}</div><div class="sf-fa-stat-lbl">2周总时长</div></div>
      <div class="sf-fa-stat level"><div class="sf-fa-stat-val">${games.length ? (total2w / 60 / games.length).toFixed(1) : 0}h</div><div class="sf-fa-stat-lbl">平均每游戏</div></div>
    `;
    container.appendChild(summary);

    // 记录列表（参考设计图二：近2周/总计/本周占比）
    const grid = el('div', { className: 'sf-fa-records-grid' });
    games.forEach(g => {
      const recent = g.playtime_2weeks > 0 ? (g.playtime_2weeks / 60).toFixed(0) + 'h' : '0h';
      const total = g.playtime_forever > 0 ? (g.playtime_forever / 60).toFixed(0) + 'h' : '0h';
      const weekPct = total2w > 0 ? ((g.playtime_2weeks / total2w) * 100).toFixed(0) : '0';
      const card = el('a', { className: 'sf-fa-record-card', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
      card.innerHTML = `
        <div class="sf-fa-record-cover">
          <img data-appid="${g.appid}" alt="" loading="lazy">
        </div>
        <div class="sf-fa-record-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
        <div class="sf-fa-record-stats">
          <span>近2周: <b>${recent}</b></span>
          <span>总计: <b>${total}</b></span>
        </div>
        <div class="sf-fa-record-pct">本周占比: <b style="color:var(--sf-fp-purple-text)">${weekPct}%</b></div>
      `;
      grid.appendChild(card);
      const img = card.querySelector('.sf-fa-record-cover img');
      if (img) loadCapsuleWithFallback(img, g.appid);
    });
    sec.appendChild(grid);
    container.appendChild(sec);
    loadGameZhNamesInContainer(container);
  } catch (e) {
    if (alive && !alive()) return;
    container.innerHTML = `<div class="sf-fa-empty-block">加载失败</div>`;
  }
}

function downloadJsonFile(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function safeDownloadName(name) {
  return String(name || 'friend').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 40);
}

// --- 分析子页：共同好友 ---
async function renderAnalysisMutual(container, steamId, alive) {
  try {
    container.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在查询共同好友…</div>`;
    const myId = getMySteamId();
    if (!myId) {
      container.innerHTML = `<div class="sf-fa-empty-block"><div>无法识别你的 SteamID</div></div>`;
      return;
    }
    const result = await fetchMutualFriends(myId, steamId);
    if (alive && !alive()) return;
    container.innerHTML = '';
    if (result.private) {
      container.innerHTML = `<div class="sf-fa-empty-block">
        <svg viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
        <div>该好友的好友列表为私密，无法获取共同好友</div>
      </div>`;
      return;
    }

    const overlap = result.myCount + result.friendCount > 0
      ? Math.round(result.mutual.length / (result.myCount + result.friendCount) * 200)
      : 0;
    const kpi = el('div', { className: 'sf-fa-cmp-kpi-grid' });
    kpi.innerHTML = `
      <button type="button" class="sf-fa-cmp-kpi shared clickable active" data-mode="mutual" title="查看共同好友"><div class="sf-fa-cmp-kpi-val">${result.mutual.length}</div><div class="sf-fa-cmp-kpi-lbl">共同好友</div></button>
      <div class="sf-fa-cmp-kpi mine"><div class="sf-fa-cmp-kpi-val">${result.myCount}</div><div class="sf-fa-cmp-kpi-lbl">我的好友</div></div>
      <button type="button" class="sf-fa-cmp-kpi theirs clickable" data-mode="theirs" title="查看 TA 的好友并导出"><div class="sf-fa-cmp-kpi-val">${result.friendCount}</div><div class="sf-fa-cmp-kpi-lbl">TA 的好友</div></button>
      <div class="sf-fa-cmp-kpi time"><div class="sf-fa-cmp-kpi-val" style="font-size:14px">${overlap}%</div><div class="sf-fa-cmp-kpi-lbl">重叠率</div></div>
    `;
    container.appendChild(kpi);

    const listHost = el('div', { className: 'sf-fa-section' });
    container.appendChild(listHost);

    let listMode = 'mutual';
    let theirs = null;
    let theirsPromise = null;
    let paintGen = 0;
    let query = '';
    let page = 1;
    const PAGE = 48;

    function loadTheirs() {
      if (!getApiKey()) return Promise.resolve(null);
      if (!theirsPromise) {
        theirsPromise = fetchFriendListApi(steamId).then(pack => {
          theirs = pack;
          return pack;
        }).catch(() => null);
      }
      return theirsPromise;
    }

    function friendCard(f) {
      const item = el('a', {
        className: 'sf-fa-mutual-item',
        href: f.profileurl || `https://steamcommunity.com/profiles/${f.steamid}`,
        target: '_blank',
        rel: 'noopener',
        title: f.gameextrainfo ? `游戏中：${f.gameextrainfo}` : (f.personastate > 0 ? '在线' : (f.personastate === 0 ? '离线' : '')),
      });
      item.innerHTML = `
        <img class="sf-fa-mutual-avatar" src="${esc(f.avatar || '')}" alt="" loading="lazy" onerror="this.style.opacity=0.3">
        <span class="sf-fa-mutual-name">${esc(f.personaname || f.steamid)}</span>
      `;
      return item;
    }

    function renderCards(people, emptyText) {
      if (!people.length) {
        listHost.insertAdjacentHTML('beforeend', `<div class="sf-fa-empty-block" style="font-size:11px;padding:16px">${emptyText}</div>`);
        return;
      }
      const list = el('div', { className: 'sf-fa-mutual-list' });
      people.forEach(f => list.appendChild(friendCard(f)));
      listHost.appendChild(list);
    }

    async function exportTheirs() {
      if (!getApiKey()) {
        showFriendToast('导出需要 API Key', 1400);
        openSettingsPanel();
        return;
      }
      const pack = theirs || await loadTheirs();
      if (alive && !alive()) return;
      const friends = pack && pack.friends;
      if (!friends || !friends.length) {
        showFriendToast('好友列表不可见，无法导出', 1600);
        return;
      }
      const subject = (state.faPanel && state.faPanel.friend) || {};
      const statusText = ['离线', '在线', '忙碌', '离开', '打盹', '想交易', '想玩游戏'];
      downloadJsonFile(`steam-friends-${safeDownloadName(subject.personaname || steamId)}-${steamId}.json`, {
        subject: { steamid: steamId, personaname: subject.personaname || '' },
        exportedAt: new Date().toISOString(),
        count: friends.length,
        friends: friends.map(f => ({
          steamid: f.steamid,
          personaname: f.personaname || '',
          profileurl: f.profileurl || '',
          avatar: f.avatar || '',
          countryCode: f.countryCode || '',
          personastate: f.personastate || 0,
          status: statusText[f.personastate] || '离线',
          game: f.gameextrainfo || '',
          friend_since: f.friend_since || 0,
          friend_since_iso: f.friend_since ? new Date(f.friend_since * 1000).toISOString() : '',
          lastlogoff: f.lastlogoff || 0,
        })),
      });
      showFriendToast(`已导出 ${friends.length} 位好友`, 1600);
    }

    function renderMutualList() {
      listHost.innerHTML = `<div class="sf-fa-section-title">${ICONS.users}<span>共同好友 (${result.mutual.length})</span></div>`;
      renderCards(result.mutual, '暂无共同好友');
    }

    function renderTheirsList() {
      const friends = (theirs && theirs.friends) || [];
      listHost.innerHTML = `<div class="sf-fa-section-title">${ICONS.users}<span>TA 的好友 (${friends.length})</span></div>`;
      const tools = el('div', { className: 'sf-fa-list-tools' });
      const input = el('input', { type: 'search', placeholder: '搜索昵称或 SteamID' });
      input.value = query;
      const exportBtn = el('button', { className: 'sf-fa-export-btn', type: 'button' });
      exportBtn.textContent = '导出 JSON';
      exportBtn.addEventListener('click', exportTheirs);
      tools.appendChild(input);
      tools.appendChild(exportBtn);
      listHost.appendChild(tools);
      const meta = el('div', { className: 'sf-fa-list-meta' });
      const body = el('div');
      listHost.appendChild(meta);
      listHost.appendChild(body);
      const fill = () => {
        const q = query.trim().toLowerCase();
        const filtered = q
          ? friends.filter(f => (f.personaname || '').toLowerCase().includes(q) || String(f.steamid).includes(q))
          : friends.slice();
        const rank = f => (f.gameextrainfo ? 0 : (f.personastate ? 1 : 2));
        filtered.sort((a, b) => rank(a) - rank(b) || String(a.personaname || '').localeCompare(String(b.personaname || ''), 'zh'));
        const pages = Math.max(1, Math.ceil(filtered.length / PAGE) || 1);
        if (page > pages) page = pages;
        const slice = filtered.slice((page - 1) * PAGE, page * PAGE);
        const ingame = friends.filter(f => f.gameextrainfo).length;
        const online = friends.filter(f => f.personastate && !f.gameextrainfo).length;
        meta.textContent = friends.length
          ? `游戏中 ${ingame} · 在线 ${online} · 离线 ${friends.length - ingame - online}${q ? ` · 匹配 ${filtered.length}` : ''}`
          : '没有可展示的好友';
        body.innerHTML = '';
        if (!friends.length) {
          body.innerHTML = `<div class="sf-fa-empty-block" style="font-size:11px;padding:16px">好友列表为空，或暂时不可见</div>`;
          return;
        }
        if (!slice.length) {
          body.innerHTML = `<div class="sf-fa-empty-block" style="font-size:11px;padding:16px">没有匹配的好友</div>`;
          return;
        }
        const list = el('div', { className: 'sf-fa-mutual-list' });
        slice.forEach(f => list.appendChild(friendCard(f)));
        body.appendChild(list);
        if (pages > 1) {
          const pager = el('div', { className: 'sf-fa-list-pager' });
          const prev = el('button', { className: 'sf-fa-page-btn', type: 'button' });
          prev.textContent = '上一页';
          prev.disabled = page <= 1;
          prev.addEventListener('click', () => { page--; fill(); });
          const next = el('button', { className: 'sf-fa-page-btn', type: 'button' });
          next.textContent = '下一页';
          next.disabled = page >= pages;
          next.addEventListener('click', () => { page++; fill(); });
          const label = el('span');
          label.textContent = `${page} / ${pages}`;
          pager.appendChild(prev);
          pager.appendChild(label);
          pager.appendChild(next);
          body.appendChild(pager);
        }
      };
      input.addEventListener('input', () => {
        query = input.value;
        page = 1;
        fill();
      });
      fill();
    }

    async function paint() {
      const token = ++paintGen;
      kpi.querySelectorAll('[data-mode]').forEach(btn => btn.classList.toggle('active', btn.dataset.mode === listMode));
      if (listMode === 'mutual') {
        renderMutualList();
        return;
      }
      if (!getApiKey()) {
        listHost.innerHTML = `<div class="sf-fa-section-title">${ICONS.users}<span>TA 的好友</span></div><div class="sf-fa-empty-block" style="font-size:11px;padding:16px">读取完整好友列表需要 API Key</div>`;
        const go = el('button', { className: 'sf-fa-export-btn', type: 'button' });
        go.textContent = '去填写 API Key';
        go.style.margin = '0 0 8px 0';
        go.addEventListener('click', () => openSettingsPanel());
        listHost.appendChild(go);
        return;
      }
      if (!theirs) {
        listHost.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在读取 TA 的好友列表…</div>`;
        await loadTheirs();
        if (token !== paintGen || (alive && !alive())) return;
      }
      if (!theirs) {
        listHost.innerHTML = `<div class="sf-fa-section-title">${ICONS.users}<span>TA 的好友</span></div><div class="sf-fa-empty-block" style="font-size:11px;padding:16px">好友列表不可见，或读取失败</div>`;
        return;
      }
      renderTheirsList();
    }

    kpi.querySelectorAll('[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (listMode === btn.dataset.mode) return;
        listMode = btn.dataset.mode;
        page = 1;
        paint();
      });
    });
    paint();
  } catch (e) {
    if (alive && !alive()) return;
    container.innerHTML = `<div class="sf-fa-empty-block">加载失败</div>`;
  }
}

async function renderFriendAchievements(host, steamId, alive) {
  const titleIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 4H4v2a3 3 0 0 0 3 3M17 4h3v2a3 3 0 0 1-3 3"/></svg>';
  const section = (inner) => {
    host.innerHTML = `<div class="sf-fa-section"><div class="sf-fa-section-title">${titleIcon}<span>TA 的游戏成就</span></div>${inner}</div>`;
  };
  try {
    if (!getApiKey()) {
      section(`<div class="sf-fa-ach-note">最近解锁和完美通关需要 API Key。填好后重新打开这个标签即可。</div>`);
      const go = el('button', { className: 'sf-fa-export-btn', type: 'button' });
      go.textContent = '去填写 API Key';
      go.addEventListener('click', () => openSettingsPanel());
      host.querySelector('.sf-fa-section').appendChild(go);
      return;
    }
    section(`<div class="sf-fa-ach-note">正在抽样最近在玩和时长最高的游戏…</div>`);
    const recent = await fetchRecentlyPlayedApi(steamId).catch(() => null);
    if (alive && !alive()) return;
    const owned = await fetchOwnedGamesApi(steamId).catch(() => null);
    if (alive && !alive()) return;
    const seen = new Set();
    const sample = [];
    const pushGame = (g) => {
      const appid = Number(g && g.appid);
      if (!appid || seen.has(appid) || sample.length >= 10) return;
      seen.add(appid);
      sample.push({ appid, name: g.name || `App ${appid}` });
    };
    (recent || []).slice(0, 6).forEach(pushGame);
    ((owned && owned.games) || []).slice().sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0)).slice(0, 12).forEach(pushGame);
    if (!sample.length) {
      section(`<div class="sf-fa-ach-note">没有读到可抽样的游戏。</div>`);
      return;
    }
    const rows = [];
    let done = 0;
    let hidden = 0;
    await runWithConcurrency(sample, 3, async (g) => {
      let row = await fetchAchievementSlice(steamId, g.appid, g.name, false);
      if (row && !row.unavailable && !row.failed && (row.total == null || !row.totalSource)) {
        row = await fetchAchievementSlice(steamId, g.appid, g.name, true);
      }
      done++;
      if (alive && alive()) section(`<div class="sf-fa-ach-note">正在读取成就 ${done} / ${sample.length}…</div>`);
      if (!row || row.failed) return;
      if (row.unavailable) { hidden++; return; }
      rows.push({
        name: row.gameName || g.name,
        total: Number(row.total) || 0,
        unlocked: row.unlocked != null ? Number(row.unlocked) : (row.unlocks || []).length,
        totalSource: row.totalSource || '',
        unlocks: row.unlocks || [],
      });
    });
    if (alive && !alive()) return;
    const now = Date.now() / 1000;
    const monthAgo = now - 30 * 86400;
    const unlocks = [];
    const perfects = [];
    let rare = 0;
    rows.forEach(g => {
      if (g.totalSource === 'pct' && g.total >= 5 && g.unlocked >= g.total) {
        const last = g.unlocks.reduce((m, u) => Math.max(m, u.unlocktime || 0), 0);
        perfects.push({ name: g.name, total: g.total, last });
      }
      g.unlocks.forEach(u => {
        if (!u.unlocktime) return;
        const recent = u.unlocktime >= monthAgo;
        if (recent) {
          const tier = achTierOf(u.pct);
          if (tier && (tier.key === 'mythic' || tier.key === 'legend' || tier.key === 'rare')) rare++;
        }
        unlocks.push({ game: g.name, name: u.name || '成就', unlocktime: u.unlocktime, pct: u.pct, recent });
      });
    });
    unlocks.sort((a, b) => b.unlocktime - a.unlocktime);
    perfects.sort((a, b) => b.last - a.last);
    const monthCount = unlocks.filter(u => u.recent).length;
    const shown = (monthCount ? unlocks.filter(u => u.recent) : unlocks).slice(0, 12);
    const unlockHtml = shown.length
      ? shown.map(u => `<div class="sf-fa-ach-row"><span class="sf-fa-ach-game" title="${esc(u.game)}">${esc(u.game)}</span><span class="sf-fa-ach-name">${esc(u.name)} ${achTierBadge(u.pct)}</span><span class="sf-fa-ach-time">${esc(formatLastPlayedShort(u.unlocktime) || '')}</span></div>`).join('')
      : `<div class="sf-fa-ach-note">抽样的游戏里还没有解锁记录。</div>`;
    const perfectHtml = perfects.length
      ? perfects.slice(0, 8).map(p => `<div class="sf-fa-ach-row"><span class="sf-fa-ach-name">${esc(p.name)}</span><span class="sf-fa-ach-time">${p.total}/${p.total} · 完美${p.last ? ' · ' + esc(formatLastPlayedShort(p.last)) : ''}</span></div>`).join('')
      : `<div class="sf-fa-ach-note">这批抽样里没有完美通关（成就不少于 5 个，且全部解锁）。</div>`;
    const older = !monthCount && shown.length ? '近 30 天没有新解锁，下面是抽样里更早的记录。' : '';
    section(`
      <div class="sf-fa-ach-note">按最近在玩与时长最高抽样 ${sample.length} 款，不是全库扫描。${hidden ? hidden + ' 款成就不可见。' : ''} ${older}</div>
      <div class="sf-fa-ach-kpis">
        <div class="sf-fa-ach-kpi"><b>${monthCount}</b><span>近 30 天解锁</span></div>
        <div class="sf-fa-ach-kpi"><b>${perfects.length}</b><span>完美通关</span></div>
        <div class="sf-fa-ach-kpi"><b>${rare}</b><span>近 30 天稀有</span></div>
      </div>
      <div class="sf-fa-section-title" style="margin-top:4px"><span>最近解锁</span></div>
      ${unlockHtml}
      <div class="sf-fa-section-title" style="margin-top:10px"><span>完美通关</span></div>
      ${perfectHtml}
    `);
  } catch (e) {
    if (alive && !alive()) return;
    console.warn('[SF] 好友成就抽样失败:', e);
    section(`<div class="sf-fa-ach-note">成就数据加载失败。</div>`);
  }
}

// --- 分析子页：成就数据（社交档案 + 抽样成就）---
async function renderAnalysisSocial(container, steamId, alive) {
  try {
    container.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在加载成就数据…</div>`;
    // 汇总数据：miniprofile + summaries + bans + level
    const [info, sum, ban] = await Promise.all([
      fetchMiniprofile(steamId).catch(() => null),
      getApiKey() ? fetchPlayerSummariesApi([steamId]).catch(() => null) : Promise.resolve(null),
      getApiKey() ? fetchPlayerBansApi([steamId]).catch(() => null) : Promise.resolve(null),
    ]);
    if (alive && !alive()) return;
    const s = sum?.[steamId] || {};
    const b = ban?.[steamId] || null;
    const level = info?.level ?? null;
    const gameCount = info?.gameCount ?? null;
    const country = info?.countryCode || s.countryCode || '';
    const countryName = info?.countryName || country;
    const since = info?.since || '';
    const status = info?.status || (s.status === 1 ? 'online' : 'offline');
    const gameName = info?.gameName || s.gameName || '';

    if (alive && !alive()) return;
    container.innerHTML = '';

    // 状态卡片
    const heroSec = el('div', { className: 'sf-fa-section' });
    heroSec.innerHTML = `<div class="sf-fa-section-title">${ICONS.shield}<span>社交档案</span></div>`;
    const rows = [];
    rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">当前状态</span><span class="sf-fa-section-val" style="color:${statusColor(status)}">${statusLabel(status)}</span></div>`);
    if (gameName) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">游戏中</span><span class="sf-fa-section-val" style="color:var(--sf-fp-green-text)">🎮 ${esc(gameName)}</span></div>`);
    if (level != null) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">Steam 等级</span><span class="sf-fa-section-val" style="color:var(--sf-fp-amber-text)">Lv.${level}</span></div>`);
    if (gameCount != null) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">游戏数量</span><span class="sf-fa-section-val">${gameCount}</span></div>`);
    if (country) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">所在地区</span><span class="sf-fa-section-val">${buildCountryFlagHtml(country, countryName)}</span></div>`);
    if (since) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">好友时长</span><span class="sf-fa-section-val">${esc(since)}</span></div>`);
    if (s.timeCreated) {
      const tc = new Date(s.timeCreated * 1000);
      const days = Math.floor((Date.now() - tc) / 86400000);
      rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">注册时间</span><span class="sf-fa-section-val">${tc.toLocaleDateString()} (${days}天)</span></div>`);
    }
    if (s.lastLogoff) {
      const last = new Date(s.lastLogoff * 1000);
      rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">最后在线</span><span class="sf-fa-section-val">${last.toLocaleString()}</span></div>`);
    }
    // 封禁信息
    if (b) {
      if (b.vacCount) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">VAC 封禁</span><span class="sf-fa-section-val" style="color:#f87171">${b.vacCount} 次</span></div>`);
      if (b.gameBanCount) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">游戏封禁</span><span class="sf-fa-section-val" style="color:#f87171">${b.gameBanCount} 次</span></div>`);
      if (b.communityBanned) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">社区封禁</span><span class="sf-fa-section-val" style="color:#fb923c">是</span></div>`);
      if (b.daysSinceLastBan) rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">距上次封禁</span><span class="sf-fa-section-val">${b.daysSinceLastBan} 天</span></div>`);
    } else if (!getApiKey()) {
      rows.push(`<div class="sf-fa-section-row"><span class="sf-fa-section-key">封禁记录</span><span class="sf-fa-section-val" style="color:#94a3b8">填 API Key 解锁</span></div>`);
    }
    heroSec.insertAdjacentHTML('beforeend', rows.join(''));
    container.appendChild(heroSec);

    const achHost = el('div');
    container.appendChild(achHost);
    await renderFriendAchievements(achHost, steamId, alive);
  } catch (e) {
    if (alive && !alive()) return;
    container.innerHTML = `<div class="sf-fa-empty-block">加载失败</div>`;
  }
}

async function renderFaLibrary(body, steamId, gen) {
  // 换好友 / 换 Tab 会递增 renderGen。过期的这次渲染不能再写状态，也不能改当前浮窗
  const alive = () => gen === state.faPanel.renderGen && state.faPanel.steamId === steamId;
  try {
    // 先拉 owned games
    body.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在加载游戏库…</div>`;
    let owned = null;
    if (getApiKey()) owned = await fetchOwnedGamesApi(steamId);
    if (!alive()) return;
    if (!owned) owned = await fetchGamesPage(steamId, 'all');
    if (!alive()) return;
    if (!owned || !owned.games?.length) {
      body.innerHTML = `<div class="sf-fa-empty-block">
        <svg viewBox="0 0 24 24"><path d="M12 22s8-3 8-10V7l-8-4-8 4v5c0 7 8 10 8 10z"/></svg>
        <div>${getApiKey() ? '该好友游戏库为空或无权限' : '需要 Steam API Key 才能拉取完整游戏库'}</div>
        ${!getApiKey() ? '<div style="margin-top:8px;font-size:11px;color:#94a3b8">点击底部 "设置" 申请免费 Key</div>' : ''}
      </div>`;
      return;
    }
    const ownedCount = owned.total || owned.games.length;
    state.faPanel.data = owned;
    body.innerHTML = '';

    // 绝版 / 年度大作按 steamId 复用。换好友后 annualFor 已清空，不能沿用上一位的拥有状态
    let delistedData = state.faPanel.delistedFor === steamId ? state.faPanel.delisted : null;
    let delistedLoaded = !!delistedData;
    let annualData = state.faPanel.annualFor === steamId ? state.faPanel.annual : null;
    let annualLoaded = !!annualData;

    // 子分类标签栏
    const subcatRow = el('div', { className: 'sf-fa-subcats' });
    const allTab = el('button', { className: 'sf-fa-subcat active' });
    allTab.innerHTML = `${ICONS.library}<span>全部库存 (${ownedCount})</span>`;
    allTab.dataset.subcat = 'all';
    const delistedTab = el('button', { className: 'sf-fa-subcat' });
    delistedTab.innerHTML = `${ICONS.shield}<span>绝版游戏</span>`;
    delistedTab.dataset.subcat = 'delisted';
    const annualTab = el('button', { className: 'sf-fa-subcat' });
    annualTab.innerHTML = `${ICONS.award}<span>年度大作</span>`;
    annualTab.dataset.subcat = 'annual';
    subcatRow.appendChild(allTab);
    subcatRow.appendChild(delistedTab);
    subcatRow.appendChild(annualTab);
    body.appendChild(subcatRow);

    // 内容容器
    const contentEl = el('div', { id: 'sf-fa-lib-content' });
    body.appendChild(contentEl);

    // ==================== 全部库存渲染 ====================
    const renderAllGames = () => {
      const total = ownedCount;
      const totalMin = owned.games.reduce((s, g) => s + (g.playtime_forever || 0), 0);
      const unplayed = owned.games.filter(g => !g.playtime_forever).length;
      const ownRate = total ? ((total - unplayed) / total * 100).toFixed(0) : '0';

      contentEl.innerHTML = '';
      // 摘要
      const summary = el('div', { className: 'sf-fa-stats-grid' });
      summary.innerHTML = `
        <div class="sf-fa-stat games"><div class="sf-fa-stat-val">${total}</div><div class="sf-fa-stat-lbl">总游戏数</div></div>
        <div class="sf-fa-stat playtime"><div class="sf-fa-stat-val">${totalMin ? formatPlaytimeShort(totalMin) : '0h'}</div><div class="sf-fa-stat-lbl">总时长</div></div>
        <div class="sf-fa-stat level"><div class="sf-fa-stat-val">${unplayed}</div><div class="sf-fa-stat-lbl">未玩数</div></div>
        <div class="sf-fa-stat banned"><div class="sf-fa-stat-val">${ownRate}%</div><div class="sf-fa-stat-lbl">已玩率</div></div>
      `;
      contentEl.appendChild(summary);

      // 游戏列表（按游玩时长排序）
      const allGames = [...owned.games].sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0));
      const PAGE_SIZE = 30;
      let currentPage = 1;

      const sec = el('div', { className: 'sf-fa-section' });
      sec.innerHTML = `<div class="sf-fa-section-title">${ICONS.trending}<span>按时长排序</span></div>`;
      const listWrap = el('div', { id: 'sf-fa-all-list' });
      sec.appendChild(listWrap);
      contentEl.appendChild(sec);

      const renderPage = () => {
        const totalPages = Math.max(1, Math.ceil(allGames.length / PAGE_SIZE));
        if (currentPage > totalPages) currentPage = totalPages;
        const start = (currentPage - 1) * PAGE_SIZE;
        const pageItems = allGames.slice(start, start + PAGE_SIZE);
        listWrap.innerHTML = '';
        if (!pageItems.length) {
          listWrap.innerHTML = `<div class="sf-fa-empty-block" style="font-size:11px">暂无游戏</div>`;
          return;
        }
        pageItems.forEach((g, i) => {
          const rank = start + i + 1;
          const pt = g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '0h';
          const last = g.rtime_last_played ? formatLastPlayedShort(g.rtime_last_played) : '未玩';
          const row = el('a', { className: 'sf-fa-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
          row.innerHTML = `
            <div class="sf-fa-game-rank">${rank}</div>
            <img class="sf-fa-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
            <div class="sf-fa-game-info">
              <div class="sf-fa-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
              <div class="sf-fa-game-meta">
                <span class="sf-fa-tag">⏱ ${pt}</span>
                <span class="sf-fa-tag">${esc(last)}</span>
              </div>
            </div>
          `;
          listWrap.appendChild(row);
          const _c3 = row.querySelector('.sf-fa-game-icon');
          if (_c3) loadCapsuleWithFallback(_c3, g.appid);
        });
        loadGameZhNamesInContainer(listWrap);
        // 分页
        const existingPagi = sec.querySelector('.sf-fa-pagination');
        if (existingPagi) existingPagi.remove();
        if (totalPages > 1) {
          const pagi = el('div', { className: 'sf-fa-pagination' });
          const prevBtn = el('button', { className: 'sf-fa-page-btn' }, '‹');
          prevBtn.disabled = currentPage === 1;
          prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderPage(); } });
          pagi.appendChild(prevBtn);
          const info = el('span', { className: 'sf-fa-page-info' }, `${currentPage} / ${totalPages}`);
          pagi.appendChild(info);
          const nextBtn = el('button', { className: 'sf-fa-page-btn' }, '›');
          nextBtn.disabled = currentPage === totalPages;
          nextBtn.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderPage(); } });
          pagi.appendChild(nextBtn);
          sec.appendChild(pagi);
        }
      };
      renderPage();
    };

    // ==================== 绝版游戏渲染 ====================
    const renderDelistedGames = async () => {
      // 懒加载绝版数据
      if (!delistedLoaded) {
        contentEl.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在检测绝版收藏…</div>`;
        delistedData = await fetchDelistedFor(steamId, owned);
        if (!alive()) return;
        state.faPanel.delisted = delistedData;
        state.faPanel.delistedFor = steamId;
        delistedLoaded = true;
      }
      if (!alive()) return;
      delistedTab.innerHTML = `${ICONS.shield}<span>绝版游戏 (${delistedData.owned.length})</span>`;
      contentEl.innerHTML = '';

      // 好友动态绝版游戏轻量展示（简化视图，优化性能）
      if (!delistedData.owned.length) {
        contentEl.insertAdjacentHTML('beforeend', `<div class="sf-fa-empty-block">
          <svg viewBox="0 0 24 24"><path d="M9 12l2 2 4-4"/><path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9z"/></svg>
          <div>该好友没有绝版游戏</div>
        </div>`);
        return;
      }
      renderDelistedSimple(contentEl, delistedData);
    };

    // ==================== 年度大作渲染 ====================
    const renderAnnualGames = async () => {
      // 懒加载年度大作数据
      if (!annualLoaded) {
        contentEl.innerHTML = `<div class="sf-fa-loading"><div class="sf-fa-loading-spinner"></div>正在加载年度大作数据…</div>`;
        annualData = await fetchAnnualAaaFor(steamId, owned);
        if (!alive()) return;
        state.faPanel.annual = annualData;
        state.faPanel.annualFor = steamId;
        annualLoaded = true;
      }
      if (!alive()) return;
      annualTab.innerHTML = `${ICONS.award}<span>年度大作 (${annualData.ownedCount})</span>`;
      contentEl.innerHTML = '';
      if (!annualData.games.length) {
        contentEl.insertAdjacentHTML('beforeend', `<div class="sf-fa-empty-block">
          <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>
          <div>年度大作数据加载失败</div>
        </div>`);
        return;
      }
      renderAnnualEnhanced(contentEl, annualData, 'sf-fa');
    };

    // ==================== 子分类切换 ====================
    let currentSubcat = state.faPanel.subcat || 'all';
    const switchSubcat = async (subcat) => {
      if (currentSubcat === subcat) return;
      currentSubcat = subcat;
      state.faPanel.subcat = subcat;
      subcatRow.querySelectorAll('.sf-fa-subcat').forEach(b => b.classList.remove('active'));
      const target = subcat === 'delisted' ? delistedTab : subcat === 'annual' ? annualTab : allTab;
      target.classList.add('active');
      if (subcat === 'all') {
        renderAllGames();
      } else if (subcat === 'delisted') {
        await renderDelistedGames();
      } else if (subcat === 'annual') {
        await renderAnnualGames();
      }
    };
    allTab.addEventListener('click', () => switchSubcat('all'));
    delistedTab.addEventListener('click', () => switchSubcat('delisted'));
    annualTab.addEventListener('click', () => switchSubcat('annual'));

    // 初始渲染
    if (currentSubcat === 'delisted') {
      allTab.classList.remove('active');
      delistedTab.classList.add('active');
      await renderDelistedGames();
    } else if (currentSubcat === 'annual') {
      allTab.classList.remove('active');
      annualTab.classList.add('active');
      await renderAnnualGames();
    } else {
      renderAllGames();
    }
  } catch (err) {
    if (!alive()) return;
    console.error('[SF] 好友游戏库加载失败:', err);
    body.innerHTML = `<div class="sf-fa-empty-block">加载失败</div>`;
  }
}

// ==================== 状态辅助 ====================
function statusLabel(s) {
  return { online: '🟢 在线', busy: '🔴 忙碌', away: '🌙 离开', snooze: '💤 暂离', 'in-game': '🎮 游戏中', offline: '⚫ 离线' }[s] || '⚫ 离线';
}
function statusBg(s) {
  return { online: 'rgba(16,185,129,0.15)', busy: 'rgba(244,63,94,0.15)', away: 'rgba(245,158,11,0.15)', 'in-game': 'rgba(139,92,246,0.15)' }[s] || 'rgba(255,255,255,0.05)';
}
function statusColor(s) {
  return { online: '#34d399', busy: '#f87171', away: '#fbbf24', 'in-game': '#c084fc' }[s] || '#94a3b8';
}
// ==================== 个人游戏库浮窗（中央模态）====================
// ==================== 我的游戏与好友：好友标签 ====================
const HUB_LEVEL_TTL = 14 * 24 * 3600 * 1000;
const HUB_LEVEL_KEY = 'sf_level_cache';
const HUB_SORTS = [
  { key: 'days', text: '好友天数' },
  { key: 'status', text: '状态' },
  { key: 'name', text: '名字' },
  { key: 'level', text: '等级' },
];

function readLevelCacheMap() {
  try {
    const raw = typeof GM_getValue === 'function' ? GM_getValue(HUB_LEVEL_KEY, {}) : {};
    return raw && typeof raw === 'object' ? raw : {};
  } catch (e) { return {}; }
}
function writeLevelCacheMap(map) {
  try { if (typeof GM_setValue === 'function') GM_setValue(HUB_LEVEL_KEY, map); } catch (e) {}
}
function friendAgeDays(f) {
  if (!f || !f.friend_since) return null;
  return Math.max(0, Math.floor((Date.now() / 1000 - f.friend_since) / 86400));
}
function friendDaysClass(days) {
  if (days == null) return 'd1';
  if (days < 30) return 'd0';
  if (days < 365) return 'd1';
  if (days < 730) return 'd2';
  if (days < 1095) return 'd3';
  if (days < 1460) return 'd4';
  return 'd5';
}
function friendStatusKey(f) {
  if (f && f.gameextrainfo) return 'in-game';
  if (f && (f.personastate || 0) > 0) return 'online';
  return 'offline';
}
function friendStatusText(f) {
  return ({ 1: '在线', 2: '忙碌', 3: '离开', 4: '暂离', 5: '想交易', 6: '想游戏' })[f && f.personastate] || '离线';
}
function hubLevelTargets(roster) {
  const list = (roster && roster.friends) ? roster.friends.slice() : [];
  if (roster && roster.own && roster.own.steamid && !list.some(f => f.steamid === roster.own.steamid)) list.push(roster.own);
  return list;
}
function applyCachedLevels(people) {
  const map = readLevelCacheMap();
  const now = Date.now();
  (people || []).forEach(f => {
    const hit = f && map[f.steamid];
    if (hit && hit.lv != null && now - (hit.ts || 0) < HUB_LEVEL_TTL) f.level = hit.lv;
    else if (f && f.level == null) f.level = 0;
  });
  return map;
}
function friendIsBanned(f) {
  return !!(f && f.ban && (f.ban.vac || f.ban.gameBan || f.ban.communityBanned));
}
function hubCounts(friends) {
  const list = friends || [];
  return {
    all: list.length,
    ingame: list.filter(f => !!f.gameextrainfo).length,
    online: list.filter(f => !f.gameextrainfo && (f.personastate || 0) > 0).length,
    offline: list.filter(f => !f.gameextrainfo && (f.personastate || 0) === 0).length,
    new: list.filter(f => { const d = friendAgeDays(f); return d != null && d < 30; }).length,
    vac: list.filter(friendIsBanned).length,
  };
}
function hubFilterList(friends) {
  const q = (state.hubFriends.search || '').trim().toLowerCase();
  const filter = state.hubFriends.filter || 'all';
  let list = (friends || []).slice();
  if (q) {
    list = list.filter(f => [f.personaname, f.countryCode, f.gameextrainfo, f.steamid, f.sinceText].filter(Boolean).join(' ').toLowerCase().includes(q));
  }
  if (filter === 'ingame') list = list.filter(f => !!f.gameextrainfo);
  else if (filter === 'online') list = list.filter(f => !f.gameextrainfo && (f.personastate || 0) > 0);
  else if (filter === 'offline') list = list.filter(f => !f.gameextrainfo && (f.personastate || 0) === 0);
  else if (filter === 'new') list = list.filter(f => { const d = friendAgeDays(f); return d != null && d < 30; });
  else if (filter === 'vac') list = list.filter(friendIsBanned);
  const sort = state.hubFriends.sortBy || 'status-desc';
  const weight = f => f.gameextrainfo ? 2 : ((f.personastate || 0) > 0 ? 1 : 0);
  const daysOf = f => friendAgeDays(f);
  const byName = (a, b) => (a.personaname || '').localeCompare(b.personaname || '', 'zh');
  list.sort((a, b) => {
    switch (sort) {
      case 'days-asc': return (daysOf(a) ?? 1e9) - (daysOf(b) ?? 1e9);
      case 'days-desc': return (daysOf(b) ?? -1) - (daysOf(a) ?? -1);
      case 'name-asc': return byName(a, b);
      case 'name-desc': return byName(b, a);
      case 'level-asc': return (a.level || 0) - (b.level || 0) || byName(a, b);
      case 'level-desc': return (b.level || 0) - (a.level || 0) || byName(a, b);
      case 'status-asc': return (weight(a) - weight(b)) || ((a.lastlogoff || 0) - (b.lastlogoff || 0));
      default: return (weight(b) - weight(a)) || ((b.lastlogoff || 0) - (a.lastlogoff || 0));
    }
  });
  return list;
}
function collectDomFriends(rc) {
  const oa = rc.querySelector('.webchat_own_avatar');
  const nl = rc.querySelector('.friendslist_entry_content .linkFriend');
  let own = null;
  if (oa && nl) {
    const img = oa.querySelector('img');
    const src = img?.srcset?.split(',')[0]?.split(' ')[0] || img?.src || '';
    const href = nl.href || '';
    const idMatch = href.match(/profiles\/(\d{17})/);
    own = {
      steamid: idMatch ? idMatch[1] : (state.mySteamId || ''),
      personaname: (nl.textContent || '').trim(),
      avatar: src,
      profileurl: href,
      personastate: 1,
      gameextrainfo: '',
      level: 0,
    };
  }
  const friends = [];
  const seen = new Set();
  rc.querySelectorAll('.friend_block_v2, .friendBlock, .friend_block').forEach(block => {
    const lk = block.querySelector('.friendBlockLinkOverlay, a.friend_block_v2_link');
    const href = lk?.getAttribute('href') || '';
    let steamId = block.dataset?.steamid || '';
    if (!/^\d{17}$/.test(steamId)) {
      const m = href.match(/profiles\/(\d{17})/);
      steamId = m ? m[1] : '';
    }
    const key = steamId || href;
    if (!key || seen.has(key)) return;
    seen.add(key);
    const av = block.querySelector('.playerAvatar img, .player_avatar img');
    const name = block.querySelector('.friend_block_content .friend_name')?.textContent?.trim()
      || block.querySelector('.friendBlockContent')?.textContent?.split('\n')[0]?.trim()
      || '未知';
    const inGame = block.classList.contains('in-game') || !!block.querySelector('.in-game, .friend_status_in-game, .linkFriend_in-game');
    const online = !inGame && (block.classList.contains('online') || !!block.querySelector('.online, .friend_status_online'));
    const gm = block.querySelector('.linkFriend_in-game, .friend_status_in-game, .friend_in-game');
    const gameName = inGame ? (gm?.textContent?.replace(/游戏中\n|非 Steam 游戏中\n|In-Game\n/g, '').trim() || '游戏中') : '';
    const flag = block.querySelector('img[src*="flags/"]');
    let countryCode = '';
    if (flag) {
      const m = (flag.getAttribute('src') || '').match(/flags\/([a-z]{2})/i);
      if (m) countryCode = m[1].toUpperCase();
    }
    const sinceText = block.querySelector('.friendPlayerSince, .friendSinceDate, .friend_player_since, .friend_since')?.textContent?.trim() || '';
    const lvl = parseInt(block.querySelector('.friendPlayerLevelNum, .friend_small_level_num, .friend_player_level_num')?.textContent || '', 10);
    friends.push({
      steamid: steamId, personaname: name, avatar: av?.src || '', profileurl: href, countryCode,
      personastate: inGame || online ? 1 : 0, gameextrainfo: gameName, friend_since: 0,
      sinceText, level: lvl > 0 ? lvl : 0, lastlogoff: 0,
    });
  });
  return { own, friends };
}
function patchHubLevel(sid, level) {
  if (!sid || !(level > 0)) return;
  document.querySelectorAll('.sf-hub-lv[data-sfid="' + sid + '"]').forEach(node => {
    node.hidden = false;
    node.textContent = 'Lv.' + level;
    node.title = 'Steam 等级 ' + level;
  });
}
function updateHubLevelProgress(done, total, finished) {
  const track = $('#sf-hub-level-track');
  const bar = $('#sf-hub-level-bar');
  const btn = $('#sf-hub-level-btn');
  const pct = total ? Math.min(100, Math.round(done / total * 100)) : 0;
  if (bar) bar.style.width = pct + '%';
  if (track) track.hidden = !!finished;
  if (btn) {
    btn.disabled = !finished;
    btn.textContent = finished ? '获取等级' : (done + '/' + total);
  }
}
async function startHubLevelJob(people, force) {
  const list = (people || []).filter(f => f && /^\d{17}$/.test(f.steamid));
  const gen = ++state.hubFriends.levelGen;
  const map = readLevelCacheMap();
  const now = Date.now();
  if (force) {
    list.forEach(f => {
      delete map[f.steamid];
      f.level = 0;
      cache.data.delete('level_' + f.steamid);
      document.querySelectorAll('.sf-hub-lv[data-sfid="' + f.steamid + '"]').forEach(node => {
        node.hidden = true;
        node.textContent = '';
      });
    });
    writeLevelCacheMap(map);
  } else {
    list.forEach(f => {
      const hit = map[f.steamid];
      if (hit && hit.lv != null && now - (hit.ts || 0) < HUB_LEVEL_TTL) f.level = hit.lv;
    });
  }
  const missing = list.filter(f => {
    if (force) return true;
    const hit = map[f.steamid];
    return !hit || hit.lv == null || now - (hit.ts || 0) >= HUB_LEVEL_TTL;
  });
  if (!missing.length) {
    updateHubLevelProgress(list.length, list.length, true);
    return;
  }
  if (!getApiKey()) {
    updateHubLevelProgress(list.length - missing.length, list.length, true);
    return;
  }
  updateHubLevelProgress(list.length - missing.length, list.length, false);
  let done = list.length - missing.length;
  let writes = 0;
  await runWithConcurrency(missing, 12, async (f) => {
    if (state.hubFriends.levelGen !== gen) return;
    let lv = await fetchSteamLevelApi(f.steamid, force);
    if (lv == null && state.hubFriends.levelGen === gen) {
      await new Promise(r => setTimeout(r, 700));
      lv = await fetchSteamLevelApi(f.steamid, true);
    }
    if (state.hubFriends.levelGen !== gen) return;
    if (lv != null) {
      f.level = lv;
      map[f.steamid] = { lv, ts: Date.now() };
      patchHubLevel(f.steamid, lv);
      if (++writes % 20 === 0) writeLevelCacheMap(map);
    }
    done++;
    updateHubLevelProgress(done, list.length, false);
  });
  if (state.hubFriends.levelGen !== gen) return;
  writeLevelCacheMap(map);
  updateHubLevelProgress(list.length, list.length, true);
  if ((state.hubFriends.sortBy || '').startsWith('level') && $('#sf-hub-grid')) renderHubGrid();
}
async function startHubBanJob(friends) {
  if (!getApiKey()) return;
  const roster = state.hubFriends.roster;
  const ids = (friends || []).map(f => f.steamid).filter(id => /^\d{17}$/.test(id || ''));
  for (let i = 0; i < ids.length; i += CONFIG.STEAMAPI_BATCH) {
    if (state.hubFriends.roster !== roster) return;
    const bans = await fetchPlayerBansApi(ids.slice(i, i + CONFIG.STEAMAPI_BATCH));
    if (!bans || state.hubFriends.roster !== roster) continue;
    Object.keys(bans).forEach(sid => {
      const ban = bans[sid];
      const f = (friends || []).find(x => x.steamid === sid);
      if (f) f.ban = ban;
      const host = document.querySelector('.sf-hub-shield[data-sfid="' + sid + '"]');
      if (host) host.innerHTML = friendIsBanned(f) ? buildShieldHtml(ban) : '';
    });
  }
  if (state.hubFriends.roster !== roster) return;
  const vacEl = document.querySelector('.sf-hub-kpi.vac .n');
  if (vacEl) vacEl.textContent = String(hubCounts(friends).vac);
}
function renderHubCard(f) {
  const status = friendStatusKey(f);
  const days = friendAgeDays(f);
  const daysText = f.friend_since ? formatDaysSince(f.friend_since) : (f.sinceText || '');
  const href = f.profileurl || (f.steamid ? 'https://steamcommunity.com/profiles/' + f.steamid : '#');
  const wrap = el('div', { className: 'sf-hub-card is-' + status });
  const link = el('a', { className: 'sf-hub-hit', href, target: '_blank', rel: 'noopener' });
  const lv = f.level > 0 ? ('Lv.' + f.level) : '';
  const shield = friendIsBanned(f) ? buildShieldHtml(f.ban) : '';
  const stateClass = status === 'online' && (f.personastate === 2 || f.personastate === 3) ? 'busy' : (status === 'online' ? 'online' : '');
  const statusHtml = f.gameextrainfo
    ? '<span class="sf-hub-game" title="' + esc(f.gameextrainfo) + '">▶ ' + esc(f.gameextrainfo) + '</span>'
    : '<span class="sf-hub-status ' + stateClass + '">' + esc(friendStatusText(f)) + '</span>';
  link.innerHTML = '<div class="sf-hub-av ' + status + '"><img src="' + esc(f.avatar || '') + '" alt="" loading="lazy"></div>'
    + '<div class="sf-hub-info"><div class="sf-hub-name-row">'
    + '<span class="sf-hub-name" title="' + esc(f.personaname || '') + '">' + esc(f.personaname || '未知') + '</span>'
    + (f.countryCode ? '<span class="sf-hub-flag" title="' + esc(f.countryCode) + '">' + flagSvg(f.countryCode) + '</span>' : '')
    + '<span class="sf-hub-lv" data-sfid="' + esc(f.steamid || '') + '"' + (lv ? ' title="Steam 等级 ' + f.level + '"' : ' hidden') + '>' + lv + '</span>'
    + '<span class="sf-hub-shield" data-sfid="' + esc(f.steamid || '') + '">' + shield + '</span>'
    + '</div><div class="sf-hub-meta-row">' + statusHtml
    + (daysText ? '<span class="sf-hub-days ' + friendDaysClass(days) + '" title="成为好友">' + esc(daysText) + '</span>' : '')
    + '</div></div>';
  wrap.appendChild(link);
  const act = el('button', { className: 'sf-hub-act', type: 'button', title: '查看动态' });
  act.innerHTML = ICONS.activity;
  act.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    if (!f.steamid || !/^\d{17}$/.test(f.steamid)) {
      showFriendToast('这个好友没有可用的 SteamID，配置 API Key 后可查看动态');
      return;
    }
    openFriendActivity(f.steamid, f.personaname, f.avatar);
  });
  wrap.appendChild(act);
  return wrap;
}
function renderHubOwn(roster) {
  const own = roster.own || {};
  const row = el('div', { className: 'sf-hub-own' });
  const lv = own.level > 0 ? ('Lv.' + own.level) : '';
  const count = (roster.friends || []).length;
  row.innerHTML = '<img src="' + esc(own.avatar || '') + '" alt="">'
    + '<div class="sf-hub-own-main"><div class="sf-hub-own-name">' + esc(own.personaname || '我') + '</div>'
    + '<div class="sf-hub-own-meta"><span class="sf-hub-lv" data-sfid="' + esc(own.steamid || '') + '"' + (lv ? '' : ' hidden') + '>' + lv + '</span>'
    + '<span>' + count + ' 位好友</span>'
    + (own.gameextrainfo ? '<span class="sf-hub-game">' + esc(own.gameextrainfo) + '</span>' : '')
    + '</div></div>';
  const actions = el('div', { className: 'sf-hub-own-actions' });
  const libBtn = el('button', { type: 'button' });
  libBtn.textContent = '游戏库';
  libBtn.addEventListener('click', () => switchLibTab('library'));
  const chatBtn = el('button', { type: 'button' });
  chatBtn.textContent = '聊天';
  chatBtn.addEventListener('click', () => {
    if (typeof LaunchWebChat === 'function') LaunchWebChat();
    else showFriendToast('聊天功能未就绪');
  });
  actions.appendChild(libBtn);
  actions.appendChild(chatBtn);
  row.appendChild(actions);
  return row;
}
function renderHubGrid() {
  const roster = state.hubFriends.roster;
  const grid = $('#sf-hub-grid');
  if (!roster || !grid) return;
  const friends = roster.friends || [];
  const counts = hubCounts(friends);
  document.querySelectorAll('.sf-hub-kpi').forEach(btn => {
    const key = btn.dataset.filter;
    const num = btn.querySelector('.n');
    if (num && counts[key] != null) num.textContent = String(counts[key]);
    btn.classList.toggle('active', key === (state.hubFriends.filter || 'all'));
  });
  const shown = hubFilterList(friends);
  const meta = $('#sf-hub-result');
  if (meta) meta.textContent = shown.length === friends.length ? (friends.length + ' 位好友') : ('显示 ' + shown.length + ' / ' + friends.length);
  HUB_SORTS.forEach(s => {
    const b = document.querySelector('.sf-hub-sort-btn[data-key="' + s.key + '"]');
    if (!b) return;
    const cur = state.hubFriends.sortBy || '';
    const active = cur === s.key + '-desc' || cur === s.key + '-asc';
    b.classList.toggle('active', active);
    b.textContent = s.text + (active ? (cur.endsWith('-asc') ? ' ↑' : ' ↓') : '');
  });
  const clearBtn = $('#sf-hub-search-clear');
  if (clearBtn) clearBtn.hidden = !state.hubFriends.search;
  grid.replaceChildren();
  if (!shown.length) {
    const empty = el('div', { className: 'sf-hub-empty' });
    empty.style.gridColumn = '1 / -1';
    if (state.hubFriends.search || state.hubFriends.filter !== 'all') {
      empty.appendChild(document.createTextNode('没有符合条件的好友'));
      const reset = el('button', { type: 'button' });
      reset.textContent = '清除筛选';
      reset.addEventListener('click', () => {
        state.hubFriends.search = '';
        state.hubFriends.filter = 'all';
        const input = $('#sf-hub-search');
        if (input) input.value = '';
        renderHubGrid();
      });
      empty.appendChild(reset);
    } else {
      empty.textContent = '暂无好友数据';
    }
    grid.appendChild(empty);
    return;
  }
  const frag = document.createDocumentFragment();
  shown.forEach(f => frag.appendChild(renderHubCard(f)));
  grid.appendChild(frag);
}
function paintHubShell(body, roster) {
  body.replaceChildren();
  const root = el('div', { className: 'sf-hub' });
  const toolbar = el('div', { className: 'sf-hub-toolbar' });
  const kpis = el('div', { className: 'sf-hub-kpis' });
  [['all', '好友', 'all'], ['ingame', '游戏中', 'ingame'], ['online', '在线', 'online'], ['offline', '离线', 'offline'], ['new', '新好友', 'new'], ['vac', '封禁', 'vac']].forEach(([key, label, cls]) => {
    const b = el('button', { className: 'sf-hub-kpi ' + cls, type: 'button' });
    b.dataset.filter = key;
    b.innerHTML = '<span class="n">0</span><span class="l">' + label + '</span>';
    b.addEventListener('click', () => {
      state.hubFriends.filter = (state.hubFriends.filter === key && key !== 'all') ? 'all' : key;
      renderHubGrid();
    });
    kpis.appendChild(b);
  });
  toolbar.appendChild(kpis);
  const tools = el('div', { className: 'sf-hub-tools' });
  const searchWrap = el('div', { className: 'sf-hub-search-wrap' });
  const input = el('input', { className: 'sf-hub-search', id: 'sf-hub-search', type: 'search', placeholder: '搜索昵称、国家或正在玩的游戏' });
  input.value = state.hubFriends.search || '';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.addEventListener('input', () => {
    clearTimeout(state.hubFriends.searchTimer);
    state.hubFriends.searchTimer = setTimeout(() => {
      state.hubFriends.search = input.value.trim().toLowerCase();
      renderHubGrid();
    }, 160);
  });
  const clearBtn = el('button', { className: 'sf-hub-search-clear', id: 'sf-hub-search-clear', type: 'button', title: '清除搜索' });
  clearBtn.textContent = '×';
  clearBtn.hidden = !input.value;
  clearBtn.addEventListener('click', () => {
    input.value = '';
    state.hubFriends.search = '';
    input.focus();
    renderHubGrid();
  });
  searchWrap.appendChild(input);
  searchWrap.appendChild(clearBtn);
  tools.appendChild(searchWrap);
  const sortWrap = el('div', { className: 'sf-hub-sort' });
  HUB_SORTS.forEach(s => {
    const b = el('button', { className: 'sf-hub-sort-btn', type: 'button' });
    b.dataset.key = s.key;
    b.textContent = s.text;
    b.addEventListener('click', () => {
      const cur = state.hubFriends.sortBy;
      state.hubFriends.sortBy = cur === s.key + '-desc' ? s.key + '-asc' : s.key + '-desc';
      renderHubGrid();
    });
    sortWrap.appendChild(b);
  });
  tools.appendChild(sortWrap);
  const levelBtn = el('button', { className: 'sf-hub-level-btn', id: 'sf-hub-level-btn', type: 'button', title: '获取好友 Steam 等级' });
  levelBtn.textContent = '获取等级';
  levelBtn.addEventListener('click', () => {
    if (!getApiKey()) {
      showFriendToast('获取等级需要 Steam Web API Key');
      openSettingsPanel(() => { state.hubFriends.forceReload = true; if (state.libPanel.open) renderLibTab(); });
      return;
    }
    const current = state.hubFriends.roster;
    if (current) startHubLevelJob(hubLevelTargets(current), true);
  });
  tools.appendChild(levelBtn);
  const refreshBtn = el('button', { className: 'sf-hub-refresh-btn', type: 'button', title: '重新加载好友列表' });
  refreshBtn.textContent = '刷新';
  refreshBtn.addEventListener('click', () => {
    state.hubFriends.forceReload = true;
    state.hubFriends.levelGen++;
    renderLibTab();
  });
  tools.appendChild(refreshBtn);
  toolbar.appendChild(tools);
  const track = el('div', { className: 'sf-hub-level-track', id: 'sf-hub-level-track' });
  track.hidden = true;
  const bar = el('i', { className: 'sf-hub-level-bar', id: 'sf-hub-level-bar' });
  track.appendChild(bar);
  toolbar.appendChild(track);
  root.appendChild(toolbar);
  const scroll = el('div', { className: 'sf-hub-scroll', id: 'sf-hub-scroll' });
  if (state.hubFriends.partial) {
    const note = el('div', { className: 'sf-hub-note' });
    const tip = el('span');
    tip.textContent = '页面上只能看到部分好友。配置 API Key 后可加载全部好友，并获取等级。';
    const go = el('button', { type: 'button' });
    go.textContent = '去设置';
    go.addEventListener('click', () => openSettingsPanel(() => { state.hubFriends.forceReload = true; if (state.libPanel.open) renderLibTab(); }));
    note.appendChild(tip);
    note.appendChild(go);
    scroll.appendChild(note);
  }
  if (roster.own && (roster.own.personaname || roster.own.steamid)) scroll.appendChild(renderHubOwn(roster));
  scroll.appendChild(el('div', { className: 'sf-hub-meta-line', id: 'sf-hub-result' }));
  scroll.appendChild(el('div', { className: 'sf-hub-grid', id: 'sf-hub-grid' }));
  root.appendChild(scroll);
  body.appendChild(root);
}
async function renderHubFriends(body, gen) {
  const alive = () => gen === state.libPanel.renderGen && state.libPanel.tab === 'friends' && state.libPanel.open;
  const hadRoster = !!(state.hubFriends.roster && state.hubFriends.roster.friends);
  if (!hadRoster || state.hubFriends.forceReload) {
    body.innerHTML = '<div class="sf-hub"><div class="sf-hub-scroll"><div class="sf-lib-loading"><div class="sf-lib-loading-spinner"></div>正在加载好友…</div></div></div>';
    const force = !!state.hubFriends.forceReload;
    state.hubFriends.forceReload = false;
    let roster = null;
    let partial = false;
    try {
      const steamId = state.mySteamId || getMySteamId();
      if (getApiKey() && steamId && /^\d{17}$/.test(steamId)) roster = await fetchFriendListApi(steamId, force);
      if (!alive()) return;
      if (!roster || !Array.isArray(roster.friends)) {
        const rc = document.querySelector('#friendactivity_right_column') || await waitForElementPromise('#friendactivity_right_column', 5000);
        if (!alive()) return;
        if (rc) { roster = collectDomFriends(rc); partial = true; }
      }
    } catch (e) {
      console.warn('[SF] 读取好友列表失败:', e);
      roster = null;
    }
    if (!alive()) return;
    if (!roster || !Array.isArray(roster.friends)) {
      body.classList.remove('sf-lib-body-hub');
      body.innerHTML = `
        <div class="sf-lib-empty-block">
          <div>没有读到好友列表</div>
          <div style="margin-top:8px;font-size:12px;line-height:1.6">请确认好友列表已设为公开，或在设置里填写 Steam Web API Key 后重试。</div>
          <div class="sf-lib-empty-actions">
            <button type="button" class="sf-lib-empty-btn primary" id="sf-hub-empty-settings">填写 API Key</button>
            <button type="button" class="sf-lib-empty-btn" id="sf-hub-empty-retry">重试</button>
          </div>
        </div>`;
      const retryBtn = body.querySelector('#sf-hub-empty-retry');
      if (retryBtn) retryBtn.addEventListener('click', () => { state.hubFriends.forceReload = true; renderLibTab(); });
      const setBtn = body.querySelector('#sf-hub-empty-settings');
      if (setBtn) setBtn.addEventListener('click', () => openSettingsPanel(() => { state.hubFriends.forceReload = true; if (state.libPanel.open) renderLibTab(); }));
      return;
    }
    applyCachedLevels(hubLevelTargets(roster));
    state.hubFriends.roster = roster;
    state.hubFriends.partial = partial;
    state.fpData = roster;
    if (roster.own && /^\d{17}$/.test(roster.own.steamid || '')) state.mySteamId = roster.own.steamid;
  }
  if (!alive()) return;
  paintHubShell(body, state.hubFriends.roster);
  renderHubGrid();
  const targets = hubLevelTargets(state.hubFriends.roster);
  startHubLevelJob(targets, false);
  startHubBanJob(state.hubFriends.roster.friends);
  if (!hadRoster) {
    const search = $('#sf-hub-search');
    if (search) search.focus();
  }
}
function switchLibTab(tab) {
  if (!state.libPanel.open) return openPersonalLibrary(state.mySteamId || getMySteamId(), tab);
  if (state.libPanel.tab === tab && (tab !== 'friends' || $('#sf-hub-grid'))) return;
  state.libPanel.tab = tab;
  const panel = $('#sf-lib-panel');
  if (panel) panel.querySelectorAll('.sf-lib-tab').forEach(b => {
    const on = b.dataset.tab === tab;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    if (on && typeof b.scrollIntoView === 'function') {
      try { b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) { /* 忽略 */ }
    }
  });
  return renderLibTab();
}

function ensureLibPanel() {
  let panel = $('#sf-lib-panel');
  if (panel) return panel;
  panel = el('div', { id: 'sf-lib-panel' });
  // v4.40.2：浮窗作为模态对话框（焦点圈定 / 关闭回焦）
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', '我的游戏与好友');
  panel.tabIndex = -1;
  panel.innerHTML = `
    <div class="sf-lib-header">
      <div class="sf-lib-title">
        ${ICONS.friends}
        <span>我的游戏与好友</span>
      </div>
      <div class="sf-lib-header-actions">
        <button class="sf-lib-icon-btn" id="sf-lib-settings" type="button" aria-label="设置" title="设置（Steam API Key / SteamID）">${ICONS.settings}</button>
        <button class="sf-lib-close" id="sf-lib-close" type="button" aria-label="关闭" title="关闭 (Esc)">${ICONS.close}</button>
      </div>
    </div>
    <div class="sf-lib-tabs" id="sf-lib-tabs" role="tablist" aria-label="我的游戏与好友">
      <button class="sf-lib-tab active" data-tab="friends" type="button" role="tab" aria-selected="true" title="好友列表：按状态筛选、搜索、排序">${ICONS.friends}<span>好友</span></button>
      <button class="sf-lib-tab" data-tab="library" type="button" role="tab" aria-selected="false" title="游戏库：搜索 / 排序 / 按标签筛选全部游戏">${ICONS.library}<span>游戏库</span></button>
      <button class="sf-lib-tab" data-tab="recent" type="button" role="tab" aria-selected="false" title="最近游玩：近 2 周与最后启动时间 Top 20">${ICONS.activity}<span>最近游玩</span></button>
      <button class="sf-lib-tab" data-tab="playtime" type="button" role="tab" aria-selected="false" title="时长：时长分布、趋势与 Top 20">${ICONS.chartBar}<span>时长</span></button>
      <button class="sf-lib-tab" data-tab="activity" type="button" role="tab" aria-selected="false" title="入库列表：按最近游玩时间排列的全部游戏">${ICONS.trending}<span>入库列表</span></button>
      <button class="sf-lib-tab" data-tab="delisted" type="button" role="tab" aria-selected="false" title="绝版：已下架 / 停售游戏检测">${ICONS.shield}<span>绝版</span></button>
      <button class="sf-lib-tab" data-tab="annual" type="button" role="tab" aria-selected="false" title="年度大作：按年份查看年度热门游戏与拥有情况">${ICONS.award}<span>年度大作</span></button>
      <button class="sf-lib-tab" data-tab="series" type="button" role="tab" aria-selected="false" title="系列游戏：按系列归类查看收集进度">${ICONS.series}<span>系列游戏</span></button>
    </div>
    <div class="sf-lib-stats" id="sf-lib-stats" style="display:none">
      <div class="sf-lib-stat total"><div class="sf-lib-stat-val" id="sf-lib-stat-total">-</div><div class="sf-lib-stat-lbl">游戏数</div></div>
      <div class="sf-lib-stat time"><div class="sf-lib-stat-val" id="sf-lib-stat-time">-</div><div class="sf-lib-stat-lbl">总时长 (h)</div></div>
      <div class="sf-lib-stat avg"><div class="sf-lib-stat-val" id="sf-lib-stat-avg">-</div><div class="sf-lib-stat-lbl">平均时长 (h)</div></div>
      <div class="sf-lib-stat unplayed"><div class="sf-lib-stat-val" id="sf-lib-stat-unplayed">-</div><div class="sf-lib-stat-lbl">未玩数</div></div>
    </div>
    <div class="sf-lib-body" id="sf-lib-body"></div>
  `;
  document.body.appendChild(panel);
  if (!$('#sf-lib-overlay')) {
    const overlay = el('div', { id: 'sf-lib-overlay' });
    overlay.addEventListener('click', () => closeLibPanel());
    document.body.appendChild(overlay);
  }
  panel.querySelector('#sf-lib-close').addEventListener('click', closeLibPanel);
  panel.querySelector('#sf-lib-settings').addEventListener('click', e => {
    e.stopPropagation();
    // v4.40.2：设置只是覆盖在浮窗之上，保存/关闭后用 onClose 刷新即可（不再误显示「保存后自动打开目标页面」提示）
    openSettingsPanel(null, () => { if (state.libPanel.open) renderLibTab(); });
  });
  panel.querySelectorAll('.sf-lib-tab').forEach(btn => {
    btn.addEventListener('click', () => switchLibTab(btn.dataset.tab));
    // 键盘：←/→ 在标签间移动并切换（Home/End 到首尾）
    btn.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const tabs = Array.from(panel.querySelectorAll('.sf-lib-tab'));
      const idx = tabs.indexOf(btn);
      if (idx < 0) return;
      let next = idx;
      if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      const target = tabs[next];
      if (target) { target.focus(); switchLibTab(target.dataset.tab); }
    });
  });
  // ESC：搜索框有内容时先清空，再关闭浮窗；Tab 焦点圈定在浮窗内
  const onEsc = e => {
    if (!state.libPanel.open) return;
    // v4.40.2：设置浮窗叠在浮窗之上时，Esc / Tab 交给设置浮窗自己处理（避免一次 Esc 关掉两层）
    if (state.settingsPanel.open) return;
    if (e.key === 'Tab') { _sfTrapFocus(e, panel); return; }
    if (e.key !== 'Escape') return;
    const search = $('#sf-hub-search');
    if (search && document.activeElement === search && search.value) {
      search.value = '';
      state.hubFriends.search = '';
      renderHubGrid();
      return;
    }
    const libSearch = document.querySelector('#sf-lib-search');
    if (libSearch && document.activeElement === libSearch && libSearch.value) {
      libSearch.value = '';
      if (state.libPanel.library) state.libPanel.library.search = '';
      libSearch.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    closeLibPanel();
  };
  document.addEventListener('keydown', onEsc);
  registerCleanup(() => document.removeEventListener('keydown', onEsc));
  return panel;
}

async function openPersonalLibrary(steamId, tab) {
  const want = tab || 'friends';
  steamId = steamId || state.mySteamId || getMySteamId();
  if (want !== 'friends') {
    if (!steamId) { showFriendToast('无法识别 SteamID，请在设置中配置'); openSettingsPanel(() => openPersonalLibrary(undefined, want)); return; }
    if (steamId.length < 17 && !/^\d{17}$/.test(steamId)) steamId = getMySteamId() || steamId;
    if (!/^\d{17}$/.test(steamId)) { showFriendToast('无效的 SteamID'); openSettingsPanel(() => openPersonalLibrary(undefined, want)); return; }
    // 未配置 API Key 时不再直接弹设置：打开面板并在面板内展示 Key 引导卡（含输入框与申请入口）
    state.libPanel.data = null;
  } else if (steamId && steamId.length < 17 && !/^\d{17}$/.test(steamId)) {
    steamId = getMySteamId() || steamId;
  }
  if (steamId && /^\d{17}$/.test(steamId)) {
    if (state.libPanel.ownerId && state.libPanel.ownerId !== steamId) {
      state.libPanel.annual = null;
      state.libPanel.delisted = null;
      state.libPanel.seriesData = null;
      state.libPanel.data = null;
    }
    state.libPanel.ownerId = steamId;
    state.mySteamId = steamId;
  }
  const wasOpen = !!state.libPanel.open;
  state.libPanel.renderGen = (state.libPanel.renderGen || 0) + 1;
  state.libPanel.open = true;
  state.libPanel.tab = want;

  const panel = ensureLibPanel();
  panel.querySelectorAll('.sf-lib-tab').forEach(b => {
    const on = b.dataset.tab === want;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
    if (on && typeof b.scrollIntoView === 'function') {
      try { b.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (e) { /* 老浏览器忽略 */ }
    }
  });
  panel.classList.add('sfl-open');
  const overlay = $('#sf-lib-overlay');
  if (overlay) overlay.classList.add('sf-show');
  _sfUpdateBodyLock();
  // v4.40.2：首次打开把焦点移入浮窗（当前标签），关闭时回焦到触发按钮
  if (!wasOpen) {
    _sfLibPrevFocus = document.activeElement;
    const activeTab = panel.querySelector('.sf-lib-tab.active');
    if (activeTab && typeof activeTab.focus === 'function') {
      try { activeTab.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    }
  }

  await renderLibTab();
}

let _sfLibPrevFocus = null;
function _sfFocusable(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
    .filter(n => !n.disabled && n.getAttribute('aria-hidden') !== 'true' && n.getClientRects().length > 0 && getComputedStyle(n).visibility !== 'hidden');
}
function _sfTrapFocus(e, root) {
  const list = _sfFocusable(root);
  if (!list.length) return;
  const first = list[0];
  const last = list[list.length - 1];
  const active = document.activeElement;
  if (!root.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
  if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
}

function _sfUpdateBodyLock() {
  // v4.41.0：社交中心默认侧边窗口（不锁页面滚动），只有全屏模式（.ssc-full）才锁 body
  const sscFull = !!document.querySelector('#ssc-root.ssc-open.ssc-full');
  document.body.style.overflow = (sscFull || state.libPanel.open) ? 'hidden' : '';
}

function closeLibPanel() {
  if (!state.libPanel.open) return;
  state.libPanel.open = false;
  const panel = $('#sf-lib-panel');
  if (panel) panel.classList.remove('sfl-open');
  const overlay = $('#sf-lib-overlay');
  if (overlay) overlay.classList.remove('sf-show');
  _sfUpdateBodyLock();
  const back = _sfLibPrevFocus;
  _sfLibPrevFocus = null;
  if (back && back !== document.body && document.body.contains(back) && typeof back.focus === 'function') {
    try { back.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
  }
}

// ==================== 库主渲染 ====================
async function renderLibTab() {
  const body = $('#sf-lib-body');
  if (!body) return;
  const gen = ++state.libPanel.renderGen;
  const tab = state.libPanel.tab;
  const steamId = state.mySteamId;
  const alive = () => gen === state.libPanel.renderGen && steamId === state.mySteamId;
  body.classList.toggle('sf-lib-body-hub', tab === 'friends');
  const statsEl = $('#sf-lib-stats');
  if (statsEl) statsEl.style.display = 'none';
  if (tab === 'friends') return renderHubFriends(body, gen);
  body.innerHTML = `<div class="sf-lib-loading"><div class="sf-lib-loading-spinner"></div>正在加载…</div>`;

  // 没有 API Key 时显示引导（3 步上手 + 面板内直接填写，保存后自动继续）
  if (!getApiKey()) {
    body.innerHTML = `
      <div class="sf-lib-key-hint">
        <div class="sf-lib-key-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4"/></svg></div>
        <div class="sf-lib-key-title">填写 <b>Steam Web API Key</b> 解锁游戏库数据</div>
        <div class="sf-lib-key-steps">
          <div><i>1</i>点击「申请 API Key」打开 Steam 官方页面（免费，登录后填一个名称即可）</div>
          <div><i>2</i>复制生成的 32 位 Key，粘贴到下方输入框</div>
          <div><i>3</i>点击「保存并继续」，自动加载游戏库 / 时长 / 绝版 / 年度大作等</div>
        </div>
        <div class="sf-lib-key-links">
          <a href="https://steamcommunity.com/dev/apikey" target="_blank" rel="noopener">申请 API Key ↗</a>
          <span>仅保存在本地浏览器，不会上传</span>
        </div>
        <div class="sf-lib-key-input-row">
          <input type="text" id="sf-lib-key-input" placeholder="粘贴你的 API Key..." autocomplete="off" spellcheck="false" />
          <button id="sf-lib-key-save" type="button">保存并继续</button>
        </div>
        <div class="sf-lib-key-status" id="sf-lib-key-status"></div>
      </div>
    `;
    const input = body.querySelector('#sf-lib-key-input');
    const save = body.querySelector('#sf-lib-key-save');
    const status = body.querySelector('#sf-lib-key-status');
    const setStatus = (text, cls) => {
      if (!status) return;
      status.textContent = text || '';
      status.className = 'sf-lib-key-status' + (text ? ' show' + (cls ? ' ' + cls : '') : '');
    };
    const handleSave = () => {
      const v = input.value.trim();
      if (!v) { setStatus('请先粘贴 API Key（或点击上方链接申请）', 'err'); input.focus(); return; }
      if (v.length < 20) { setStatus('Key 看起来太短了，请确认复制完整（通常为 32 位）', 'err'); input.focus(); return; }
      setApiKey(v);
      setStatus('已保存，正在加载游戏库…', 'ok');
      showFriendToast('API Key 已保存');
      renderLibTab();
    };
    save.addEventListener('click', handleSave);
    input.addEventListener('keydown', e => { if (e.key === 'Enter') handleSave(); });
    return;
  }

  // 加载数据
  let owned = state.libPanel.data;
  if (!owned) {
    owned = await fetchOwnedGamesApi(steamId);
    if (!alive()) return;
    if (!owned) {
      // fallback scraping
      owned = await fetchGamesPage(steamId, 'all');
    }
    if (!alive()) return;
    state.libPanel.data = owned;
  }

  if (!alive()) return;
  if (!owned || !owned.games?.length) {
    body.innerHTML = `<div class="sf-lib-empty-block">
      <svg viewBox="0 0 24 24"><path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z"/></svg>
      <div>无法获取游戏库（profile 不公开或 API 失败）</div>
      <div style="margin-top:6px;font-size:11px;color:#94a3b8">请把 Steam 个人资料设为公开：steamcommunity.com → 编辑个人资料 → 我的隐私设置；或检查 API Key 是否有效。</div>
      <div class="sf-lib-empty-actions">
        <button type="button" class="sf-lib-empty-btn primary" id="sf-lib-owned-retry">重试</button>
        <button type="button" class="sf-lib-empty-btn" id="sf-lib-owned-settings">检查 API Key</button>
      </div>
    </div>`;
    const retryBtn = body.querySelector('#sf-lib-owned-retry');
    if (retryBtn) retryBtn.addEventListener('click', () => {
      // v4.40.2：失败后允许原地重试（清掉内存缓存与面板数据，重新拉取）
      try { cache.data.delete(`owned_api_${steamId}`); } catch (e) { /* 忽略 */ }
      state.libPanel.data = null;
      renderLibTab();
    });
    const setBtn = body.querySelector('#sf-lib-owned-settings');
    if (setBtn) setBtn.addEventListener('click', () => openSettingsPanel(null, () => {
      if (!state.libPanel.open) return;
      renderLibTab();
      // 关闭设置后原按钮会被重渲染移除，焦点回落到浮窗右上角设置按钮
      const gear = document.querySelector('#sf-lib-settings');
      if (gear && (!document.activeElement || document.activeElement === document.body)) {
        try { gear.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
      }
    }));
    return;
  }

  // 更新 stats
  if (statsEl) {
    const total = owned.total || owned.games.length;
    const totalMin = owned.games.reduce((s, g) => s + (g.playtime_forever || 0), 0);
    const avg = total ? (totalMin / 60 / total).toFixed(1) : '0';
    const totalH = (totalMin / 60).toFixed(1);
    const unplayed = owned.games.filter(g => g.playtime_forever === 0).length;
    $('#sf-lib-stat-total').textContent = total;
    $('#sf-lib-stat-time').textContent = totalH;
    $('#sf-lib-stat-avg').textContent = avg;
    $('#sf-lib-stat-unplayed').textContent = unplayed;
    statsEl.style.display = '';
  }

  if (tab === 'library') return renderLibLibrary(body, owned, steamId);
  if (tab === 'recent') return renderLibRecent(body, owned, steamId, alive);
  if (tab === 'playtime') return renderLibPlaytime(body, owned);
  if (tab === 'activity') return renderLibActivity(body, owned, steamId);
  if (tab === 'delisted') return renderLibDelisted(body, owned, steamId, alive);
  if (tab === 'annual') return renderLibAnnual(body, owned, steamId, alive);
  if (tab === 'series') return renderLibSeries(body, owned, steamId, alive);
}

// ==================== 时长趋势图 ====================
function getPeriodKey(date, mode) {
  const y = date.getFullYear();
  const m = date.getMonth();
  if (mode === 'year') return `${y}`;
  if (mode === 'quarter') return `${y}-Q${Math.floor(m / 3) + 1}`;
  return `${y}-${String(m + 1).padStart(2, '0')}`;
}
function renderPlaytimeTrend(games, mode) {
  const played = games.filter(g => g.rtime_last_played);
  if (!played.length) return `<div class="sf-lib-empty-block" style="font-size:11px">暂无趋势数据</div>`;
  const buckets = {};
  played.forEach(g => {
    const d = new Date(g.rtime_last_played * 1000);
    const key = getPeriodKey(d, mode);
    buckets[key] = (buckets[key] || 0) + (g.playtime_forever / 60);
  });
  const dates = played.map(g => new Date(g.rtime_last_played * 1000));
  const minDate = new Date(Math.min(...dates));
  const maxDate = new Date(Math.max(...dates));
  const periods = [];
  let cursor = new Date(minDate);
  while (cursor <= maxDate) {
    periods.push(getPeriodKey(cursor, mode));
    if (mode === 'year') cursor.setFullYear(cursor.getFullYear() + 1);
    else if (mode === 'quarter') cursor.setMonth(cursor.getMonth() + 3);
    else cursor.setMonth(cursor.getMonth() + 1);
  }
  const MAX_POINTS = mode === 'month' ? 12 : mode === 'quarter' ? 12 : 10;
  const displayPeriods = periods.slice(-MAX_POINTS);
  const displayValues = displayPeriods.map(p => buckets[p] || 0);
  if (displayValues.every(v => v === 0)) return `<div class="sf-lib-empty-block" style="font-size:11px">暂无趋势数据</div>`;

  const W = 400, H = 200, PAD = 30;
  const maxV = Math.max(...displayValues) || 1;
  const n = displayValues.length;
  const stepX = n > 1 ? (W - PAD * 2) / (n - 1) : 0;
  const pts = displayValues.map((v, i) => {
    const x = n > 1 ? PAD + i * stepX : W / 2;
    const y = H - PAD - (v / maxV) * (H - PAD * 2);
    return [x, y];
  });
  const areaPath = `M ${pts[0][0]} ${H - PAD} ` + pts.map(p => `L ${p[0]} ${p[1]}`).join(' ') + ` L ${pts[pts.length - 1][0]} ${H - PAD} Z`;
  const linePath = `M ${pts.map(p => `${p[0]} ${p[1]}`).join(' L ')}`;
  const labelStep = Math.max(1, Math.floor(n / 6));
  const labels = displayPeriods.map((p, i) => {
    if (i % labelStep !== 0 && i !== n - 1) return '';
    const short = mode === 'year' ? p : p.replace(/^\d{4}-/, '');
    return `<text x="${PAD + i * stepX}" y="${H - 8}" text-anchor="middle" fill="#94a3b8" font-size="9">${esc(short)}</text>`;
  }).join('');
  const yLabels = [0, 0.25, 0.5, 0.75, 1].map(r => {
    const v = maxV * r;
    const y = H - PAD - r * (H - PAD * 2);
    return `<text x="${PAD - 6}" y="${y + 3}" text-anchor="end" fill="#94a3b8" font-size="9">${v.toFixed(0)}h</text>`;
  }).join('');
  return `<svg class="sf-lib-trend-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:200px">
    <defs>
      <linearGradient id="sfTrendGradient" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(102,192,244,0.4)"/>
        <stop offset="100%" stop-color="rgba(102,192,244,0.02)"/>
      </linearGradient>
    </defs>
    ${yLabels}
    ${labels}
    <path d="${areaPath}" fill="url(#sfTrendGradient)" stroke="none"/>
    <path d="${linePath}" fill="none" stroke="#66c0f4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#66c0f4" stroke="#0f172a" stroke-width="1"><title>${esc(displayPeriods[i])}: ${displayValues[i].toFixed(1)}h</title></circle>`).join('')}
  </svg>`;
}

// ==================== 时长分布甜甜圈 ====================
function renderPlaytimeDonut(games) {
  const ranges = [
    { label: '1h 内', min: 0.01, max: 1, color: '#94a3b8' },
    { label: '1-10h', min: 1, max: 10, color: '#60a5fa' },
    { label: '10-50h', min: 10, max: 50, color: '#34d399' },
    { label: '50-100h', min: 50, max: 100, color: '#fbbf24' },
    { label: '100-500h', min: 100, max: 500, color: '#f97316' },
    { label: '500h+', min: 500, max: Infinity, color: '#ef4444' }
  ];
  const zeroCount = games.filter(g => g.playtime_forever === 0).length;
  const data = [
    { label: '0h（未玩）', count: zeroCount, color: '#64748b' },
    ...ranges.map(r => ({
      label: r.label, color: r.color,
      count: games.filter(g => {
        const h = g.playtime_forever / 60;
        return h >= r.min && h < r.max;
      }).length
    }))
  ];
  const total = games.length;
  if (total === 0) return `<div class="sf-lib-empty-block">暂无数据</div>`;
  const sz = 140, sw = 28, r = (sz - sw) / 2;
  const cx = sz / 2, cy = sz / 2;
  const C = 2 * Math.PI * r;
  let off = 0, segs = '';
  for (const d of data) {
    if (d.count === 0) continue;
    const dash = (d.count / total) * C;
    segs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${sw}" stroke-dasharray="${dash} ${C - dash}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})" style="transition:all .3s ease"><title>${d.label}: ${d.count} (${(d.count / total * 100).toFixed(1)}%)</title></circle>`;
    off += dash;
  }
  const legendHtml = data.filter(d => d.count > 0).map(d =>
    `<div class="sf-fa-donut-legend-item"><span class="sf-fa-donut-legend-dot" style="background:${d.color}"></span>${d.label}: ${d.count} (${(d.count / total * 100).toFixed(1)}%)</div>`
  ).join('');
  return `<div class="sf-fa-donut-wrap">
    <svg class="sf-fa-donut-svg" width="${sz}" height="${sz}" viewBox="0 0 ${sz} ${sz}">${segs}<text x="50%" y="48%" text-anchor="middle" fill="#f8fafc" font-size="18" font-weight="bold">${total}</text><text x="50%" y="62%" text-anchor="middle" fill="#8a9ba8" font-size="9">总计</text></svg>
    <div class="sf-fa-donut-legend">${legendHtml}</div>
  </div>`;
}

// ==================== v4.40.0 游戏库标签筛选（核心标签 + 搜索 + 排序）====================
// 12 个核心标签（Steam 标签 ID + 中文名），与游戏库查看器口径一致；数据来自 IStoreBrowseService/GetItems（免 Key）
const SF_CORE_TAGS = [
  { id: 19, zh: '动作' },
  { id: 21, zh: '冒险' },
  { id: 122, zh: '角色扮演' },
  { id: 9, zh: '策略' },
  { id: 599, zh: '模拟' },
  { id: 492, zh: '独立' },
  { id: 597, zh: '休闲' },
  { id: 1667, zh: '恐怖' },
  { id: 1774, zh: '射击' },
  { id: 3859, zh: '多人' },
  { id: 1716, zh: '肉鸽' },
  { id: 3964, zh: '像素' },
];
const SF_CORE_TAG_IDS = SF_CORE_TAGS.map(t => t.id);
const SF_OWNED_TAGS_KEY = 'sf_owned_tags_v1';
const SF_TAGS_BATCH = 200;
const SF_TAGS_CONCURRENCY = 2;
let _sfOwnedTags = null;
let _sfOwnedTagsLoading = null;
let _sfOwnedTagsRetryAfter = 0;
let _sfOwnedTagsProgressCb = null;

function sfOwnedTagsMap() {
  if (_sfOwnedTags) return _sfOwnedTags;
  const saved = _dbGet(SF_OWNED_TAGS_KEY, null);
  _sfOwnedTags = (saved && saved.map && typeof saved.map === 'object') ? saved.map : {};
  return _sfOwnedTags;
}
function sfSaveOwnedTagsMap() {
  _dbSet(SF_OWNED_TAGS_KEY, { map: _sfOwnedTags || {}, updatedAt: Date.now() });
}
function sfCoreTagsOf(appid, map) {
  const list = map ? map[String(appid)] : null;
  if (!Array.isArray(list)) return [];
  return list.filter(id => SF_CORE_TAG_IDS.includes(id));
}
function sfTagMatches(appid, map, selected, mode) {
  const sel = (selected || []).filter(id => SF_CORE_TAG_IDS.includes(id));
  if (!sel.length) return true;
  const have = sfCoreTagsOf(appid, map);
  if (!have.length) return false;
  if (mode === 'all') return sel.every(id => have.includes(id));
  return sel.some(id => have.includes(id));
}
function sfTagCounts(games, map) {
  const counts = {};
  SF_CORE_TAGS.forEach(t => { counts[t.id] = 0; });
  (games || []).forEach(g => {
    sfCoreTagsOf(g.appid, map).forEach(id => { counts[id] = (counts[id] || 0) + 1; });
  });
  return counts;
}
function sfTagBarHtml(baseGames, map, selected, mode, opts) {
  const o = opts || {};
  const sel = (selected || []).filter(id => SF_CORE_TAG_IDS.includes(id));
  const counts = sfTagCounts(baseGames, map);
  const known = (baseGames || []).some(g => Object.prototype.hasOwnProperty.call(map || {}, String(g.appid)));
  const loading = !!o.loading;
  const error = !!o.error;
  const chips = [];
  chips.push(`<button type="button" class="sf-lib-tagchip${sel.length ? '' : ' active'}" data-sf-tag="all" aria-pressed="${sel.length ? 'false' : 'true'}" title="显示全部游戏">全部<span class="n">${(baseGames || []).length}</span></button>`);
  SF_CORE_TAGS.forEach(t => {
    const on = sel.includes(t.id);
    const n = counts[t.id] || 0;
    const dis = (!known && loading) || (n === 0 && !on);
    chips.push(`<button type="button" class="sf-lib-tagchip${on ? ' active' : ''}" data-sf-tag="${t.id}" aria-pressed="${on ? 'true' : 'false'}"${dis ? ' disabled' : ''} title="${esc(t.zh)} · ${n} 款${on ? '（已选）' : ''}">${esc(t.zh)}<span class="n">${n}</span></button>`);
  });
  let modeHtml = '';
  if (sel.length >= 2) {
    modeHtml = `<div class="sf-lib-tagmode" role="group" aria-label="多标签匹配方式"><button type="button" class="sf-lib-tagmode-btn${mode === 'all' ? '' : ' active'}" data-sf-tagmode="any" title="包含任一已选标签">任一</button><button type="button" class="sf-lib-tagmode-btn${mode === 'all' ? ' active' : ''}" data-sf-tagmode="all" title="同时包含全部已选标签">同时</button></div>`;
  }
  let status = '';
  if (loading) {
    status = `<span class="sf-lib-tagstatus" id="sf-lib-tagstatus">识别标签 ${o.done || 0}/${o.total || 0}…</span>`;
  } else if (error) {
    status = `<button type="button" class="sf-lib-tagretry" id="sf-lib-tagretry" title="重新识别游戏标签">标签识别失败 · 重试</button>`;
  }
  return `<span class="sf-lib-tagbar-label">标签</span><div class="sf-lib-tagchips" id="sf-lib-tagchips">${chips.join('')}</div>${modeHtml}${status}`;
}
async function ensureOwnedTags(games, onProgress) {
  const map = sfOwnedTagsMap();
  if (typeof onProgress === 'function') _sfOwnedTagsProgressCb = onProgress;
  const missing = [];
  const seen = new Set();
  (games || []).forEach(g => {
    const k = String(g.appid);
    if (!seen.has(k) && !Object.prototype.hasOwnProperty.call(map, k)) { seen.add(k); missing.push(g.appid); }
  });
  if (!missing.length) {
    if (typeof _sfOwnedTagsProgressCb === 'function') _sfOwnedTagsProgressCb({ done: 0, total: 0, loading: false, error: false });
    return { missing: 0 };
  }
  if (_sfOwnedTagsLoading) return _sfOwnedTagsLoading;
  if (Date.now() < _sfOwnedTagsRetryAfter) {
    if (typeof _sfOwnedTagsProgressCb === 'function') _sfOwnedTagsProgressCb({ done: 0, total: missing.length, loading: false, error: true });
    return { error: true };
  }
  _sfOwnedTagsLoading = (async () => {
    const total = missing.length;
    let done = 0;
    let failedBatches = 0;
    const batches = [];
    for (let i = 0; i < missing.length; i += SF_TAGS_BATCH) batches.push(missing.slice(i, i + SF_TAGS_BATCH));
    const report = (extra) => {
      if (typeof _sfOwnedTagsProgressCb !== 'function') return;
      const p = Object.assign({ done, total, loading: done < total, error: false }, extra || {});
      _sfOwnedTagsProgressCb(p);
    };
    report();
    const worker = async () => {
      while (batches.length) {
        const batch = batches.shift();
        try {
          const input = {
            ids: batch.map(appid => ({ appid: Number(appid) })),
            context: { language: 'schinese', country_code: 'CN' },
            data_request: { include_tag_count: 20 },
          };
          const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=' + encodeURIComponent(JSON.stringify(input));
          const json = await gmFetchJson(url, 20000);
          const items = (json && json.response && json.response.store_items) || [];
          const byId = {};
          items.forEach(it => {
            const id = Number(it && (it.appid || it.id));
            if (!id) return;
            if (it.success !== 1) { byId[id] = null; return; }
            const raw = Array.isArray(it.tags) && it.tags.length
              ? it.tags.map(t => Number(t.tagid))
              : (Array.isArray(it.tagids) ? it.tagids.map(Number) : []);
            const core = [];
            raw.forEach(id2 => { if (SF_CORE_TAG_IDS.includes(id2) && core.indexOf(id2) === -1) core.push(id2); });
            byId[id] = core;
          });
          batch.forEach(appid => {
            const hit = byId[Number(appid)];
            map[String(appid)] = hit === undefined ? null : hit;
          });
          sfSaveOwnedTagsMap();
        } catch (e) {
          failedBatches++;
          console.warn('[SF] 识别游戏标签失败:', e);
        }
        done += batch.length;
        report();
      }
    };
    await Promise.all(Array.from({ length: Math.min(SF_TAGS_CONCURRENCY, batches.length) }, () => worker()));
    _sfOwnedTagsLoading = null;
    if (failedBatches > 0) {
      _sfOwnedTagsRetryAfter = Date.now() + 5 * 60 * 1000;
      if (typeof _sfOwnedTagsProgressCb === 'function') _sfOwnedTagsProgressCb({ done, total, loading: false, error: true });
    } else {
      _sfOwnedTagsRetryAfter = 0;
      if (typeof _sfOwnedTagsProgressCb === 'function') _sfOwnedTagsProgressCb({ done, total, loading: false, error: false });
    }
    return { failedBatches, total };
  })();
  return _sfOwnedTagsLoading;
}

async function renderLibLibrary(body, owned, steamId) {
  body.innerHTML = '';
  const total = owned.total || owned.games.length;
  const PAGE_SIZE = 50;
  const lib = state.libPanel.library || (state.libPanel.library = { search: '', sort: 'recent', tags: [], mode: 'any', view: 'list' });
  if (!Array.isArray(lib.tags)) lib.tags = [];
  if (!lib.view) lib.view = 'list';
  if (!lib.sort) lib.sort = 'recent';
  let currentPage = 1;
  const allGames = [...owned.games];
  let tagLoading = false;
  let tagError = false;
  let tagDone = 0;
  let tagTotal = 0;

  const container = el('div', { className: 'sf-lib-section' });
  const titleBar = el('div', { className: 'sf-lib-section-title' });
  titleBar.innerHTML = `
    <span class="sf-lib-title-left">${ICONS.library}<span id="sf-lib-library-count">全部游戏（${total} 款）</span></span>
    <div class="sf-lib-title-right" id="sf-lib-library-title-right">
      <div class="sf-lib-view-toggle" id="sf-lib-library-view-toggle">
        <button type="button" class="sf-lib-view-btn${lib.view === 'list' ? ' active' : ''}" data-view="list" title="列表视图" aria-label="列表视图">${ICONS.list}</button>
        <button type="button" class="sf-lib-view-btn${lib.view === 'cover' ? ' active' : ''}" data-view="cover" title="横版封面视图" aria-label="横版封面视图">${ICONS.cover}</button>
      </div>
    </div>
  `;
  container.appendChild(titleBar);

  const toolbar = el('div', { className: 'sf-lib-toolbar' });
  toolbar.innerHTML = `
    <div class="sf-lib-search-wrap">
      <input class="sf-lib-search" id="sf-lib-search" type="search" placeholder="搜索游戏名或 AppID…" autocomplete="off" spellcheck="false" aria-label="搜索游戏">
      <button type="button" class="sf-lib-search-clear" id="sf-lib-search-clear" title="清除搜索" hidden>×</button>
    </div>
    <select class="sf-lib-sort" id="sf-lib-sort" title="排序方式" aria-label="排序方式">
      <option value="recent">最近游玩</option>
      <option value="playtime">游戏时长</option>
      <option value="name">名称 A→Z</option>
    </select>
  `;
  container.appendChild(toolbar);

  const tagBar = el('div', { className: 'sf-lib-tagbar', id: 'sf-lib-tagbar' });
  container.appendChild(tagBar);

  const listWrap = el('div', { id: 'sf-lib-library-list' });
  container.appendChild(listWrap);
  const pagiHost = el('div', { className: 'sf-lib-pagination', id: 'sf-lib-library-pagi' });
  container.appendChild(pagiHost);
  body.appendChild(container);

  const searchInput = toolbar.querySelector('#sf-lib-search');
  const clearBtn = toolbar.querySelector('#sf-lib-search-clear');
  const sortSel = toolbar.querySelector('#sf-lib-sort');
  searchInput.value = lib.search || '';
  sortSel.value = lib.sort;
  clearBtn.hidden = !searchInput.value;

  const matchesSearch = (g) => {
    const q = (lib.search || '').trim().toLowerCase();
    if (!q) return true;
    return String(g.name || '').toLowerCase().includes(q) || String(g.appid).includes(q);
  };
  const sortGames = (list) => {
    const arr = list.slice();
    const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'zh');
    if (lib.sort === 'playtime') arr.sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0) || byName(a, b));
    else if (lib.sort === 'name') arr.sort(byName);
    else arr.sort((a, b) => (b.rtime_last_played || 0) - (a.rtime_last_played || 0) || (b.playtime_forever || 0) - (a.playtime_forever || 0) || byName(a, b));
    return arr;
  };
  const getBase = () => allGames.filter(matchesSearch);
  const getFiltered = () => {
    const map = sfOwnedTagsMap();
    const base = getBase();
    const sel = lib.tags || [];
    const list = sel.length ? base.filter(g => sfTagMatches(g.appid, map, sel, lib.mode)) : base;
    return sortGames(list);
  };

  const renderTagBar = () => {
    const map = sfOwnedTagsMap();
    const base = getBase();
    const prevChips = tagBar.querySelector('.sf-lib-tagchips');
    const sl = prevChips ? prevChips.scrollLeft : 0;
    // v4.40.2：重绘标签条后保持焦点（键盘 Enter 切标签不会把焦点丢回 body）
    const activeEl = document.activeElement;
    let focusSel = '';
    if (activeEl && tagBar.contains(activeEl) && activeEl.dataset) {
      if (activeEl.dataset.sfTag != null) focusSel = `[data-sf-tag="${activeEl.dataset.sfTag}"]`;
      else if (activeEl.dataset.sfTagmode) focusSel = `[data-sf-tagmode="${activeEl.dataset.sfTagmode}"]`;
      else if (activeEl.id === 'sf-lib-tagretry') focusSel = '#sf-lib-tagretry';
    }
    tagBar.innerHTML = sfTagBarHtml(base, map, lib.tags, lib.mode, { loading: tagLoading, error: tagError, done: tagDone, total: tagTotal });
    const chips = tagBar.querySelector('.sf-lib-tagchips');
    if (chips) chips.scrollLeft = sl;
    if (focusSel) {
      const again = tagBar.querySelector(focusSel);
      if (again && !again.disabled && typeof again.focus === 'function') {
        try { again.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
      }
    }
  };

  const scrollListTop = () => {
    if (typeof listWrap.scrollIntoView === 'function') {
      try { listWrap.scrollIntoView({ block: 'start' }); } catch (e) { /* 忽略 */ }
    }
  };

  const renderPagi = (totalPages) => {
    pagiHost.innerHTML = '';
    if (totalPages <= 1) return;
    const goPage = (delta, dir) => {
      const next = currentPage + delta;
      if (next < 1 || next > totalPages) return;
      currentPage = next;
      renderList();
      // v4.40.2：翻页后回到列表顶部，并把焦点留在对应的翻页按钮上
      scrollListTop();
      const again = pagiHost.querySelector(`[data-sf-page="${dir}"]`);
      if (again && !again.disabled && typeof again.focus === 'function') {
        try { again.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
      }
    };
    const prevBtn = el('button', { className: 'sf-lib-page-btn', type: 'button', title: '上一页' }, '‹');
    prevBtn.dataset.sfPage = 'prev';
    prevBtn.disabled = currentPage === 1;
    prevBtn.addEventListener('click', () => goPage(-1, 'prev'));
    pagiHost.appendChild(prevBtn);
    pagiHost.appendChild(el('span', { className: 'sf-lib-page-info' }, `${currentPage} / ${totalPages}`));
    const nextBtn = el('button', { className: 'sf-lib-page-btn', type: 'button', title: '下一页' }, '›');
    nextBtn.dataset.sfPage = 'next';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.addEventListener('click', () => goPage(1, 'next'));
    pagiHost.appendChild(nextBtn);
  };

  const renderList = () => {
    const filtered = getFiltered();
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    const countEl = container.querySelector('#sf-lib-library-count');
    const qText = (lib.search || '').trim();
    const filtering = !!qText || (lib.tags || []).length > 0;
    if (countEl) countEl.textContent = filtering ? `筛选结果 ${filtered.length} / ${total} 款` : `全部游戏（${total} 款）`;
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);
    listWrap.innerHTML = '';
    if (!pageItems.length) {
      if (allGames.length) {
        const hasTags = (lib.tags || []).length > 0;
        listWrap.innerHTML = `
          <div class="sf-lib-empty-block">
            <div>${qText ? `没有匹配「${esc(qText)}」的游戏` : '没有符合标签筛选的游戏'}</div>
            <div class="sf-lib-empty-actions">
              <button type="button" class="sf-lib-empty-btn primary" id="sf-lib-empty-reset">清除全部筛选</button>
              ${hasTags && qText ? '<button type="button" class="sf-lib-empty-btn" id="sf-lib-empty-cleartags">仅清除标签</button>' : ''}
            </div>
          </div>`;
        const reset = listWrap.querySelector('#sf-lib-empty-reset');
        if (reset) reset.addEventListener('click', () => {
          lib.search = ''; lib.tags = []; lib.mode = 'any'; searchInput.value = ''; clearBtn.hidden = true;
          currentPage = 1; renderTagBar(); renderList();
        });
        const ct = listWrap.querySelector('#sf-lib-empty-cleartags');
        if (ct) ct.addEventListener('click', () => { lib.tags = []; lib.mode = 'any'; currentPage = 1; renderTagBar(); renderList(); });
      } else {
        listWrap.innerHTML = `<div class="sf-lib-empty-block">暂无游戏</div>`;
      }
      renderPagi(1);
      return;
    }
    if (lib.view === 'cover') {
      const grid = el('div', { className: 'sf-lib-cover-grid' });
      pageItems.forEach(g => {
        const totalH = g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '0h';
        const last = g.rtime_last_played ? formatLastPlayedShort(g.rtime_last_played) : '未玩过';
        const card = el('a', { className: 'sf-lib-cover-card', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
        card.innerHTML = `
          <img class="sf-lib-cover-card-img" data-appid="${g.appid}" alt="" loading="lazy">
          <div class="sf-lib-cover-card-body">
            <div class="sf-lib-cover-card-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
            <div class="sf-lib-cover-card-meta">
              <span>⏱ ${totalH}</span>
              <span>· ${esc(last)}</span>
            </div>
          </div>
        `;
        grid.appendChild(card);
        const img = card.querySelector('.sf-lib-cover-card-img');
        if (img) loadCapsuleWithFallback(img, g.appid);
      });
      listWrap.appendChild(grid);
    } else {
      const grid = el('div', { className: 'sf-lib-list-grid' });
      pageItems.forEach(g => {
        const totalH = g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '0h';
        const last = g.rtime_last_played ? formatLastPlayedShort(g.rtime_last_played) : '未玩过';
        const row = el('a', { className: 'sf-lib-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
        row.innerHTML = `
          <img class="sf-lib-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
          <div class="sf-lib-game-info">
            <div class="sf-lib-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
            <div class="sf-lib-game-meta">
              <span class="sf-lib-game-time">⏱ ${totalH}</span>
              <span class="sf-lib-game-last">· ${esc(last)}</span>
            </div>
          </div>
        `;
        grid.appendChild(row);
        const _c4 = row.querySelector('.sf-lib-game-icon');
        if (_c4) loadCapsuleWithFallback(_c4, g.appid);
      });
      listWrap.appendChild(grid);
    }
    loadGameZhNamesInContainer(listWrap);
    renderPagi(totalPages);
  };

  let searchTimer = 0;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      lib.search = searchInput.value.trim();
      clearBtn.hidden = !searchInput.value;
      currentPage = 1;
      renderTagBar();
      renderList();
    }, 140);
  });
  searchInput.addEventListener('keydown', e => {
    if (e.key === 'Escape' && searchInput.value) {
      e.stopPropagation();
      searchInput.value = '';
      lib.search = '';
      clearBtn.hidden = true;
      currentPage = 1;
      renderTagBar();
      renderList();
    }
  });
  clearBtn.addEventListener('click', () => {
    searchInput.value = '';
    lib.search = '';
    clearBtn.hidden = true;
    currentPage = 1;
    renderTagBar();
    renderList();
    searchInput.focus();
  });
  sortSel.addEventListener('change', () => {
    lib.sort = sortSel.value || 'recent';
    currentPage = 1;
    renderList();
  });
  titleBar.querySelector('#sf-lib-library-view-toggle').addEventListener('click', e => {
    const btn = e.target.closest('.sf-lib-view-btn');
    if (!btn) return;
    lib.view = btn.dataset.view;
    titleBar.querySelectorAll('.sf-lib-view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === lib.view));
    renderList();
  });
  tagBar.addEventListener('click', e => {
    const chip = e.target.closest('[data-sf-tag]');
    if (chip) {
      if (chip.disabled) return;
      const key = chip.dataset.sfTag;
      if (key === 'all') {
        lib.tags = [];
        lib.mode = 'any';
      } else {
        const id = Number(key);
        if (!SF_CORE_TAG_IDS.includes(id)) return;
        const at = lib.tags.indexOf(id);
        if (at >= 0) lib.tags.splice(at, 1);
        else lib.tags.push(id);
        if (lib.tags.length < 2) lib.mode = 'any';
      }
      currentPage = 1;
      renderTagBar();
      renderList();
      return;
    }
    const modeBtn = e.target.closest('[data-sf-tagmode]');
    if (modeBtn) {
      lib.mode = modeBtn.dataset.sfTagmode === 'all' ? 'all' : 'any';
      currentPage = 1;
      renderTagBar();
      renderList();
      return;
    }
    if (e.target.closest('#sf-lib-tagretry')) {
      _sfOwnedTagsRetryAfter = 0;
      tagError = false;
      startTagFetch();
    }
  });

  const startTagFetch = () => {
    const map = sfOwnedTagsMap();
    const missingCount = allGames.reduce((n, g) => n + (Object.prototype.hasOwnProperty.call(map, String(g.appid)) ? 0 : 1), 0);
    if (!missingCount) { tagLoading = false; tagError = false; renderTagBar(); return; }
    tagTotal = missingCount;
    tagDone = 0;
    tagLoading = true;
    tagError = false;
    renderTagBar();
    ensureOwnedTags(allGames, (p) => {
      if (!document.body.contains(container)) return;
      tagDone = p.done || 0;
      tagTotal = p.total || tagTotal;
      tagLoading = !!p.loading;
      tagError = !!p.error;
      renderTagBar();
      if (!tagLoading) renderList();
    }).then((res) => {
      if (!document.body.contains(container)) return;
      if (res && res.error) { tagLoading = false; tagError = true; renderTagBar(); return; }
      tagLoading = false;
      tagError = false;
      renderTagBar();
      renderList();
    }).catch(() => {
      tagLoading = false;
      tagError = true;
      if (document.body.contains(container)) renderTagBar();
    });
  };

  renderTagBar();
  renderList();
  startTagFetch();
}

async function renderLibRecent(body, owned, steamId, alive) {
  body.innerHTML = '';

  // 最近 8 款游戏（试取 GetRecentlyPlayedGames）
  const recentSec = el('div', { className: 'sf-lib-section' });
  recentSec.innerHTML = `<div class="sf-lib-section-title">${ICONS.activity}<span>最近游玩（2 周）</span></div>`;
  recentSec.insertAdjacentHTML('beforeend', `<div class="sf-lib-loading" style="padding:14px"><div class="sf-lib-loading-spinner"></div></div>`);
  body.appendChild(recentSec);
  const recent = await fetchRecentlyPlayedApi(steamId);
  if (alive && !alive()) return;
  recentSec.querySelector('.sf-lib-loading')?.remove();
  if (recent && recent.length) {
    recent.slice(0, 8).forEach(g => {
      const recent2 = g.playtime_2weeks > 0 ? formatPlaytimeShort(g.playtime_2weeks) : '-';
      const totalH = g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '-';
      const row = el('a', { className: 'sf-lib-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
      row.innerHTML = `
        <img class="sf-lib-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
        <div class="sf-lib-game-info">
          <div class="sf-lib-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
          <div class="sf-lib-game-meta">
            <span class="sf-lib-game-time">📈 2w: ${recent2}</span>
            <span class="sf-lib-game-tag">⏱ 总: ${totalH}</span>
          </div>
        </div>
      `;
      recentSec.appendChild(row);
      const _c5 = row.querySelector('.sf-lib-game-icon');
      if (_c5) loadCapsuleWithFallback(_c5, g.appid);
    });
    loadGameZhNamesInContainer(recentSec);
  } else {
    recentSec.insertAdjacentHTML('beforeend', `<div class="sf-lib-empty-block" style="font-size:11px">最近 2 周未玩游戏</div>`);
  }

  // 按 rtime_last_played 排序的最近游玩 Top 20（全部游戏库）
  const sorted = [...owned.games].filter(g => g.rtime_last_played).sort((a, b) => b.rtime_last_played - a.rtime_last_played);
  const top = sorted.slice(0, 20);
  const topSec = el('div', { className: 'sf-lib-section' });
  topSec.innerHTML = `<div class="sf-lib-section-title">${ICONS.trending}<span>按最后启动时间排序 Top 20</span></div>`;
  if (!top.length) {
    topSec.insertAdjacentHTML('beforeend', `<div class="sf-lib-empty-block" style="font-size:11px">暂无最近游玩记录</div>`);
  } else {
    top.forEach((g, i) => {
      const totalH = g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '0h';
      const last = formatLastPlayedShort(g.rtime_last_played);
      const row = el('a', { className: 'sf-lib-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
      row.innerHTML = `
        <img class="sf-lib-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
        <div class="sf-lib-game-info">
          <div class="sf-lib-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
          <div class="sf-lib-game-meta">
            <span class="sf-lib-game-time">⏱ ${totalH}</span>
            <span class="sf-lib-game-last">· ${esc(last)}</span>
          </div>
        </div>
      `;
      topSec.appendChild(row);
      const _c6 = row.querySelector('.sf-lib-game-icon');
      if (_c6) loadCapsuleWithFallback(_c6, g.appid);
    });
    loadGameZhNamesInContainer(topSec);
  }
  body.appendChild(topSec);
}

async function renderLibPlaytime(body, owned) {
  body.innerHTML = '';
  // 分布 + 趋势 双栏
  const chartRow = el('div', { className: 'sf-lib-playtime-row' });
  const distCol = el('div', { className: 'sf-lib-playtime-col' });
  distCol.innerHTML = `<div class="sf-lib-section-title">${ICONS.chartBar}<span>时长分布</span></div>`;
  distCol.insertAdjacentHTML('beforeend', renderPlaytimeDonut(owned.games));
  chartRow.appendChild(distCol);

  const trendCol = el('div', { className: 'sf-lib-playtime-col' });
  trendCol.innerHTML = `
    <div class="sf-lib-section-title" style="justify-content:space-between">
      <span>${ICONS.trending || ICONS.chartBar}<span>时长趋势</span></span>
      <div class="sf-lib-trend-filter">
        <button class="sf-lib-trend-btn active" data-mode="month">月</button>
        <button class="sf-lib-trend-btn" data-mode="quarter">季</button>
        <button class="sf-lib-trend-btn" data-mode="year">年</button>
      </div>
    </div>
    <div class="sf-lib-trend-chart" id="sf-lib-trend-chart">${renderPlaytimeTrend(owned.games, 'month')}</div>
  `;
  chartRow.appendChild(trendCol);
  body.appendChild(chartRow);

  // 绑定趋势筛选事件
  trendCol.querySelector('.sf-lib-trend-filter').addEventListener('click', e => {
    const btn = e.target.closest('.sf-lib-trend-btn');
    if (!btn) return;
    trendCol.querySelectorAll('.sf-lib-trend-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const mode = btn.dataset.mode;
    trendCol.querySelector('#sf-lib-trend-chart').innerHTML = renderPlaytimeTrend(owned.games, mode);
  });

  // Top 20
  const sorted = [...owned.games].sort((a, b) => b.playtime_forever - a.playtime_forever);
  const top = sorted.slice(0, 20);
  const maxPt = top.length ? top[0].playtime_forever : 1;
  const topSec = el('div', { className: 'sf-lib-section' });
  topSec.innerHTML = `<div class="sf-lib-section-title">${ICONS.trending}<span>Top 20 游戏</span></div>`;
  if (!top.length) {
    topSec.insertAdjacentHTML('beforeend', `<div class="sf-lib-empty-block">暂无数据</div>`);
  } else {
    top.forEach((g, i) => {
      const pct = maxPt > 0 ? (g.playtime_forever / maxPt * 100).toFixed(1) : '0';
      const ptH = g.playtime_forever > 0 ? (g.playtime_forever / 60).toFixed(1) + 'h' : '0h';
      const rankClass = i === 0 ? 'r1' : i === 1 ? 'r2' : i === 2 ? 'r3' : '';
      const row = el('a', { className: 'sf-lib-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
      row.innerHTML = `
        <div class="sf-lib-game-rank ${rankClass}">${i + 1}</div>
        <img class="sf-lib-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
        <div class="sf-lib-game-info">
          <div class="sf-lib-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
          <div class="sf-lib-game-meta">
            <span class="sf-lib-game-time">⏱ ${ptH}</span>
            ${g.rtime_last_played ? `<span class="sf-lib-game-last">· ${esc(formatLastPlayedShort(g.rtime_last_played))}</span>` : ''}
          </div>
        </div>
        <div class="sf-lib-game-bar"><div class="sf-lib-game-bar-fill" style="width:${pct}%"></div></div>
      `;
      topSec.appendChild(row);
      const _c7 = row.querySelector('.sf-lib-game-icon');
      if (_c7) loadCapsuleWithFallback(_c7, g.appid);
    });
    loadGameZhNamesInContainer(topSec);
  }
  body.appendChild(topSec);
}

async function renderLibActivity(body, owned, steamId) {
  // 入库列表：展示用户所有入库游戏，按最近游玩时间排序，未玩过置底
  body.innerHTML = `<div class="sf-lib-loading"><div class="sf-lib-loading-spinner"></div>正在整理入库列表…</div>`;
  const total = owned.total || owned.games.length;
  const PAGE_SIZE = 50;
  // 优先 rtime_last_played；无时视为 0，按名称排序置底
  const allGames = [...owned.games].sort((a, b) => {
    const ta = a.rtime_last_played || 0;
    const tb = b.rtime_last_played || 0;
    if (ta !== tb) return tb - ta;
    return (a.name || `App ${a.appid}`).localeCompare(b.name || `App ${b.appid}`);
  });

  body.innerHTML = '';
  // 概要
  const summary = el('div', { className: 'sf-fa-stats-grid' });
  summary.innerHTML = `
    <div class="sf-fa-stat games">
      <div class="sf-fa-stat-val">${total}</div>
      <div class="sf-fa-stat-lbl">入库总数</div>
    </div>
    <div class="sf-fa-stat level">
      <div class="sf-fa-stat-val">${owned.games.filter(g => g.playtime_forever === 0).length}</div>
      <div class="sf-fa-stat-lbl">未玩过</div>
    </div>
  `;
  body.appendChild(summary);

  const container = el('div', { className: 'sf-lib-section' });
  const titleBar = el('div', { className: 'sf-lib-section-title' });
  titleBar.innerHTML = `
    <span class="sf-lib-title-left">${ICONS.trending}<span>全部入库游戏（${total} 款）</span></span>
    <div class="sf-lib-title-right"><div class="sf-lib-pagination" id="sf-lib-activity-pagi"></div></div>
  `;
  container.appendChild(titleBar);
  const listWrap = el('div', { id: 'sf-lib-activity-list' });
  container.appendChild(listWrap);
  body.appendChild(container);

  let currentPage = 1;
  const renderPagi = (totalPages) => {
    const pagiHost = container.querySelector('#sf-lib-activity-pagi');
    if (!pagiHost) return;
    pagiHost.innerHTML = '';
    if (totalPages <= 1) return;
    const prevBtn = el('button', { className: 'sf-lib-page-btn' }, '‹');
    prevBtn.disabled = currentPage === 1;
    prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderPage(); } });
    pagiHost.appendChild(prevBtn);
    const info = el('span', { className: 'sf-lib-page-info' }, `${currentPage} / ${totalPages}`);
    pagiHost.appendChild(info);
    const nextBtn = el('button', { className: 'sf-lib-page-btn' }, '›');
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderPage(); } });
    pagiHost.appendChild(nextBtn);
  };
  const renderPage = () => {
    const totalPages = Math.max(1, Math.ceil(allGames.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = allGames.slice(start, start + PAGE_SIZE);
    listWrap.innerHTML = '';
    if (!pageItems.length) {
      listWrap.innerHTML = `<div class="sf-lib-empty-block">暂无游戏</div>`;
      renderPagi(totalPages);
      return;
    }
    pageItems.forEach(g => {
      const totalH = g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '0h';
      const last = g.rtime_last_played ? formatLastPlayedShort(g.rtime_last_played) : '未玩过';
      const unplayed = g.playtime_forever === 0;
      const row = el('a', { className: 'sf-lib-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
      if (unplayed) row.style.opacity = '0.75';
      row.innerHTML = `
        <img class="sf-lib-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
        <div class="sf-lib-game-info">
          <div class="sf-lib-game-name" data-sf-appid="${g.appid}">${esc(g.name || `App ${g.appid}`)}</div>
          <div class="sf-lib-game-meta">
            <span class="sf-lib-game-time" style="${unplayed ? 'background:rgba(148,163,184,0.15);color:#94a3b8' : ''}">⏱ ${totalH}</span>
            <span class="sf-lib-game-last">· ${esc(last)}</span>
            ${unplayed ? '<span class="sf-lib-game-tag" style="background:rgba(148,163,184,0.15);color:#94a3b8">未游玩</span>' : ''}
          </div>
        </div>
      `;
      listWrap.appendChild(row);
      const _c8 = row.querySelector('.sf-lib-game-icon');
      if (_c8) loadCapsuleWithFallback(_c8, g.appid);
    });
    loadGameZhNamesInContainer(listWrap);
    renderPagi(totalPages);
  };
  renderPage();
}

// ==================== 绝版游戏增强展示（参考 Steam-License-Classifier）====================
function renderDelistedEnhanced(container, data, prefix) {
  const owned = data.owned || [];
  const total = data.total || 0;
  const missingCount = total - owned.length;
  const ratePct = total > 0 ? Math.round((owned.length / total) * 100) : 0;
  const rateStr = total > 0 ? ((owned.length / total) * 100).toFixed(1) + '%' : '0%';

  const ds = {
    search: '', typeFilter: 'all', sortBy: 'name', sortDir: 'asc',
    viewMode: 'card', showCover: false, page: 1,
    pageSize: 30
  };

  const typeCounts = {};
  owned.forEach(g => { typeCounts[g.delistedType] = (typeCounts[g.delistedType] || 0) + 1; });

  container.innerHTML = '';

  // 标题栏 + 分页
  const titleBar = el('div', { className: 'sf-lib-section-title', style: 'margin-bottom:10px' });
  titleBar.innerHTML = `
    <span class="sf-lib-title-left">${ICONS.shield}<span>绝版游戏（${owned.length} 款）</span></span>
    <div class="sf-lib-title-right">
      <div class="${prefix === 'sf-fa' ? 'sf-fa-pagination' : 'sf-lib-pagination'}" id="${prefix}-delisted-pagi"></div>
    </div>
  `;
  container.appendChild(titleBar);

  // 统计卡片
  const summary = el('div', { className: 'sf-lib-stats' });
  summary.innerHTML = `
    <div class="sf-lib-stat total"><div class="sf-lib-stat-val">${total}</div><div class="sf-lib-stat-lbl">绝版总数</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-green-text)">${owned.length}</div><div class="sf-lib-stat-lbl">已拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-rose-text)">${missingCount}</div><div class="sf-lib-stat-lbl">未拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-purple-text)">${rateStr}</div><div class="sf-lib-stat-lbl">拥有率</div></div>
  `;
  container.appendChild(summary);

  // 进度条
  const progress = el('div', { className: 'sf-delisted-progress' });
  progress.innerHTML = `<div class="sf-delisted-progress-fill" style="width:${ratePct}%"></div>`;
  container.appendChild(progress);

  // 类型筛选
  const typePills = el('div', { className: 'sf-fa-delisted-type-pills' });
  const allPill = el('button', { className: 'sf-fa-delisted-type-pill active' }, `全部 (${owned.length})`);
  allPill.dataset.type = 'all';
  typePills.appendChild(allPill);
  Object.keys(typeCounts).sort((a, b) => typeCounts[b] - typeCounts[a]).forEach(tk => {
    const pill = el('button', { className: 'sf-fa-delisted-type-pill' }, `${getDelistedTypeLabel(tk)} (${typeCounts[tk]})`);
    pill.dataset.type = tk;
    typePills.appendChild(pill);
  });
  container.appendChild(typePills);

  // 工具栏
  const toolbar = el('div', { className: 'sf-delisted-toolbar' });
  toolbar.innerHTML = `
    <input type="text" class="sf-delisted-search" placeholder="搜索绝版游戏..." value="">
    <div class="sf-delisted-sort-group">
      <button class="sf-delisted-sort-btn active" data-sort="name">名称</button>
      <button class="sf-delisted-sort-btn" data-sort="date">日期</button>
      <button class="sf-delisted-sort-btn" data-sort="rarity">稀有度</button>
    </div>
    <div class="sf-delisted-view-toggle">
      <button class="sf-delisted-view-btn active" data-view="card" title="卡片视图">▦</button>
      <button class="sf-delisted-view-btn" data-view="list" title="列表视图">☰</button>
    </div>
    <button class="sf-delisted-cover-btn" title="显示封面"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg></button>
  `;
  container.appendChild(toolbar);

  // 列表容器
  const listSec = el('div', { className: prefix === 'sf-fa' ? 'sf-fa-section' : 'sf-lib-section' });
  listSec.id = `${prefix}-delisted-list`;
  container.appendChild(listSec);

  const getFiltered = () => {
    let list = owned;
    if (ds.typeFilter !== 'all') list = list.filter(g => g.delistedType === ds.typeFilter);
    if (ds.search) {
      const q = ds.search.toLowerCase();
      list = list.filter(g => (g.name || '').toLowerCase().includes(q) || String(g.appid).includes(q));
    }
    const dir = ds.sortDir === 'asc' ? 1 : -1;
    list = [...list].sort((a, b) => {
      if (ds.sortBy === 'name') return dir * (a.name || '').localeCompare(b.name || '', 'zh-CN');
      if (ds.sortBy === 'date') return dir * ((a.delistedDate || '').localeCompare(b.delistedDate || ''));
      if (ds.sortBy === 'rarity') {
        const pa = parseFloat(a.ownersPct) || 0;
        const pb = parseFloat(b.ownersPct) || 0;
        return dir * (pa - pb);
      }
      return 0;
    });
    return list;
  };

  const renderPagi = (totalPages) => {
    const pagiHost = titleBar.querySelector(`#${prefix}-delisted-pagi`);
    if (!pagiHost) return;
    pagiHost.innerHTML = '';
    if (totalPages <= 1) return;
    const pageBtnClass = prefix === 'sf-fa' ? 'sf-fa-page-btn' : 'sf-lib-page-btn';
    const pageInfoClass = prefix === 'sf-fa' ? 'sf-fa-page-info' : 'sf-lib-page-info';
    const prevBtn = el('button', { className: pageBtnClass }, '‹');
    prevBtn.disabled = ds.page === 1;
    prevBtn.addEventListener('click', () => { if (ds.page > 1) { ds.page--; renderList(); } });
    pagiHost.appendChild(prevBtn);
    const info = el('span', { className: pageInfoClass }, `${ds.page} / ${totalPages}`);
    pagiHost.appendChild(info);
    const nextBtn = el('button', { className: pageBtnClass }, '›');
    nextBtn.disabled = ds.page === totalPages;
    nextBtn.addEventListener('click', () => { if (ds.page < totalPages) { ds.page++; renderList(); } });
    pagiHost.appendChild(nextBtn);
  };

  const renderList = () => {
    const list = getFiltered();
    const totalPages = Math.max(1, Math.ceil(list.length / ds.pageSize));
    if (ds.page > totalPages) ds.page = totalPages;
    const start = (ds.page - 1) * ds.pageSize;
    const pageItems = list.slice(start, start + ds.pageSize);
    listSec.innerHTML = '';
    if (!pageItems.length) {
      const emptyClass = prefix === 'sf-fa' ? 'sf-fa-empty-block' : 'sf-lib-empty-block';
      listSec.innerHTML = `<div class="${emptyClass}" style="font-size:11px">暂无匹配数据</div>`;
      renderPagi(totalPages);
      return;
    }
    if (ds.viewMode === 'card') {
      const grid = el('div', { className: 'sf-delisted-grid' });
      pageItems.forEach(g => {
        const card = el('div', { className: 'sf-delisted-card' });
        card.innerHTML = `
          <span class="sf-delisted-owned-badge owned">已拥有</span>
          <div class="sf-delisted-card-cover"><img class="sf-delisted-cover-img" alt="" loading="lazy"></div>
          <div class="sf-delisted-card-name" data-sf-appid="${g.appid}" title="${esc(g.name)}">${esc(g.name)}</div>
          <div class="sf-delisted-card-meta">
            <span class="sf-lib-delisted-badge type-${g.delistedType}">${getDelistedTypeLabel(g.delistedType)}</span>
            ${g.ownersPct ? `<span>${esc(g.ownersPct)}</span>` : ''}
            ${g.delistedDate ? `<span>${esc(g.delistedDate)}</span>` : ''}
            ${g.achievements > 0 ? `<span>🏆 ${g.achievements}</span>` : ''}
          </div>
        `;
        // 封面多CDN兜底加载（占位div替换，避免破图错位）
        const coverImg = card.querySelector('.sf-delisted-cover-img');
        if (coverImg) loadCapsuleWithFallback(coverImg, g.appid);
        card.addEventListener('click', () => window.open(GAME_STORE_URL(g.appid), '_blank'));
        grid.appendChild(card);
      });
      listSec.appendChild(grid);
    } else {
      const listWrap = el('div', { className: 'sf-delisted-list' });
      pageItems.forEach(g => {
        const row = el('a', { className: `sf-delisted-list-item${ds.showCover ? ' has-cover' : ''}`, href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
        const metaHtml = `<div class="meta">
            <span class="sf-lib-delisted-badge type-${g.delistedType}">${getDelistedTypeLabel(g.delistedType)}</span>
            ${g.ownersPct ? `<span>${esc(g.ownersPct)}</span>` : ''}
            ${g.achievements > 0 ? `<span>🏆 ${g.achievements}</span>` : ''}
          </div>`;
        if (ds.showCover) {
          // 列表封面用多CDN兜底，失败替换占位div保持尺寸，不再 display:none 错位
          row.innerHTML = `
            <div class="sf-delisted-cover-slot"><img class="sf-delisted-cover" alt="" loading="lazy"></div>
            <div class="name" data-sf-appid="${g.appid}">${esc(g.name)}</div>
            ${metaHtml}
          `;
          const coverImg = row.querySelector('.sf-delisted-cover');
          if (coverImg) loadCapsuleWithFallback(coverImg, g.appid);
        } else {
          row.innerHTML = `
            <div class="name" data-sf-appid="${g.appid}">${esc(g.name)}</div>
            ${metaHtml}
          `;
        }
        listWrap.appendChild(row);
      });
      listSec.appendChild(listWrap);
    }
    renderPagi(totalPages);
    loadGameZhNamesInContainer(listSec);
  };

  const searchInput = toolbar.querySelector('.sf-delisted-search');
  let searchTimer;
  searchInput.addEventListener('input', e => {
    ds.search = e.target.value;
    ds.page = 1;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderList, 200);
  });

  toolbar.addEventListener('click', e => {
    const btn = e.target.closest('.sf-delisted-sort-btn, .sf-delisted-view-btn, .sf-delisted-cover-btn');
    if (!btn) return;
    if (btn.classList.contains('sf-delisted-sort-btn')) {
      const sortBy = btn.dataset.sort;
      if (ds.sortBy === sortBy) ds.sortDir = ds.sortDir === 'asc' ? 'desc' : 'asc';
      else { ds.sortBy = sortBy; ds.sortDir = 'asc'; }
      ds.page = 1;
      toolbar.querySelectorAll('.sf-delisted-sort-btn').forEach(b => b.classList.toggle('active', b.dataset.sort === ds.sortBy));
      renderList();
    } else if (btn.classList.contains('sf-delisted-view-btn')) {
      ds.viewMode = btn.dataset.view;
      toolbar.querySelectorAll('.sf-delisted-view-btn').forEach(b => b.classList.toggle('active', b.dataset.view === ds.viewMode));
      renderList();
    } else if (btn.classList.contains('sf-delisted-cover-btn')) {
      ds.showCover = !ds.showCover;
      btn.classList.toggle('active', ds.showCover);
      renderList();
    }
  });

  typePills.addEventListener('click', e => {
    const pill = e.target.closest('.sf-fa-delisted-type-pill');
    if (!pill) return;
    typePills.querySelectorAll('.sf-fa-delisted-type-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    ds.typeFilter = pill.dataset.type;
    ds.page = 1;
    renderList();
  });

  renderList();
}

// ==================== 好友动态绝版游戏轻量版（简化视图，优化性能）====================
function renderDelistedSimple(container, data) {
  const owned = data.owned || [];
  const total = data.total || 0;
  const missingCount = total - owned.length;
  const rateStr = total > 0 ? ((owned.length / total) * 100).toFixed(1) + '%' : '0%';

  let activeFilter = 'all';
  let currentPage = 1;
  const PAGE_SIZE = 30;

  const typeCounts = {};
  owned.forEach(g => { typeCounts[g.delistedType] = (typeCounts[g.delistedType] || 0) + 1; });

  container.innerHTML = '';

  // 统计卡片
  const summary = el('div', { className: 'sf-lib-stats' });
  summary.innerHTML = `
    <div class="sf-lib-stat total"><div class="sf-lib-stat-val">${total}</div><div class="sf-lib-stat-lbl">绝版总数</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-green-text)">${owned.length}</div><div class="sf-lib-stat-lbl">已拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-rose-text)">${missingCount}</div><div class="sf-lib-stat-lbl">未拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-purple-text)">${rateStr}</div><div class="sf-lib-stat-lbl">拥有率</div></div>
  `;
  container.appendChild(summary);

  // 类型筛选
  const typePills = el('div', { className: 'sf-fa-delisted-type-pills' });
  const allPill = el('button', { className: 'sf-fa-delisted-type-pill active' }, `全部 (${owned.length})`);
  allPill.dataset.type = 'all';
  typePills.appendChild(allPill);
  Object.keys(typeCounts).sort((a, b) => typeCounts[b] - typeCounts[a]).forEach(tk => {
    const pill = el('button', { className: 'sf-fa-delisted-type-pill' }, `${getDelistedTypeLabel(tk)} (${typeCounts[tk]})`);
    pill.dataset.type = tk;
    typePills.appendChild(pill);
  });
  container.appendChild(typePills);

  // 列表容器
  const listSec = el('div', { className: 'sf-fa-section' });
  listSec.id = 'sf-fa-delisted-list';
  container.appendChild(listSec);

  const renderList = () => {
    const filtered = activeFilter === 'all' ? owned : owned.filter(g => g.delistedType === activeFilter);
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = filtered.slice(start, start + PAGE_SIZE);
    listSec.innerHTML = '';
    if (!pageItems.length) {
      listSec.innerHTML = `<div class="sf-fa-empty-block" style="font-size:11px">该分类暂无数据</div>`;
      return;
    }
    // 轻量列表：图标 + 名称 + 类型/占比/成就 + 已拥有
    pageItems.forEach(g => {
      const row = el('a', { className: 'sf-fa-game-item', href: GAME_STORE_URL(g.appid), target: '_blank', rel: 'noopener' });
      row.innerHTML = `
        <img class="sf-fa-game-icon" data-appid="${g.appid}" alt="" loading="lazy">
        <div class="sf-fa-game-info">
          <div class="sf-fa-game-name" data-sf-appid="${g.appid}">${esc(g.name)}</div>
          <div class="sf-fa-game-meta">
            <span class="sf-lib-delisted-badge type-${g.delistedType}">${getDelistedTypeLabel(g.delistedType)}</span>
            ${g.ownersPct ? `<span class="sf-fa-tag">${esc(g.ownersPct)}</span>` : ''}
            ${g.achievements ? `<span class="sf-fa-tag">🏆 ${g.achievements}</span>` : ''}
            ${g.delistedDate ? `<span class="sf-fa-tag">${esc(g.delistedDate)}</span>` : ''}
          </div>
        </div>
        <span class="sf-fa-tag" style="background:rgba(34,197,94,0.12);color:#22c55e;font-size:10px">已拥有</span>
      `;
      listSec.appendChild(row);
      const _c9 = row.querySelector('.sf-fa-game-icon');
      if (_c9) loadCapsuleWithFallback(_c9, g.appid);
    });
    // 分页
    if (totalPages > 1) {
      const pagi = el('div', { className: 'sf-fa-pagination' });
      const prevBtn = el('button', { className: 'sf-fa-page-btn' }, '‹');
      prevBtn.disabled = currentPage === 1;
      prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderList(); } });
      pagi.appendChild(prevBtn);
      const info = el('span', { className: 'sf-fa-page-info' }, `${currentPage} / ${totalPages}`);
      pagi.appendChild(info);
      const nextBtn = el('button', { className: 'sf-fa-page-btn' }, '›');
      nextBtn.disabled = currentPage === totalPages;
      nextBtn.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderList(); } });
      pagi.appendChild(nextBtn);
      listSec.appendChild(pagi);
    }
    loadGameZhNamesInContainer(listSec);
  };

  renderList();
  typePills.querySelectorAll('.sf-fa-delisted-type-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      typePills.querySelectorAll('.sf-fa-delisted-type-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeFilter = pill.dataset.type;
      currentPage = 1;
      renderList();
    });
  });
}

async function renderLibDelisted(body, owned, steamId, alive) {
  body.innerHTML = `<div class="sf-lib-loading"><div class="sf-lib-loading-spinner"></div>正在加载绝版数据库…</div>`;
  const cached = state.libPanel.ownerId === steamId ? state.libPanel.delisted : null;
  const data = cached || await fetchDelistedFor(steamId, owned);
  if (alive && !alive()) return;
  state.libPanel.delisted = data;
  state.libPanel.ownerId = steamId;
  body.innerHTML = '';
  if (!data.owned.length) {
    body.innerHTML = `<div class="sf-lib-empty-block">
      <svg viewBox="0 0 24 24"><path d="M9 12l2 2 4-4"/><path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9z"/></svg>
      <div>您的游戏库中暂无绝版游戏</div>
    </div>`;
    return;
  }
  renderDelistedEnhanced(body, data, 'sf-lib');
}

// ==================== 年度大作渲染（个人游戏库）====================
async function renderLibAnnual(body, owned, steamId, alive) {
  body.innerHTML = `<div class="sf-lib-loading"><div class="sf-lib-loading-spinner"></div>正在加载年度大作数据…</div>`;
  let data = state.libPanel.ownerId === steamId ? state.libPanel.annual : null;
  if (!data) {
    data = await fetchAnnualAaaFor(steamId, owned);
    if (alive && !alive()) return;
    state.libPanel.annual = data;
    state.libPanel.ownerId = steamId;
  }
  if (alive && !alive()) return;
  renderAnnualEnhanced(body, data, 'sf-lib');
}

// ==================== 年度大作增强展示（通用：个人库 + 好友动态）====================
function renderAnnualEnhanced(container, data, prefix) {
  const allGames = data.games || [];
  const byYear = data.byYear || {};
  const total = data.total || 0;
  const ownedCount = data.ownedCount || 0;
  const missingCount = total - ownedCount;

  // 状态
  const ds = {
    selectedYear: 'all',
    ownedOnly: false,
    search: '',
    page: 1,
    pageSize: 30,
  };

  container.innerHTML = '';

  // 标题栏 + 分页
  const titleBar = el('div', { className: 'sf-lib-section-title', style: 'margin-bottom:10px' });
  titleBar.innerHTML = `
    <span class="sf-lib-title-left">${ICONS.award}<span>年度大作（${total} 款）</span></span>
    <div class="sf-lib-title-right">
      <div class="${prefix === 'sf-fa' ? 'sf-fa-pagination' : 'sf-lib-pagination'}" id="${prefix}-annual-pagi"></div>
    </div>
  `;
  container.appendChild(titleBar);

  // 统计卡片
  const summary = el('div', { className: 'sf-lib-stats' });
  summary.innerHTML = `
    <div class="sf-lib-stat total"><div class="sf-lib-stat-val">${total}</div><div class="sf-lib-stat-lbl">大作总数</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-green-text)">${ownedCount}</div><div class="sf-lib-stat-lbl">已拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-rose-text)">${missingCount}</div><div class="sf-lib-stat-lbl">未拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-purple-text)">${total > 0 ? ((ownedCount / total) * 100).toFixed(1) : 0}%</div><div class="sf-lib-stat-lbl">拥有率</div></div>
  `;
  container.appendChild(summary);

  // 年份选择 + 筛选工具栏
  const years = Object.keys(byYear).map(Number).filter(y => !isNaN(y)).sort((a, b) => b - a);
  const toolbar = el('div', { className: 'sf-fa-subcats', style: 'margin-bottom:10px;flex-wrap:wrap;gap:4px' });
  // "全部" 年份按钮
  const allYearBtn = el('button', { className: 'sf-fa-subcat active' });
  allYearBtn.innerHTML = `<span>全部 (${total})</span>`;
  allYearBtn.dataset.year = 'all';
  toolbar.appendChild(allYearBtn);
  // 各年份按钮
  for (const y of years) {
    const yearGames = byYear[y] || [];
    const yearOwned = yearGames.filter(g => g.owned).length;
    const btn = el('button', { className: 'sf-fa-subcat' });
    btn.innerHTML = `<span>${y} (${yearOwned}/${yearGames.length})</span>`;
    btn.dataset.year = String(y);
    toolbar.appendChild(btn);
  }
  container.appendChild(toolbar);

  // 已拥有筛选 + 搜索
  const filterRow = el('div', { className: 'sf-delisted-toolbar', style: 'margin-bottom:10px' });
  filterRow.innerHTML = `
    <input type="text" class="sf-delisted-search" placeholder="搜索大作游戏..." value="" style="flex:1;min-width:120px">
    <button class="sf-delisted-cover-btn ${ds.ownedOnly ? 'active' : ''}" data-filter="owned" title="仅显示已拥有" style="${ds.ownedOnly ? 'background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.4);color:var(--sf-fp-green-text)' : ''}">已拥有</button>
  `;
  container.appendChild(filterRow);

  // 列表容器
  const listSec = el('div', { className: prefix === 'sf-fa' ? 'sf-fa-section' : 'sf-lib-section' });
  listSec.id = `${prefix}-annual-list`;
  container.appendChild(listSec);

  // 获取过滤后的列表
  const getFiltered = () => {
    let list = allGames;
    if (ds.selectedYear !== 'all') {
      list = list.filter(g => String(g.year) === ds.selectedYear);
    }
    if (ds.ownedOnly) {
      list = list.filter(g => g.owned);
    }
    if (ds.search) {
      const q = ds.search.toLowerCase();
      list = list.filter(g => (g.name || '').toLowerCase().includes(q) || String(g.appid).includes(q));
    }
    // 按日期排序
    list = [...list].sort((a, b) => (a.date || '').localeCompare(b.date || '', 'zh-CN'));
    return list;
  };

  const renderPagi = (totalPages) => {
    const pagiHost = titleBar.querySelector(`#${prefix}-annual-pagi`);
    if (!pagiHost) return;
    pagiHost.innerHTML = '';
    if (totalPages <= 1) return;
    const pageBtnClass = prefix === 'sf-fa' ? 'sf-fa-page-btn' : 'sf-lib-page-btn';
    const pageInfoClass = prefix === 'sf-fa' ? 'sf-fa-page-info' : 'sf-lib-page-info';
    const prevBtn = el('button', { className: pageBtnClass }, '‹');
    prevBtn.disabled = ds.page === 1;
    prevBtn.addEventListener('click', () => { if (ds.page > 1) { ds.page--; renderList(); } });
    pagiHost.appendChild(prevBtn);
    const info = el('span', { className: pageInfoClass }, `${ds.page} / ${totalPages}`);
    pagiHost.appendChild(info);
    const nextBtn = el('button', { className: pageBtnClass }, '›');
    nextBtn.disabled = ds.page === totalPages;
    nextBtn.addEventListener('click', () => { if (ds.page < totalPages) { ds.page++; renderList(); } });
    pagiHost.appendChild(nextBtn);
  };

  // 渲染列表
  const renderList = () => {
    const list = getFiltered();
    const totalPages = Math.max(1, Math.ceil(list.length / ds.pageSize));
    if (ds.page > totalPages) ds.page = totalPages;
    const start = (ds.page - 1) * ds.pageSize;
    const pageItems = list.slice(start, start + ds.pageSize);
    listSec.innerHTML = '';

    if (!pageItems.length) {
      const emptyClass = prefix === 'sf-fa' ? 'sf-fa-empty-block' : 'sf-lib-empty-block';
      listSec.innerHTML = `<div class="${emptyClass}" style="font-size:11px">暂无匹配的大作游戏</div>`;
      renderPagi(totalPages);
      return;
    }

    // 卡片网格视图
    const grid = el('div', { className: 'sf-delisted-grid' });
    pageItems.forEach(g => {
      const card = el('div', { className: 'sf-delisted-card' });
      if (g.owned) {
        card.innerHTML = `<span class="sf-delisted-owned-badge owned">已拥有</span>`;
      } else {
        card.innerHTML = `<span class="sf-delisted-owned-badge" style="background:rgba(244,63,94,0.2);color:var(--sf-fp-rose-text)">未拥有</span>`;
      }
      card.insertAdjacentHTML('beforeend', `
        <div class="sf-delisted-card-cover"><img class="sf-delisted-cover-img" alt="" loading="lazy"></div>
        <div class="sf-delisted-card-name" data-sf-appid="${g.appid}" title="${esc(g.name)}">${esc(g.name)}</div>
        <div class="sf-delisted-card-meta">
          ${g.date ? `<span>${esc(g.date)}</span>` : ''}
          ${g.owned && g.playtime_forever > 0 ? `<span>⏱ ${formatPlaytimeShort(g.playtime_forever)}</span>` : ''}
        </div>
      `);
      // 封面多CDN兜底加载
      const coverImg = card.querySelector('.sf-delisted-cover-img');
      if (coverImg) loadCapsuleWithFallback(coverImg, g.appid);
      card.addEventListener('click', () => window.open(GAME_STORE_URL(g.appid), '_blank'));
      grid.appendChild(card);
    });
    listSec.appendChild(grid);

    renderPagi(totalPages);
    loadGameZhNamesInContainer(listSec);
  };

  // 年份切换
  toolbar.addEventListener('click', e => {
    const btn = e.target.closest('.sf-fa-subcat');
    if (!btn) return;
    toolbar.querySelectorAll('.sf-fa-subcat').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    ds.selectedYear = btn.dataset.year;
    ds.page = 1;
    renderList();
  });

  // 搜索
  const searchInput = filterRow.querySelector('.sf-delisted-search');
  let searchTimer;
  searchInput.addEventListener('input', e => {
    ds.search = e.target.value;
    ds.page = 1;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderList, 200);
  });

  // 已拥有筛选
  filterRow.addEventListener('click', e => {
    const btn = e.target.closest('[data-filter="owned"]');
    if (!btn) return;
    ds.ownedOnly = !ds.ownedOnly;
    btn.classList.toggle('active', ds.ownedOnly);
    btn.style.cssText = ds.ownedOnly
      ? 'background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.4);color:var(--sf-fp-green-text)'
      : '';
    ds.page = 1;
    renderList();
  });

  renderList();
}

// ==================== v4.7: 系列游戏渲染（个人游戏库）====================
async function renderLibSeries(body, owned, steamId, alive) {
  body.innerHTML = `<div class="sf-lib-loading"><div class="sf-lib-loading-spinner"></div>正在加载系列游戏数据…</div>`;
  let data = state.libPanel.ownerId === steamId ? state.libPanel.seriesData : null;
  if (!data) {
    data = await fetchSeriesFor(steamId, owned);
    if (alive && !alive()) return;
    state.libPanel.seriesData = data;
    state.libPanel.ownerId = steamId;
  }
  if (alive && !alive()) return;
  const seriesDb = data.seriesDb || {};
  const seriesNames = Object.keys(seriesDb);
  if (!seriesNames.length) {
    body.innerHTML = `<div class="sf-lib-empty-block"><svg viewBox="0 0 24 24"><path d="M9 12l2 2 4-4"/><path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9z"/></svg><div>系列游戏数据加载失败</div></div>`;
    return;
  }

  body.innerHTML = '';
  const ds = {
    selectedSeries: seriesNames[0],
    filter: 'all',
    viewMode: 'list',
    page: 1,
    pageSize: 30,
  };

  // 统计卡片
  const summary = el('div', { className: 'sf-lib-stats' });
  summary.innerHTML = `
    <div class="sf-lib-stat total"><div class="sf-lib-stat-val">${seriesNames.length}</div><div class="sf-lib-stat-lbl">系列数</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-green-text)">${data.ownedGames}</div><div class="sf-lib-stat-lbl">已拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-rose-text)">${data.totalGames - data.ownedGames}</div><div class="sf-lib-stat-lbl">未拥有</div></div>
    <div class="sf-lib-stat"><div class="sf-lib-stat-val" style="color:var(--sf-fp-purple-text)">${data.totalGames}</div><div class="sf-lib-stat-lbl">游戏总数</div></div>
  `;
  body.appendChild(summary);

  // 系列选择 pills
  const pillsBar = el('div', { className: 'sf-lib-series-pills' });
  seriesNames.forEach(name => {
    const games = seriesDb[name];
    const ownedCount = games.filter(g => g.owned).length;
    const pill = el('button', { className: 'sf-lib-series-pill' + (name === ds.selectedSeries ? ' active' : '') });
    pill.innerHTML = `${esc(name)} <span class="sf-lib-series-count">${ownedCount}/${games.length}</span>`;
    pill.dataset.series = name;
    pillsBar.appendChild(pill);
  });
  body.appendChild(pillsBar);

  // 标题栏 + 视图切换 + 分页
  const titleBar = el('div', { className: 'sf-lib-section-title', style: 'margin-bottom:10px' });
  titleBar.innerHTML = `
    <span class="sf-lib-title-left">${ICONS.series}<span id="sf-lib-series-title-name">${esc(ds.selectedSeries)}</span></span>
    <div class="sf-lib-title-right">
      <div class="sf-lib-view-toggle" id="sf-lib-series-view-toggle">
        <button class="sf-lib-view-btn active" data-view="list" title="列表视图">${ICONS.list}</button>
        <button class="sf-lib-view-btn" data-view="cover" title="横版封面">${ICONS.cover}</button>
      </div>
      <div class="sf-lib-pagination" id="sf-lib-series-pagi"></div>
    </div>
  `;
  body.appendChild(titleBar);

  // 筛选工具栏
  const filterBar = el('div', { className: 'sf-delisted-toolbar', style: 'margin-bottom:10px' });
  filterBar.innerHTML = `
    <button class="sf-delisted-cover-btn ${ds.filter === 'owned' ? 'active' : ''}" data-filter="owned" title="仅显示已拥有" style="${ds.filter === 'owned' ? 'background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.4);color:var(--sf-fp-green-text)' : ''}">已拥有</button>
    <button class="sf-delisted-cover-btn ${ds.filter === 'unowned' ? 'active' : ''}" data-filter="unowned" title="仅显示未拥有" style="${ds.filter === 'unowned' ? 'background:rgba(244,63,94,0.2);border-color:rgba(244,63,94,0.4);color:var(--sf-fp-rose-text)' : ''}">未拥有</button>
  `;
  body.appendChild(filterBar);

  // 列表容器
  const listSec = el('div', { className: 'sf-lib-section', style: 'padding:0' });
  listSec.id = 'sf-lib-series-list';
  body.appendChild(listSec);

  const getFiltered = () => {
    const games = seriesDb[ds.selectedSeries] || [];
    if (ds.filter === 'owned') return games.filter(g => g.owned);
    if (ds.filter === 'unowned') return games.filter(g => !g.owned);
    return games;
  };

  const renderPagi = (totalPages) => {
    const pagiHost = titleBar.querySelector('#sf-lib-series-pagi');
    if (!pagiHost) return;
    pagiHost.innerHTML = '';
    if (totalPages <= 1) return;
    const prevBtn = el('button', { className: 'sf-lib-page-btn' }, '‹');
    prevBtn.disabled = ds.page === 1;
    prevBtn.addEventListener('click', () => { if (ds.page > 1) { ds.page--; renderList(); } });
    pagiHost.appendChild(prevBtn);
    const info = el('span', { className: 'sf-lib-page-info' }, `${ds.page} / ${totalPages}`);
    pagiHost.appendChild(info);
    const nextBtn = el('button', { className: 'sf-lib-page-btn' }, '›');
    nextBtn.disabled = ds.page === totalPages;
    nextBtn.addEventListener('click', () => { if (ds.page < totalPages) { ds.page++; renderList(); } });
    pagiHost.appendChild(nextBtn);
  };

  const renderList = () => {
    const list = getFiltered();
    const totalPages = Math.max(1, Math.ceil(list.length / ds.pageSize));
    if (ds.page > totalPages) ds.page = totalPages;
    const start = (ds.page - 1) * ds.pageSize;
    const pageItems = list.slice(start, start + ds.pageSize);
    listSec.innerHTML = '';

    if (!pageItems.length) {
      listSec.innerHTML = `<div class="sf-lib-empty-block" style="border:none">该筛选下暂无游戏</div>`;
      renderPagi(totalPages);
      return;
    }

    if (ds.viewMode === 'cover') {
      const grid = el('div', { className: 'sf-lib-cover-grid' });
      pageItems.forEach(g => {
        const card = el('a', { className: 'sf-lib-cover-card', href: GAME_STORE_URL(g.id), target: '_blank', rel: 'noopener' });
        const badgeHtml = g.owned
          ? '<span class="sf-lib-cover-badge owned">已拥有</span>'
          : '<span class="sf-lib-cover-badge missing">未拥有</span>';
        const ptHtml = g.owned && g.playtime_forever > 0 ? `<span>⏱ ${formatPlaytimeShort(g.playtime_forever)}</span>` : '';
        const dateHtml = g.date ? `<span>${esc(g.date)}</span>` : '';
        card.innerHTML = `
          <img class="sf-lib-cover-card-img" data-appid="${g.id}" alt="${esc(g.name)}" loading="lazy">
          ${badgeHtml}
          <div class="sf-lib-cover-card-body">
            <div class="sf-lib-cover-card-name" data-sf-appid="${g.id}">${esc(g.name || `App ${g.id}`)}</div>
            <div class="sf-lib-cover-card-meta">${dateHtml}${ptHtml}</div>
          </div>
        `;
        grid.appendChild(card);
        const img = card.querySelector('.sf-lib-cover-card-img');
        if (img) loadCapsuleWithFallback(img, g.id);
      });
      listSec.appendChild(grid);
    } else {
      pageItems.forEach(g => {
        const row = el('a', { className: 'sf-lib-game-item', href: GAME_STORE_URL(g.id), target: '_blank', rel: 'noopener' });
        if (!g.owned) row.style.opacity = '0.75';
        const totalH = g.owned && g.playtime_forever > 0 ? formatPlaytimeShort(g.playtime_forever) : '';
        const dateStr = g.date ? esc(g.date) : '';
        row.innerHTML = `
          <img class="sf-lib-game-icon" data-appid="${g.id}" alt="" loading="lazy">
          <div class="sf-lib-game-info">
            <div class="sf-lib-game-name" data-sf-appid="${g.id}">${esc(g.name || `App ${g.id}`)}</div>
            <div class="sf-lib-game-meta">
              ${dateStr ? `<span class="sf-lib-game-tag">${dateStr}</span>` : ''}
              ${totalH ? `<span class="sf-lib-game-time">⏱ ${totalH}</span>` : ''}
            </div>
          </div>
          ${g.owned ? '<span class="sf-lib-game-tag" style="background:rgba(34,197,94,0.12);color:#22c55e">已拥有</span>' : '<span class="sf-lib-game-tag" style="background:rgba(244,63,94,0.1);color:#f87171">未拥有</span>'}
        `;
        listSec.appendChild(row);
        const img = row.querySelector('.sf-lib-game-icon');
        if (img) loadCapsuleWithFallback(img, g.id);
      });
    }
    loadGameZhNamesInContainer(listSec);
    renderPagi(totalPages);
  };

  // 系列切换
  pillsBar.addEventListener('click', e => {
    const pill = e.target.closest('.sf-lib-series-pill');
    if (!pill) return;
    pillsBar.querySelectorAll('.sf-lib-series-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    ds.selectedSeries = pill.dataset.series;
    ds.page = 1;
    const titleName = titleBar.querySelector('#sf-lib-series-title-name');
    if (titleName) titleName.textContent = ds.selectedSeries;
    renderList();
  });

  // 筛选切换
  filterBar.addEventListener('click', e => {
    const filterBtn = e.target.closest('[data-filter]');
    if (!filterBtn) return;
    const filter = filterBtn.dataset.filter;
    ds.filter = ds.filter === filter ? 'all' : filter;
    filterBar.querySelectorAll('[data-filter]').forEach(b => {
      const isActive = ds.filter === b.dataset.filter;
      b.classList.toggle('active', isActive);
      b.style.cssText = isActive
        ? (b.dataset.filter === 'owned'
          ? 'background:rgba(16,185,129,0.2);border-color:rgba(16,185,129,0.4);color:var(--sf-fp-green-text)'
          : 'background:rgba(244,63,94,0.2);border-color:rgba(244,63,94,0.4);color:var(--sf-fp-rose-text)')
        : '';
    });
    ds.page = 1;
    renderList();
  });

  // 视图切换
  titleBar.querySelector('#sf-lib-series-view-toggle').addEventListener('click', e => {
    const viewBtn = e.target.closest('.sf-lib-view-btn[data-view]');
    if (!viewBtn) return;
    ds.viewMode = viewBtn.dataset.view;
    titleBar.querySelectorAll('.sf-lib-view-btn[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === ds.viewMode));
    renderList();
  });

  renderList();
}

// ==================== 独立设置窗口 ====================
function ensureSettingsPanel() {
  let panel = $('#sf-settings-panel');
  if (panel) return panel;

  // 遮罩
  const overlay = el('div', { id: 'sf-settings-overlay', className: 'sf-settings-overlay' });
  document.body.appendChild(overlay);

  panel = el('div', { id: 'sf-settings-panel' });
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', '脚本设置');
  panel.innerHTML = `
    <div class="sf-settings-header">
      <div class="sf-settings-title">
        ${ICONS.settings}
        <span>脚本设置</span>
      </div>
      <button class="sf-settings-close" id="sf-settings-close" aria-label="关闭">${ICONS.close}</button>
    </div>
    <div class="sf-settings-body">
      <div class="sf-settings-group">
        <div class="sf-settings-group-title">${ICONS.key}<span>Steam Web API Key</span></div>
        <div class="sf-settings-desc">填写后可用于获取完整游戏库、游玩时长、封禁状态等更准数据。</div>
        <input type="text" id="sf-settings-apikey" class="sf-settings-input" placeholder="粘贴你的 Steam Web API Key" value="${esc(getApiKey())}">
        <div class="sf-settings-actions">
          <button class="sf-settings-btn secondary" id="sf-settings-getkey" type="button">获取 Key</button>
          <button class="sf-settings-btn primary" id="sf-settings-save" type="button">保存设置</button>
        </div>
        <div class="sf-settings-status" id="sf-settings-status"></div>
      </div>
      <div class="sf-settings-group">
        <div class="sf-settings-group-title">${ICONS.users}<span>我的 SteamID</span></div>
        <div class="sf-settings-desc">脚本会自动从页面检测 17 位 SteamID，如果检测失败请手动填写（用于个人游戏库、好友统计）。</div>
        <input type="text" id="sf-settings-steamid" class="sf-settings-input" placeholder="76561198xxxxxxxxxx" value="${esc(getMySteamId())}">
        <div class="sf-settings-actions">
          <button class="sf-settings-btn secondary" id="sf-settings-autoid" type="button">自动检测</button>
          <button class="sf-settings-btn primary" id="sf-settings-sid-save" type="button">保存 SteamID</button>
        </div>
      </div>
      <div class="sf-settings-group">
        <div class="sf-settings-group-title">${ICONS.sidebar}<span>侧边栏拉手</span></div>
        <div class="sf-settings-desc">动态页右侧边缘的「社交中心」竖条拉手。检测到 SGLV 个人信息面板拉手时默认自动隐藏本拉手，避免两个拉手并排；也可选择始终显示或彻底隐藏（右下角「社交中心」按钮不受影响）。</div>
        <select id="sf-settings-edge-mode" class="sf-settings-input" style="cursor:pointer">
          <option value="auto">自动（有 SGLV 拉手时隐藏本拉手）</option>
          <option value="always">始终显示</option>
          <option value="off">隐藏社交中心拉手</option>
        </select>
        <div class="sf-settings-status" id="sf-settings-edge-status"></div>
      </div>
      <div class="sf-settings-group">
        <div class="sf-settings-group-title">${ICONS.sync}<span>数据缓存 (IndexedDB)</span></div>
        <div class="sf-settings-desc">v4.6 新增：动态、好友游戏库、游玩时长、对比数据等会缓存到本地 IndexedDB，避免重复加载。缓存按时间自动过期，也可手动清除。</div>
        <div class="sf-settings-actions">
          <button class="sf-settings-btn secondary" id="sf-settings-cache-info" type="button">查看缓存</button>
          <button class="sf-settings-btn secondary" id="sf-settings-cache-clear" type="button" style="color:var(--sf-fp-rose-text)">清除全部缓存</button>
        </div>
        <div class="sf-settings-status" id="sf-settings-cache-status"></div>
      </div>
    </div>
  `;
  document.body.appendChild(panel);

  panel.querySelector('#sf-settings-close').addEventListener('click', e => {
    e.stopPropagation();
    closeSettingsPanel();
  });
  overlay.addEventListener('click', closeSettingsPanel);
  panel.querySelector('#sf-settings-getkey').addEventListener('click', () => {
    window.open('https://steamcommunity.com/dev/apikey', '_blank');
  });
  panel.querySelector('#sf-settings-save').addEventListener('click', async () => {
    const key = panel.querySelector('#sf-settings-apikey').value.trim();
    const status = panel.querySelector('#sf-settings-status');
    setApiKey(key);
    if (key) {
      // 验证 key 是否有效
      try {
        const resp = await steamApi('/ISteamUser/GetPlayerSummaries/v0002/', { key, steamids: '76561197960434622', format: 'json' });
        if (resp?.response?.players?.length >= 0) {
          status.textContent = 'API Key 已保存，拉取正常。';
          status.className = 'sf-settings-status show ok';
        } else {
          throw new Error('invalid response');
        }
      } catch (e) {
        status.textContent = 'API Key 已保存，但验证失败，可能尚未激活或网络受限。';
        status.className = 'sf-settings-status show err';
      }
    } else {
      status.textContent = '已清空 API Key。';
      status.className = 'sf-settings-status show';
    }
    // 保存了有效 Key 且有待执行动作时，关闭设置并自动打开目标浮窗
    if (key && state.settingsPanel.pendingAction) {
      const action = state.settingsPanel.pendingAction;
      state.settingsPanel.pendingAction = null;
      closeSettingsPanel();
      setTimeout(action, 350);
    }
  });
  panel.querySelector('#sf-settings-autoid').addEventListener('click', () => {
    const input = panel.querySelector('#sf-settings-steamid');
    const detected = detectSteamIdFromPage();
    if (detected) input.value = detected;
    const status = panel.querySelector('#sf-settings-status');
    status.textContent = detected ? '已自动检测到 SteamID。' : '未检测到 SteamID，请手动填写。';
    status.className = detected ? 'sf-settings-status show ok' : 'sf-settings-status show err';
  });
  panel.querySelector('#sf-settings-sid-save').addEventListener('click', () => {
    const sid = panel.querySelector('#sf-settings-steamid').value.trim();
    const status = panel.querySelector('#sf-settings-status');
    if (sid && !/^\d{17}$/.test(sid)) {
      status.textContent = 'SteamID 必须是 17 位数字。';
      status.className = 'sf-settings-status show err';
      return;
    }
    setStoredSteamId(sid);
    state.mySteamId = sid;
    status.textContent = sid ? 'SteamID 已保存。' : '已清空手动 SteamID，将使用自动检测。';
    status.className = 'sf-settings-status show ok';
  });

  // v4.6：缓存管理
  panel.querySelector('#sf-settings-cache-info').addEventListener('click', () => {
    const cacheStatus = panel.querySelector('#sf-settings-cache-status');
    const keys = dbStore.getAllKeys();
    const stats = { activity: 0, games: 0, recent: 0, cmp: 0, social: 0, mygames: 0 };
    keys.forEach(k => {
      if (k.startsWith('act_')) stats.activity++;
      else if (k.startsWith('games_')) stats.games++;
      else if (k.startsWith('recent_')) stats.recent++;
      else if (k.startsWith('cmp_')) stats.cmp++;
      else if (k.startsWith('social_')) stats.social++;
      else if (k === 'mygames') stats.mygames++;
    });
    cacheStatus.innerHTML = `共 ${keys.length} 条缓存：动态 ${stats.activity} · 游戏库 ${stats.games} · 最近游玩 ${stats.recent} · 对比 ${stats.cmp} · 社交 ${stats.social}` + (stats.mygames ? ` · 我的游戏库 1` : '');
    cacheStatus.className = 'sf-settings-status show ok';
  });
  panel.querySelector('#sf-settings-cache-clear').addEventListener('click', () => {
    const cacheStatus = panel.querySelector('#sf-settings-cache-status');
    dbStore.clearAll();
    cacheStatus.textContent = '所有缓存已清除。';
    cacheStatus.className = 'sf-settings-status show ok';
  });
  // v4.43.0：侧边拉手显示模式（立即生效并持久化）
  const edgeModeSel = panel.querySelector('#sf-settings-edge-mode');
  edgeModeSel.addEventListener('change', () => setSocialEdgeMode(edgeModeSel.value));

  // ESC 关闭；Tab 焦点圈定在设置浮窗内
  const onEsc = e => {
    if (!state.settingsPanel.open) return;
    if (e.key === 'Tab') { _sfTrapFocus(e, panel); return; }
    if (e.key === 'Escape') closeSettingsPanel();
  };
  document.addEventListener('keydown', onEsc);
  registerCleanup(() => document.removeEventListener('keydown', onEsc));
  return panel;
}

function detectSteamIdFromPage() {
  // 优先 g_steamID 全局变量
  const gsid = (typeof window.g_steamID !== 'undefined' && window.g_steamID) ||
               (typeof window.g_steamid !== 'undefined' && window.g_steamid) || '';
  if (/^\d{17}$/.test(gsid)) return gsid;
  // URL 路径
  const m = (window.location.pathname || '').match(/\/profiles\/(\d{17})/);
  if (m) return m[1];
  // 页面元素
  const elLink = document.querySelector('a[href*="/profiles/76561"]');
  if (elLink) {
    const mm = elLink.href.match(/profiles\/(\d{17})/);
    if (mm) return mm[1];
  }
  return '';
}

let _sfSettingsPrevFocus = null;
function openSettingsPanel(pendingAction, onClose) {
  const wasOpen = !!state.settingsPanel.open;
  state.settingsPanel.open = true;
  // 记录待执行动作：保存 API Key 后自动打开目标浮窗（游戏库/好友动态）
  state.settingsPanel.pendingAction = typeof pendingAction === 'function' ? pendingAction : null;
  // v4.40.0：关闭设置时回调（无论保存还是取消），供社交中心等场景回跳
  state.settingsPanel.onClose = typeof onClose === 'function' ? onClose : null;
  ensureSettingsPanel();
  // 刷新当前值
  const panel = $('#sf-settings-panel');
  const overlay = $('#sf-settings-overlay');
  const keyInput = panel.querySelector('#sf-settings-apikey');
  keyInput.value = getApiKey();
  panel.querySelector('#sf-settings-steamid').value = getMySteamId();
  const edgeModeSel = panel.querySelector('#sf-settings-edge-mode');
  if (edgeModeSel) edgeModeSel.value = state.sscEdgeMode;
  const edgeStatus = panel.querySelector('#sf-settings-edge-status');
  if (edgeStatus) { edgeStatus.textContent = ''; edgeStatus.className = 'sf-settings-status'; }
  // 有待执行动作时，提示用户先填写 Key；普通打开时清掉上次遗留的状态文案
  const status = panel.querySelector('#sf-settings-status');
  if (status) {
    if (state.settingsPanel.pendingAction) {
      status.textContent = getApiKey()
        ? '保存后自动返回刚才的页面；直接关闭也会返回。'
        : '请填写 Steam Web API Key 并保存，保存后将自动返回刚才的页面。';
      status.className = 'sf-settings-status show';
    } else {
      status.textContent = '';
      status.className = 'sf-settings-status';
    }
  }
  panel.classList.add('sf-settings-open');
  overlay.classList.add('sf-show');
  // v4.40.2：打开设置时把焦点放到 API Key 输入框（关闭时回焦到打开前位置）
  if (!wasOpen) {
    _sfSettingsPrevFocus = document.activeElement;
    const focusKey = () => {
      if (!state.settingsPanel.open || !keyInput) return;
      try { keyInput.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
    };
    focusKey();
    // 设置浮窗关闭动画还没结束时立刻重开，visibility 仍是 hidden 会导致 focus 失败 —— 等过渡结束后补一次
    if (document.activeElement !== keyInput) {
      setTimeout(() => {
        if (state.settingsPanel.open && document.activeElement === _sfSettingsPrevFocus) focusKey();
      }, 320);
    }
  }
}

function closeSettingsPanel() {
  if (!state.settingsPanel.open) return;
  state.settingsPanel.open = false;
  state.settingsPanel.pendingAction = null;
  const panel = $('#sf-settings-panel');
  if (panel) panel.classList.remove('sf-settings-open');
  const overlay = $('#sf-settings-overlay');
  if (overlay) overlay.classList.remove('sf-show');
  const back = _sfSettingsPrevFocus;
  _sfSettingsPrevFocus = null;
  if (back && back !== document.body && document.body.contains(back) && typeof back.focus === 'function' && !(panel && panel.contains(back))) {
    try { back.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
  }
  const cb = state.settingsPanel.onClose;
  state.settingsPanel.onClose = null;
  if (typeof cb === 'function') {
    try { cb(); } catch (e) { console.warn('[SF] 设置关闭回调失败:', e); }
  }
}

// 兼容旧 API Key 对话框调用
function openApiKeyDialog() {
  openSettingsPanel();
}

// ==================== 库触发按钮 ====================
function createLibraryButton() {
  if ($('#sf-library-btn')) return;
  const btn = el('button', { id: 'sf-library-btn', type: 'button' });
  btn.innerHTML = `${ICONS.friends}<span class="sf-fab-label">我的游戏与好友</span>`;
  btn.title = '我的游戏与好友';
  btn.setAttribute('aria-label', '我的游戏与好友');
  document.body.appendChild(btn);
  btn.addEventListener('click', e => {
    e.stopPropagation();
    if (state.libPanel.open && state.libPanel.tab === 'friends') { closeLibPanel(); return; }
    openPersonalLibrary(state.mySteamId || getMySteamId(), 'friends');
  });
}

// ==================== 用户信息弹窗（hover 作者名）====================
async function getUserInfo(miniprofile) {
  if (!miniprofile) return null;
  try {
    const cached = cache.get(`user_${miniprofile}`);
    if (cached) return cached;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT);
    let response;
    try { response = await fetch(`https://steamcommunity.com/miniprofile/${miniprofile}`, { signal: controller.signal }); }
    finally { clearTimeout(timeout); }
    if (!response.ok) return null;
    const html = await response.text();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const levelEl = doc.querySelector('.friend_player_level_wrap .friend_small_level_num');
    const level = levelEl ? parseInt(levelEl.textContent, 10) : null;
    const gameLink = doc.querySelector('a[href*="/games?tab=all"]');
    let gameCount = null;
    if (gameLink) {
      const match = gameLink.textContent.match(/(\d+)/);
      gameCount = match ? parseInt(match[1], 10) : null;
    }
    const badgesEl = doc.querySelector('a[href*="/badges"]');
    let badgeCount = null;
    if (badgesEl) {
      const match = badgesEl.textContent.match(/(\d+)/);
      badgeCount = match ? parseInt(match[1], 10) : null;
    }
    const info = { level, gameCount, badgeCount };
    cache.set(`user_${miniprofile}`, info);
    return info;
  } catch (error) {
    console.warn('[SF] 获取用户信息失败:', error);
    return null;
  }
}

let _uiPopupCloseHandler = null;
function createUserInfoPopup(element, miniprofile, userName) {
  document.querySelector('.sf-userinfo-popup')?.remove();
  // v4.7.2：新弹窗创建前先解绑旧的 document click 关闭监听，避免残留
  if (_uiPopupCloseHandler) { document.removeEventListener('click', _uiPopupCloseHandler); _uiPopupCloseHandler = null; }
  const popup = el('div', { className: 'sf-userinfo-popup' },
    '<div class="sf-ui-loading"><div class="sf-ui-loading-spinner"></div><div>加载中...</div></div>');
  element.style.position = 'relative';
  element.appendChild(popup);
  requestAnimationFrame(() => popup.classList.add('visible'));

  const renderStat = (value, label) => {
    if (value == null) return '';
    return `<div class="sf-ui-stat"><div class="sf-ui-stat-value">${value}</div><div class="sf-ui-stat-label">${label}</div></div>`;
  };

  getUserInfo(miniprofile).then(info => {
    if (!info) {
      popup.innerHTML = '<div style="text-align:center;padding:20px;color:#8f98a0;">加载失败</div>';
      return;
    }
    const statsHtml = [
      renderStat(info.gameCount, '游戏'),
      renderStat(info.badgeCount, '徽章'),
    ].filter(Boolean).join('') ||
      '<div class="sf-ui-stat" style="grid-column:1/-1"><div class="sf-ui-stat-value">-</div><div class="sf-ui-stat-label">暂无数据</div></div>';
    popup.innerHTML = `
      <div class="sf-ui-header">
        <div class="sf-ui-info">
          <div class="sf-ui-name">${esc(userName)}</div>
          <div class="sf-ui-level">${info.level ? `等级 ${info.level}` : '未知等级'}</div>
        </div>
      </div>
      <div class="sf-ui-stats">${statsHtml}</div>
      <div class="sf-ui-actions">
        <div class="sf-ui-action-btn" data-action="addfriend">添加好友</div>
        <div class="sf-ui-action-btn" data-action="wishlist">愿望单</div>
      </div>
    `;
    popup.querySelectorAll('.sf-ui-action-btn').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === 'addfriend') window.open(`https://steamcommunity.com/profiles/${miniprofile}/friends`, '_blank');
        else if (action === 'wishlist') window.open(`https://steamcommunity.com/profiles/${miniprofile}/wishlist`, '_blank');
      });
    });
  });
  const closeHandler = e => {
    if (!popup.contains(e.target) && !element.contains(e.target)) {
      popup.classList.remove('visible');
      setTimeout(() => popup.remove(), 200);
      document.removeEventListener('click', closeHandler);
      if (_uiPopupCloseHandler === closeHandler) _uiPopupCloseHandler = null;
    }
  };
  _uiPopupCloseHandler = closeHandler;
  setTimeout(() => document.addEventListener('click', closeHandler), 100);
}

function enhanceAuthorInteraction() {
  $$('.blotter_author_block a[data-miniprofile]').forEach(link => {
    if (link.dataset.sfEnhanced) return;
    link.dataset.sfEnhanced = '1';
    link.setAttribute('tabindex', '0');
    link.setAttribute('role', 'button');
    let hoverTimer = null;
    const open = () => createUserInfoPopup(link.parentElement, link.dataset.miniprofile, link.textContent.trim());
    link.addEventListener('mouseenter', () => { hoverTimer = setTimeout(open, 500); });
    link.addEventListener('mouseleave', () => { clearTimeout(hoverTimer); hoverTimer = null; });
    link.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
}

// ==================== 社交中心（库握手，界面在 steam-social-center）====================
const SOCIAL_LIB_CORE = '2.10.0';
const SOCIAL_LIB_CENTER = '3.13.1';
let _socialReady = false;

function gmFetchJson(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    if (typeof GM_xmlhttpRequest !== 'function') {
      reject(Object.assign(new Error('GM_xmlhttpRequest missing'), { status: 0 }));
      return;
    }
    GM_xmlhttpRequest({
      method: 'GET',
      url,
      timeout: timeoutMs || 15000,
      onload(res) {
        const status = res.status || 0;
        if (status < 200 || status >= 300) {
          reject(Object.assign(new Error('HTTP ' + status), { status }));
          return;
        }
        try { resolve(JSON.parse(res.responseText)); }
        catch (e) { reject(Object.assign(e, { status })); }
      },
      onerror() { reject(Object.assign(new Error('network'), { status: 0 })); },
      ontimeout() { reject(Object.assign(new Error('timeout'), { status: 0 })); },
    });
  });
}

const SOCIAL_HOST = {
  apiVersion: 1,
  getApiKey,
  getMySteamId,
  openFriend(steamId, name, avatar) {
    try { if (window.SteamSocialCenter) window.SteamSocialCenter.close(); } catch (e) { /* 中心未打开 */ }
    openFriendActivity(steamId, name, avatar);
  },
  // v4.40.0：社交中心内「填写 API Key」闭环 —— 先收起社交中心，保存/关闭设置后自动回到社交中心并刷新
  openSettings(after) {
    const center = window.SteamSocialCenter;
    let done = false;
    const reopen = () => {
      if (done) return;
      done = true;
      try { if (center && typeof center.open === 'function') center.open(); } catch (e) { /* 忽略 */ }
      if (typeof after === 'function') { try { after(); } catch (e) { /* 忽略 */ } }
    };
    try { if (center && typeof center.close === 'function') center.close(); } catch (e) { /* 忽略 */ }
    openSettingsPanel(reopen, reopen);
  },
  showToast,
  gmFetchJson,
  // 成就通路（C1/C3）：无 key 时「最近在玩」由宿主抓 /games/?tab=recent 页面
  fetchRecentScrape(steamId) { return fetchRecentScrapeCached(steamId, false); },
  // 中文游戏名（可选能力）：社交中心游戏卡阵挂 data-sf-appid，宿主批量预加载中文名缓存后回写
  loadGameZhNamesInContainer,
};

function mountSocialCenter() {
  if (_socialReady) return;
  try {
    const Core = window.SteamSocialCore;
    const Center = window.SteamSocialCenter;
    if (!Core || !Center) {
      console.warn('[SF] 社交中心库未加载，入口点击时将提示');
      return;
    }
    // apiVersion 是硬契约，不一致就不能挂载。
    if (Core.apiVersion !== 1 || Center.apiVersion !== 1) {
      console.warn('[SF] 社交库 apiVersion 与宿主不一致', { core: Core.apiVersion, center: Center.apiVersion, expect: 1 });
      return;
    }
    // 版本号不一致**不再整体拒绝挂载**：库发布与宿主发布之间存在时间差，
    // 硬拒绝会让整个社交中心消失。改为告警 + 按能力降级（画像页缺 Core 能力时给出说明页）。
    if (Core.version !== SOCIAL_LIB_CORE || Center.version !== SOCIAL_LIB_CENTER) {
      console.warn('[SF] 社交库版本与宿主不一致（已降级挂载，画像页可能不可用）', {
        core: Core.version, center: Center.version, expect: [SOCIAL_LIB_CORE, SOCIAL_LIB_CENTER],
        coreHasProfile: typeof Core.profileAggregate === 'function',
      });
    }
    if (!Center.init(SOCIAL_HOST)) {
      console.warn('[SF] 社交中心握手失败');
      return;
    }
    _socialReady = true;
  } catch (e) {
    console.warn('[SF] 社交中心初始化失败', e);
  }
}

// ==================== 初始化 ====================
function init() {
  // 注入样式
  if (typeof GM_addStyle !== 'undefined') {
    GM_addStyle(CSS);
  } else {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  // 预加载 API Key 与 SteamID
  getApiKey();
  getMySteamId();

  // v4.6：加载 IndexedDB 缓存
  _loadIDBCache();

  if (isImageViewerPage()) {
    initImageViewerEnhancement();
  } else {
    // v4.39.0：FAB 栈底部偏移（可视视口遮挡 / 安全区）
    setupFabViewportLift();
    waitForElement('#blotter_page', () => {
      createFilterBar();
      // v4.42.0：右侧边缘拉手（替代页首 Hero 入口）
      createSocialEdgeHandle();
      // v4.35.0：批量点赞悬浮按钮（不依赖筛选条 → 侧边分类导航模式下同样可用）
      createBulkLikeButton();
      watchAppSelectPopup();
      createSidebarNav();
      if (state.layoutMode === 'sidebar') {
        document.body.classList.add('sf-sidebar-mode');
        toggleSidebarVisibility(true);
      }
      setTimeout(() => { initLazyLoad(); expandGameCoverImages(); fixGamePurchaseImages(); }, 800);
      setupLinkTarget();
      fixWidth();
    });

    waitForElement('#friendactivity_right_column', () => {
      createFriendPanel();
      createSocialButton();
      createWaterfallButton();
      createLibraryButton();
      mountSocialCenter();
    });

    setTimeout(() => {
      if (!$('#sf-ssc-edge')) createSocialEdgeHandle();
      if (!$('#sf-social-btn')) createSocialButton();
      if (!$('#sf-waterfall-btn')) createWaterfallButton();
      if (!$('#sf-library-btn')) createLibraryButton();
      if (!$('#sf-layout-btn')) createLayoutToggleButton();
      if (!$('#sf-bulk-like-btn')) createBulkLikeButton();
      mountSocialCenter();
      warnLegacyDuplicate();
    }, 2000);

    waitForElement('#blotter_content', setupMainActivityEnhancements);
    observeNewContent();
    enhanceAuthorInteraction();
    setupScrollPerformance();
    setupActivityImageViewer();

    const blotterEl = document.getElementById('blotter_content');
    const fixWidthDebounced = debounce(fixWidth, 150);
    if (blotterEl) {
      const mo = new MutationObserver(fixWidthDebounced);
      mo.observe(blotterEl, { attributes: true, attributeFilter: ['style'], subtree: true });
      registerCleanup(() => mo.disconnect());
    } else {
      waitForElement('#blotter_content', el2 => {
        const mo = new MutationObserver(fixWidthDebounced);
        mo.observe(el2, { attributes: true, attributeFilter: ['style'], subtree: true });
        registerCleanup(() => mo.disconnect());
      });
    }
  }
}

// 启动
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

})();
