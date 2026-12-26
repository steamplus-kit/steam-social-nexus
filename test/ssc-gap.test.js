/**
 * SteamSocialCore 2.10.0 / SteamSocialCenter 3.12.0 —— 成就展示升级回归测试
 *
 * 覆盖（docs/social-center-global-achievement-gap-2026-11-19.md 序 1~5）：
 *   [1] achGlobalPercentile   单款全球保守分位（最稀有已解锁，archived/unknown 不参与）
 *   [2] achLibraryPercentile  全库分位（中位口径 + asOf 最旧抓取时间）
 *   [3] achGapAnalysis        缺口三榜（临门一脚/最容易补/最难啃，口径对齐 SGLV S4）
 *   [4] achSelfWall 集成      gap/percentile/globalTop 纯增量挂载，旧字段不变
 *   [5] achIconUrl            图标 URL 现算规则（§5.3）
 *   [6] fetchAchGameMeta      通道 B（免 Key 档案：字符串 pct/空值≠0/archived/空列表缓存/
 *                             中文名全空回退 english/失败回退通道 A/7 天缓存零请求）
 *   [7] achGameMeta/achDefOf  定义同步查询
 *   [8] buildAchExportCsv     BOM + CRLF + RFC4180 + 时间格式 + unknown 留空
 *   [9] buildAchExportHtml    自包含（无外链）+ data-done + 描述 + 转义
 *   [10] Center UI 落点 + 版本一致性 + 宿主接线
 *
 * 用法：node steam-activity/test/ssc-gap.test.js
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
  const src = fs.readFileSync(CORE_PATH, 'utf8')
    .replace('root.SteamSocialCore = {', 'root.__store = mem;\n  root.SteamSocialCore = {');
  vm.runInContext(src, sandbox, { filename: CORE_PATH });
  return sandbox;
}

function attach(sb, opts) {
  const o = opts || {};
  sb.SteamSocialCore.attach({
    apiVersion: 1,
    getApiKey: () => o.apiKey || '',
    getMySteamId: () => MY_ID,
    showToast: () => {},
    gmFetchJson: o.gmFetchJson,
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

/** 通道 B 响应 fixture */
function gameMetaResponse(list) {
  return { response: { groups: [], achievements: list } };
}

async function main() {
  const sb = makeSandbox();
  const Core = attach(sb);
  const P = Core.pure;
  const t = nowSec();

/* ==================== 1. 单款全球保守分位 ==================== */
section('[1] achGlobalPercentile：最稀有已解锁 = 保守下界');
{
  const gp = P.achGlobalPercentile([
    ['A', 'a', 1, t, 0.3, 0],     // 最稀有已解锁
    ['B', 'b', 1, t, 50, 0],
    ['C', 'c', 0, 0, 0.1, 0],     // 未解锁 → 不参与（再稀有也不是你的）
    ['D', 'd', 1, t, 0.1, 2],     // archived → 不参与
    ['E', 'e', 1, t, -1, 0],      // unknown → 不参与
  ]);
  check('top = 最稀有已解锁 pct', gp.top, 0.3);
  check('beat = 100 − top', gp.beat, 99.7);
  check('known 只数已解锁且 pct 已知', gp.known, 2);
  const empty = P.achGlobalPercentile([['A', 'a', 0, 0, 0.1, 0], ['B', 'b', 1, t, -1, 0]]);
  check('没有已知 pct → null（不冒充 0）', empty.top, null);
  check('没有已知 pct → known 0', empty.known, 0);
  check('空输入不炸', P.achGlobalPercentile(null).beat, null);
  check('一位小数舍入', P.achGlobalPercentile([['A', 'a', 1, t, 12.34, 0]]).top, 12.3);
}

/* ==================== 2. 全库分位（中位口径） ==================== */
section('[2] achLibraryPercentile：100 − median');
{
  const rows = [
    { appid: 1, privacy: 'public', ts: 1000, items: [['A', 'a', 1, t, 10, 0], ['B', 'b', 1, t, 20, 0]] },
    { appid: 2, privacy: 'public', ts: 500, items: [['C', 'c', 1, t, 30, 0]] },
    { appid: 3, privacy: 'unknown', ts: 100, items: [] },                       // 私密跳过
    { appid: 4, privacy: 'public', ts: 50, items: [['D', 'd', 0, 0, 0.1, 0]] }, // 未解锁不参与
  ];
  const lp = P.achLibraryPercentile(rows);
  check('中位数 = 20 → top 20', lp.top, 20);
  check('beat = 80', lp.beat, 80);
  check('known = 3', lp.known, 3);
  check('asOf = 贡献行里最旧的 ts', lp.asOf, 500);
  const odd = P.achLibraryPercentile([{ appid: 1, privacy: 'public', ts: 1, items: [['A', 'a', 1, t, 10, 0], ['B', 'b', 1, t, 20, 0], ['C', 'c', 1, t, 60, 0]] }]);
  check('奇数个取中间', odd.top, 20);
  const none = P.achLibraryPercentile([]);
  check('空 → null', none.top, null);
  check('空 → asOf 0', none.asOf, 0);
}

/* ==================== 3. 缺口分析 ==================== */
section('[3] achGapAnalysis：临门一脚 / 最容易补 / 最难啃');
{
  const rows = [
    // 甲：6 有效，差 1 个（临门一脚），缺的那条全球 85%（白送）
    { appid: 100, privacy: 'public', items: [
      ['A', '甲一', 1, t, 1.2, 0], ['B', '甲二', 1, t, 50, 0], ['C', '甲三', 1, t, 60, 0],
      ['D', '甲四', 1, t, 70, 0], ['E', '甲五', 1, t, 80, 0], ['F', '甲六', 0, 0, 85, 0],
    ] },
    // 乙：6 有效，差 2 个（临门一脚），缺 0.5%（硬骨头）+ 90%（白送）
    { appid: 200, privacy: 'public', items: [
      ['A', '乙一', 1, t, 2, 0], ['B', '乙二', 1, t, 50, 0], ['C', '乙三', 1, t, 60, 0],
      ['D', '乙四', 1, t, 70, 0], ['G', '乙硬', 0, 0, 0.5, 0], ['H', '乙送', 0, 0, 90, 0],
    ] },
    // 丙：差 3 个 → 不进临门一脚；但 95% 未解锁进最容易补
    { appid: 300, privacy: 'public', items: [
      ['A', '丙一', 1, t, 50, 0], ['B', '丙二', 1, t, 50, 0], ['C', '丙三', 1, t, 50, 0],
      ['D', '丙四', 0, 0, 95, 0], ['E', '丙五', 0, 0, 70, 0], ['F', '丙六', 0, 0, 0.2, 0],
    ] },
    // 丁：只有 4 个有效成就（<5 门槛）→ 差 1 也不进临门一脚
    { appid: 400, privacy: 'public', items: [
      ['A', '丁一', 1, t, 50, 0], ['B', '丁二', 1, t, 50, 0], ['C', '丁三', 1, t, 50, 0], ['D', '丁四', 0, 0, 66, 0],
    ] },
    // 戊：私密 → 单列记账
    { appid: 500, privacy: 'unknown', items: [] },
    // 己：archived 未解锁 + unknown 未解锁 → 计 missing 总数，不进两榜
    { appid: 600, privacy: 'public', items: [
      ['A', '己一', 1, t, 50, 0], ['Z', '下架', 0, 0, 99, 2], ['U', '未知', 0, 0, -1, 0],
    ] },
  ];
  const gap = P.achGapAnalysis(rows, [{ appid: 100, name: '甲游戏' }, { appid: 200, name: 'App 200' }, { appid: 200, name: '乙游戏' }]);
  check('临门一脚 2 款（甲差1 / 乙差2；丙差3、丁<5 门槛不进）', gap.nearPerfect.map((g) => g.appid), [100, 200]);
  check('临门一脚按缺口数升序', gap.nearPerfect[0].missing, 1);
  check('带游戏名（占位名不当真名）', gap.nearPerfect[1].game, '乙游戏');
  check('missingItems 按 pct 降序（先易后难）', gap.nearPerfect[1].missingItems.map((m) => m.pct), [90, 0.5]);
  check('missingItems 带成就名', gap.nearPerfect[0].missingItems[0].name, '甲六');
  check('最容易补按 pct 降序（95/90/85/70/66）', gap.easyMissing.map((m) => m.pct), [95, 90, 85, 70, 66]);
  check('最容易补门槛 ≥60（59.9 不进）', P.achGapAnalysis([{ appid: 1, privacy: 'public', items: [['A', 'a', 0, 0, 59.9, 0]] }]).easyMissing.length, 0);
  check('最难啃按 pct 升序（0.2/0.5）', gap.hardMissing.map((m) => m.pct), [0.2, 0.5]);
  check('最难啃门槛 <1（pct=1 不进）', P.achGapAnalysis([{ appid: 1, privacy: 'public', items: [['A', 'a', 0, 0, 1, 0]] }]).hardMissing.length, 0);
  check('archived 未解锁不进两榜', gap.easyMissing.some((m) => m.appid === 600), false);
  check('unknown 未解锁不进两榜', gap.easyMissing.concat(gap.hardMissing).some((m) => m.name === '未知'), false);
  check('missing 总数 = 全部非 archived 未解锁（含全球率未知者）', gap.totals.missing, 8);
  check('私密单列记账', gap.totals.unknownApps, 1);
  check('games 只数公开有效行', gap.totals.games, 5);
  check('空输入不炸', P.achGapAnalysis([], []).totals.missing, 0);
  // 上限截断
  const many = [];
  for (let i = 0; i < 50; i++) many.push({ appid: i + 1, privacy: 'public', items: [['A', 'a' + i, 0, 0, 60 + (i % 40), 0]] });
  check('最容易补截断 40', P.achGapAnalysis(many, []).easyMissing.length, 40);
}

/* ==================== 4. achSelfWall 集成 ==================== */
section('[4] achSelfWall：gap / percentile / globalTop 纯增量');
{
  const sb2 = makeSandbox();
  const C2 = attach(sb2);
  seedRow(sb2, MY_ID, 100, [
    ['A', 'a', 1, t - 60, 0.4, 0], ['B', 'b', 1, t - 60, 60, 0],
    ['C', 'c', 1, t - 60, 60, 0], ['D', 'd', 1, t - 60, 60, 0],
    ['E', 'e', 1, t - 60, 60, 0], ['F', 'f', 0, 0, 88, 0],
  ]);
  C2.putGames(MY_ID, [{ appid: 100, name: '甲游戏', icon: 'ic', playtime_forever: 100 }], 1);
  const wall = C2.achSelfWall();
  ok('wall.gap 已挂载', !!wall.gap, JSON.stringify(Object.keys(wall)));
  check('缺口进临门一脚', wall.gap.nearPerfect.length, 1);
  check('缺口行挂游戏图标', wall.gap.nearPerfect[0].icon, 'ic');
  ok('wall.percentile 已挂载', !!wall.percentile);
  check('全库分位 known=5', wall.percentile.known, 5);
  check('游戏卡 globalTop = 0.4', wall.apps[0].globalTop, 0.4);
  check('游戏卡 globalBeat = 99.6', wall.apps[0].globalBeat, 99.6);
  check('旧字段不受影响（完美墙仍空）', wall.perfectWall.length, 0);
  check('旧字段不受影响（解锁 5）', wall.totals.unlocked, 5);
}

/* ==================== 5. 图标 URL 现算 ==================== */
section('[5] achIconUrl：§5.3 规则');
{
  check('文件名补 .jpg', P.achIconUrl(440, 'tf_play_game_everyclass'),
    'https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/440/tf_play_game_everyclass.jpg');
  check('已有 .jpg 不重复补', P.achIconUrl(620, 'SURVIVE_CONTAINER_RIDE.jpg'),
    'https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/620/SURVIVE_CONTAINER_RIDE.jpg');
  check('.png 保留', P.achIconUrl(1, 'a.png').slice(-5), 'a.png');
  check('绝对 URL 原样', P.achIconUrl(1, 'https://example.com/x.webp'), 'https://example.com/x.webp');
  check('空 → 空串', P.achIconUrl(1, ''), '');
  check('null → 空串', P.achIconUrl(1, null), '');
}

/* ==================== 6. 通道 B：免 Key 全球档案 ==================== */
section('[6] fetchAchGameMeta：通道 B + 回退 + 缓存');
{
  // 6a. 正常解析（字符串 pct / 空值≠0 / archived / hidden）
  const sbA = makeSandbox();
  const logA = [];
  const CA = attach(sbA, { gmFetchJson: async (url) => {
    logA.push(String(url));
    return gameMetaResponse([
      { internal_name: 'ACH.A', localized_name: '唤醒闹钟', localized_desc: '人工复活', icon: 'A.jpg', icon_gray: 'A_BW.jpg', hidden: false, archived: false, player_percent_unlocked: '74.0', internal_key: 1 },
      { internal_name: 'ACH.B', localized_name: '硬骨头', localized_desc: '', icon: 'B', hidden: true, archived: false, player_percent_unlocked: '0.3', internal_key: 2 },
      { internal_name: 'ACH.Z', localized_name: '下架', icon: 'Z.jpg', hidden: false, archived: true, player_percent_unlocked: '10', internal_key: 3 },
      { internal_name: 'ACH.N', localized_name: '无数据', icon: '', hidden: false, archived: false, player_percent_unlocked: '', internal_key: 4 },
    ]);
  } });
  const meta = await CA.fetchAchGameMeta(620);
  ok('请求走通道 B（免 Key，URL 无 key 参数）', logA[0].indexOf('IPlayerService/GetGameAchievements/v1/?appid=620') >= 0 && logA[0].indexOf('key=') < 0, logA[0]);
  check('language=schinese', logA[0].indexOf('language=schinese') >= 0, true);
  check('source = player_service', meta.source, 'player_service');
  check('字符串 pct → 数字', meta.defs[0].pct, 74);
  check('中文名入库', meta.defs[0].name, '唤醒闹钟');
  check('中文描述入库', meta.defs[0].desc, '人工复活');
  check('图标文件名入库（不存 URL）', meta.defs[0].icon, 'A.jpg');
  check('icon_gray 入库', meta.defs[0].iconGray, 'A_BW.jpg');
  check('hidden 布尔', meta.defs[1].hidden, true);
  check('archived 计数', meta.archived, 1);
  check('activeTotal 剔 archived', meta.activeTotal, 3);
  check('空 pct → -1（不能当 0）', meta.defs[3].pct, -1);
  check('缓存键 achdef:620', !!sbA.__store['achdef:620'], true);
  const again = await CA.fetchAchGameMeta(620);
  check('7 天内二次查询零请求', logA.length, 1);
  check('缓存命中同对象', again.ts, meta.ts);
  await CA.fetchAchGameMeta(620, true);
  check('force 绕过缓存', logA.length, 2);
  check('非法 appid → null', await CA.fetchAchGameMeta(0), null);

  // 6b. 空列表 = 无成就体系，也缓存（别反复撞）
  const sbB = makeSandbox();
  const logB = [];
  const CB = attach(sbB, { gmFetchJson: async (url) => { logB.push(String(url)); return gameMetaResponse([]); } });
  const emptyMeta = await CB.fetchAchGameMeta(570);
  check('空列表 defs=[]', emptyMeta.defs.length, 0);
  check('空列表 source 一致（player_service + count 0）', emptyMeta.source, 'player_service');
  await CB.fetchAchGameMeta(570);
  check('空列表也缓存 → 零请求', logB.length, 1);

  // 6c. 中文名全空 → 回退 english 一次
  const sbC = makeSandbox();
  const logC = [];
  const CC = attach(sbC, { gmFetchJson: async (url) => {
    logC.push(String(url));
    const en = String(url).indexOf('language=english') >= 0;
    return gameMetaResponse([{ internal_name: 'ACH.A', localized_name: en ? 'Wake Up Call' : '', localized_desc: '', icon: 'A.jpg', hidden: false, archived: false, player_percent_unlocked: '74.0' }]);
  } });
  const enMeta = await CC.fetchAchGameMeta(620);
  check('全空名触发 english 回退（共 2 次请求）', logC.length, 2);
  check('英文名补上', enMeta.defs[0].name, 'Wake Up Call');

  // 6d. 通道 B 失败 → 回退通道 A（只有 pct，source 标降级）
  const sbD = makeSandbox();
  const logD = [];
  const CD = attach(sbD, { gmFetchJson: async (url) => {
    logD.push(String(url));
    if (String(url).indexOf('GetGameAchievements') >= 0) { const e = new Error('HTTP 400'); e.status = 400; throw e; }
    return { achievementpercentages: { achievements: [{ name: 'ACH.A', percent: 12.5 }, { name: 'ACH.B', percent: 0.4 }] } };
  } });
  const fallback = await CD.fetchAchGameMeta(620);
  ok('回退走了通道 A', logD.some((u) => u.indexOf('GetGlobalAchievementPercentagesForApp') >= 0), logD.join(' | '));
  check('降级 source = global_pct', fallback.source, 'global_pct');
  check('降级也有 pct', fallback.defs[0].pct, 12.5);
  check('降级无图标（不编造）', fallback.defs[0].icon, '');

  // 6e. 两条通道都失败 → null，不落缓存
  const sbE = makeSandbox();
  const CE = attach(sbE, { gmFetchJson: async () => { const e = new Error('HTTP 400'); e.status = 400; throw e; } });
  check('双通道失败 → null', await CE.fetchAchGameMeta(620), null);
  check('失败不落缓存', sbE.__store['achdef:620'], undefined);
}

/* ==================== 7. 定义同步查询 ==================== */
section('[7] achGameMeta / achDefOf');
{
  const sb7 = makeSandbox();
  const C7 = attach(sb7, { gmFetchJson: async () => gameMetaResponse([
    { internal_name: 'ACH.A', localized_name: '闹钟', localized_desc: '人工复活', icon: 'A.jpg', hidden: false, archived: false, player_percent_unlocked: '74.0' },
  ]) });
  check('没缓存 → null', C7.achDefOf(620, 'ACH.A'), null);
  await C7.fetchAchGameMeta(620);
  check('按 apiName 查到定义', C7.achDefOf(620, 'ACH.A').name, '闹钟');
  check('查不到 → null', C7.achDefOf(620, 'ACH.X'), null);
  // 过期缓存仍可读（图标/描述是稳定定义，新鲜度只影响全球率）
  sb7.__store['achdef:620'].ts = Date.now() - 8 * 86400000;
  check('过期缓存仍可展示（带 ts）', C7.achGameMeta(620).defs.length, 1);
}

/* ==================== 8. CSV 导出 ==================== */
section('[8] buildAchExportCsv：BOM + CRLF + RFC4180');
{
  const ts = 1750000000;   // 固定秒级时间戳
  const d = new Date(ts * 1000);
  const p2 = (v) => String(v).padStart(2, '0');
  const expectTime = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  const rows = [
    { appid: 620, privacy: 'public', ts: Date.now(), items: [
      ['ACH.A', '唤醒闹钟', 1, ts, 74, 0],
      ['ACH.B', '带,逗号"引号', 0, 0, 0.3, 0],
      ['ACH.C', '未知率', 1, 0, -1, 0],          // 已解锁但无时间、pct 未知
      ['ACH.Z', '下架', 0, 0, 99, 2],            // archived → 不进导出
    ] },
    { appid: 570, privacy: 'unknown', ts: Date.now(), items: [] },   // 私密 → 不进导出
  ];
  const csv = P.buildAchExportCsv(rows, [{ appid: 620, name: '传送门 2' }], { 620: { 'ACH.A': { desc: '人工复活' } } });
  check('BOM 开头（中文 Excel 不乱码）', csv.charCodeAt(0), 0xFEFF);
  ok('CRLF 行尾', csv.indexOf('\r\n') >= 0 && !/[^\r]\n/.test(csv), '');
  const lines = csv.slice(1).split('\r\n').filter((l) => l.length);
  check('表头逐字对齐 §5.4', lines[0], 'appId,游戏,已解锁成就,成就总数,完成度%,成就API名,成就名,描述,已解锁,解锁时间,全局解锁率%');
  check('行数 = 表头 + 3 条有效成就（archived/私密剔除）', lines.length, 4);
  ok('首行含游戏名/解锁数/分母/完成度', lines[1].indexOf('620,传送门 2,2,3,66.7,') === 0, lines[1]);
  ok('描述来自档案', lines[1].indexOf('人工复活') >= 0, lines[1]);
  ok('解锁时间本地格式 YYYY-MM-DD HH:mm', lines[1].indexOf(expectTime) >= 0, lines[1] + ' vs ' + expectTime);
  ok('RFC4180：逗号+引号字段被包裹且引号翻倍', lines[2].indexOf('"带,逗号""引号"') >= 0, lines[2]);
  ok('pct 未知留空（不当 0）', /,1,,\r?$/.test(lines[3]) || lines[3].endsWith(',1,,'), lines[3]);
  ok('未解锁时间留空（不输出 1970）', lines[2].indexOf('1970') < 0, lines[2]);
  // 毫秒输入归一（外部种子包是毫秒）
  const csvMs = P.buildAchExportCsv([{ appid: 1, privacy: 'public', items: [['A', 'a', 1, ts * 1000, 50, 0]] }], [], {});
  ok('毫秒时间戳归一后输出相同', csvMs.indexOf(expectTime) >= 0, csvMs);
  check('空输入只有表头', P.buildAchExportCsv([], [], {}).slice(1).split('\r\n').filter((l) => l.length).length, 1);
}

/* ==================== 9. HTML 导出 ==================== */
section('[9] buildAchExportHtml：自包含单文件');
{
  const rows = [
    { appid: 100, privacy: 'public', ts: Date.now(), items: [
      ['A', '甲一', 1, t - 60, 0.4, 0], ['B', '甲二', 1, t - 60, 60, 0],
      ['C', '甲三', 1, t - 60, 60, 0], ['D', '甲四', 1, t - 60, 60, 0], ['E', '甲五', 1, t - 60, 60, 0],
    ] },
    { appid: 200, privacy: 'public', ts: Date.now(), items: [
      ['A', '<script>alert(1)</script>', 0, 0, -1, 0], ['B', '乙二', 1, t - 60, 50, 0],
    ] },
  ];
  const html = P.buildAchExportHtml(rows, [{ appid: 100, name: '甲游戏' }, { appid: 200, name: '乙游戏' }],
    { 100: { A: { desc: '描述<&>' } } }, { now: Date.now(), name: '测试玩家' });
  ok('DOCTYPE 开头', html.indexOf('<!DOCTYPE html>') === 0, '');
  ok('无外链（src=/href= 都不出现）', !/src=|href=/.test(html), '');
  ok('内联样式', html.indexOf('<style>') >= 0, '');
  check('每款一个 section', (html.match(/<section /g) || []).length, 2);
  ok('完美通关打 data-done="1"', html.indexOf('data-appid="100" data-done="1"') >= 0, '');
  ok('非完美不打 data-done', html.indexOf('data-appid="200" data-done') < 0, '');
  ok('描述入库且转义', html.indexOf('描述&lt;&amp;&gt;') >= 0, '');
  ok('成就名 XSS 转义', html.indexOf('<script>alert(1)</script>') < 0 && html.indexOf('&lt;script&gt;') >= 0, '');
  ok('pct 未知显示 —（不当 0）', html.indexOf('—') >= 0, '');
  ok('带玩家名', html.indexOf('测试玩家') >= 0, '');
  ok('口径说明（占比不是人数）', html.indexOf('占比') >= 0, '');
}

/* ==================== 10. Center UI 落点 + 版本接线 ==================== */
section('[10] Center UI 落点 + 版本一致性 + 宿主接线');
{
  const centerSrc = fs.readFileSync(CENTER_PATH, 'utf8');
  ok('缺口三卡：临门一脚', centerSrc.indexOf('临门一脚') >= 0);
  ok('缺口三卡：最容易补', centerSrc.indexOf('最容易补') >= 0);
  ok('缺口三卡：最难啃', centerSrc.indexOf('最难啃') >= 0);
  ok('缺口网格样式', centerSrc.indexOf('.ssc-gap-grid') >= 0);
  ok('全球分位横幅', centerSrc.indexOf('全球分位') >= 0 && centerSrc.indexOf('ssc-wall-pct') >= 0);
  ok('分位口径声明（不是排名）', centerSrc.indexOf('保守表达 · 不是排名') >= 0);
  ok('全球档案面板', centerSrc.indexOf('ssc-achmeta-card') >= 0 && centerSrc.indexOf('全球成就档案') >= 0);
  ok('档案面板免 Key 说明', centerSrc.indexOf('免 Key') >= 0);
  ok('补全图标描述按钮', centerSrc.indexOf('ssc-wall-defs') >= 0);
  ok('导出 CSV 按钮', centerSrc.indexOf('ssc-wall-csv') >= 0);
  ok('导出 HTML 按钮', centerSrc.indexOf('ssc-wall-html') >= 0);
  ok('徽章挂成就图标', centerSrc.indexOf('img.bi') >= 0 || centerSrc.indexOf('class="bi"') >= 0);
  ok('游戏卡挂 data-appid（点击查档案）', centerSrc.indexOf('data-appid="\' + app.appid') >= 0);
  ok('游戏卡全球前 X% chip', centerSrc.indexOf('全球前') >= 0);
  ok('旧库降级说明（2.10.0）', centerSrc.indexOf('需要 2.10.0 及以上') >= 0);
  ok('截至日期文案', centerSrc.indexOf('截至') >= 0);

  const coreSrc = fs.readFileSync(CORE_PATH, 'utf8');
  const coreHeader = (coreSrc.match(/@version\s+([\d.]+)/) || [])[1];
  check('core 头版本号', coreHeader, '2.10.0');
  check('core 内部 version == 头', makeSandbox().SteamSocialCore.version, coreHeader);
  const centerHeader = (centerSrc.match(/@version\s+([\d.]+)/) || [])[1];
  check('center 头版本号', centerHeader, '3.13.1');
  ok('center 内部 VERSION 与头一致', centerSrc.indexOf("const VERSION = '3.13.1'") >= 0);

  const hostSrc = fs.readFileSync(HOST_PATH, 'utf8');
  ok('宿主 @require 指向本仓库 core 库', /@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-core\.lib\.js/.test(hostSrc));
  ok('宿主 @require 指向本仓库 center 库', /@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-center\.lib\.js/.test(hostSrc));
  ok('宿主 SOCIAL_LIB_CORE 一致', /SOCIAL_LIB_CORE\s*=\s*'2\.10\.0'/.test(hostSrc));
  ok('宿主 SOCIAL_LIB_CENTER 一致', /SOCIAL_LIB_CENTER\s*=\s*'3\.13\.1'/.test(hostSrc));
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