/**
 * SteamSocialCore 2.0.0 —— 玩家画像引擎回归测试
 *
 * 覆盖：价格层（GetItems 批量）、评测层（appreviews）、画像聚合
 *      （阶梯分桶 / 未开封率 / 五维人格 / 称号与稀有度 / 清灰倒计时三级降级 /
 *        被冷落的神作 / cph / 吃灰榜 / 热力格）。
 *
 * 口径来源：docs/private-database-design.md §4.10（库端 data-hub/src/profile.js）。
 * 浏览器端差异：消费指数用「库存挂牌原价」做 proxy；好评率按需拉 appreviews。
 *
 * 用法：node steam-activity/test/ssc-profile.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CORE_PATH = path.join(__dirname, '..', 'libs', 'steam-social-core.lib.js');
const MY_ID = '76561198000000001';
const FRIEND_ID = '76561198000000002';

/* ==================== 断言小工具 ==================== */
let passed = 0;
const failures = [];

function section(title) {
  console.log('\n=== ' + title + ' ===');
}

function check(label, actual, expected) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passed++;
    console.log('  ok    ' + label);
  } else {
    failures.push(label + ' — 期望 ' + e + '，实际 ' + a);
    console.log('  FAIL  ' + label + ' — 期望 ' + e + '，实际 ' + a);
  }
}

function ok(label, condition, extra) {
  if (condition) {
    passed++;
    console.log('  ok    ' + label);
  } else {
    failures.push(label + (extra ? ' — ' + extra : ''));
    console.log('  FAIL  ' + label + (extra ? ' — ' + extra : ''));
  }
}

function near(label, actual, expected, tolerance) {
  const diff = Math.abs(Number(actual) - Number(expected));
  const tol = tolerance == null ? 0.06 : tolerance;
  ok(label, diff <= tol, '期望 ≈' + expected + '，实际 ' + actual);
}

/* ==================== 沙箱 ==================== */
function makeSandbox() {
  const sandbox = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Promise, Date, Math, JSON, Number, String, Object, Array, Boolean, Error,
    isFinite, isNaN, parseInt, parseFloat, URL, URLSearchParams,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(CORE_PATH, 'utf8'), sandbox, { filename: CORE_PATH });
  return sandbox;
}

/** 模拟 Steam Web API 宿主 */
function makeHost(handlers) {
  const calls = { getItems: 0, appreviews: 0, recent: 0, friendList: 0, summaries: 0 };
  const host = {
    apiVersion: 1,
    getApiKey: () => 'TESTKEY',
    getMySteamId: () => MY_ID,
    showToast: () => {},
    async gmFetchJson(url) {
      if (url.indexOf('IStoreBrowseService/GetItems') >= 0) {
        calls.getItems++;
        return handlers.getItems(url);
      }
      if (url.indexOf('/appreviews/') >= 0) {
        calls.appreviews++;
        return handlers.appreviews(url);
      }
      if (url.indexOf('GetRecentlyPlayedGames') >= 0) {
        calls.recent++;
        return handlers.recent(url);
      }
      if (url.indexOf('GetFriendList') >= 0) {
        calls.friendList++;
        return handlers.friendList(url);
      }
      if (url.indexOf('GetPlayerSummaries') >= 0) {
        calls.summaries++;
        return handlers.summaries(url);
      }
      return {};
    },
  };
  host.calls = calls;
  return host;
}

/** GetItems 响应：按请求的 appid 从 price 表里造条目 */
function makeGetItems(priceTable) {
  return (url) => {
    const raw = url.split('input_json=')[1];
    const input = JSON.parse(decodeURIComponent(raw));
    const storeItems = [];
    input.ids.forEach((entry) => {
      const row = priceTable[entry.appid];
      if (!row) return;
      const final = row.final == null ? 0 : row.final;
      const original = row.original == null ? final : row.original;
      storeItems.push({
        appid: entry.appid,
        name: row.name || ('游戏 ' + entry.appid),
        type: row.type == null ? 0 : row.type,
        is_free: !!row.free,
        success: 1,
        best_purchase_option: {
          final_price_in_cents: Math.round(final * 100),
          original_price_in_cents: Math.round(original * 100),
          discount_pct: row.discount || 0,
        },
      });
    });
    return { response: { store_items: storeItems } };
  };
}

/** appreviews 响应：按 appid 从 review 表里造摘要 */
function makeAppreviews(reviewTable) {
  return (url) => {
    const match = /appreviews\/(\d+)/.exec(url);
    const appid = match ? match[1] : '';
    const row = reviewTable[appid];
    if (!row) return { success: true, query_summary: {} };
    const positive = row.total;
    const negative = row.negative == null ? 0 : row.negative;
    const totalReviews = row.reviews == null ? positive + negative : row.reviews;
    return {
      success: true,
      query_summary: {
        total_positive: positive,
        total_negative: negative,
        total_reviews: totalReviews,
        review_score: 9,
        review_score_desc: 'Overwhelmingly Positive',
      },
    };
  };
}

function makeRecent() {
  return () => ({ response: { games: [] } });
}

/** GetFriendList 响应：好友 + 拥有数测试用的 4 位 */
const OWNER_IDS = [
  '76561198000000011', '76561198000000012', '76561198000000013', '76561198000000014',
];
const OWNER_NAMES = {
  '76561198000000011': '好友甲',
  '76561198000000012': '好友乙',
  '76561198000000013': '好友丙',
  '76561198000000014': '好友丁',
};

function makeFriendList() {
  return () => ({
    friendslist: {
      friends: [FRIEND_ID].concat(OWNER_IDS).map((id) => ({ steamid: id, friend_since: 1600000000 })),
    },
  });
}

/** GetPlayerSummaries 响应 */
function makeSummaries() {
  return () => ({
    response: {
      players: [FRIEND_ID].concat(OWNER_IDS).map((id) => ({
        steamid: id,
        personaname: OWNER_NAMES[id] || '好友甲',
        avatarfull: '',
        profileurl: 'https://steamcommunity.com/profiles/' + id + '/',
        loccountrycode: 'CN',
        personastate: 0,
        lastlogoff: 0,
        gameextrainfo: '',
      })),
    },
  });
}

/* ==================== 夹具 ==================== */
/**
 * 阶梯夹具：7 款游戏，每档各一款（分钟）。
 *   0 → 原封不动 / 30 → 拆了个封 / 60 → 试了下水 / 300 → 认真谈过
 *   1200 → 正经玩家 / 6000 → 过日子 / 30000 → 住进去了
 */
const LADDER_GAMES = [
  { appid: 101, name: '原封游戏', playtime_forever: 0 },
  { appid: 102, name: '拆封游戏', playtime_forever: 30 },
  { appid: 103, name: '试水游戏', playtime_forever: 60 },
  { appid: 104, name: '认真游戏', playtime_forever: 300 },
  { appid: 105, name: '正经游戏', playtime_forever: 1200 },
  { appid: 106, name: '过日子游戏', playtime_forever: 6000 },
  { appid: 107, name: '住进去游戏', playtime_forever: 30000 },
].map((game) => Object.assign({ playtime_2weeks: 0, img_icon_url: '', rtime_last_played: 0 }, game));

/** 20 款：10 款未开封 + 10 款玩过（用于深度指数 ≥ 10 款门槛） */
const BIG_GAMES = [
  ...Array.from({ length: 10 }, (unused, i) => ({ appid: 200 + i, name: '灰游戏' + i, playtime_forever: 0 })),
  { appid: 210, name: '玩1', playtime_forever: 30 },
  { appid: 211, name: '玩2', playtime_forever: 30 },
  { appid: 212, name: '玩3', playtime_forever: 100 },
  { appid: 213, name: '玩4', playtime_forever: 100 },
  { appid: 214, name: '玩5', playtime_forever: 500 },
  { appid: 215, name: '玩6', playtime_forever: 500 },
  { appid: 216, name: '玩7', playtime_forever: 2000 },
  { appid: 217, name: '玩8', playtime_forever: 2000 },
  { appid: 218, name: '玩9', playtime_forever: 10000 },
  { appid: 219, name: '玩10', playtime_forever: 40000 },
].map((game) => Object.assign({ playtime_2weeks: 0, img_icon_url: '', rtime_last_played: 0 }, game));

/* ==================== 主流程 ==================== */
async function main() {
  const priceTable = {
    101: { name: '原封游戏', final: 414, original: 414 },
    102: { name: '拆封游戏', final: 398, original: 398 },
    103: { name: '试水游戏', final: 365, original: 365 },
    104: { name: '认真游戏', final: 349, original: 349 },
    105: { name: '正经游戏', final: 318, original: 318 },
    106: { name: '过日子游戏', final: 298, original: 298 },
    107: { name: '住进去游戏', final: 298, original: 298 },
    900: { name: 'DLC条目', final: 58, original: 58, type: 1 },
  };
  const reviewTable = {
    101: { total: 1200, negative: 40, reviews: 5000 },
    102: { total: 300, negative: 200, reviews: 900 },
  };

  const sandbox = makeSandbox();
  const Core = sandbox.SteamSocialCore;
  await Core.ready;

  const host = makeHost({
    getItems: makeGetItems(priceTable),
    appreviews: makeAppreviews(reviewTable),
    recent: makeRecent(),
    friendList: makeFriendList(),
    summaries: makeSummaries(),
  });
  ok('attach 宿主成功', Core.attach(host) === true);

  /* ---------- [1] 版本与契约 ---------- */
  section('[1] 版本与契约');
  check('Core 版本', Core.version, '2.10.0');
  check('apiVersion', Core.apiVersion, 1);
  ok('导出 profileAggregate', typeof Core.profileAggregate === 'function');
  ok('导出 profileHeat', typeof Core.profileHeat === 'function');
  ok('导出 profileDustRank', typeof Core.profileDustRank === 'function');
  ok('导出 profileSubjects', typeof Core.profileSubjects === 'function');
  ok('导出 startPriceJob', typeof Core.startPriceJob === 'function');
  ok('导出 startReviewJob', typeof Core.startReviewJob === 'function');
  ok('导出 gameIconUrl', typeof Core.gameIconUrl === 'function');

  /* ---------- [2] 无缓存时的降级 ---------- */
  section('[2] 无游戏库缓存 → 不可算，不是编数');
  const empty = Core.profileAggregate('76561199999999999');
  check('ok 标志', empty.ok, false);
  ok('给出原因', typeof empty.reason === 'string' && empty.reason.length > 0, empty.reason);

  /* ---------- [3] 时长阶梯分桶边界 ---------- */
  section('[3] 时长阶梯：7 档分桶（分钟，左闭右开）');
  Core.putGames(MY_ID, LADDER_GAMES, LADDER_GAMES.length);
  const ladderData = Core.profileAggregate(MY_ID);
  const tiers = ladderData.ladder.tiers;
  check('档数', tiers.length, 7);
  check('原封不动 计数', tiers[0].count, 1);
  check('拆了个封 计数', tiers[1].count, 1);
  check('试了下水 计数', tiers[2].count, 1);
  check('认真谈过 计数', tiers[3].count, 1);
  check('正经玩家 计数', tiers[4].count, 1);
  check('过日子 计数', tiers[5].count, 1);
  check('住进去了 计数', tiers[6].count, 1);
  check('未开封数', ladderData.ladder.neverPlayed, 1);
  near('未开封率 %', ladderData.ladder.neverPlayedPct, 14.3, 0.11);
  check('证据状态', ladderData.ladder.evidence, 'complete');
  check('总时长 h', ladderData.baseline.hours, Math.round((0 + 30 + 60 + 300 + 1200 + 6000 + 30000) / 60 * 10) / 10);

  /* ---------- [4] 六维人格：缺维度剔除 ---------- */
  section('[4] 六维人格：缺维度剔除并重新归一化');
  const persona = ladderData.persona;
  check('维度数', persona.dimensions.length, 6);
  const dimOf = (key) => persona.dimensions.find((d) => d.key === key);
  check('囤货指数', dimOf('hoarding').score, 14);
  check('囤货称号', dimOf('hoarding').personaTag, '行动派');
  check('深度指数（玩过 6 款 < 10 门槛 → null）', dimOf('depth').score, null);
  ok('深度缺数据说明', /样本|门槛/.test(dimOf('depth').detail), dimOf('depth').detail);
  check('活跃指数（无近期数据 → null）', dimOf('activity').score, null);
  check('广度指数（7 款 → 10）', dimOf('breadth').score, 10);
  check('广度称号', dimOf('breadth').personaTag, '精选党');
  check('消费指数（无价格 → null）', dimOf('spend').score, null);
  check('成就品味（无采样 → null）', dimOf('ach').score, null);
  check('成就维不参与称号', persona.achTag, '无数据');
  check('缺失维度', persona.missingDimensions.slice().sort(), ['活跃指数', '消费指数', '深度指数', '成就品味'].sort());
  check('称号取行为维最高分', persona.title, '行动派');
  check('稀有度按行为极值分', persona.rarity, 'N');

  /* ---------- [5] 价格层 ---------- */
  section('[5] 价格层：GetItems 批量 + 类型过滤');
  const priceState = Core.startPriceJob(MY_ID, null);
  check('价格任务启动', priceState.running, true);
  await new Promise((resolve) => setTimeout(resolve, 120));
  const price = Core.priceOf(101);
  ok('拿到价格记录', !!price, JSON.stringify(price));
  check('现价', price && price.f, 414);
  check('原价', price && price.o, 414);
  check('类型', price && price.t, 0);
  const coverage = Core.priceCoverage([101, 102, 103, 104, 105, 106, 107]);
  check('价格覆盖数', coverage.priced, 7);
  check('价格覆盖率', coverage.pct, 100);

  /* ---------- [6] 库存概览与每小时价值 ---------- */
  section('[6] 总体库存概览');
  const withPrice = Core.profileAggregate(MY_ID);
  const stock = withPrice.stock;
  check('库存原价', stock.stockValueCny, 414 + 398 + 365 + 349 + 318 + 298 + 298);
  check('有价游戏数', stock.pricedGames, 7);
  check('价格覆盖率', stock.pricedCoveragePct, 100);
  const totalHours = (0 + 30 + 60 + 300 + 1200 + 6000 + 30000) / 60;
  near('每小时价值', stock.valuePerHourCny, (414 + 398 + 365 + 349 + 318 + 298 + 298) / totalHours, 0.02);
  ok('每小时价值写了口径', typeof stock.valuePerHourBasis === 'string' && stock.valuePerHourBasis.length > 0);

  /* ---------- [7] 消费指数 proxy ---------- */
  section('[7] 消费指数用库存原价做 proxy');
  const personaPriced = Core.profileAggregate(MY_ID).persona;
  const spendDim = personaPriced.dimensions.find((d) => d.key === 'spend');
  ok('消费指数可算', spendDim.score != null, JSON.stringify(spendDim));
  ok('标了 proxy', spendDim.proxy === true, JSON.stringify(spendDim));

  /* ---------- [8] cph 最亏/最值 ---------- */
  section('[8] 最亏 / 最值（cph = 挂牌价 ÷ 小时）');
  const cph = Core.profileAggregate(MY_ID).cph;
  ok('最亏有数据', cph.worst.length > 0);
  ok('最值有数据', cph.best.length > 0);
  // cph 越高越「亏」：时长最短的那款最亏，时长最长的那款最值
  check('最亏首位 = ¥/小时最高（拆封游戏 398÷0.5h）', cph.worst[0].appid, 102);
  check('最值首位 = ¥/小时最低（住进去游戏 298÷500h）', cph.best[0].appid, 107);
  near('最亏 cph', cph.worst[0].costPerHourCny, 398 / 0.5, 0.02);
  near('最值 cph', cph.best[0].costPerHourCny, 298 / 500, 0.01);
  ok('cph 口径写明是 proxy', /proxy/.test(cph.basis), cph.basis);
  ok('沉默库存只统计未开封', cph.silentStock.every((row) => row.playtimeMinutes === 0));

  /* ---------- [9] 吃灰排行榜 ---------- */
  section('[9] 个人吃灰排行榜');
  const dust = Core.profileDustRank(MY_ID);
  check('吃灰款数', dust.count, 1);
  check('吃灰榜首位', dust.items[0].appid, 101);
  check('吃灰榜金额', dust.items[0].originalPriceCny, 414);
  check('吃灰总值', dust.totalValueCny, 414);

  /* ---------- [10] 评测层与被冷落的神作 ---------- */
  section('[10] 被冷落的神作：好评率 ≥ 90 且评测 ≥ 1000');
  const reviewState = Core.startReviewJob([101, 102], null);
  check('评测任务启动', reviewState.running, true);
  await new Promise((resolve) => setTimeout(resolve, 120));
  const rev101 = Core.reviewOf(101);
  ok('拿到评测摘要', !!rev101, JSON.stringify(rev101));
  near('好评率 %', rev101 && rev101.r, 1200 / 1240 * 100, 0.11);
  check('评测数', rev101 && rev101.c, 5000);
  const rev102 = Core.reviewOf(102);
  ok('低好评率也记下来', rev102 && rev102.r < 90, JSON.stringify(rev102));
  const neglected = Core.profileAggregate(MY_ID).neglected;
  check('命中神作数', neglected.count, 1);
  check('命中的是 101', neglected.items[0].appid, 101);
  check('好评率门槛', neglected.criteria.ratingMin, 90);
  check('评测量门槛', neglected.criteria.reviewCountMin, 1000);
  ok('覆盖率写明是已覆盖部分', /已覆盖部分/.test(neglected.ratingCoverageNote), neglected.ratingCoverageNote);

  /* ---------- [11] 清灰倒计时三级降级 ---------- */
  section('[11] 清灰倒计时：exact → estimated → unavailable');
  const cdUnavailable = Core.profileAggregate(MY_ID).countdown;
  check('无近期数据 → unavailable', cdUnavailable.status, 'unavailable');
  ok('给出原因', typeof cdUnavailable.reason === 'string' && cdUnavailable.reason.length > 0);

  // exact：playtime_2weeks 覆盖 ≥ 50%
  const exactGames = BIG_GAMES.map((game, i) => Object.assign({}, game, {
    playtime_2weeks: i < 10 ? 120 : 0,
  }));
  Core.putGames(FRIEND_ID, exactGames, exactGames.length);
  const cdExact = Core.profileAggregate(FRIEND_ID).countdown;
  check('覆盖率达标 → exact', cdExact.status, 'exact');
  check('速度来源', cdExact.method, 'playtime_2weeks');
  near('每天分钟', cdExact.dailyMinutes, 1200 / 14, 0.11);
  check('置信度', cdExact.confidence, 'high');
  ok('ETA 天数为正', cdExact.etaDays > 0, String(cdExact.etaDays));
  ok('ETA 日期格式', /^\d{4}-\d{2}-\d{2}$/.test(cdExact.etaDate || ''), cdExact.etaDate);
  check('待清款数', cdExact.remainingGames, 10);

  // estimated：2w 覆盖不足（5/20 = 25% < 50%），但窗口内有 last_played
  const estGames = BIG_GAMES.map((game, i) => Object.assign({}, game, {
    playtime_2weeks: i < 5 ? 1 : 0,
    rtime_last_played: i >= 10 ? Math.floor(Date.now() / 1000) - 3600 : 0,
  }));
  Core.putGames('76561198000000003', estGames, estGames.length);
  const cdEstimated = Core.profileAggregate('76561198000000003').countdown;
  check('覆盖不足 + 有 last_played → estimated', cdEstimated.status, 'estimated');
  check('估算来源', cdEstimated.method, 'last_played_window');
  check('估算置信度低', cdEstimated.confidence, 'low');
  ok('估算给了说明', /偏乐观/.test(cdEstimated.reason || ''), cdEstimated.reason);

  // unavailable：2w 覆盖不足，且窗口内没有 last_played
  const noActiveGames = BIG_GAMES.map((game) => Object.assign({}, game, {
    playtime_2weeks: 0, rtime_last_played: 0,
  }));
  Core.putGames('76561198000000005', noActiveGames, noActiveGames.length);
  const cdNone = Core.profileAggregate('76561198000000005').countdown;
  check('无任何近期信号 → unavailable', cdNone.status, 'unavailable');
  check('不可算时 etaDays 为 null', cdNone.etaDays, null);
  ok('不可算时给出原因', typeof cdNone.reason === 'string' && cdNone.reason.length > 0, cdNone.reason);

  /* ---------- [12] 深度指数样本护栏 ---------- */
  section('[12] 深度指数：玩过 < 10 款时不可算');
  const bigPersona = Core.profileAggregate(FRIEND_ID).persona;
  const depthDim = bigPersona.dimensions.find((d) => d.key === 'depth');
  ok('10 款时深度可算', depthDim.score != null, JSON.stringify(depthDim));
  near('Top10% 集中度', depthDim.score, Math.round(40000 / 55260 * 100), 0.6);
  check('深度称号', depthDim.personaTag, '沉浸叙事者');
  const smallPersona = Core.profileAggregate(MY_ID).persona;
  check('6 款时深度为 null', smallPersona.dimensions.find((d) => d.key === 'depth').score, null);

  /* ---------- [13] 类型过滤（DLC 不计入游戏数） ---------- */
  section('[13] 类型过滤：DLC 不进游戏数');
  const mixedGames = LADDER_GAMES.concat([{ appid: 900, name: 'DLC条目', playtime_forever: 0, playtime_2weeks: 0, img_icon_url: '', rtime_last_played: 0 }]);
  Core.putGames('76561198000000004', mixedGames, mixedGames.length);
  // 类型来自价格层的 GetItems（type=1 是 DLC），先把价格补上才有类型信息
  Core.startPriceJob('76561198000000004', null);
  await new Promise((resolve) => setTimeout(resolve, 150));
  const mixed = Core.profileAggregate('76561198000000004');
  check('库存总条目', mixed.baseline.ownedEntries, 8);
  check('游戏数（剔除 DLC）', mixed.baseline.games, 7);
  near('类型覆盖率', mixed.baseline.typeCoveragePct, 100, 0.11);

  /* ---------- [14] 热力分析 ---------- */
  section('[14] 热力分析：阶梯热力格 + 每日活跃');
  const heat = Core.profileHeat(MY_ID);
  check('热力格数 = 游戏数', heat.cells.length, 7);
  check('每格都有档位', heat.cells.every((cell) => cell.tier >= 0 && cell.tier <= 6), true);
  check('按档位升序排列', heat.cells.map((c) => c.tier).join(','), '0,1,2,3,4,5,6');
  check('热力档位元数据 7 条', heat.tierMeta.length, 7);
  check('近 14 天', heat.days.length, 14);

  /* ---------- [15] 可画像对象 ---------- */
  section('[15] 可画像对象列表');
  await Core.refreshRoster();
  const subjects = Core.profileSubjects();
  const self = subjects.find((s) => s.self);
  ok('含本人', !!self && self.steamid === MY_ID);
  ok('含好友', subjects.some((s) => s.steamid === FRIEND_ID));
  ok('好友已索引', subjects.find((s) => s.steamid === FRIEND_ID).indexed === true);
  ok('标记已索引', self && self.indexed === true);

  /* ---------- [16] 任务可暂停 ---------- */
  section('[16] 后台任务可暂停');
  const paused = Core.pausePriceJob();
  check('价格任务已停', paused.running, false);
  const pausedReview = Core.pauseReviewJob();
  check('评测任务已停', pausedReview.running, false);

  /* ---------- [17] 游戏拥有数排行（Core 2.1.0） ---------- */
  section('[17] 游戏拥有数排行：按好友拥有数排游戏');
  ok('导出 gameOwnershipRank', typeof Core.gameOwnershipRank === 'function');
  // 造 4 位好友：CS2(730) 4 人、GTA(271590) 3 人、90001 共 2 人、90002 仅 1 人
  const OWNERS = [
    ['76561198000000011', [730, 271590, 90001]],
    ['76561198000000012', [730, 271590, 90001]],
    ['76561198000000013', [730, 271590]],
    ['76561198000000014', [730, 90002]],
  ];
  OWNERS.forEach((entry) => {
    Core.putGames(entry[0], entry[1].map((appid) => ({
      appid, name: '游戏' + appid, playtime_forever: appid === 730 ? 100 : 0, playtime_2weeks: 0, img_icon_url: '', rtime_last_played: 0,
    })), entry[1].length);
  });
  const own = Core.gameOwnershipRank({ minOwners: 2 });
  check('CS2 拥有数', own.rows.find((r) => r.appid === 730).owners, 4);
  check('GTA 拥有数', own.rows.find((r) => r.appid === 271590).owners, 3);
  check('两人共有的 90001 计入', own.rows.find((r) => r.appid === 90001).owners, 2);
  check('只有一人拥有的 90002 被门槛过滤掉', own.rows.some((r) => r.appid === 90002), false);
  check('按拥有数降序', own.rows.map((r) => r.owners), [4, 3, 2]);
  check('首位是 CS2', own.rows[0].appid, 730);
  ok('写明范围是好友不含本人', /不含本人/.test(own.basis), own.basis);
  ok('写明只统计已索引好友', /已索引/.test(own.basis), own.basis);
  const ownAll = Core.gameOwnershipRank({ minOwners: 1 });
  check('门槛 1 时 90002 也进来', ownAll.rows.find((r) => r.appid === 90002).owners, 1);
  check('门槛 1 时不过滤任何游戏', ownAll.rows.length, ownAll.distinctGames);
  check('top 预览最多 8 位', own.rows[0].top.length <= 8, true);
  check('top 按时长降序', own.rows[0].top.map((t) => t.minutes), [100, 100, 100, 100]);

  /* ---------- [18] 记忆化失效 ---------- */
  section('[18] 记忆化：索引变化后聚合要重算');
  const before = Core.gameOwnershipRank({ minOwners: 1 }).rows.find((r) => r.appid === 730).owners;
  check('CS2 拥有数（缓存命中）', before, 4);
  // 给好友丁补上 GTA —— 库缓存变了，聚合必须重算（好友丁本来就在名单里）
  Core.putGames('76561198000000014', [
    { appid: 730, name: '游戏730', playtime_forever: 100, playtime_2weeks: 0, img_icon_url: '', rtime_last_played: 0 },
    { appid: 90002, name: '游戏90002', playtime_forever: 0, playtime_2weeks: 0, img_icon_url: '', rtime_last_played: 0 },
    { appid: 271590, name: '游戏271590', playtime_forever: 0, playtime_2weeks: 0, img_icon_url: '', rtime_last_played: 0 },
  ], 3);
  const after = Core.gameOwnershipRank({ minOwners: 1 });
  check('库更新后 GTA 拥有数 +1', after.rows.find((r) => r.appid === 271590).owners, 4);
  check('CS2 拥有数不变', after.rows.find((r) => r.appid === 730).owners, 4);
  const memoA = Core.gameOwnershipRank({ minOwners: 2 });
  const memoB = Core.gameOwnershipRank({ minOwners: 2 });
  ok('同参数返回同一结果对象（记忆化）', memoA === memoB);
  const memoC = Core.gameOwnershipRank({ minOwners: 3 });
  ok('不同门槛返回不同对象', memoA !== memoC);

  /* ---------- [19] 覆盖率口径 ---------- */
  section('[19] 覆盖率口径：不能把已索引说成全部好友');
  const cover = Core.gameOwnershipRank({ minOwners: 2 });
  ok('给出已索引人数', typeof cover.indexed === 'number' && cover.indexed > 0, String(cover.indexed));
  ok('给出好友总数', typeof cover.friendTotal === 'number', String(cover.friendTotal));
  ok('覆盖率百分比', cover.coveragePct, Math.round(cover.indexed / cover.friendTotal * 1000) / 10);
  check('本人不在好友范围内', cover.rows.find((r) => r.appid === 730).owners, 4);

  /* ---------- [20] rankGame 带头像 ---------- */
  section('[20] rankGame 带 avatar（拥有者面板要用）');
  const rg = Core.rankGame(730);
  ok('CS2 拥有者列表非空', rg.rows.length > 0);
  ok('每行都有 avatar 字段', rg.rows.every((r) => 'avatar' in r));

  /* ---------- [21] 多人交集：people[].total 是每人库规模（Core 2.2.0） ---------- */
  section('[21] 多人交集：people[].total 支撑「共同游戏占各人库比例」');
  const pure = Core.pure;
  const manyRes = pure.compareManyLists([
    { steamid: 'A1', name: '甲', games: [
      { appid: 730, name: 'CS2', playtime_forever: 100 },
      { appid: 271590, name: 'GTA', playtime_forever: 50 },
      { appid: 999001, name: '甲独有', playtime_forever: 10 },
    ] },
    { steamid: 'B2', name: '乙', games: [
      { appid: 730, name: 'CS2', playtime_forever: 20 },
      { appid: 271590, name: 'GTA', playtime_forever: 5 },
      { appid: 999002, name: '乙独有', playtime_forever: 3 },
      { appid: 999003, name: '乙独有2', playtime_forever: 3 },
    ] },
  ]);
  check('共同游戏数', manyRes.count, 2);
  check('甲库规模', manyRes.people[0].total, 3);
  check('乙库规模', manyRes.people[1].total, 4);
  ok('每人都有 total 字段', manyRes.people.every((p) => typeof p.total === 'number'));
  near('共同占甲库比例', manyRes.count / manyRes.people[0].total, 0.667, 0.01);
  near('共同占乙库比例', manyRes.count / manyRes.people[1].total, 0.5, 0.01);
  const oneRes = pure.compareManyLists([
    { steamid: 'A1', name: '甲', games: [{ appid: 730, name: 'CS2' }] },
  ]);
  check('不足两人时共同数为 0', oneRes.count, 0);
  check('不足两人时仍给 total', oneRes.people[0].total, 1);

  /* ==================== 汇总 ==================== */
  console.log('\n────────────────────────────────');
  console.log('通过 ' + passed + ' 项，失败 ' + failures.length + ' 项');
  if (failures.length) {
    console.log('\n失败明细：');
    failures.forEach((item) => console.log('  · ' + item));
    process.exitCode = 1;
  } else {
    console.log('全部通过 ✅');
  }
}

main().catch((error) => {
  console.error('测试执行异常：', error);
  process.exitCode = 1;
});
