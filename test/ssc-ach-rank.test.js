/**
 * SteamSocialCore 2.7.0 —— 成就排行口径修正回归测试
 *
 * 覆盖：
 *   ① 完美通关榜改按「最难那款」(rarest) 排序，未知难度显式排到一端
 *   ② 通关日期 achCompletedAt() + completedGames / lastCompletedAt / recentPerfect
 *   ③ 总榜排序键改「猎手指数」优先（归一化，与采样款数无关）
 *   ④ 聚合层与画像层口径统一：分母一律从 items 重算
 *   ⑤ 单位契约：items[3] 一律秒；消费端对毫秒值做量级防御
 *   ⑥ 无 key 采样轮转（离线好友不再系统性缺席）
 *   + 三个新纯函数 achCompletedAt / achHardestPct / achUnlockAtSec
 *
 * 口径来源：docs/social-center-achievement-optimization-2026-10-31.md §9（2026-10-31 实测，勿凭印象改）。
 * 用法：node steam-activity/test/ssc-ach-rank.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE_PATH = path.join(__dirname, '..', 'libs', 'steam-social-core.lib.js');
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
  // 测试用：把内部内存存储暴露出来（不改生产代码），便于精确构造成就行与好友名单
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

/** 造一行成就（items 形如 [apiName, name, unlocked, unlockAt, pct, flags]；flags bit1=hidden bit2=archived） */
function seedRow(sb, sid, appid, items, extra) {
  const unlocked = items.filter((it) => it[2] === 1).length;
  const row = Object.assign({
    ts: Date.now(), appid, privacy: 'public', total: items.length,
    activeTotal: items.length, archived: 0, unlocked, items, source: 'test',
  }, extra || {});
  sb.__store['ach:' + sid + ':' + appid] = row;
  return row;
}

function seedRoster(sb, friends, own) {
  sb.__store['roster'] = {
    steamId: MY_ID,
    friends,
    own: Object.assign({ steamid: MY_ID, personaname: '我', avatar: '' }, own || {}),
    updatedAt: Date.now(),
  };
}

const nowSec = () => Math.floor(Date.now() / 1000);

/** 造 n 个已解锁成就：pct 固定、解锁时间固定 */
function unlockedItems(n, pct, at, flags) {
  return Array.from({ length: n }, (_, i) => ['A' + i, '成就' + i, 1, at, pct, flags || 0]);
}

async function main() {

/* ==================== 1. achUnlockAtSec：单位归一 ==================== */
section('[1] achUnlockAtSec：秒 / 毫秒量级判别');
{
  const P = makeSandbox().SteamSocialCore.pure;
  check('秒值原样返回', P.achUnlockAtSec(1793410049), 1793410049);
  check('毫秒值 ÷1000', P.achUnlockAtSec(1793410049000), 1793410049);
  check('0 → 0', P.achUnlockAtSec(0), 0);
  check('负数 → 0', P.achUnlockAtSec(-5), 0);
  check('null → 0', P.achUnlockAtSec(null), 0);
  check('undefined → 0', P.achUnlockAtSec(undefined), 0);
  check('非数字 → 0', P.achUnlockAtSec('abc'), 0);
  check('阈值 1e11 判毫秒', P.achUnlockAtSec(1e11), 100000000);
  check('阈值下 1e11-1 判秒', P.achUnlockAtSec(1e11 - 1), 99999999999);
  check('秒→毫秒→秒 往返一致', P.achUnlockAtSec(1793410049 * 1000), 1793410049);
}

/* ==================== 2. achCompletedAt：通关日期 ==================== */
section('[2] achCompletedAt：最后一个已解锁成就的解锁时间');
{
  const P = makeSandbox().SteamSocialCore.pure;
  const t = nowSec();
  check('取最后一个已解锁成就的时间（秒）', P.achCompletedAt({ items: [
    ['A', 'a', 1, t - 900, 50, 0],
    ['B', 'b', 1, t - 100, 30, 0],
    ['C', 'c', 0, 0, 10, 0],
  ] }), t - 100);
  check('毫秒输入自动归一', P.achCompletedAt({ items: [['A', 'a', 1, (t - 100) * 1000, 30, 0]] }), t - 100);
  check('一个都没解锁 → null', P.achCompletedAt({ items: [['A', 'a', 0, 0, 30, 0]] }), null);
  check('已解锁但无时间 → null', P.achCompletedAt({ items: [['A', 'a', 1, 0, 30, 0]] }), null);
  check('空 items → null', P.achCompletedAt({ items: [] }), null);
  check('缺 items → null', P.achCompletedAt({}), null);
  check('null 行 → null', P.achCompletedAt(null), null);
  check('未来时间（脏数据）→ null', P.achCompletedAt({ items: [['A', 'a', 1, t + 10 * 86400, 30, 0]] }), null);
}

/* ==================== 3. achHardestPct：完美难度 ==================== */
section('[3] achHardestPct：已解锁里最低的全球完成率');
{
  const P = makeSandbox().SteamSocialCore.pure;
  check('取最低 pct', P.achHardestPct({ items: [
    ['A', 'a', 1, 0, 50, 0], ['B', 'b', 1, 0, 1.2, 0], ['C', 'c', 0, 0, 0.1, 0],
  ] }), 1.2);
  check('pct 未知(-1) 不参与', P.achHardestPct({ items: [['A', 'a', 1, 0, -1, 0]] }), -1);
  check('archived(flags&2) 不参与', P.achHardestPct({ items: [['A', 'a', 1, 0, 0.1, 2]] }), -1);
  check('未解锁不参与', P.achHardestPct({ items: [['A', 'a', 0, 0, 0.1, 0]] }), -1);
  check('无已解锁 → -1', P.achHardestPct({ items: [['A', 'a', 0, 0, 1, 0]] }), -1);
  check('无 items → -1', P.achHardestPct({}), -1);
  check('null → -1', P.achHardestPct(null), -1);
}

/* ==================== 4. 完美通关榜改按「最难那款」排序 ==================== */
section('[4] achRankAggregate.perfectTop：rarest 优先 + 未知排最后');
{
  const sb = makeSandbox();
  const Core = attach(sb);
  const t = nowSec();
  const A = '76561198000000021';   // 2 款完美，最难 60%（普通游戏）
  const B = '76561198000000022';   // 1 款完美，最难 1.2%（硬核游戏）
  const C = '76561198000000023';   // 1 款完美，难度全未知
  seedRoster(sb, [
    { steamid: A, personaname: '甲' },
    { steamid: B, personaname: '乙' },
    { steamid: C, personaname: '丙' },
  ]);
  seedRow(sb, A, 100, unlockedItems(6, 60, t - 1000));
  seedRow(sb, A, 101, unlockedItems(5, 60, t - 1000));
  seedRow(sb, B, 100, [
    ['A', 'a', 1, t - 1000, 1.2, 0],
    ['B', 'b', 1, t - 1000, 70, 0], ['C', 'c', 1, t - 1000, 70, 0], ['D', 'd', 1, t - 1000, 70, 0],
    ['E', 'e', 1, t - 1000, 70, 0], ['F', 'f', 1, t - 1000, 70, 0],
  ]);
  seedRow(sb, C, 100, unlockedItems(6, -1, t - 1000));
  const agg = Core.achRankAggregate();
  const byName = {};
  agg.overall.forEach((r) => { byName[r.name] = r; });
  check('甲完美 2 款', byName['甲'].perfect, 2);
  check('乙完美 1 款', byName['乙'].perfect, 1);
  check('丙完美 1 款', byName['丙'].perfect, 1);
  check('甲最难那款 60%', byName['甲'].perfectHardest, 60);
  check('乙最难那款 1.2%', byName['乙'].perfectHardest, 1.2);
  check('丙难度未知 → -1', byName['丙'].perfectHardest, -1);
  check('完美榜按最难那款排序（乙 > 甲 > 丙）', agg.perfectTop.map((r) => r.name), ['乙', '甲', '丙']);
  ok('旧口径（款数优先）会把甲排第一 —— 新口径确实换键了',
    byName['甲'].perfect > byName['乙'].perfect, JSON.stringify([byName['甲'].perfect, byName['乙'].perfect]));
}

/* ==================== 5. 总榜排序键改 hunter 优先 ==================== */
section('[5] achRankAggregate.overall：猎手指数优先于战力绝对值');
{
  const sb = makeSandbox();
  const Core = attach(sb);
  const t = nowSec();
  const A = '76561198000000031';   // 100 个大众成就：战力 100，猎手 14
  const B = '76561198000000032';   // 1 个神话成就：战力 50，猎手 100
  seedRoster(sb, [{ steamid: A, personaname: '甲' }, { steamid: B, personaname: '乙' }]);
  seedRow(sb, A, 100, unlockedItems(100, 70, t - 1000));
  seedRow(sb, B, 100, unlockedItems(1, 0.4, t - 1000));
  const agg = Core.achRankAggregate();
  const byName = {};
  agg.overall.forEach((r) => { byName[r.name] = r; });
  check('甲战力 100', byName['甲'].power, 100);
  check('乙战力 50', byName['乙'].power, 50);
  check('甲猎手指数 = round(sqrt(100/5000)×100)', byName['甲'].hunter, 14);
  check('乙猎手指数 = round(sqrt(50/50)×100)', byName['乙'].hunter, 100);
  ok('战力口径下甲领先，猎手口径下乙领先 —— 排序键确实换了',
    byName['甲'].power > byName['乙'].power && byName['乙'].hunter > byName['甲'].hunter);
  check('总榜按猎手指数排序', agg.overall.map((r) => r.name), ['乙', '甲']);
}

/* ==================== 6. ④ 分母一律从 items 重算 ==================== */
section('[6] ④ 分母重算：聚合层与画像层口径一致');
{
  const sb = makeSandbox();
  const Core = attach(sb);
  const t = nowSec();
  const A = '76561198000000041';
  seedRoster(sb, [{ steamid: A, personaname: '甲' }]);
  // 存储字段 activeTotal=10（含 archived），items 里只有 9 个有效成就 → 真实分母是 9
  const items = unlockedItems(9, 50, t - 1000).concat([['Z', '下架成就', 0, 0, 10, 2]]);
  seedRow(sb, A, 100, items, { total: 10, activeTotal: 10, archived: 1 });
  const agg = Core.achRankAggregate();
  const row = agg.overall[0];
  check('分母用 items 重算值 9（不是存储字段 10）', row.rates[0].activeTotal, 9);
  check('完成率 100%（9/9，不是 9/10=90%）', row.rates[0].rate, 100);
  check('完美判定用重算分母 → 记 1 款', row.perfect, 1);
  check('completedGames 与 perfect 同义', row.completedGames, 1);
  // 画像层同口径：同一行不能出现「解锁 9/9」vs「83%」的分裂
  const taste = Core.pure.scoreAchTaste([sb.__store['ach:' + A + ':100']]);
  ok('画像层分母同样是 9（两端口径一致）', /解锁 9\/9/.test(taste.detail), taste.detail);
}

/* ==================== 7. ⑤ 单位防御：毫秒行不撑爆近 7 天榜 ==================== */
section('[7] ⑤ 单位契约：消费端量级防御');
{
  const sb = makeSandbox();
  const Core = attach(sb);
  const t = nowSec();
  const A = '76561198000000051';
  seedRoster(sb, [{ steamid: A, personaname: '甲' }]);
  // 模拟 hub 导入的毫秒行：1 个在 7 天内、1 个 8 天前
  seedRow(sb, A, 100, [
    ['A', 'a', 1, (t - 3600) * 1000, 50, 0],
    ['B', 'b', 1, (t - 8 * 86400) * 1000, 50, 0],
  ]);
  const agg = Core.achRankAggregate();
  check('毫秒行被归一 → 近 7 天只算 1 个（不静默膨胀成 2）', agg.overall[0].unlocked7d, 1);
  check('解锁总数不受影响', agg.overall[0].unlocked, 2);
}

/* ==================== 8. ② 通关日期字段 ==================== */
section('[8] ② completedGames / lastCompletedAt / recentPerfect');
{
  const sb = makeSandbox();
  const Core = attach(sb);
  const t = nowSec();
  const A = '76561198000000061';
  seedRoster(sb, [{ steamid: A, personaname: '甲' }]);
  seedRow(sb, A, 100, unlockedItems(6, 50, t - 5 * 86400));   // 5 天前通关
  seedRow(sb, A, 101, unlockedItems(6, 50, t - 40 * 86400));  // 40 天前通关
  seedRow(sb, MY_ID, 200, unlockedItems(6, 50, t - 3 * 86400)); // 本人 3 天前通关
  const agg = Core.achRankAggregate();
  const row = agg.overall.find((r) => r.name === '甲');
  check('完美款数 2', row.completedGames, 2);
  check('最近一次通关 = 5 天前', row.lastCompletedAt, t - 5 * 86400);
  check('近 30 天只含 5 天前那款', row.recentPerfect.length, 1);
  check('近 30 天卡指向 5 天前那款', row.recentPerfect[0].appid, 100);
  check('圈内最近通关时间（含本人）', agg.circle.lastCompletedAt, t - 3 * 86400);
  check('「最近通关」卡按游戏维度出 2 条（好友 + 本人各一款）', agg.recentPerfect.length, 2);
  check('「最近通关」卡按时间倒序（本人 3 天前在前）', agg.recentPerfect.map((x) => x.appid), [200, 100]);
  ok('最近通关卡不含本人以外的人维度混淆字段', typeof agg.recentPerfect[0].steamid === 'string', JSON.stringify(agg.recentPerfect[0]));
  check('本人摘要带通关时间', agg.mine.lastCompletedAt, t - 3 * 86400);
  check('本人摘要带完美款数', agg.mine.completedGames, 1);
  check('本人摘要带最难那款', agg.mine.perfectHardest, 50);
}

/* ==================== 9. ⑥ 无 key 采样轮转 ==================== */
section('[9] ⑥ 无 key 采样轮转：离线好友不再系统性缺席');
{
  const sb = makeSandbox();
  const Core = attach(sb);   // 无 key → cap 15
  const t = nowSec();
  const online = '76561198000000071';
  const offline = [];
  for (let i = 0; i < 20; i++) offline.push({ steamid: '7656119800000010' + i, personaname: '离' + i, personastate: 0, lastlogoff: 0 });
  seedRoster(sb, [{ steamid: online, personaname: '在线', personastate: 1, lastlogoff: t }].concat(offline));
  const rounds = [];
  for (let r = 0; r < 3; r++) {
    const targets = Core.achTargets();
    const ids = targets.map((x) => x.steamid);
    ok('第 ' + (r + 1) + ' 轮含在线好友', ids.indexOf(online) >= 0, JSON.stringify(ids));
    ok('第 ' + (r + 1) + ' 轮含本人', ids.indexOf(MY_ID) >= 0, JSON.stringify(ids));
    check('第 ' + (r + 1) + ' 轮名额 = cap 15 + 本人 1', ids.length, 16);
    rounds.push(ids.filter((id) => id !== MY_ID && id !== online));
  }
  ok('第 1/2 轮离线名单不同（轮转生效）', JSON.stringify(rounds[0]) !== JSON.stringify(rounds[1]),
    JSON.stringify([rounds[0], rounds[1]]));
  ok('第 2/3 轮离线名单不同（游标持续推进）', JSON.stringify(rounds[1]) !== JSON.stringify(rounds[2]),
    JSON.stringify([rounds[1], rounds[2]]));
  const union = {};
  rounds.forEach((list) => list.forEach((id) => { union[id] = 1; }));
  check('三轮覆盖全部 20 位离线好友', Object.keys(union).length, 20);
  ok('游标落盘（achrot.lastSid 存在）', !!sb.__store['achrot'] && !!sb.__store['achrot'].lastSid, JSON.stringify(sb.__store['achrot']));
  const cursorSid = sb.__store['achrot'].lastSid;
  ok('游标指向本轮最后一个目标', rounds[2].indexOf(cursorSid) >= 0, cursorSid);
}

/* ==================== 10. 版本一致性与 UI 口径落点 ==================== */
section('[10] 库版本一致 + UI/宿主落点');
{
  // 库内部 VERSION 与文件头 @version 必须一致 ——
  // 此前 center 内部是 3.6.0、头是 3.7.0，而 `version` 字段对外暴露 → 用户看到的是错的版本号。
  const coreSrc = fs.readFileSync(CORE_PATH, 'utf8');
  const coreHeader = (coreSrc.match(/@version\s+([\d.]+)/) || [])[1];
  const coreSb = makeSandbox();
  check('core 内部 version == 头 @version', coreSb.SteamSocialCore.version, coreHeader);
  check('core 头版本号', coreHeader, '2.10.0');

  const centerPath = path.join(__dirname, '..', 'libs', 'steam-social-center.lib.js');
  const centerSrc = fs.readFileSync(centerPath, 'utf8');
  const centerHeader = (centerSrc.match(/@version\s+([\d.]+)/) || [])[1];
  const csb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Promise, Date, Math, JSON, Number, String, Object, Array, Boolean, Error,
    isFinite, isNaN, parseInt, parseFloat, URL, URLSearchParams, RegExp,
    document: {
      createElement: () => ({ style: {}, appendChild() {}, addEventListener() {}, removeEventListener() {} }),
      head: { appendChild() {} }, body: { style: {} },
      addEventListener() {}, removeEventListener() {},
    },
  };
  csb.window = csb; csb.globalThis = csb;
  vm.createContext(csb);
  vm.runInContext(centerSrc, csb, { filename: centerPath });
  check('center 内部 version == 头 @version', csb.SteamSocialCenter.version, centerHeader);
  check('center 头版本号', centerHeader, '3.13.1');

  // UI 落点：③ 副标题 / ① 副标题 / ② 新卡 —— 少一处就是半成品
  ok('center 有「最近通关」卡（class ssc-ach-recent-perfect）', centerSrc.indexOf('ssc-ach-recent-perfect') >= 0);
  ok('「最近通关」注明是游戏维度', centerSrc.indexOf('按游戏（不是按人）') >= 0);
  ok('总榜副标题写明按猎手指数排', centerSrc.indexOf('按猎手指数排序（与采样款数无关）') >= 0);
  ok('完美榜副标题写明按最难那款排', centerSrc.indexOf('按最难那款排') >= 0);
  ok('完美榜行输出「最难 X%」', centerSrc.indexOf('最难 ') >= 0);
  ok('单位契约写进 core 文件头', coreSrc.indexOf('一律秒') >= 0);
  ok('core 提供 achCompletedAt / achHardestPct / achUnlockAtSec 三个纯函数',
    ['achCompletedAt', 'achHardestPct', 'achUnlockAtSec'].every((k) => coreSrc.indexOf(k) >= 0));

  // 宿主接线：@require 指向的版本必须与库头一致，否则线上跑的还是旧库
  const hostPath = path.join(__dirname, '..', 'steam-activity-modern.user.js');
  const hostSrc = fs.readFileSync(hostPath, 'utf8');
  ok('宿主 @require 指向本仓库 core 库', /@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-core\.lib\.js/.test(hostSrc), '');
  ok('宿主 @require 指向本仓库 center 库', /@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-center\.lib\.js/.test(hostSrc), '');
  ok('宿主 SOCIAL_LIB_CORE 与库头一致', /SOCIAL_LIB_CORE\s*=\s*'2\.10\.0'/.test(hostSrc));
  ok('宿主 SOCIAL_LIB_CENTER 与库头一致', /SOCIAL_LIB_CENTER\s*=\s*'3\.13\.1'/.test(hostSrc));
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
