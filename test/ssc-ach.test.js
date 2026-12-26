/**
 * SteamSocialCore 2.3.0 —— 成就通路（C1~C4）回归测试
 *
 * 覆盖：SSR 成就页解析（internal_key→api_name 映射 / archived 剔分母 / unknown≠0 三态 /
 *      queryData 字符串与对象两种形态 / payload 两种位置）、稀有度分桶边界、
 *      无 key 好友名单页解析、fetchAchPage 缓存与串行限速、采样任务与排行 4 榜、
 *      画像「成就品味」维。
 *
 * 口径来源：docs/achievement-plugin-upgrades.md §1（2026-10-25 实测，勿凭印象改）。
 * 用法：node steam-activity/test/ssc-ach.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE_PATH = path.join(__dirname, '..', 'libs', 'steam-social-core.lib.js');
const MY_ID = '76561198000000001';
const F1 = '76561198000000002';
const F2 = '76561198000000003';
const F3 = '76561198000000004';
const G1 = '76561198000000005';
const G2 = '76561198000000006';
const G3 = '76561198000000007';
const APPID = 620;
const BASE64 = 76561197960265728n;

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

/* ==================== 沙箱（时间压缩：ACH_MIN_INTERVAL 的 1s 限速不能真睡）==================== */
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
  vm.runInContext(fs.readFileSync(CORE_PATH, 'utf8'), sandbox, { filename: CORE_PATH });
  return sandbox;
}

/* ==================== SSR 成就页 fixture ==================== */
function ssrHtml(appid, queries) {
  const payload = { renderContext: { queryData: JSON.stringify({ queries }) } };
  return '<html><body><script type="application/json" id="valve-ssr-data">' + JSON.stringify(payload) + '</script></body></html>';
}

function makeQueries(opts) {
  const o = opts || {};
  const defs = [
    { internal_key: 1, api_name: 'ACH.A', name: '甲成就', hidden: false, archived: false },
    { internal_key: 2, api_name: 'ACH.B', name: '乙成就', hidden: true, archived: false },
    { internal_key: 3, api_name: 'ACH.C', name: '丙成就', hidden: false, archived: true },
    { internal_key: 4, api_name: 'ACH.D', name: '丁成就', hidden: false, archived: false },
    { internal_key: 5, api_name: 'ACH.E', name: '', hidden: false, archived: false },
  ];
  const queries = [{ queryKey: ['achievements', APPID, 'schema'], queryData: { groups: [{ achievements: defs }] } }];
  if (!o.noUser) {
    const ua = Object.create(null);
    (o.unlocked || []).forEach((u) => { ua[String(u.k)] = { internal_key: u.k, unlocked: true, unlock_time: u.t }; });
    queries.push({ queryKey: ['achievements', APPID, 'user_achievements', 'x'], state: { data: { achievements: ua, groups: {} } } });
  }
  if (!o.noPct) {
    const p = Object.create(null);
    (o.pct || []).forEach((x) => { p[String(x.k)] = x.v; });
    queries.push({ queryKey: ['achievements', APPID, 'globalpercentages'], queryData: { percentages: p } });
  }
  return queries;
}

/* ==================== 好友名单页 fixture ==================== */
function friendsHtml(steamIds) {
  const row = (sid, name, avatar) =>
    '<div class="friendListRow friendRow3" data-miniprofile="' + String(BigInt(sid) - BASE64) + '"><a href="https://steamcommunity.com/id/' + name + '">' +
    '<img src="' + avatar + '" alt=""><div class="friendBlockContent"><div class="friendListRowLabel">' + name + '</div></div></a></div>';
  return '<html><body>' +
    '<div class="header">在游戏中 (1)</div>' + row(steamIds[0], '玩家甲', 'https://avatars.cdn/a.jpg') +
    '<div class="header">在线 (1)</div>' + row(steamIds[1], '玩家乙', 'https://avatars.cdn/b.jpg') +
    '<div class="header">离线 (2)</div>' + row(steamIds[2], '玩家丙', 'https://avatars.cdn/c.jpg') + row(steamIds[0], '重复甲', 'https://avatars.cdn/a.jpg') +
    '</body></html>';
}

async function main() {
const sb = makeSandbox();
const Core = sb.SteamSocialCore;
const P = Core.pure;

/* ==================== 1. SSR 解析 ==================== */
section('[1] parseAchPage：SSR 三查询解析');
{
  const nowT = Math.floor(Date.now() / 1000) - 3600;
  const html = ssrHtml(APPID, makeQueries({
    unlocked: [{ k: 1, t: nowT }, { k: 2, t: 0 }],
    pct: [{ k: 1, v: 74.0 }, { k: 2, v: 0.8 }, { k: 3, v: 64.7 }, { k: 99, v: 50 }],
  }));
  const r = P.parseAchPage(html, APPID);
  check('ok', r.ok, true);
  check('privacy public', r.privacy, 'public');
  check('total 含 archived', r.total, 5);
  check('activeTotal 剔 archived', r.activeTotal, 4);
  check('archived 计数', r.archived, 1);
  check('unlocked', r.unlocked, 2);
  check('A 项 [apiName,name,unlocked,unlockAt,pct,flags]', r.items[0], ['ACH.A', '甲成就', 1, nowT, 74, 0]);
  check('B 项 hidden flag=1', r.items[1][5], 1);
  check('B 项 pct=0.8', r.items[1][4], 0.8);
  check('C 项 archived flag=2', r.items[2][5], 2);
  check('D 项未解锁 pct=-1（缺百分比 ≠ 0）', r.items[3], ['ACH.D', '丁成就', 0, 0, -1, 0]);
  check('E 项 name 缺失回退 api_name', r.items[4][1], 'ACH.E');
  ok('pct 映射不上的键被丢弃（99 不进任何项）', r.items.every((it) => it[4] !== 50));
  check('bad-appid', P.parseAchPage(html, 0).reason, 'bad-appid');
  check('no-ssr', P.parseAchPage('<html></html>', APPID).reason, 'no-ssr');
  check('no-query', P.parseAchPage(ssrHtml(APPID, []), APPID).reason, 'no-query');
  const noSchema = ssrHtml(APPID, [{ queryKey: ['achievements', APPID, 'globalpercentages'], queryData: { percentages: {} } }]);
  check('no-schema', P.parseAchPage(noSchema, APPID).reason, 'no-schema');
}
{
  const r = P.parseAchPage(ssrHtml(APPID, makeQueries({ noUser: true })), APPID);
  check('user_achievements 缺失 → unknown（私密）', r.privacy, 'unknown');
  check('unknown 时 unlocked 为 0', r.unlocked, 0);
  const r2 = P.parseAchPage(ssrHtml(APPID, makeQueries({ noPct: true })), APPID);
  check('空 achievements 对象 → public 且 0 解锁', [r2.privacy, r2.unlocked], ['public', 0]);
  check('无 pct 时全部 -1', r2.items.every((it) => it[4] === -1), true);
}
{
  const queries = makeQueries({ unlocked: [{ k: 1, t: 111 }] });
  queries[0] = { queryKey: ['achievements', APPID, 'schema'], queryData: undefined, state: { data: { groups: [{ achievements: [
    { internal_key: 1, api_name: 'ACH.A', name: '甲', hidden: false, archived: false },
    { internal_key: 1, api_name: 'ACH.A', name: '甲重复', hidden: false, archived: false },
  ] }] } } };
  const r = P.parseAchPage(ssrHtml(APPID, queries), APPID);
  check('payload 在 state.data 也可解析', r.ok, true);
  check('同 apiname 去重', r.total, 1);
  const noApiName = { queryKey: ['achievements', APPID, 'schema'], queryData: { groups: [{ achievements: [{ internal_key: 7, name: '无名' }] }] } };
  check('缺 api_name 的条目直接丢', P.parseAchPage(ssrHtml(APPID, [noApiName]), APPID).reason, 'no-defs');
}

/* ==================== 2. 稀有度分桶 ==================== */
section('[2] achTierOf：五档边界');
const tier = (v) => { const t = P.achTierOf(v); return t ? t.key : null; };
check('0 → mythic', tier(0), 'mythic');
check('0.99 → mythic', tier(0.99), 'mythic');
check('1 → legend（上界归下档）', tier(1), 'legend');
check('4.9 → legend', tier(4.9), 'legend');
check('5 → rare', tier(5), 'rare');
check('19.9 → rare', tier(19.9), 'rare');
check('20 → uncommon', tier(20), 'uncommon');
check('49 → uncommon', tier(49), 'uncommon');
check('50 → common', tier(50), 'common');
check('100 → common', tier(100), 'common');
check('-1 → null（unknown ≠ common）', tier(-1), null);
check('NaN → null', tier(NaN), null);

/* ==================== 3. 无 key 好友名单页 ==================== */
section('[3] parseRosterHtml：/friends/ 页分区状态');
{
  const roster = P.parseRosterHtml(friendsHtml([G1, G2, G3]), MY_ID);
  ok('名单非空', !!roster);
  check('人数（重复去重后）', roster.friends.length, 3);
  const byName = {};
  roster.friends.forEach((f) => { byName[f.personaname] = f; });
  check('miniprofile→steamid 换算', byName['玩家甲'].steamid, G1);
  check('在游戏中 → 2', byName['玩家甲'].personastate, 2);
  check('在线 → 1', byName['玩家乙'].personastate, 1);
  check('离线 → 0', byName['玩家丙'].personastate, 0);
  check('头像', byName['玩家甲'].avatar, 'https://avatars.cdn/a.jpg');
  check('来源标记', roster.source, 'friends-page');
  check('空页面 → null', P.parseRosterHtml('<html></html>', MY_ID), null);
  check('miniIdToSteamId 拒绝非数字', P.miniIdToSteamId('abc'), '');
}

/* ==================== 4. fetchAchPage：缓存 / 串行 / 403 ==================== */
section('[4] fetchAchPage：12h 缓存 + 串行限速');
{
  const host = { apiVersion: 1, getApiKey: () => '', getMySteamId: () => MY_ID, showToast: () => {} };
  Core.attach(host);
  let calls = 0;
  let overlapping = 0;
  let active = 0;
  sb.fetch = async (url) => {
    active++;
    if (active > 1) overlapping++;
    await new Promise((r) => setTimeout(r, 1));
    active--;
    calls++;
    if (String(url).indexOf('/achievements/404') >= 0) return { ok: false, status: 403, text: async () => '' };
    return { ok: true, status: 200, text: async () => ssrHtml(APPID, makeQueries({ unlocked: [{ k: 1, t: 111 }], pct: [{ k: 1, v: 74 }] })) };
  };
  const row1 = await Core.fetchAchPage(G1, APPID);
  check('解析成功', row1 && row1.unlocked, 1);
  await Core.fetchAchPage(G1, APPID);
  check('缓存命中（不再请求）', calls, 1);
  await Core.fetchAchPage(G2, APPID);
  check('换人重新请求', calls, 2);
  await Promise.all([Core.fetchAchPage(G1, 440), Core.fetchAchPage(G2, 730)]);
  ok('并发调用仍串行无重叠', overlapping === 0, 'overlapping=' + overlapping);
  check('限速下 4 个请求全部完成', calls, 4);
  const blocked = await Core.fetchAchPage(G3, 404);
  check('403 → unknown + blocked（不当 0 解锁）', [blocked.privacy, blocked.blocked], ['unknown', true]);
  check('peekAch 命中缓存', !!Core.peekAch(G1, APPID), true);
  check('解析失败不写缓存（440 fixture 未命中 schema → 只剩 1 行）', Core.achRowsOf(G1).length, 1);
}

/* ==================== 5. 采样任务 + 排行聚合 ==================== */
section('[5] startAchIndexJob + achRankAggregate');
{
  const nowSec = Math.floor(Date.now() / 1000);
  const recentByFriend = {
    [F1]: [{ appid: APPID, name: 'Portal 2' }],
    [F2]: [{ appid: 440, name: 'TF2' }],
  };
  const host = {
    apiVersion: 1, getApiKey: () => '', getMySteamId: () => MY_ID, showToast: () => {},
    fetchRecentScrape: async (sid) => recentByFriend[sid] || [],
  };
  Core.attach(host);
  const pageHtml = friendsHtml([F1, F2, F3]);
  sb.fetch = async (url) => {
    if (String(url).indexOf('/friends/') === 0) return { ok: true, status: 200, text: async () => pageHtml };
    const sid = (String(url).match(/profiles\/(\d{17})/) || [])[1];
    if (sid === F1) {
      return { ok: true, status: 200, text: async () => ssrHtml(APPID, makeQueries({
        unlocked: [{ k: 1, t: nowSec - 7200 }, { k: 2, t: nowSec - 8 * 86400 }],
        pct: [{ k: 1, v: 0.4 }, { k: 2, v: 0.8 }, { k: 3, v: 60 }, { k: 4, v: 70 }, { k: 5, v: 80 }],
      })) };
    }
    const defs = [1, 2, 3, 4, 5].map((k) => ({ internal_key: k, api_name: 'ACH' + k, name: '成' + k, hidden: false, archived: false }));
    const ua = Object.create(null); const pct = Object.create(null);
    defs.forEach((d) => { ua[String(d.internal_key)] = { internal_key: d.internal_key, unlocked: true, unlock_time: nowSec - 3600 }; pct[String(d.internal_key)] = 30; });
    const queries = [
      { queryKey: ['achievements', 440, 'schema'], queryData: { groups: [{ achievements: defs }] } },
      { queryKey: ['achievements', 440, 'user_achievements'], state: { data: { achievements: ua } } },
      { queryKey: ['achievements', 440, 'globalpercentages'], queryData: { percentages: pct } },
    ];
    return { ok: true, status: 200, text: async () => ssrHtml(440, queries) };
  };
  await Core.refreshRoster();
  const roster = Core.loadRoster();
  check('无 key 名单来源', roster.source, 'friends-page');
  const state = Core.startAchIndexJob({});
  check('采样 3 好友 + 本人 = 4（本人不占好友名额）', state.total, 4);
  for (let i = 0; i < 300 && Core.achJobState().running; i++) await new Promise((r) => setTimeout(r, 5));
  check('任务已结束', Core.achJobState().running, false);
  const stats = Core.achIndexStats();
  check('achmeta 覆盖 3 人', stats.indexed, 3);
  const done = Core.achRankAggregate();
  check('已索引好友数（丙无最近在玩 → 2）', done.indexed, 2);
  check('近7天榜第一是玩家乙（5 个都在窗口内）', done.recent7d[0].name, '玩家乙');
  check('玩家乙近7天 5 个', done.recent7d[0].unlocked7d, 5);
  check('玩家甲近7天只算窗口内（1 个，另一个 8 天前）', done.recent7d[1].unlocked7d, 1);
  check('玩家甲稀有 2 个（0.4% 与 0.8%）', done.rareTop[0].rare, 2);
  check('稀有榜第一是玩家甲', done.rareTop[0].name, '玩家甲');
  check('完美榜第一是玩家乙', done.perfectTop[0].name, '玩家乙');
  check('乙完美 1 款', done.perfectTop[0].perfect, 1);
  check('甲 activeTotal 4 < 门槛 5 不进完成率榜', done.rateTop.length, 1);
  check('完成率榜带游戏名', done.rateTop[0].game, 'TF2');
  check('乙完成率 100%', done.rateTop[0].rate, 100);
  check('覆盖率口径写进 basis', /已索引 2 \/ 3/.test(done.basis), true);
  check('unknownGames 0', done.unknownGames, 0);
  check('好友总数不含本人', done.friendTotal, 3);
}

/* ==================== 6. 成就品味维（C4）==================== */
section('[6] scoreAchTaste：四性格判定');
{
  check('无数据', P.scoreAchTaste([]).personaTag, '无数据');
  check('无数据 score null', P.scoreAchTaste(null).score, null);
  const priv = P.scoreAchTaste([{ appid: 1, privacy: 'unknown', items: [] }]);
  check('全私密 → 成就私密（不当 0）', priv.personaTag, '成就私密');
  check('全私密 score null', priv.score, null);

  const zero = P.scoreAchTaste([{ appid: 1, privacy: 'public', activeTotal: 10, items: [
    ['A', 'a', 0, 0, 50, 0], ['B', 'b', 0, 0, 60, 0],
  ] }]);
  check('0 解锁 → 弃坑王', zero.personaTag, '弃坑王');
  check('弃坑王 score 0', zero.score, 0);

  const perfect = P.scoreAchTaste([1, 2].map((n) => ({ appid: n, privacy: 'public', activeTotal: 6, items:
    Array.from({ length: 6 }, (_, i) => ['A' + i, 'a', 1, 100, 40, 0]) })));
  check('全解锁 ≥ 门槛 → 完美主义者', perfect.personaTag, '完美主义者');
  ok('完美主义者分数为正', perfect.score > 0, String(perfect.score));

  const hunter = P.scoreAchTaste([{ appid: 1, privacy: 'public', activeTotal: 20, items:
    Array.from({ length: 20 }, (_, i) => ['A' + i, 'a', i < 10 ? 1 : 0, 100, i < 10 ? 0.5 : 30, 0]) }]);
  check('稀有为主 → 猎手', hunter.personaTag, '猎手');

  const tourist = P.scoreAchTaste([{ appid: 1, privacy: 'public', activeTotal: 20, items:
    Array.from({ length: 20 }, (_, i) => ['A' + i, 'a', i < 15 ? 1 : 0, 100, 80, 0]) }]);
  check('大众路线 → 观光客', tourist.personaTag, '观光客');

  const unknownPct = P.scoreAchTaste([{ appid: 1, privacy: 'public', activeTotal: 2, items: [
    ['A', 'a', 1, 100, -1, 0], ['B', 'b', 1, 100, -1, 0],
  ] }]);
  ok('pct 全未知不参与均值（hard 取 50 中性）', Number.isFinite(unknownPct.score), String(unknownPct.score));

  const archivedRow = P.scoreAchTaste([{ appid: 1, privacy: 'public', activeTotal: 2, items: [
    ['A', 'a', 1, 100, 90, 0], ['B', 'b', 0, 0, 90, 2],
  ] }]);
  ok('archived 不进分母（100% 完成不被卡死）', /解锁 1\/1/.test(archivedRow.detail), archivedRow.detail);

  const hidden = P.scoreAchTaste([{ appid: 1, privacy: 'public', activeTotal: 4, items: [
    ['A', 'a', 1, 100, 2, 1], ['B', 'b', 0, 0, 2, 1], ['C', 'c', 1, 100, 90, 0], ['D', 'd', 1, 100, 90, 0],
  ] }]);
  ok('隐藏解锁率进 detail', /隐藏 1\/2/.test(hidden.detail), hidden.detail);
}

/* ==================== 7. 画像集成：六维 + 成就维不参与称号 ==================== */
section('[7] profileAggregate：成就维集成');
{
  const host = { apiVersion: 1, getApiKey: () => 'K', getMySteamId: () => MY_ID, showToast: () => {} };
  Core.attach(host);
  Core.putGames(F1, [
    { appid: 620, name: 'Portal 2', playtime_forever: 600, rtime_last_played: Math.floor(Date.now() / 1000) },
  ], 1);
  const agg = Core.profileAggregate(F1);
  ok('聚合可用', agg.ok === true, agg.reason);
  check('成就采样数进画像', agg.ach.sampled, 1);
  check('六维含成就品味', agg.persona.dimensions.length, 6);
  const achDim = agg.persona.dimensions.find((d) => d.key === 'ach');
  ok('有采样时成就维有分', achDim.score != null, String(achDim.score));
  check('成就维 kind', achDim.kind, 'ach');
  ok('成就维不参与称号竞争', /规模 \/ 钱包 \/ 成就维度不参与称号竞争/.test(agg.persona.scoreBasis), agg.persona.scoreBasis);
  ok('成就性格标签可渲染', typeof agg.persona.achTag === 'string' && agg.persona.achTag.length > 0, agg.persona.achTag);
  const aggNoAch = Core.profileAggregate('76561198000000099');
  check('无库 → 不可画像', aggNoAch.ok, false);
}

/* ==================== 8. 有 key 全量层（2.4.0）==================== */
section('[8] fetchAchFull / ensureAchRow：WebAPI 三源合并');
{
  const nowSec = Math.floor(Date.now() / 1000);
  const K1 = '76561198000000011';
  const K2 = '76561198000000012';
  const K3 = '76561198000000013';
  const calls = { schema: 0, pct: 0, player: 0 };
  const host = {
    apiVersion: 1, getApiKey: () => 'K', getMySteamId: () => MY_ID, showToast: () => {},
    gmFetchJson: async (url) => {
      const u = String(url);
      if (u.includes('GetSchemaForGame')) {
        calls.schema++;
        return { game: { availableGameStats: { achievements: [
          { name: 'ACH.A', defaultvalue: 0, displayName: '甲', hidden: 0 },
          { name: 'ACH.B', defaultvalue: 1, displayName: '乙', hidden: 1 },
          { name: 'ACH.C', defaultvalue: 0, displayName: '丙' },
        ] } } };
      }
      if (u.includes('GetPlayerAchievements')) {
        calls.player++;
        if (u.includes(K3)) return { playerstats: { success: false } };
        return { playerstats: { success: true, gameName: 'Portal 2', achievements: [
          { apiname: 'ACH.A', achieved: 1, unlocktime: nowSec - 60, name: '甲解锁名' },
          { apiname: 'ACH.B', achieved: 0, unlocktime: 0, name: '乙' },
          { apiname: 'ACH.C', achieved: 1, unlocktime: nowSec - 9e8, name: '丙' },
        ] } };
      }
      if (u.includes('GetGlobalAchievementPercentagesForApp')) {
        calls.pct++;
        return { achievementpercentages: { achievements: [
          { name: 'ACH.A', percent: '0.4' }, { name: 'ACH.B', percent: '74.0' },
        ] } };
      }
      return {};
    },
  };
  Core.attach(host);
  const row = await Core.ensureAchRow(K1, 620);
  ok('全量行返回', !!row);
  check('source=webapi', row.source, 'webapi');
  check('total=schema 条数', row.total, 3);
  check('activeTotal=total（WebAPI schema 天然无 archived）', row.activeTotal, 3);
  check('unlocked=2', row.unlocked, 2);
  check('A 项：解锁本地化名优先 + pct 0.4 + 未隐藏', row.items[0], ['ACH.A', '甲解锁名', 1, nowSec - 60, 0.4, 0]);
  check('B 项：defaultvalue=1 → hidden flag=1', row.items[1][5], 1);
  check('B 项未解锁', row.items[1][2], 0);
  check('C 项：pct 字典缺失 → -1（unknown ≠ 0）', row.items[2][4], -1);
  const before = { schema: calls.schema, pct: calls.pct, player: calls.player };
  await Core.ensureAchRow(K1, 620);
  check('行缓存命中，零请求', calls.player, before.player);
  await Core.ensureAchRow(K2, 620);
  check('schema 按游戏共享（不再请求）', calls.schema, before.schema);
  check('pct 按游戏共享（不再请求）', calls.pct, before.pct);
  check('换人只多一次 player', calls.player, before.player + 1);
  const priv = await Core.ensureAchRow(K3, 620);
  check('success=false → unknown（不当 0 解锁）', [priv.privacy, priv.unlocked], ['unknown', 0]);
  check('unknown 行也带 source', priv.source, 'webapi');
  // 聚合层零分支：webapi 行与 SSR 行同形状，直接进画像采样口径
  check('achRowsOf 收到 webapi 行', Core.achRowsOf(K1).length, 1);
  const taste = Core.pure.scoreAchTaste(Core.achRowsOf(K1));
  ok('成就品味维吃 webapi 行出分', Number.isFinite(taste.score), JSON.stringify(taste));
}

/* ==================== 9. achAppsFor：全量选游戏口径 ==================== */
section('[9] achAppsFor：最近在玩 Top2 + 时长最高 Top3（去重）');
{
  const K1 = '76561198000000011';
  const g = (appid, name, pf, p2) => ({ appid, name, playtime_forever: pf, playtime_2weeks: p2 || 0 });
  Core.putRecent(K1, [g(620, 'Portal 2', 60, 300), g(440, 'TF2', 5000, 200), g(570, 'Dota2', 100, 100)]);
  Core.putGames(K1, [g(570, 'Dota2', 100000), g(440, 'TF2', 50000), g(730, 'CS2', 40000), g(100, 'Idle Game', 500)]);
  const apps = await Core.achAppsFor(K1);
  check('recent Top2 + playtime Top3 去重', apps.map((a) => a.appid), [620, 440, 570, 730]);
  check('带游戏名', apps[0].name, 'Portal 2');
}

/* ==================== 10. 排行聚合的 mode 口径 ==================== */
section('[10] achRankAggregate：mode 与 basis 按 key 区分');
{
  const withKey = Core.achRankAggregate();
  check('有 key → webapi-full', withKey.mode, 'webapi-full');
  ok('basis 写明全量模式', /全量模式/.test(withKey.basis), withKey.basis);
  ok('basis 写明本人在场', /本人/.test(withKey.basis), withKey.basis);
  Core.attach({ apiVersion: 1, getApiKey: () => '', getMySteamId: () => MY_ID, showToast: () => {} });
  const noKey = Core.achRankAggregate();
  check('无 key → ssr-sample', noKey.mode, 'ssr-sample');
  ok('basis 写明采样口径', /采样口径/.test(noKey.basis), noKey.basis);
}

/* ==================== 11. 好友圈总榜：战力 / 猎手指数 / 我的排名 ==================== */
section('[11] achRankAggregate.overall：本人入榜 + 战力排序');
{
  // 给本人种一条 SSR 行：解锁 A(0.4%→神话50) + B(74%→常见1) → 战力 51，稀有 1，猎手 sqrt(51/100)=71
  const nowSec = Math.floor(Date.now() / 1000);
  sb.fetch = async () => ({
    ok: true, status: 200,
    text: async () => ssrHtml(APPID, makeQueries({
      unlocked: [{ k: 1, t: nowSec - 3600 }, { k: 2, t: nowSec - 3600 }],
      pct: [{ k: 1, v: 0.4 }, { k: 2, v: 74 }],
    })),
  });
  const mine = await Core.fetchAchPage(MY_ID, APPID);
  check('本人行落库', mine && mine.unlocked, 2);
  const agg = Core.achRankAggregate();
  // F1（[5] 缓存行）：A 0.4→50 + B 0.8→50 = 100；本人 51；F2：5×少见3 = 15
  check('总榜按战力降序', agg.overall.map((r) => r.power), [100, 51, 15]);
  check('总榜含本人', agg.overall.some((r) => r.self), true);
  check('我的排名 = 2', agg.myRank, 2);
  check('总榜人数 = 3', agg.overallTotal, 3);
  const me = agg.overall.find((r) => r.self);
  check('我的名字', me.name, '我');
  check('我的解锁数', me.unlocked, 2);
  check('我的稀有数', me.rare, 1);
  check('我的猎手指数 = round(sqrt(51/100)×100)', me.hunter, 71);
  check('覆盖率分母只算好友', agg.friendTotal, 3);
  check('indexed 不含本人', agg.indexed, 2);
  check('分榜也含本人（近7天榜里有我）', agg.recent7d.some((r) => r.self), true);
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
