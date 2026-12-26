/**
 * SteamSocialCore 2.10.0 —— 「本人成就墙」（My Wall）回归测试
 *
 * 覆盖：
 *   [1] achSelfApps        候选游戏口径（近两周 → 累计时长、去重、剔 0 时长、cap 截断）
 *   [2] achTierCounts      稀有度分布（五档 + unknown，archived/未解锁不计）
 *   [3] achUnlockTimeline  解锁时间轴（按天、窗口外与未来时间不计）
 *   [4] achCalendarGrid    通关日历网格（稠密序列、weekday 以周一为 0）
 *   [5] achSelfWallPure    墙聚合（分母重算、私密单列、完美墙排序、稀有徽章、总计口径）
 *   [6] achSelfWall        实例入口（无 SteamID 降级 + 图标挂载 + 游戏名三路回退/占位名守卫）
 *   [7] startSelfAchJob    本人深度采集（候选、落库、进度回调、缓存命中零请求、achmeta 名字回写）
 *   [8] 版本一致性与宿主接线
 *
 * 口径来源：docs/social-center-achievement-optimization-2026-10-31.md §9.1（2026-10-31 实测）。
 * 用法：node steam-activity/test/ssc-wall.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE_PATH = path.join(__dirname, '..', 'libs', 'steam-social-core.lib.js');
const CENTER_PATH = path.join(__dirname, '..', 'libs', 'steam-social-center.lib.js');
const HOST_PATH = path.join(__dirname, '..', 'steam-activity-modern.user.js');
const MY_ID = '76561198000000001';

let passed = 0;
const failures = [];

function section(title) { console.log('\n=== ' + title + ' ==='); }

function check(label, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) { passed++; console.log('  ok    ' + label); }
  else { failures.push(label + ' — 期望 ' + e + '，实际 ' + a); console.log('  FAIL  ' + label + ' — 期望 ' + e + '，实际 ' + a); }
}

function ok(label, condition, extra) {
  if (condition) { passed++; console.log('  ok    ' + label); }
  else { failures.push(label + (extra ? ' — ' + extra : '')); console.log('  FAIL  ' + label + (extra ? ' — ' + extra : '')); }
}

/* ==================== 沙箱 ==================== */
function makeSandbox() {
  const sandbox = {
    console,
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 2)),
    clearTimeout, setInterval, clearInterval,
    Promise, Date, Math, JSON, Number, String, Object, Array, Boolean, Error, BigInt,
    isFinite, isNaN, parseInt, parseFloat, URL, URLSearchParams, RegExp,
    AbortController: class { constructor() { this.signal = { aborted: false }; } abort() { this.signal.aborted = true; } },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  // 测试用：暴露内部内存存储（只改测试里的源码副本，不动生产代码）
  const src = fs.readFileSync(CORE_PATH, 'utf8')
    .replace('root.SteamSocialCore = {', 'root.__store = mem;\n  root.SteamSocialCore = {');
  vm.runInContext(src, sandbox, { filename: CORE_PATH });
  return sandbox;
}

function attach(sb, apiKey) {
  sb.SteamSocialCore.attach({
    apiVersion: 1, getApiKey: () => apiKey || '', getMySteamId: () => MY_ID, showToast: () => {},
  });
  return sb.SteamSocialCore;
}

function seedRow(sb, sid, appid, items, extra) {
  const unlocked = items.filter((it) => it[2] === 1).length;
  const row = Object.assign({
    ts: Date.now(), appid, privacy: 'public', total: items.length,
    activeTotal: items.length, archived: 0, unlocked, items, source: 'test',
  }, extra || {});
  sb.__store['ach:' + sid + ':' + appid] = row;
  return row;
}

const nowSec = () => Math.floor(Date.now() / 1000);

/* ==================== SSR 成就页 fixture ==================== */
function ssrHtml(appid, defs, unlocked) {
  const ua = Object.create(null);
  (unlocked || []).forEach((u) => { ua[String(u.k)] = { internal_key: u.k, unlocked: true, unlock_time: u.t }; });
  const payload = { renderContext: { queryData: JSON.stringify({ queries: [
    { queryKey: ['achievements', appid, 'schema'], queryData: { groups: [{ achievements: defs }] } },
    { queryKey: ['achievements', appid, 'user_achievements', 'x'], state: { data: { achievements: ua } } },
  ] }) } };
  return '<html><body><script type="application/json" id="valve-ssr-data">' + JSON.stringify(payload) + '</script></body></html>';
}

async function main() {
  const sb = makeSandbox();
  const Core = attach(sb);
  const P = Core.pure;
  const t = nowSec();

/* ==================== 1. 候选游戏口径 ==================== */
section('[1] achSelfApps：候选游戏口径');
{
  check('空输入 → 空', P.achSelfApps([], [], 5), []);
  check('null 输入不炸', P.achSelfApps(null, null, 5), []);
  const games = [
    { appid: 1, name: '甲', playtime_forever: 100, icon: 'ic1' },
    { appid: 2, name: '乙', playtime_forever: 5000, icon: 'ic2' },
    { appid: 3, name: '丙', playtime_forever: 0 },        // 从没玩过 → 剔
    { appid: 4, name: '丁', playtime_forever: 50 },
  ];
  const recent = [
    { appid: 2, name: '乙', playtime_2weeks: 60 },        // 近两周玩过 → 提到最前
    { appid: 1, name: '甲', playtime_2weeks: 10 },
  ];
  const picked = P.achSelfApps(games, recent, 10);
  check('按「近两周 → 累计时长」排序', picked.map((g) => g.appid), [2, 1, 4]);
  ok('剔掉从没玩过的（playtime=0）', picked.map((g) => g.appid).indexOf(3) < 0, JSON.stringify(picked));
  check('去重（recent 与 games 重叠不重复）', picked.length, 3);
  check('带出图标 hash', picked[0].icon, 'ic2');
  check('cap 截断', P.achSelfApps(games, recent, 2).length, 2);
  check('cap<=0 → 不限', P.achSelfApps(games, recent, 0).length, 3);
  check('合并两路时长（recent 补齐 games 缺的字段）', P.achSelfApps([{ appid: 9, name: '玖' }], [{ appid: 9, playtime_2weeks: 30 }], 5)[0].playtime_2weeks, 30);
}

/* ==================== 2. 稀有度分布 ==================== */
section('[2] achTierCounts：五档 + unknown');
{
  const counts = P.achTierCounts([
    ['A', 'a', 1, 0, 0.4, 0],    // 神话
    ['B', 'b', 1, 0, 1.2, 0],    // 传说
    ['C', 'c', 1, 0, 10, 0],     // 稀有
    ['D', 'd', 1, 0, 30, 0],     // 少见
    ['E', 'e', 1, 0, 60, 0],     // 常见
    ['F', 'f', 1, 0, -1, 0],     // pct 未知 → unknown
    ['G', 'g', 0, 0, 0.1, 0],    // 未解锁 → 不计
    ['H', 'h', 1, 0, 0.1, 2],    // archived → 不计
  ]);
  check('五档 + unknown 分布', counts, { mythic: 1, legend: 1, rare: 1, uncommon: 1, common: 1, unknown: 1 });
  check('未解锁不计', P.achTierCounts([['A', 'a', 0, 0, 50, 0]]).common, 0);
  check('archived 不计', P.achTierCounts([['A', 'a', 1, 0, 50, 2]]).common, 0);
  check('空 → 全 0', P.achTierCounts([]).mythic, 0);
  check('null → 全 0', P.achTierCounts(null).unknown, 0);
}

/* ==================== 3. 解锁时间轴 ==================== */
section('[3] achUnlockTimeline：按天分组');
{
  const day = 86400;
  const tl = P.achUnlockTimeline([
    ['A', 'a', 1, t - 100, 50, 0],          // 今天
    ['B', 'b', 1, t - day - 100, 50, 0],    // 昨天
    ['C', 'c', 1, t - day - 200, 50, 0],    // 昨天
    ['D', 'd', 1, t - 200 * day, 50, 0],    // 200 天前 → 窗口外
    ['E', 'e', 1, t + day, 50, 0],          // 未来 → 不计
    ['F', 'f', 0, 0, 50, 0],                // 未解锁 → 不计
  ], 120, t);
  check('窗口内只剩两天', tl.length, 2);
  check('今天 1 个', tl[tl.length - 1].count, 1);
  check('昨天 2 个', tl[0].count, 2);
  ok('label 是 YYYY-MM-DD', /^\d{4}-\d{2}-\d{2}$/.test(tl[0].label), tl[0].label);
  ok('按时间升序', tl[0].label < tl[tl.length - 1].label, JSON.stringify(tl));
  check('未解锁不计', P.achUnlockTimeline([['A', 'a', 0, t, 50, 0]], 120, t).length, 0);
  check('毫秒输入被归一后仍落在窗口内', P.achUnlockTimeline([['A', 'a', 1, (t - 100) * 1000, 50, 0]], 120, t).length, 1);
}

/* ==================== 4. 日历网格 ==================== */
section('[4] achCalendarGrid：稠密日历');
{
  const cal = P.achCalendarGrid({}, 10, t);
  check('长度 = 天数 + 1', cal.cells.length, 11);
  check('最后一天是今天', cal.cells[cal.cells.length - 1].key, P.achDayKey(t));
  ok('weekday 以周一为 0', cal.cells.every((c) => c.weekday >= 0 && c.weekday <= 6), JSON.stringify(cal.cells.map((c) => c.weekday)));
  const today = P.achDayKey(t);
  const cal2 = P.achCalendarGrid({ [today]: 3 }, 10, t);
  check('当天计数 3', cal2.cells[cal2.cells.length - 1].count, 3);
  check('最大值 3', cal2.max, 3);
  check('总数 3', cal2.total, 3);
  check('其他天补零', cal2.cells[0].count, 0);
  check('日序 → 文本', P.achDayLabel(20261031), '2026-10-31');
}

/* ==================== 5. 墙聚合 ==================== */
section('[5] achSelfWallPure：聚合口径');
{
  const rows = [
    // 甲：6 个成就全解锁（完美），含一个 1.2% 的稀有
    { appid: 100, privacy: 'public', activeTotal: 6, items: [
      ['A', '成就甲一', 1, t - 3600, 1.2, 0],
      ['B', '成就甲二', 1, t - 7200, 50, 0],
      ['C', '成就甲三', 1, t - 7200, 60, 0],
      ['D', '成就甲四', 1, t - 7200, 70, 0],
      ['E', '成就甲五', 1, t - 7200, 80, 0],
      ['F', '成就甲六', 1, t - 7200, 90, 0],
    ] },
    // 乙：存储 activeTotal=10 但 items 只有 9 个有效 → 分母必须用重算值 9
    { appid: 200, privacy: 'public', activeTotal: 10, items: [
      ['A', '成就乙一', 1, t - 86400, 0.4, 0],
      ['B', '成就乙二', 1, t - 86400, 0.8, 0],
      ['C', '成就乙三', 1, t - 86400, 70, 0],
      ['D', '成就乙四', 1, t - 86400, 70, 0],
      ['E', '成就乙五', 1, t - 86400, 70, 0],
      ['F', '成就乙六', 1, t - 86400, 70, 0],
      ['G', '成就乙七', 1, t - 86400, 70, 0],
      ['H', '成就乙八', 1, t - 86400, 70, 0],
      ['I', '成就乙九', 1, t - 86400, 70, 0],
      ['Z', '下架', 0, 0, 10, 2],
    ] },
    // 丙：私密 → 单列，不冒充 0 解锁
    { appid: 300, privacy: 'unknown', activeTotal: 0, items: [] },
  ];
  const wall = P.achSelfWallPure(rows, [{ appid: 100, name: '甲游戏' }, { appid: 200, name: '乙游戏' }], { now: t * 1000 });
  check('游戏数 2（私密不算进 apps）', wall.totals.apps, 2);
  check('私密单列 1 款', wall.totals.unknownApps, 1);
  check('总有效成就数 = 6 + 9（archived 剔、存储字段不采信）', wall.totals.defs, 15);
  check('已解锁 = 6 + 9', wall.totals.unlocked, 15);
  check('完成率 100%（用重算分母 15，不是 6+10=16）', wall.totals.rate, 100);
  check('完美 2 款（6/6 与 9/9 都满）', wall.totals.perfect, 2);
  check('稀有成就 3 个（<5%）', wall.totals.rareOwned, 3);
  const byApp = {};
  wall.apps.forEach((a) => { byApp[a.appid] = a; });
  check('甲完成率 100', byApp[100].rate, 100);
  check('乙分母用重算值 9（不是存储的 10）', byApp[200].activeTotal, 9);
  check('乙仍算完美（9/9）', byApp[200].perfect, true);
  check('甲最难那款 1.2%', byApp[100].rarest, 1.2);
  check('完美墙按最难那款排序（乙 0.4 在前）', wall.perfectWall.map((x) => x.appid), [200, 100]);
  check('完美墙带游戏名', wall.perfectWall[0].game, '乙游戏');
  check('稀有徽章按 pct 升序', wall.badges.map((b) => b.pct), [0.4, 0.8, 1.2]);
  check('徽章总数', wall.badgeTotal, 3);
  check('徽章带成就名', wall.badges[0].name, '成就乙一');
  check('徽章带游戏名', wall.badges[0].game, '乙游戏');
  ok('时间轴有记录', wall.timeline.length > 0, JSON.stringify(wall.timeline));
  check('日历总解锁数 = 15', wall.calendar.total, 15);
  ok('战力为正', wall.totals.power > 0, String(wall.totals.power));
  ok('猎手指数为正', wall.totals.hunter > 0, String(wall.totals.hunter));
  check('空输入不炸', P.achSelfWallPure([], [], { now: t * 1000 }).totals.apps, 0);
  check('私密游戏不进 apps', wall.apps.some((a) => a.appid === 300), false);
}

/* ==================== 6. 实例入口 ==================== */
section('[6] achSelfWall：实例入口');
{
  const sb2 = makeSandbox();
  const C2 = attach(sb2);
  seedRow(sb2, MY_ID, 100, [
    ['A', 'a', 1, t - 3600, 0.4, 0], ['B', 'b', 1, t - 3600, 60, 0],
    ['C', 'c', 1, t - 3600, 60, 0], ['D', 'd', 1, t - 3600, 60, 0],
    ['E', 'e', 1, t - 3600, 60, 0], ['F', 'f', 1, t - 3600, 60, 0],
  ]);
  C2.putGames(MY_ID, [{ appid: 100, name: '甲游戏', icon: 'iconhash', playtime_forever: 100 }], 1);
  sb2.__store['achmeta'] = { [MY_ID]: { apps: [{ appid: 100, name: '甲游戏' }] } };
  const wall = C2.achSelfWall();
  check('ok', wall.ok, true);
  check('识别本人', wall.self, MY_ID);
  check('游戏名来自 achmeta', wall.apps[0].game, '甲游戏');
  check('图标 hash 从游戏库挂上', wall.apps[0].icon, 'iconhash');
  check('完美 1 款', wall.totals.perfect, 1);
  // 无 SteamID → 降级
  const sb3 = makeSandbox();
  sb3.SteamSocialCore.attach({ apiVersion: 1, getApiKey: () => '', getMySteamId: () => '', showToast: () => {} });
  const w3 = sb3.SteamSocialCore.achSelfWall();
  check('拿不到 SteamID → ok=false', w3.ok, false);
  check('降级原因', w3.reason, 'no-steamid');
  check('降级时给空数组不炸', Array.isArray(w3.apps), true);
  // 无 achmeta（老数据）→ 游戏名从游戏库缓存回退，不退化成 App 编号
  const sb5 = makeSandbox();
  const C5 = attach(sb5);
  seedRow(sb5, MY_ID, 100, [['A', 'a', 1, t - 3600, 60, 0], ['B', 'b', 1, t - 3600, 60, 0]]);
  C5.putGames(MY_ID, [{ appid: 100, name: '甲游戏', icon: 'iconhash', playtime_forever: 100 }], 1);
  const wall5 = C5.achSelfWall();
  check('无 achmeta → 游戏名从游戏库回退', wall5.apps[0].game, '甲游戏');
  // achmeta 里是占位名 → 同样回退游戏库（占位名不当真名）
  const sb6 = makeSandbox();
  const C6 = attach(sb6);
  seedRow(sb6, MY_ID, 100, [['A', 'a', 1, t - 3600, 60, 0]]);
  C6.putGames(MY_ID, [{ appid: 100, name: '甲游戏', playtime_forever: 100 }], 1);
  sb6.__store['achmeta'] = { [MY_ID]: { apps: [{ appid: 100, name: 'App 100' }] } };
  const wall6 = C6.achSelfWall();
  check('占位名不当真名 → 回退游戏库', wall6.apps[0].game, '甲游戏');
}

/* ==================== 7. 本人深度采集 ==================== */
section('[7] startSelfAchJob：渐进深度采集');
{
  const sb4 = makeSandbox();
  const C4 = attach(sb4);   // 无 key → SSR 通路
  // 游戏库：3 款玩过的
  C4.putGames(MY_ID, [
    { appid: 11, name: '游戏一', playtime_forever: 900 },
    { appid: 12, name: '游戏二', playtime_forever: 800 },
    { appid: 13, name: '游戏三', playtime_forever: 700 },
  ], 3);
  // 没有游戏库时 → no-games
  const sbEmpty = makeSandbox();
  const CEmpty = attach(sbEmpty);
  const r0 = CEmpty.startSelfAchJob({});
  check('无游戏库 → no-games', r0.reason, 'no-games');

  let fetchCount = 0;
  sb4.fetch = async (url) => {
    fetchCount++;
    const m = String(url).match(/achievements\/(\d+)/);
    const appid = m ? Number(m[1]) : 11;
    const defs = [
      { internal_key: 1, api_name: 'ACH.A', name: '一', hidden: false, archived: false },
      { internal_key: 2, api_name: 'ACH.B', name: '二', hidden: false, archived: false },
    ];
    return { ok: true, status: 200, text: async () => ssrHtml(appid, defs, [{ k: 1, t: t - 60 }]) };
  };
  const progress = [];
  const r = C4.startSelfAchJob({ cap: 3, onProgress: (st) => progress.push(st.done) });
  check('启动成功', r.ok, true);
  check('候选 3 款', r.total, 3);
  for (let i = 0; i < 200 && C4.achSelfJobState().running; i++) await new Promise((res) => setTimeout(res, 5));
  check('任务结束', C4.achSelfJobState().running, false);
  check('三款都采到了', C4.achRowsOf(MY_ID).length, 3);
  check('每款请求一次', fetchCount, 3);
  ok('进度回调有触发', progress.length >= 3, JSON.stringify(progress));
  check('进度到 3', progress[progress.length - 1], 3);

  // 二次运行：命中缓存 → 零请求
  fetchCount = 0;
  C4.startSelfAchJob({ cap: 3 });
  for (let i = 0; i < 200 && C4.achSelfJobState().running; i++) await new Promise((res) => setTimeout(res, 5));
  check('二次运行零请求（缓存命中）', fetchCount, 0);

  // 采完的墙有数据
  const wall = C4.achSelfWall();
  check('墙上有 3 款游戏', wall.totals.apps, 3);
  check('已解锁 3 个（每款 1 个）', wall.totals.unlocked, 3);
  // 采集结束把游戏名回写 achmeta（与好友通路同形状）
  const meta4 = sb4.__store['achmeta'];
  ok('本人采集回写 achmeta', !!(meta4 && meta4[MY_ID] && meta4[MY_ID].apps.length === 3), JSON.stringify(meta4 && meta4[MY_ID]));
  check('achmeta 名字是真名', ((meta4[MY_ID].apps || []).find((a) => a.appid === 11) || {}).name, '游戏一');
}

/* ==================== 8. 版本一致性与宿主接线 ==================== */
section('[8] 版本一致性与宿主接线');
{
  const coreSrc = fs.readFileSync(CORE_PATH, 'utf8');
  const coreHeader = (coreSrc.match(/@version\s+([\d.]+)/) || [])[1];
  check('core 内部 version == 头 @version', makeSandbox().SteamSocialCore.version, coreHeader);
  check('core 头版本号', coreHeader, '2.10.0');

  const centerSrc = fs.readFileSync(CENTER_PATH, 'utf8');
  const centerHeader = (centerSrc.match(/@version\s+([\d.]+)/) || [])[1];
  check('center 头版本号', centerHeader, '3.13.1');

  const tabProfile = centerSrc.indexOf('data-page="profile"');
  const tabWall = centerSrc.indexOf('data-page="wall"');
  const tabData = centerSrc.indexOf('data-page="data"');
  ok('center 「我的成就」tab 在「玩家画像」后、「好友数据」前', tabProfile >= 0 && tabWall > tabProfile && tabWall < tabData, [tabProfile, tabWall, tabData].join(','));
  ok('center 游戏卡阵游戏名挂 data-sf-appid', centerSrc.indexOf('data-sf-appid="') >= 0);

  ok('center 有第 7 页 tab', centerSrc.indexOf('data-page="wall"') >= 0);
  ok('center 有「我的成就」tab 文本', centerSrc.indexOf('我的成就') >= 0);
  ok('center 有采集按钮', centerSrc.indexOf('ssc-wall-start') >= 0);
  ok('center 渲染函数存在', centerSrc.indexOf('function renderWall()') >= 0);
  ok('center 有稀有度分布卡', centerSrc.indexOf('成就稀有度分布') >= 0);
  ok('center 有解锁日历卡', centerSrc.indexOf('解锁日历') >= 0);
  ok('center 有稀有徽章卡', centerSrc.indexOf('稀有成就徽章') >= 0);
  ok('center 有完美通关墙卡', centerSrc.indexOf('完美通关墙') >= 0);
  ok('center 有游戏卡阵', centerSrc.indexOf('游戏卡阵') >= 0);
  ok('center 有日历热力图样式', centerSrc.indexOf('.ssc-wall-cal') >= 0);

  const hostSrc = fs.readFileSync(HOST_PATH, 'utf8');
  ok('宿主 @require 指向本仓库 core 库', /@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-core\.lib\.js/.test(hostSrc), '');
  ok('宿主 @require 指向本仓库 center 库', /@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-center\.lib\.js/.test(hostSrc), '');
  ok('宿主 SOCIAL_LIB_CORE 与库头一致', /SOCIAL_LIB_CORE\s*=\s*'2\.10\.0'/.test(hostSrc));
  ok('宿主 SOCIAL_LIB_CENTER 与库头一致', /SOCIAL_LIB_CENTER\s*=\s*'3\.13\.1'/.test(hostSrc));
  ok('宿主 SOCIAL_HOST 提供中文名回写能力', hostSrc.indexOf('loadGameZhNamesInContainer,') >= 0);
}

}

main().then(() => {
  console.log('\n────────────────────────────────');
  console.log('通过 ' + passed + ' 项，失败 ' + failures.length + ' 项');
  if (failures.length) {
    console.log('\n失败明细：');
    failures.forEach((f) => console.log('  · ' + f));
    process.exit(1);
  }
  console.log('全部通过 ✅');
}).catch((e) => {
  console.error('测试异常：', e);
  process.exit(1);
});
