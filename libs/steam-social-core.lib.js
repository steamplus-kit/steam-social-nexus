// ==UserScript==
// @name         Steam Social Core
// @namespace    https://github.com/SmallRob/steam-social-nexus
// @version      2.10.0
// @description  社交中心数据层。对照宿主 steam-activity-modern 4.31.0。2.10.0 成就展示升级（docs/social-center-global-achievement-gap-2026-11-19.md 序1~5）：① 缺口分析 achGapAnalysis（临门一脚/最容易补/最难啃，口径对齐 SGLV S4，零新增请求）；② 全球保守分位 achGlobalPercentile/achLibraryPercentile（单款=100−最稀有已解锁 pct，全库=100−中位数，是下界不是排名）；③ 免 Key 全球档案 fetchAchGameMeta（IPlayerService/GetGameAchievements 通道 B：定义+中文名+描述+图标+hidden+archived+全球率，7 天缓存，失败回退通道 A，中文名全空回退 english）；④ 图标 URL 现算 achIconUrl（只存文件名）+ achDefOf 定义查询；⑤ CSV/HTML 导出 buildAchExportCsv/buildAchExportHtml（BOM+CRLF+RFC4180，自包含 HTML）。achSelfWall 纯增量挂 gap/percentile，游戏卡增 globalTop/globalBeat；既有口径不变。2.9.0 本人成就墙游戏名解析修正：achSelfWall 按 achmeta → 游戏库缓存 → 最近在玩缓存三路逐款补名（`App <appid>` 占位名不当真名），本人采集任务结束把名字回写 achmeta（与好友通路同形状），老数据不再整墙退化成 App 编号；纯增量，不影响既有口径。2.8.0 新增「本人成就墙」数据层：achSelfWall() 纯缓存聚合（稀有度分布 / 通关日期 / 解锁日历 / 完美墙 / 战力 / 猎手指数）+ 只采本人的渐进深度采集任务（无 key 走 SSR 限速 1 req/s，有 key 走轻接口并发 4）；新增纯函数 achSelfApps / achTierCounts / achUnlockTimeline / achSelfWallPure。纯增量字段，不影响既有口径。2.7.0 成就排行口径修正：总榜改按猎手指数（归一化）排序、power 降为次级键；完美通关榜改按最难那款（rarest）排序、款数降为次级键；聚合层分母统一从 items 重算（老数据回退 activeTotal）；新增 achCompletedAt/achHardestPct/achUnlockAtSec 三个纯函数与 completedGames/lastCompletedAt/recentPerfect 字段；无 key 采样改持久化轮转游标（离线好友不再系统性缺席）。纯增量字段，旧界面不受影响。2.6.0 成就排行聚合新增 circle 好友圈汇总（unlocked/rare/perfect/d7 圈内总量）与 mine（本人 power/unlocked/rare/perfect/hunter/games 摘要），供排行页顶部 KPI 一览总览；纯增量字段，旧界面不受影响。零页面 DOM，独立 IndexedDB steam_social_db。2.5.0 好友圈成就排行榜升级：采样对象纳入本人（不占好友名额），聚合新增综合总榜（战力 = Σ 档位权重 神话50/传说20/稀有8/少见3/常见1，pct 未知按 1；猎手指数 = sqrt(已知战力/(已知解锁×50))×100，与 SGLV 同式）与 myRank（我在好友里排第几），四张分榜同样含本人。2.4.0 成就通路双模式：有 key → 全量 WebAPI（≤60 好友 × 最近在玩 Top2 + 时长最高 Top3，GetPlayerAchievements 几 KB/人/游戏，schema 与全球 pct 字典按游戏共享 7 天缓存，好友级并发 4）；无 key → SSR 重接口采样兜底（15 人 × Top2，1 req/s）。两条通路落库行形状完全一致，聚合层零分支。2.3.0 成就通路（docs/achievement-plugin-upgrades.md C1~C4）：SSR 成就页解析（internal_key→api_name 映射、archived 剔除分母、unknown≠0 三态）、同源抓取 1 req/s 串行 + 12h 缓存、好友成就采样任务（在线/7 天活跃优先，每人 Top2 最近在玩，上限 15 人/轮，带覆盖率）、好友成就排行 4 榜聚合、画像「成就品味」第六维（完美主义者/猎手/观光客/弃坑王）、refreshRoster 无 key 降级（同源抓 /friends/ 页面，分区标题定在线状态）。2.2.0 compareManyLists 补 people[].total（每人游戏库规模），供界面计算「共同游戏占各人库的比例」。2.1.0 新增 gameOwnershipRank（游戏拥有数排行：按好友拥有数排游戏，范围=好友，只统计已索引好友，记忆化避免重复聚合）。2.0.0 新增玩家画像引擎：价格层（IStoreBrowseService/GetItems 批量）、评测层（appreviews 按需补全）、profileAggregate/profileHeat/profileDustRank 纯缓存聚合，口径移植自 data-hub/src/profile.js §4.10。1.2.0 好友数永久缓存（fcount）+ 后台增量任务。1.1.0 新增 dashAggregate 深度大盘聚合、游玩快照、私密游戏库标记、等级任务含本人。
// @author       SmallFork & SmallRob
// @license      LicenseRef-MITNC-1.0
// ==/UserScript==

/**
 * window.SteamSocialCore
 * apiVersion 1
 *
 * 不查询 #blotter_page，不依赖动态插件的 CSS。
 * init 不会启动全员等级、全员游戏库。好友数由界面在打开大盘后调用增量任务，只补缓存里没有的人。
 */
(function (root) {
  'use strict';

  const VERSION = '2.10.0';
  const API_VERSION = 1;
  const DB_NAME = 'steam_social_db';
  const DB_STORE = 'kv';
  const DB_VERSION = 1;
  const ROSTER_TTL = 15 * 60 * 1000;
  const MUTUAL_TTL = 12 * 60 * 60 * 1000;
  const BATCH = 100;
  const LEVEL_CONCURRENCY = 8;
  const LIBRARY_CONCURRENCY = 4;
  const FCOUNT_CONCURRENCY = 2;
  const FCOUNT_STALE_MS = 7 * 86400000;
  const FCOUNT_STALE_BATCH = 20;
  const DAY_MS = 86400000;
  const NEW_FRIEND_DAYS = 30;

  // ---- 成就通路（C1~C4，口径见 docs/achievement-plugin-upgrades.md §1）----
  // 双模式：有 key → 轻量 WebAPI 全量（GetPlayerAchievements 几 KB/人/游戏，schema+pct 按游戏共享缓存）；
  //          无 key → SSR 重接口采样兜底（0.2~2.3MB/人/游戏，必须限速 + 限量）。
  const ACH_TTL = 12 * 60 * 60 * 1000;        // 个人成就行缓存：与动态流 feed 同 TTL
  const ACH_META_TTL = 7 * 86400000;          // schema / 全球 pct 字典：按游戏共享，7 天保鲜
  const ACH_MIN_INTERVAL = 1000;              // SSR 通路 1 req/s（按每请求 0.5~2.3MB 算的可接受上限）
  const ACH_JOB_CAP = 15;                     // 无 key：每轮最多采样 15 人（重接口限量）
  const ACH_JOB_APPS = 2;                     // 无 key：每人只取最近在玩的 Top 2 款
  const ACH_KEY_CAP = 60;                     // 有 key：全量模式好友上限
  const ACH_KEY_RECENT = 2;                   // 有 key：每人「最近在玩」Top 2
  const ACH_KEY_TOP = 3;                      // 有 key：每人「时长最高」Top 3（与最近在玩去重合并）
  const ACH_KEY_CONCURRENCY = 4;              // 有 key：好友级并发（WebAPI 轻接口，与游戏库索引同档）
  const ACH_RARE_PCT = 5;                     // 全球完成率低于此值算「稀有成就」
  const ACH_WALL_MIN_ACTIVE = 5;              // 完美通关的最低有效成就数门槛（防 0/1、0/2 小品噪音）
  const ACH_ACTIVE_DAYS = 7;                  // 「有活动」窗口：在线 或 7 天内登出过

  const mem = Object.create(null);
  let db = null;
  let host = null;
  let readyResolved = false;
  let readyResolve;
  const ready = new Promise((resolve) => { readyResolve = resolve; });

  const writeQueue = new Map();
  let writeTimer = null;
  // 游戏库缓存的版本号：每次 putGames 自增，用来给「游戏拥有数排行」聚合结果做记忆化失效
  let libVersion = 0;
  let ownershipMemo = null;

  const vacJob = { running: false, paused: false, gen: 0 };
  const levelJob = {
    running: false, paused: false, done: 0, total: 0, failed: 0,
    pending: [], limit: LEVEL_CONCURRENCY, onItem: null, gen: 0, attempts: Object.create(null),
  };
  const libJob = {
    running: false, paused: false, done: 0, total: 0, failed: 0,
    pending: [], limit: LIBRARY_CONCURRENCY, onProgress: null, gen: 0, attempts: Object.create(null),
  };
  const fcountJob = {
    running: false, paused: false, done: 0, total: 0, failed: 0,
    pending: [], inflight: Object.create(null), limit: FCOUNT_CONCURRENCY, onProgress: null, gen: 0, attempts: Object.create(null),
  };
  let rosterInflight = null;

  function finishReady() {
    if (readyResolved) return;
    readyResolved = true;
    readyResolve();
  }

  function openDb() {
    const factory = root.indexedDB || (typeof indexedDB !== 'undefined' ? indexedDB : null);
    if (!factory) return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const req = factory.open(DB_NAME, DB_VERSION);
        req.onerror = () => resolve(null);
        req.onsuccess = () => resolve(req.result);
        req.onupgradeneeded = (e) => {
          const next = e.target.result;
          if (!next.objectStoreNames.contains(DB_STORE)) next.createObjectStore(DB_STORE);
        };
      } catch (e) { resolve(null); }
    });
  }

  function loadAll(database) {
    return new Promise((resolve) => {
      try {
        const tx = database.transaction(DB_STORE, 'readonly');
        const req = tx.objectStore(DB_STORE).openCursor();
        req.onsuccess = () => {
          const cursor = req.result;
          if (cursor) { mem[cursor.key] = cursor.value; cursor.continue(); }
          else resolve();
        };
        req.onerror = () => resolve();
      } catch (e) { resolve(); }
    });
  }

  function flushWrites() {
    writeTimer = null;
    const database = db;
    if (!database || !writeQueue.size) { writeQueue.clear(); return; }
    const batch = new Map(writeQueue);
    writeQueue.clear();
    try {
      const tx = database.transaction(DB_STORE, 'readwrite');
      const store = tx.objectStore(DB_STORE);
      batch.forEach((val, key) => { store.put(val, key); });
    } catch (e) { /* 内存镜像仍可用 */ }
  }

  function get(key) {
    return mem[key];
  }

  function set(key, val) {
    mem[key] = val;
    writeQueue.set(key, val);
    if (!writeTimer) writeTimer = setTimeout(flushWrites, 400);
    return val;
  }

  (function hydrate() {
    openDb().then((database) => {
      db = database;
      if (!database) { finishReady(); return; }
      return loadAll(database).then(finishReady, finishReady);
    }, finishReady);
  })();

  function attach(nextHost) {
    if (!nextHost || nextHost.apiVersion !== API_VERSION) return false;
    host = nextHost;
    return true;
  }

  function hasKey() {
    try { return !!(host && typeof host.getApiKey === 'function' && host.getApiKey()); }
    catch (e) { return false; }
  }

  function myId() {
    try { return (host && host.getMySteamId && host.getMySteamId()) || ''; }
    catch (e) { return ''; }
  }

  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

  function apiUrl(path, params) {
    const url = new URL('https://api.steampowered.com' + path);
    url.searchParams.set('key', host.getApiKey());
    Object.keys(params || {}).forEach((k) => {
      if (params[k] != null) url.searchParams.set(k, String(params[k]));
    });
    return url.href;
  }

  async function fetchJson(url, timeoutMs) {
    if (!host || typeof host.gmFetchJson !== 'function') {
      const err = new Error('gmFetchJson missing');
      err.status = 0;
      throw err;
    }
    let delay = 800;
    let last = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        return await host.gmFetchJson(url, timeoutMs || 15000);
      } catch (e) {
        last = e;
        const status = e && e.status;
        const transient = status === 429 || status === 403 || status >= 500 || status === 0 || !status;
        if (!transient || attempt === 3) throw e;
        if (status === 429) delay = Math.min(delay * 2, 8000);
        await sleep(delay);
        delay = Math.min(delay * 2, 8000);
      }
    }
    throw last || new Error('fetch failed');
  }

  function friendDays(friendSince, nowMs) {
    const ts = Number(friendSince);
    if (!ts) return null;
    const now = nowMs == null ? Date.now() : nowMs;
    return Math.max(0, Math.floor((now - ts * 1000) / DAY_MS));
  }

  function isNewFriend(friend, nowMs) {
    const days = friendDays(friend && friend.friend_since, nowMs);
    return days != null && days < NEW_FRIEND_DAYS;
  }

  function isInGame(friend) {
    return !!(friend && friend.personastate > 0 && friend.gameextrainfo);
  }

  function isOnlineOnly(friend) {
    return !!(friend && friend.personastate > 0 && !friend.gameextrainfo);
  }

  function statusRank(friend) {
    if (isInGame(friend)) return 2;
    if (friend && friend.personastate > 0) return 1;
    return 0;
  }

  function computeKpi(friends, vacById, nowMs) {
    const list = friends || [];
    const vac = vacById || {};
    let ingame = 0;
    let online = 0;
    let fresh = 0;
    let vacKnown = 0;
    let vacBanned = 0;
    const countries = new Set();
    list.forEach((friend) => {
      if (isInGame(friend)) ingame++;
      else if (isOnlineOnly(friend)) online++;
      if (isNewFriend(friend, nowMs)) fresh++;
      if (friend.countryCode) countries.add(friend.countryCode);
      const ban = vac[friend.steamid];
      if (ban) {
        vacKnown++;
        if (ban.vac || ban.gameBan || ban.communityBanned) vacBanned++;
      }
    });
    return {
      total: list.length,
      ingame,
      online,
      offline: list.length - ingame - online,
      fresh,
      countries: countries.size,
      vacKnown,
      vacBanned,
    };
  }

  function filterFriends(friends, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return (friends || []).slice();
    return (friends || []).filter((friend) => {
      return (friend.personaname || '').toLowerCase().includes(q)
        || (friend.steamid || '').includes(q)
        || (friend.countryCode || '').toLowerCase().includes(q);
    });
  }

  function compareNullableDesc(a, b) {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    return b - a;
  }

  function sortFriends(friends, key, ctx) {
    const list = (friends || []).slice();
    const levels = (ctx && ctx.levels) || {};
    const now = ctx && ctx.now;
    const sortKey = key || 'days';
    list.sort((a, b) => {
      let diff = 0;
      if (sortKey === 'name') {
        diff = String(a.personaname || '').localeCompare(String(b.personaname || ''), 'zh');
      } else if (sortKey === 'status') {
        diff = statusRank(b) - statusRank(a);
        if (!diff) diff = String(a.personaname || '').localeCompare(String(b.personaname || ''), 'zh');
      } else if (sortKey === 'level') {
        diff = compareNullableDesc(
          levels[a.steamid] == null ? null : Number(levels[a.steamid]),
          levels[b.steamid] == null ? null : Number(levels[b.steamid])
        );
      } else if (sortKey === 'country') {
        const ac = a.countryCode || '';
        const bc = b.countryCode || '';
        if (!ac && bc) return 1;
        if (ac && !bc) return -1;
        diff = ac.localeCompare(bc);
      } else {
        diff = compareNullableDesc(friendDays(a.friend_since, now), friendDays(b.friend_since, now));
      }
      if (diff) return diff;
      return String(a.steamid).localeCompare(String(b.steamid));
    });
    return list;
  }

  function gameMap(games) {
    const map = new Map();
    (games || []).forEach((game) => {
      if (!game || game.appid == null) return;
      map.set(Number(game.appid), {
        name: game.name || ('App ' + game.appid),
        playtime: game.playtime_forever || 0,
        lastPlayed: game.rtime_last_played || 0,
      });
    });
    return map;
  }

  function sumMinutes(games) {
    return (games || []).reduce((sum, game) => sum + (game.playtime_forever || 0), 0);
  }

  function comparePairLists(myGames, friendGames, totals) {
    const myMap = gameMap(myGames);
    const friendMap = gameMap(friendGames);
    const shared = [];
    const myOnly = [];
    const friendOnly = [];
    myMap.forEach((myInfo, appid) => {
      const friendInfo = friendMap.get(appid);
      if (friendInfo) {
        shared.push({
          appid, name: myInfo.name || friendInfo.name,
          myPlaytime: myInfo.playtime, friendPlaytime: friendInfo.playtime,
          myLast: myInfo.lastPlayed, friendLast: friendInfo.lastPlayed,
        });
      } else {
        myOnly.push({ appid, name: myInfo.name, myPlaytime: myInfo.playtime, myLast: myInfo.lastPlayed });
      }
    });
    friendMap.forEach((friendInfo, appid) => {
      if (!myMap.has(appid)) {
        friendOnly.push({
          appid, name: friendInfo.name, friendPlaytime: friendInfo.playtime, friendLast: friendInfo.lastPlayed,
        });
      }
    });
    const meta = totals || {};
    return {
      shared, myOnly, friendOnly,
      sharedCount: shared.length,
      myOnlyCount: myOnly.length,
      friendOnlyCount: friendOnly.length,
      myTotalGames: meta.myTotal != null ? meta.myTotal : myMap.size,
      friendTotalGames: meta.friendTotal != null ? meta.friendTotal : friendMap.size,
      myTotalMinutes: sumMinutes(myGames),
      friendTotalMinutes: sumMinutes(friendGames),
    };
  }

  function compareManyLists(entries) {
    const maps = entries.map((entry) => ({
      steamid: entry.steamid,
      name: entry.name || entry.steamid,
      map: gameMap(entry.games),
    }));
    if (maps.length < 2) return { games: [], count: 0, people: maps.map((item) => ({ steamid: item.steamid, name: item.name, total: item.map.size })) };
    const [first, ...rest] = maps;
    const games = [];
    first.map.forEach((info, appid) => {
      if (!rest.every((item) => item.map.has(appid))) return;
      const playtimes = {};
      playtimes[first.steamid] = info.playtime;
      rest.forEach((item) => { playtimes[item.steamid] = item.map.get(appid).playtime; });
      games.push({ appid, name: info.name, playtimes });
    });
    games.sort((a, b) => {
      const sa = Object.keys(a.playtimes).reduce((s, k) => s + a.playtimes[k], 0);
      const sb = Object.keys(b.playtimes).reduce((s, k) => s + b.playtimes[k], 0);
      return sb - sa;
    });
    return {
      games,
      count: games.length,
      // total = 这个人的库规模，界面用它算「共同游戏占 TA 库的百分之几」
      people: maps.map((item) => ({ steamid: item.steamid, name: item.name, total: item.map.size })),
    };
  }

  function loadRoster() {
    const roster = get('roster');
    if (!roster || !Array.isArray(roster.friends)) return null;
    return roster;
  }

  function rosterFresh() {
    const roster = loadRoster();
    if (!roster || !roster.updatedAt) return false;
    return Date.now() - roster.updatedAt < ROSTER_TTL;
  }

  function normalizeSummary(player) {
    return {
      name: player.personaname || '',
      avatar: player.avatarfull || player.avatarmedium || '',
      profileUrl: player.profileurl || '',
      countryCode: player.loccountrycode || '',
      gameName: player.gameextrainfo || '',
      status: player.personastate || 0,
      lastLogoff: player.lastlogoff || 0,
    };
  }

  function normalizeBan(player) {
    return {
      vac: !!player.VACBanned,
      gameBan: !!(player.GameBanned || player.NumberOfGameBans),
      vacCount: player.NumberOfVACBans || 0,
      gameBanCount: player.NumberOfGameBans || 0,
      daysSinceLastBan: player.DaysSinceLastBan || 0,
      communityBanned: !!player.CommunityBanned,
      tradeBan: player.EconomyBan || 'none',
    };
  }

  async function fetchSummaries(ids) {
    const merged = {};
    for (let i = 0; i < ids.length; i += BATCH) {
      const slice = ids.slice(i, i + BATCH);
      const data = await fetchJson(apiUrl('/ISteamUser/GetPlayerSummaries/v0002/', {
        steamids: slice.join(','),
      }));
      (data.response && data.response.players || []).forEach((player) => {
        merged[player.steamid] = normalizeSummary(player);
      });
    }
    return merged;
  }

  function miniIdToSteamId(miniId) {
    if (!miniId || !/^\d+$/.test(String(miniId))) return '';
    try {
      const sid = String(BigInt(miniId) + 76561197960265728n);
      return /^\d{17}$/.test(sid) ? sid : '';
    } catch (e) { return ''; }
  }

  /**
   * 无 key 好友名单：同源抓 /friends/<steamid>/ 页面（登录 cookie 自动带上，免申请 key）。
   * 页面按「在游戏中 / 在线 / 离线」分区，分区标题决定 personastate（2/1/0）。
   * 拿不到的字段（friend_since、lastlogoff、国家）落 0/空 —— 缺失 ≠ 离线，消费方按 unknown 处理。
   * 用正则而非 DOMParser：库要能在无 DOM 的回归沙箱里测（页面结构多年未变，选择器足够稳）。
   */
  function parseRosterHtml(html, steamId) {
    if (typeof html !== 'string' || !html) return null;
    const events = [];
    const headerRe = /<div[^>]+class="[^"]*\bheader\b[^"]*"[^>]*>([\s\S]{0,300}?)<\/div>/gi;
    let hm;
    while ((hm = headerRe.exec(html))) {
      const t = hm[1].replace(/<[^>]*>/g, ' ').trim().toLowerCase();
      let state = -1;
      if (/游戏中|in this game|in-game|ingame/.test(t)) state = 2;
      else if (/在线|online|away|snooze/.test(t)) state = 1;
      else if (/离线|offline/.test(t)) state = 0;
      if (state >= 0) events.push({ i: hm.index, kind: 'header', state });
    }
    const rowRe = /<div[^>]+data-miniprofile="(\d+)"[^>]*>/gi;
    let rm;
    while ((rm = rowRe.exec(html))) {
      if (!/friendListRow/.test(rm[0])) continue;   // 属性顺序不敏感：只要标签里同时有这俩
      events.push({ i: rm.index, kind: 'row', mini: rm[1], block: html.slice(rm.index, rm.index + 2000) });
    }
    if (!events.length) return null;
    events.sort((a, b) => a.i - b.i);
    let state = 0;
    const friends = [];
    const seen = Object.create(null);
    for (const ev of events) {
      if (ev.kind === 'header') { state = ev.state; continue; }
      const sid = miniIdToSteamId(ev.mini);
      if (!sid || sid === steamId || seen[sid]) continue;
      seen[sid] = 1;
      const block = ev.block;
      const nameM = block.match(/class="friendListRowLabel[^"]*"[^>]*>([^<]+)</)
        || block.match(/class="friend_name_block[^"]*"[^>]*>([^<]+)</)
        || block.match(/<img[^>]+alt="([^"]+)"/)
        || block.match(/title="([^"]+)"/);
      const avatarM = block.match(/src="(https:\/\/[^"]*avatars[^"]*)"/);
      const linkM = block.match(/href="(https:\/\/steamcommunity\.com\/(?:id|profiles)\/[^"]+)"/);
      friends.push({
        steamid: sid,
        friend_since: 0,
        personaname: nameM ? nameM[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : sid,
        avatar: avatarM ? avatarM[1] : '',
        profileurl: linkM ? linkM[1] : ('https://steamcommunity.com/profiles/' + sid + '/'),
        countryCode: '',
        personastate: state,
        lastlogoff: 0,
        gameextrainfo: '',
      });
    }
    if (!friends.length) return null;
    return { steamId, friends, own: null, updatedAt: Date.now(), source: 'friends-page' };
  }

  async function refreshRosterFromPage() {
    const steamId = myId();
    if (!/^\d{17}$/.test(steamId)) {
      const err = new Error('NO_STEAMID');
      err.code = 'NO_STEAMID';
      throw err;
    }
    const resp = await fetch('/friends/' + steamId + '/');
    if (!resp || !resp.ok) {
      const err = new Error('HTTP ' + ((resp && resp.status) || 0));
      err.status = (resp && resp.status) || 0;
      throw err;
    }
    const roster = parseRosterHtml(await resp.text(), steamId);
    if (!roster) {
      const err = new Error('EMPTY_ROSTER');
      err.code = 'EMPTY_ROSTER';
      throw err;
    }
    roster.own = {
      steamid: steamId,
      personaname: '我',
      avatar: '',
      countryCode: '',
      personastate: 0,
      gameextrainfo: '',
    };
    set('roster', roster);
    return roster;
  }

  async function refreshRoster() {
    if (rosterInflight) return rosterInflight;
    rosterInflight = (async () => {
      const steamId = myId();
      if (!/^\d{17}$/.test(steamId)) {
        const err = new Error('NO_STEAMID');
        err.code = 'NO_STEAMID';
        throw err;
      }
      if (!hasKey()) return refreshRosterFromPage();
      const data = await fetchJson(apiUrl('/ISteamUser/GetFriendList/v0001/', {
        steamid: steamId, relationship: 'friend', format: 'json',
      }));
      const rawFriends = data.friendslist && data.friendslist.friends || [];
      const ids = [steamId].concat(rawFriends.map((friend) => friend.steamid));
      const summaries = await fetchSummaries(ids);
      const ownSummary = summaries[steamId] || {};
      const friends = rawFriends.map((friend) => {
        const summary = summaries[friend.steamid] || {};
        return {
          steamid: friend.steamid,
          friend_since: friend.friend_since || 0,
          personaname: summary.name || friend.steamid,
          avatar: summary.avatar || '',
          profileurl: summary.profileUrl || ('https://steamcommunity.com/profiles/' + friend.steamid + '/'),
          countryCode: summary.countryCode || '',
          personastate: summary.status || 0,
          lastlogoff: summary.lastLogoff || 0,
          gameextrainfo: summary.gameName || '',
        };
      });
      const roster = {
        steamId,
        friends,
        own: {
          steamid: steamId,
          personaname: ownSummary.name || '',
          avatar: ownSummary.avatar || '',
          countryCode: ownSummary.countryCode || '',
          personastate: ownSummary.status || 0,
          gameextrainfo: ownSummary.gameName || '',
        },
        updatedAt: Date.now(),
      };
      set('roster', roster);
      return roster;
    })();
    try { return await rosterInflight; }
    finally { rosterInflight = null; }
  }

  function getVac() { return get('vac') || {}; }
  function getLevels() { return get('level') || {}; }

  function vacSnapshot() {
    const roster = loadRoster();
    const kpi = computeKpi(roster && roster.friends, getVac(), Date.now());
    return { known: kpi.vacKnown, banned: kpi.vacBanned, total: kpi.total, running: vacJob.running };
  }

  async function startVacFill(onBatch) {
    if (vacJob.running) return vacSnapshot();
    const roster = loadRoster();
    if (!roster || !hasKey()) return vacSnapshot();
    const known = getVac();
    const missing = roster.friends.map((friend) => friend.steamid).filter((id) => !known[id]);
    if (!missing.length) {
      if (onBatch) onBatch(vacSnapshot());
      return vacSnapshot();
    }
    const gen = ++vacJob.gen;
    vacJob.running = true;
    vacJob.paused = false;
    try {
      let cursor = 0;
      while (cursor < missing.length && gen === vacJob.gen && !vacJob.paused) {
        const slice = missing.slice(cursor, cursor + BATCH);
        let saved = false;
        for (let attempt = 0; attempt < 4 && !saved && gen === vacJob.gen && !vacJob.paused; attempt++) {
          try {
            const data = await fetchJson(apiUrl('/ISteamUser/GetPlayerBans/v1/', {
              steamids: slice.join(','),
            }));
            const map = getVac();
            (data.players || []).forEach((player) => {
              const id = player.SteamId || player.steamid;
              if (id) map[id] = normalizeBan(player);
            });
            slice.forEach((id) => {
              if (!map[id]) map[id] = { vac: false, gameBan: false, vacCount: 0, gameBanCount: 0, communityBanned: false, tradeBan: 'none', daysSinceLastBan: 0 };
            });
            set('vac', map);
            if (onBatch) onBatch(vacSnapshot());
            saved = true;
          } catch (e) {
            if ((e && e.status) === 429 && attempt < 3) await sleep(1500 * (attempt + 1));
            else break;
          }
        }
        cursor += BATCH;
      }
    } finally {
      if (gen === vacJob.gen) vacJob.running = false;
    }
    return vacSnapshot();
  }

  function pauseVacFill() {
    vacJob.paused = true;
    vacJob.gen++;
    vacJob.running = false;
  }

  function queryFriends(opts) {
    const roster = loadRoster();
    const filtered = filterFriends(roster && roster.friends, opts && opts.q);
    return sortFriends(filtered, opts && opts.sort, { levels: getLevels(), now: Date.now() });
  }

  function kpi() {
    const roster = loadRoster();
    return computeKpi(roster && roster.friends, getVac(), Date.now());
  }

  function levelJobState() {
    return {
      running: levelJob.running,
      paused: levelJob.paused,
      done: levelJob.done,
      total: levelJob.total,
      failed: levelJob.failed,
    };
  }

  function emitLevel(id, level) {
    if (typeof levelJob.onItem === 'function') {
      try { levelJob.onItem(id, level, levelJobState()); } catch (e) { /* 界面回调失败不影响任务 */ }
    }
  }

  async function levelOne(id) {
    try {
      const data = await fetchJson(apiUrl('/IPlayerService/GetSteamLevel/v1/', { steamid: id }));
      const level = (data && data.response && data.response.player_level) || 0;
      const map = getLevels();
      map[id] = level;
      set('level', map);
      levelJob.done++;
      emitLevel(id, level);
    } catch (e) {
      const tries = (levelJob.attempts[id] || 0) + 1;
      levelJob.attempts[id] = tries;
      if ((e && e.status) === 429 && tries <= 3) {
        levelJob.limit = Math.max(1, Math.floor(levelJob.limit / 2));
        levelJob.pending.unshift(id);
        await sleep(1200 * tries);
        return;
      }
      levelJob.failed++;
      levelJob.done++;
    }
  }

  async function runLevel(gen) {
    const active = new Set();
    while (gen === levelJob.gen) {
      while (!levelJob.paused && active.size < levelJob.limit && levelJob.pending.length && gen === levelJob.gen) {
        const id = levelJob.pending.shift();
        const task = levelOne(id).finally(() => active.delete(task));
        active.add(task);
      }
      if (!levelJob.pending.length && active.size === 0) break;
      if (active.size) await Promise.race(Array.from(active));
      else await sleep(120);
    }
    if (gen !== levelJob.gen) return;
    levelJob.running = false;
    levelJob.paused = false;
    emitLevel(null, null);
  }

  function startLevelJob(onItem) {
    if (levelJob.running) return levelJobState();
    if (!hasKey()) return levelJobState();
    const roster = loadRoster();
    const levels = getLevels();
    const pending = ((roster && roster.friends) || []).map((friend) => friend.steamid).filter((id) => levels[id] == null);
    // 自己的等级也补上（好友上限估算需要本人等级）
    const self = myId();
    if (/^\d{17}$/.test(self || '') && levels[self] == null && pending.indexOf(self) === -1) pending.unshift(self);
    levelJob.pending = pending;
    levelJob.done = 0;
    levelJob.total = pending.length;
    levelJob.failed = 0;
    levelJob.paused = false;
    levelJob.limit = LEVEL_CONCURRENCY;
    levelJob.attempts = Object.create(null);
    levelJob.onItem = onItem || null;
    levelJob.running = pending.length > 0;
    if (pending.length) runLevel(++levelJob.gen);
    return levelJobState();
  }

  function pauseLevelJob() {
    if (!levelJob.running) return levelJobState();
    levelJob.paused = true;
    return levelJobState();
  }

  function resumeLevelJob() {
    if (!levelJob.paused) return levelJobState();
    levelJob.paused = false;
    levelJob.running = true;
    return levelJobState();
  }

  function getMutual(steamId) {
    const cached = get('mutual:' + steamId);
    if (!cached) return null;
    return cached;
  }

  // 好友总数永久缓存：不设 TTL。增量任务只补缺失，并每轮顺延刷新最旧的一小批。
  function writeFriendCount(steamId, record) {
    if (!steamId || !record) return;
    const map = get('fcount') || {};
    const next = {
      n: record.private ? 0 : (Number(record.friendCount) || 0),
      p: record.private ? 1 : 0,
      t: record.updatedAt || Date.now(),
    };
    const prev = map[steamId];
    if (prev && prev.n === next.n && prev.p === next.p && prev.t === next.t) return;
    map[steamId] = next;
    set('fcount', map);
  }

  function seedFriendCounts() {
    const roster = loadRoster();
    if (!roster || !Array.isArray(roster.friends)) return get('fcount') || {};
    const friends = roster.friends;
    const map = get('fcount') || {};
    let dirty = false;
    const alive = Object.create(null);
    friends.forEach((friend) => {
      const id = friend.steamid;
      alive[id] = 1;
      if (map[id]) return;
      const mutual = getMutual(id);
      if (!mutual) return;
      map[id] = {
        n: mutual.private ? 0 : (Number(mutual.friendCount) || 0),
        p: mutual.private ? 1 : 0,
        t: mutual.updatedAt || Date.now(),
      };
      dirty = true;
    });
    Object.keys(map).forEach((id) => {
      if (!alive[id]) { delete map[id]; dirty = true; }
    });
    if (dirty) set('fcount', map);
    return map;
  }

  function friendCountCoverage() {
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const map = get('fcount') || {};
    let known = 0;
    friends.forEach((friend) => { if (map[friend.steamid]) known++; });
    return { known, total: friends.length };
  }

  async function fetchMutual(friendSteamId, force) {
    const cached = getMutual(friendSteamId);
    if (!force && cached && Date.now() - cached.updatedAt < MUTUAL_TTL) {
      writeFriendCount(friendSteamId, cached);
      return cached;
    }
    if (!hasKey()) {
      const err = new Error('NO_KEY');
      err.code = 'NO_KEY';
      throw err;
    }
    let roster = loadRoster();
    if (!roster) roster = await refreshRoster();
    const mine = new Set((roster.friends || []).map((friend) => friend.steamid));
    let record;
    try {
      const data = await fetchJson(apiUrl('/ISteamUser/GetFriendList/v0001/', {
        steamid: friendSteamId, relationship: 'friend', format: 'json',
      }));
      if (!data || !data.friendslist) {
        record = { count: 0, ids: [], private: true, friendCount: 0, updatedAt: Date.now() };
      } else {
        const theirs = data.friendslist.friends || [];
        const ids = theirs.map((friend) => friend.steamid).filter((id) => mine.has(id));
        record = { count: ids.length, ids, private: false, friendCount: theirs.length, updatedAt: Date.now() };
      }
    } catch (e) {
      const status = e && e.status;
      if (status === 401 || status === 403) {
        record = { count: 0, ids: [], private: true, friendCount: 0, updatedAt: Date.now() };
      } else {
        throw e;
      }
    }
    set('mutual:' + friendSteamId, record);
    writeFriendCount(friendSteamId, record);
    return record;
  }

  function friendCountJobState() {
    const cov = friendCountCoverage();
    return {
      running: fcountJob.running,
      paused: fcountJob.paused,
      done: fcountJob.done,
      total: fcountJob.total,
      failed: fcountJob.failed,
      known: cov.known,
      rosterTotal: cov.total,
    };
  }

  function emitFcount(phase) {
    if (typeof fcountJob.onProgress !== 'function') return;
    try { fcountJob.onProgress(Object.assign({ phase }, friendCountJobState())); }
    catch (e) { /* 忽略界面错误 */ }
  }

  function friendCountTargets() {
    seedFriendCounts();
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const map = get('fcount') || {};
    const missing = [];
    const stale = [];
    const now = Date.now();
    friends.forEach((friend) => {
      const hit = map[friend.steamid];
      if (!hit) missing.push(friend.steamid);
      else if (!hit.t || now - hit.t >= FCOUNT_STALE_MS) stale.push({ id: friend.steamid, t: hit.t || 0 });
    });
    stale.sort((a, b) => a.t - b.t);
    return missing.concat(stale.slice(0, FCOUNT_STALE_BATCH).map((row) => row.id));
  }

  async function countOne(id, gen) {
    fcountJob.inflight[id] = 1;
    try {
      await fetchMutual(id, true);
      if (gen !== fcountJob.gen) return;
      fcountJob.done++;
      emitFcount('tick');
    } catch (e) {
      if (gen !== fcountJob.gen) return;
      const tries = (fcountJob.attempts[id] || 0) + 1;
      fcountJob.attempts[id] = tries;
      if ((e && e.status) === 429 && tries <= 3) {
        fcountJob.limit = Math.max(1, Math.floor(fcountJob.limit / 2));
        fcountJob.pending.unshift(id);
        await sleep(1200 * tries);
        return;
      }
      fcountJob.failed++;
      fcountJob.done++;
      emitFcount('tick');
    } finally {
      delete fcountJob.inflight[id];
    }
    if (gen === fcountJob.gen) await sleep(180);
  }

  async function runFriendCount(gen) {
    const active = new Set();
    while (gen === fcountJob.gen) {
      while (!fcountJob.paused && active.size < fcountJob.limit && fcountJob.pending.length && gen === fcountJob.gen) {
        const id = fcountJob.pending.shift();
        const task = countOne(id, gen).finally(() => active.delete(task));
        active.add(task);
      }
      if (!fcountJob.pending.length && active.size === 0) break;
      if (active.size) await Promise.race(Array.from(active));
      else await sleep(120);
    }
    if (gen !== fcountJob.gen) return;
    fcountJob.running = false;
    fcountJob.paused = false;
    emitFcount('done');
  }

  function startFriendCountJob(onProgress) {
    if (typeof onProgress === 'function') fcountJob.onProgress = onProgress;
    if (!hasKey()) return friendCountJobState();
    if (fcountJob.running) {
      const queued = Object.create(null);
      fcountJob.pending.forEach((id) => { queued[id] = 1; });
      Object.keys(fcountJob.inflight).forEach((id) => { queued[id] = 1; });
      friendCountTargets().forEach((id) => {
        if (!queued[id]) fcountJob.pending.push(id);
      });
      fcountJob.total = fcountJob.done + fcountJob.pending.length + Object.keys(fcountJob.inflight).length;
      return friendCountJobState();
    }
    const pending = friendCountTargets().filter((id) => !fcountJob.inflight[id]);
    fcountJob.pending = pending;
    fcountJob.done = 0;
    fcountJob.total = pending.length;
    fcountJob.failed = 0;
    fcountJob.paused = false;
    fcountJob.limit = FCOUNT_CONCURRENCY;
    fcountJob.attempts = Object.create(null);
    fcountJob.running = pending.length > 0;
    if (!pending.length) {
      emitFcount('done');
      return friendCountJobState();
    }
    runFriendCount(++fcountJob.gen);
    return friendCountJobState();
  }

  function pauseFriendCountJob() {
    if (!fcountJob.running) return friendCountJobState();
    fcountJob.paused = true;
    fcountJob.gen++;
    fcountJob.running = false;
    fcountJob.pending = [];
    emitFcount('pause');
    return friendCountJobState();
  }

  function mapGames(raw) {
    return (raw || []).map((game) => ({
      appid: game.appid,
      name: game.name || ('App ' + game.appid),
      playtime_forever: game.playtime_forever || 0,
      playtime_2weeks: game.playtime_2weeks || 0,
      img_icon_url: game.img_icon_url || '',
      rtime_last_played: game.rtime_last_played || 0,
    }));
  }

  function peekGames(steamId) {
    const value = get('games:' + steamId);
    if (!value || !Array.isArray(value.games)) return null;
    return value;
  }

  function putGames(steamId, games, total) {
    const list = Array.isArray(games) ? games : [];
    libVersion++;
    return set('games:' + steamId, {
      games: list,
      total: total != null ? total : list.length,
      updatedAt: Date.now(),
    });
  }

  function peekRecent(steamId) {
    const value = get('recent:' + steamId);
    if (!value || !Array.isArray(value.games)) return null;
    return value;
  }

  function putRecent(steamId, games) {
    return set('recent:' + steamId, { games: games || [], updatedAt: Date.now() });
  }

  function dayKeyOf(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // 游玩快照：每人每天最多一条（当日累计总时长），热力图用相邻两天差值还原每日增量
  function recordSnap(steamId) {
    const games = peekGames(steamId);
    if (!games) return;
    const total = games.games.reduce((sum, game) => sum + (game.playtime_forever || 0), 0);
    const snaps = get('snaps') || {};
    const arr = snaps[steamId] || (snaps[steamId] = []);
    const key = dayKeyOf(Date.now());
    const last = arr[arr.length - 1];
    if (last && last.d === key) last.m = total;
    else {
      arr.push({ d: key, m: total });
      if (arr.length > 21) arr.splice(0, arr.length - 21);
    }
    set('snaps', snaps);
  }

  // 游戏库私密/拉取失败标记：GetOwnedGames 对私密资料返回空 response
  function markLibPrivate(steamId, isPrivate) {
    const map = get('libpriv') || {};
    if (isPrivate) {
      if (!map[steamId]) { map[steamId] = 1; set('libpriv', map); }
    } else if (map[steamId]) {
      delete map[steamId];
      set('libpriv', map);
    }
  }

  function ownLevelCached() {
    const id = myId();
    if (!/^\d{17}$/.test(id || '')) return null;
    const level = getLevels()[id];
    return level == null ? null : Number(level);
  }

  function friendLimitEstimate(level) {
    if (level == null) return null;
    return Math.min(2000, 300 + level * 5);
  }

  function gameIconUrl(appid, icon) {
    return icon ? 'https://media.steampowered.com/steamcommunity/public/images/apps/' + appid + '/' + icon + '.jpg' : '';
  }

  async function fetchOwned(steamId) {
    if (!hasKey() || !steamId) return null;
    const data = await fetchJson(apiUrl('/IPlayerService/GetOwnedGames/v0001/', {
      steamid: steamId, include_appinfo: 1, include_played_free_games: 1, format: 'json',
    }), 25000);
    const response = data && data.response;
    if (!response || (response.games == null && response.game_count == null)) return null;
    const games = mapGames(response.games || []);
    return putGames(steamId, games, response.game_count != null ? response.game_count : games.length);
  }

  async function fetchRecent(steamId) {
    if (!hasKey() || !steamId) return null;
    const data = await fetchJson(apiUrl('/IPlayerService/GetRecentlyPlayedGames/v0001/', {
      steamid: steamId, format: 'json', count: 0,
    }));
    const response = data && data.response;
    if (!response) return null;
    const saved = putRecent(steamId, mapGames(response.games || []));
    recordSnap(steamId);
    return saved;
  }

  function friendName(steamId) {
    if (steamId === myId()) return '我';
    const roster = loadRoster();
    const found = roster && (roster.friends || []).find((friend) => friend.steamid === steamId);
    if (found) return found.personaname || steamId;
    if (roster && roster.own && roster.own.steamid === steamId) return roster.own.personaname || '我';
    return steamId;
  }

  function comparePair(leftId, rightId) {
    const left = peekGames(leftId);
    const right = peekGames(rightId);
    if (!left || !right) return null;
    return comparePairLists(left.games, right.games, { myTotal: left.total, friendTotal: right.total });
  }

  function compareMany(ids) {
    const unique = [];
    (ids || []).forEach((id) => { if (id && unique.indexOf(id) === -1) unique.push(id); });
    const picked = unique.slice(0, 4);
    const missing = [];
    const entries = [];
    picked.forEach((id) => {
      const games = peekGames(id);
      if (!games) missing.push(id);
      else entries.push({ steamid: id, name: friendName(id), games: games.games });
    });
    const compared = compareManyLists(entries);
    compared.missing = missing;
    return compared;
  }

  function indexStats() {
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    let indexed = 0;
    let recent = 0;
    friends.forEach((friend) => {
      if (peekGames(friend.steamid)) indexed++;
      if (peekRecent(friend.steamid)) recent++;
    });
    return { indexed, recent, total: friends.length, failed: libJob.failed };
  }

  function libraryJobState() {
    const stats = indexStats();
    return {
      running: libJob.running,
      paused: libJob.paused,
      done: libJob.done,
      total: libJob.total,
      failed: libJob.failed,
      indexed: stats.indexed,
      rosterTotal: stats.total,
      recent: stats.recent,
    };
  }

  function emitLib(phase) {
    if (typeof libJob.onProgress !== 'function') return;
    try { libJob.onProgress(Object.assign({ phase }, libraryJobState())); }
    catch (e) { /* 忽略界面错误 */ }
  }

  async function indexOne(id) {
    let failed = false;
    if (!peekGames(id)) {
      try {
        const saved = await fetchOwned(id);
        if (!saved) failed = true;
      } catch (e) {
        const tries = (libJob.attempts[id] || 0) + 1;
        libJob.attempts[id] = tries;
        if ((e && e.status) === 429 && tries <= 3) {
          libJob.limit = Math.max(1, Math.floor(libJob.limit / 2));
          libJob.pending.unshift(id);
          await sleep(1200 * tries);
          return;
        }
        failed = true;
      }
      markLibPrivate(id, failed);
    }
    if (!failed && !peekRecent(id)) {
      try { await fetchRecent(id); }
      catch (e) {
        if ((e && e.status) === 429) {
          libJob.limit = Math.max(1, Math.floor(libJob.limit / 2));
          await sleep(1200);
        }
      }
    }
    if (failed) libJob.failed++;
    libJob.done++;
    emitLib('tick');
  }

  async function runLibrary(gen) {
    const active = new Set();
    while (gen === libJob.gen) {
      while (!libJob.paused && active.size < libJob.limit && libJob.pending.length && gen === libJob.gen) {
        const id = libJob.pending.shift();
        const task = indexOne(id).finally(() => active.delete(task));
        active.add(task);
      }
      if (!libJob.pending.length && active.size === 0) break;
      if (active.size) await Promise.race(Array.from(active));
      else await sleep(120);
    }
    if (gen !== libJob.gen) return;
    libJob.running = false;
    libJob.paused = false;
    emitLib('done');
  }

  function libraryTargets() {
    const roster = loadRoster();
    const ids = ((roster && roster.friends) || [])
      .map((friend) => friend.steamid)
      .filter((id) => !peekGames(id) || !peekRecent(id));
    const self = myId();
    if (self && (!peekGames(self) || !peekRecent(self)) && ids.indexOf(self) === -1) ids.unshift(self);
    return ids;
  }

  function startLibraryIndexJob(onProgress) {
    if (libJob.running) return libraryJobState();
    if (!hasKey()) return libraryJobState();
    const pending = libraryTargets();
    libJob.pending = pending;
    libJob.done = 0;
    libJob.total = pending.length;
    libJob.failed = 0;
    libJob.paused = false;
    libJob.limit = LIBRARY_CONCURRENCY;
    libJob.attempts = Object.create(null);
    libJob.onProgress = onProgress || libJob.onProgress;
    libJob.running = pending.length > 0;
    if (!pending.length) {
      emitLib('done');
      return libraryJobState();
    }
    runLibrary(++libJob.gen);
    emitLib('tick');
    return libraryJobState();
  }

  function pauseLibraryIndexJob() {
    if (!libJob.running) return libraryJobState();
    libJob.paused = true;
    emitLib('pause');
    return libraryJobState();
  }

  function resumeLibraryIndexJob() {
    if (!libJob.paused) return libraryJobState();
    libJob.paused = false;
    libJob.running = true;
    emitLib('tick');
    return libraryJobState();
  }

  function rank(kind) {
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const levels = getLevels();
    const now = Date.now();
    const stats = indexStats();
    if (kind === 'days') {
      const rows = sortFriends(friends, 'days', { now }).map((friend) => {
        const days = friendDays(friend.friend_since, now);
        return rowOf(friend, days, days == null ? '未知' : (days + ' 天'));
      });
      return { kind, rows, indexed: friends.length, total: friends.length };
    }
    if (kind === 'status') {
      const rows = sortFriends(friends, 'status', { now }).map((friend) => {
        const label = isInGame(friend) ? ('游戏中 · ' + friend.gameextrainfo) : (friend.personastate > 0 ? '在线' : '离线');
        return rowOf(friend, statusRank(friend), label);
      });
      return { kind, rows, indexed: friends.length, total: friends.length };
    }
    if (kind === 'level') {
      const rows = sortFriends(friends, 'level', { levels, now }).map((friend) => {
        const level = levels[friend.steamid];
        return rowOf(friend, level == null ? null : level, level == null ? '未缓存' : ('Lv.' + level));
      });
      return { kind, rows, indexed: friends.filter((friend) => levels[friend.steamid] != null).length, total: friends.length };
    }
    if (kind === 'recent2w') {
      const rows = [];
      friends.forEach((friend) => {
        const recent = peekRecent(friend.steamid);
        if (!recent) return;
        const minutes = recent.games.reduce((sum, game) => sum + (game.playtime_2weeks || 0), 0);
        rows.push(rowOf(friend, minutes, formatHours(minutes)));
      });
      rows.sort((a, b) => b.value - a.value);
      return { kind, rows, indexed: stats.recent, total: stats.total };
    }
    const rows = [];
    friends.forEach((friend) => {
      const games = peekGames(friend.steamid);
      if (!games) return;
      if (kind === 'playtime') {
        const minutes = sumMinutes(games.games);
        rows.push(rowOf(friend, minutes, formatHours(minutes)));
      } else {
        const count = games.total != null ? games.total : games.games.length;
        rows.push(rowOf(friend, count, count + ' 款'));
      }
    });
    rows.sort((a, b) => b.value - a.value);
    return { kind: kind === 'playtime' ? 'playtime' : 'gameCount', rows, indexed: stats.indexed, total: stats.total };
  }

  function rowOf(friend, value, label) {
    return {
      steamid: friend.steamid,
      name: friend.personaname || friend.steamid,
      avatar: friend.avatar || '',
      value,
      label,
    };
  }

  function formatHours(minutes) {
    return (Math.round((minutes || 0) / 60 * 10) / 10) + ' 小时';
  }

  function rankGame(appid) {
    const target = Number(appid);
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const rows = [];
    let indexed = 0;
    let name = '';
    friends.forEach((friend) => {
      const games = peekGames(friend.steamid);
      if (!games) return;
      indexed++;
      const hit = games.games.find((game) => Number(game.appid) === target);
      if (!hit) return;
      if (!name && hit.name) name = hit.name;
      rows.push({ steamid: friend.steamid, name: friend.personaname || friend.steamid, avatar: friend.avatar || '', minutes: hit.playtime_forever || 0 });
    });
    rows.sort((a, b) => b.minutes - a.minutes);
    return { appid: target, name, rows, indexed, total: friends.length };
  }

  function searchGames(query, limit) {
    const q = String(query || '').trim().toLowerCase();
    if (q.length < 2 && !/^\d+$/.test(q)) return [];
    const max = limit || 12;
    const seen = new Map();
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    for (let i = 0; i < friends.length && seen.size < max; i++) {
      const games = peekGames(friends[i].steamid);
      if (!games) continue;
      for (let j = 0; j < games.games.length && seen.size < max; j++) {
        const game = games.games[j];
        const appid = Number(game.appid);
        if (seen.has(appid)) continue;
        const name = game.name || '';
        if (String(appid) === q || name.toLowerCase().includes(q)) seen.set(appid, { appid, name });
      }
    }
    return Array.from(seen.values());
    }

    // ==================== 深度大盘聚合（只读缓存，不发请求）====================
    const DASH_HEAT_DAYS = 14;
    const DASH_HEAT_ROWS = 12;
    const DASH_HOT_TOP = 8;
    const DASH_RECENT_TOP = 10;
    const DASH_FCOUNT_TOP = 12;

    function dashHeatSeries(snapsArr, days) {
      // 每天的累计值 = 当天或之前最近一次快照；相邻差值即当日增量（首日无基线为 null）
      const cum = days.map((day) => {
        let value = null;
        for (let i = 0; i < snapsArr.length; i++) {
          if (snapsArr[i].d <= day.key) value = snapsArr[i].m;
          else break;
        }
        return value;
      });
      return cum.map((cur, i) => {
        if (cur == null) return null;
        const prev = i > 0 ? cum[i - 1] : null;
        if (prev == null) return null;
        return Math.max(0, cur - prev);
      });
    }

    function dashAggregate() {
      const roster = loadRoster();
      const friends = (roster && roster.friends) || [];
      const now = Date.now();
      const kpis = computeKpi(friends, getVac(), now);
      const ownLevel = ownLevelCached();
      const limit = friendLimitEstimate(ownLevel);
      const priv = get('libpriv') || {};

      let recent2wMinutes = 0;
      let publicCount = 0;
      let privateCount = 0;
      const recentRank = [];
      const hotMap = new Map();
      const heatPool = [];

      friends.forEach((friend) => {
        const games = peekGames(friend.steamid);
        if (games) publicCount++;
        else if (priv[friend.steamid]) privateCount++;
        const recent = peekRecent(friend.steamid);
        if (!recent) return;
        let minutes = 0;
        const perGame = new Map();
        (recent.games || []).forEach((game) => {
          const m2 = game.playtime_2weeks || 0;
          if (!m2) return;
          minutes += m2;
          const hit = perGame.get(game.appid) || {
            appid: game.appid, name: game.name, minutes: 0, players: 0, icon: game.img_icon_url || '',
          };
          hit.minutes += m2;
          perGame.set(game.appid, hit);
        });
        if (!minutes) return;
        recent2wMinutes += minutes;
        recentRank.push({
          steamid: friend.steamid,
          name: friend.personaname || friend.steamid,
          avatar: friend.avatar || '',
          minutes,
          topGames: Array.from(perGame.values()).sort((a, b) => b.minutes - a.minutes).slice(0, 3)
            .map((game) => ({ appid: game.appid, name: game.name, minutes: game.minutes, icon: gameIconUrl(game.appid, game.icon) })),
        });
        perGame.forEach((game) => {
          const hot = hotMap.get(game.appid) || {
            appid: game.appid, name: game.name, minutes: 0, players: 0, icon: gameIconUrl(game.appid, game.icon),
          };
          hot.minutes += game.minutes;
          hot.players += 1;
          hotMap.set(game.appid, hot);
        });
        heatPool.push({
          steamid: friend.steamid,
          name: friend.personaname || friend.steamid,
          avatar: friend.avatar || '',
          minutes,
        });
      });

      recentRank.sort((a, b) => b.minutes - a.minutes);

      const hotRows = Array.from(hotMap.values()).sort((a, b) => b.minutes - a.minutes);
      const hotGames = hotRows.slice(0, DASH_HOT_TOP).map((game) => ({
        appid: game.appid, name: game.name, minutes: game.minutes, players: game.players, icon: gameIconUrl(game.appid, game.icon),
      }));
      if (hotRows.length > DASH_HOT_TOP) {
        const rest = hotRows.slice(DASH_HOT_TOP);
        hotGames.push({
          appid: 0, name: '其他 ' + rest.length + ' 款', minutes: rest.reduce((sum, game) => sum + game.minutes, 0),
          players: rest.reduce((max, game) => Math.max(max, game.players), 0), icon: '',
        });
      }

      const days = [];
      for (let i = DASH_HEAT_DAYS - 1; i >= 0; i--) {
        const ts = now - i * DAY_MS;
        const d = new Date(ts);
        days.push({ key: dayKeyOf(ts), label: (d.getMonth() + 1) + '/' + d.getDate() });
      }
      const snaps = get('snaps') || {};
      const heatRows = heatPool.sort((a, b) => b.minutes - a.minutes).slice(0, DASH_HEAT_ROWS)
        .map((friend) => ({
          steamid: friend.steamid, name: friend.name, avatar: friend.avatar,
          cells: dashHeatSeries(snaps[friend.steamid] || [], days),
        }));
      let heatMax = 0;
      heatRows.forEach((row) => row.cells.forEach((value) => { if (value != null && value > heatMax) heatMax = value; }));

      seedFriendCounts();
      const counts = get('fcount') || {};
      const friendsRank = [];
      friends.forEach((friend) => {
        const hit = counts[friend.steamid];
        if (!hit || hit.p || !(hit.n > 0)) return;
        friendsRank.push({
          steamid: friend.steamid, name: friend.personaname || friend.steamid,
          avatar: friend.avatar || '', count: hit.n,
        });
      });
      friendsRank.sort((a, b) => b.count - a.count);

      return {
        kpis,
        limit,
        ownLevel,
        recent2wMinutes,
        publicCount,
        privateCount,
        coverage: indexStats(),
        recentRank: recentRank.slice(0, DASH_RECENT_TOP),
        hotGames,
        hotTotalMinutes: recent2wMinutes,
        hotKinds: hotMap.size,
        heat: { days, rows: heatRows, max: heatMax },
        friendsRank: friendsRank.slice(0, DASH_FCOUNT_TOP),
        generatedAt: now,
      };
    }

  // ==================== 玩家画像引擎（v2.0.0）====================
  //
  // 口径移植自 data-hub/src/profile.js（规范见 docs/private-database-design.md §4.10）。
  // 浏览器端与库端的三处差异——都写在输出的 basis 字段里，不藏：
  //   ① 时长证据：库端要从多个快照源里挑「有时长证据」的子集；浏览器端 GetOwnedGames
  //      是 Steam 权威单源，库内条目天然带时长 → 分母 = 游戏条目数（类型未知时按游戏算）。
  //   ② 消费指数：库端用 spend 表（真实消费流水）；浏览器端拿不到流水，改用
  //      「库存挂牌原价合计」做 proxy → 分数口径不同，标 proxy。
  //   ③ 被冷落的神作：库端好评率来自 appdetails 全量快照；浏览器端按需拉 appreviews，
  //      只给吃灰榜头部补全 → 仍是「已覆盖部分的榜单」，并给出覆盖率。
  //
  // 三条总纪律（与库端一致）：
  //   ① 时长证据不足时返回 null + reason，绝不把「数据缺失」当成「一次没玩」；
  //   ② 价格类指标用当前挂牌价（proxy），不是历史实付价；
  //   ③ 时间基准是快照时刻，不是墙上时钟。

  const PLAYTIME_TIERS = [
    { key: 'unopened', label: '原封不动', emoji: '📦', minMin: 0, maxMin: 0, hint: '0 小时 · 买来没打开过' },
    { key: 'unsealed', label: '拆了个封', emoji: '🔧', minMin: 1, maxMin: 59, hint: '不足 1 小时 · 开了没玩透' },
    { key: 'dipped', label: '试了下水', emoji: '💧', minMin: 60, maxMin: 299, hint: '1 ~ 5 小时 · 试过味道' },
    { key: 'serious', label: '认真谈过', emoji: '🤝', minMin: 300, maxMin: 1199, hint: '5 ~ 20 小时 · 认真投入过' },
    { key: 'regular', label: '正经玩家', emoji: '🎯', minMin: 1200, maxMin: 5999, hint: '20 ~ 100 小时 · 常规操作' },
    { key: 'resident', label: '过日子', emoji: '🏠', minMin: 6000, maxMin: 29999, hint: '100 ~ 500 小时 · 长线常驻' },
    { key: 'immersed', label: '住进去了', emoji: '🛋️', minMin: 30000, maxMin: Infinity, hint: '500 小时以上 · 彻底住下' },
  ];

  /** 稀有度分档（行为极值分，不是人群百分位） */
  const RARITY_TIERS = [
    { key: 'SSR', min: 85, label: '传说' },
    { key: 'SR', min: 70, label: '史诗' },
    { key: 'R', min: 55, label: '稀有' },
    { key: 'N', min: 0, label: '普通' },
  ];

  /** 画像 6 维：行为维（囤货/深度/活跃）决定称号与稀有度；规模/钱包/成就维只做参考标签 */
  const PERSONA_DIMENSIONS = [
    { key: 'hoarding', label: '囤货指数', kind: 'behavior' },
    { key: 'depth', label: '深度指数', kind: 'behavior' },
    { key: 'activity', label: '活跃指数', kind: 'behavior' },
    { key: 'breadth', label: '广度指数', kind: 'scale' },
    { key: 'spend', label: '消费指数', kind: 'wallet' },
    { key: 'ach', label: '成就品味', kind: 'ach' },
  ];

  /** 广度指数锚点：库规模 → 0~100 */
  const BREADTH_ANCHORS = [[30, 10], [100, 30], [300, 50], [1000, 70], [3000, 85], [10000, 100]];
  /** 消费指数锚点：金额 → 0~100（浏览器端用库存原价合计做 proxy） */
  const SPEND_ANCHORS = [[500, 10], [2000, 30], [5000, 50], [15000, 70], [40000, 85], [100000, 100]];

  const PROFILE_WINDOW_DAYS = 14;
  const PROFILE_ACTIVITY_FULL_HOURS = 40;
  const NEGLECTED_RATING_MIN = 90;
  const NEGLECTED_REVIEWS_MIN = 1000;
  const PROFILE_TOP_N = 15;
  const PRICE_TTL = 24 * 60 * 60 * 1000;
  const PRICE_BATCH = 100;
  const PRICE_CONCURRENCY = 3;
  const REVIEW_TTL = 7 * 24 * 60 * 60 * 1000;
  const REVIEW_CONCURRENCY = 4;
  const REVIEW_CAP = 60;

  function r1(v) { return Math.round(Number(v) * 10) / 10; }
  function r2(v) { return Math.round(Number(v) * 100) / 100; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  /** 中位数（线性插值；输入需已排序） */
  function medianOf(sorted) {
    if (!sorted.length) return null;
    if (sorted.length === 1) return sorted[0];
    const idx = (sorted.length - 1) * 0.5;
    const lo = Math.floor(idx);
    const hi = Math.ceil(idx);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
  }

  /** 分段线性插值（log10 轴）；anchors = [[x, score], ...] 按 x 递增 */
  function logAnchor(value, anchors) {
    if (!(value > 0)) return anchors[0][1];
    const lv = Math.log10(value);
    for (let i = 0; i < anchors.length - 1; i++) {
      const x0 = anchors[i][0];
      const s0 = anchors[i][1];
      const x1 = anchors[i + 1][0];
      const s1 = anchors[i + 1][1];
      if (lv >= Math.log10(x0) && lv <= Math.log10(x1)) {
        const t = (lv - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0));
        return s0 + (s1 - s0) * t;
      }
    }
    return value <= anchors[0][0] ? anchors[0][1] : anchors[anchors.length - 1][1];
  }

  // ------------------------- 价格层 -------------------------
  // IStoreBrowseService/GetItems：100 appid/批、匿名可用，一次拿到名称/现价/原价/类型。
  // 缓存键 'prices' → { [appid]: { n, f, o, d, t, fr, ts } }（n=名称 f=现价 o=原价 d=折扣 t=类型 fr=是否免费）

  const priceJob = {
    running: false, paused: false, done: 0, total: 0, failed: 0,
    pending: [], limit: PRICE_CONCURRENCY, onProgress: null, gen: 0,
  };
  const reviewJob = {
    running: false, paused: false, done: 0, total: 0, failed: 0,
    pending: [], limit: REVIEW_CONCURRENCY, onProgress: null, gen: 0,
  };

  function priceMap() { return get('prices') || {}; }

  function priceOf(appid) {
    const hit = priceMap()[String(appid)];
    return hit || null;
  }

  function putPrices(patch) {
    const map = priceMap();
    let changed = false;
    Object.keys(patch || {}).forEach((key) => {
      map[key] = patch[key];
      changed = true;
    });
    if (changed) set('prices', map);
    return map;
  }

  function priceCoverage(appids) {
    const map = priceMap();
    let priced = 0;
    let total = 0;
    (appids || []).forEach((appid) => {
      total++;
      const hit = map[String(appid)];
      if (hit && (hit.o > 0 || hit.fr)) priced++;
    });
    return { priced, total, pct: total ? r1((priced / total) * 100) : 0 };
  }

  /** 需要拉价的 appid（缺缓存或过期） */
  function priceTargets(steamId) {
    const record = peekGames(steamId);
    if (!record) return [];
    const map = priceMap();
    const now = Date.now();
    const out = [];
    const seen = Object.create(null);
    (record.games || []).forEach((game) => {
      const key = String(game.appid);
      if (seen[key]) return;
      seen[key] = 1;
      const hit = map[key];
      if (hit && (now - (hit.ts || 0)) < PRICE_TTL) return;
      out.push(Number(game.appid));
    });
    return out;
  }

  /** 解析 GetItems 单个 store_item */
  function parseStoreItem(item) {
    if (!item || !item.appid) return null;
    const bpo = item.best_purchase_option || null;
    let final = 0;
    let original = 0;
    let discount = 0;
    if (bpo) {
      final = (Number(bpo.final_price_in_cents) || 0) / 100;
      original = (Number(bpo.original_price_in_cents) || 0) / 100;
      discount = Number(bpo.discount_pct || bpo.bundle_discount_pct || 0);
      if (!isFinite(final) || final < 0) final = 0;
      if (!isFinite(original) || original < 0) original = 0;
      if (!isFinite(discount) || discount < 0 || discount > 100) discount = 0;
      if (discount > 0 && discount < 100 && original <= final) original = final / (1 - discount / 100);
      if (original <= 0) original = final;
    }
    const isFree = item.is_free === true || (final === 0 && discount === 0);
    return {
      n: item.name ? String(item.name) : '',
      f: r2(final),
      o: r2(original),
      d: discount,
      t: typeof item.type === 'number' ? item.type : null,
      fr: isFree,
      ts: Date.now(),
    };
  }

  /** 拉一批价格（100/批） */
  async function fetchPriceBatch(appids) {
    const input = {
      ids: appids.map((id) => ({ appid: Number(id) })),
      context: { language: 'schinese', country_code: 'cn', steam_realm: 1 },
      data_request: { include_release: false, include_all_purchase_options: true },
    };
    const url = 'https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json='
      + encodeURIComponent(JSON.stringify(input));
    const resp = await fetchJson(url, 20000);
    const items = (resp && resp.response && resp.response.store_items) || [];
    const patch = {};
    items.forEach((item) => {
      if (!item || !item.appid) return;
      if (item.success !== undefined && item.success !== 1 && item.success !== true) return;
      const parsed = parseStoreItem(item);
      if (parsed) patch[String(item.appid)] = parsed;
    });
    if (Object.keys(patch).length) putPrices(patch);
    return Object.keys(patch).length;
  }

  function emitPrice(phase) {
    if (priceJob.onProgress) {
      try { priceJob.onProgress(priceJobState(), phase); } catch (e) { /* 进度回调失败不阻断 */ }
    }
  }

  function priceJobState() {
    return {
      running: priceJob.running,
      paused: priceJob.paused,
      done: priceJob.done,
      total: priceJob.total,
      failed: priceJob.failed,
      pending: priceJob.pending.length,
    };
  }

  async function priceOne(chunk, gen) {
    if (gen !== priceJob.gen) return;
    try {
      await fetchPriceBatch(chunk);
    } catch (e) {
      priceJob.failed += chunk.length;
    }
    priceJob.done += chunk.length;
    if (gen === priceJob.gen) emitPrice('progress');
  }

  async function runPrice(gen) {
    while (priceJob.pending.length && gen === priceJob.gen) {
      const chunk = priceJob.pending.shift();
      await priceOne(chunk, gen);
    }
    if (gen !== priceJob.gen) return;
    priceJob.running = false;
    emitPrice('done');
  }

  /** 开始补价格（用户动作，不在打开时自动跑） */
  function startPriceJob(steamId, onProgress) {
    const targets = priceTargets(steamId);
    if (!targets.length) {
      priceJob.onProgress = onProgress || null;
      priceJobState();
      if (priceJob.onProgress) priceJob.onProgress(priceJobState(), 'done');
      return priceJobState();
    }
    const chunks = [];
    for (let i = 0; i < targets.length; i += PRICE_BATCH) {
      chunks.push(targets.slice(i, i + PRICE_BATCH));
    }
    priceJob.running = true;
    priceJob.paused = false;
    priceJob.done = 0;
    priceJob.failed = 0;
    priceJob.total = targets.length;
    priceJob.pending = chunks;
    priceJob.onProgress = onProgress || null;
    emitPrice('start');
    runPrice(++priceJob.gen);
    return priceJobState();
  }

  function pausePriceJob() {
    if (!priceJob.running) return priceJobState();
    priceJob.paused = true;
    priceJob.gen++;
    priceJob.running = false;
    priceJob.pending = [];
    emitPrice('pause');
    return priceJobState();
  }

  // ------------------------- 评测层 -------------------------
  // store.steampowered.com/appreviews/<appid>?json=1 —— 拿好评率与评测总量。
  // 只给吃灰榜头部补全（全库逐个拉太重），因此榜单永远是「已覆盖部分的榜单」。

  function reviewMap() { return get('reviews') || {}; }

  function reviewOf(appid) {
    const hit = reviewMap()[String(appid)];
    return hit || null;
  }

  function putReviews(patch) {
    const map = reviewMap();
    let changed = false;
    Object.keys(patch || {}).forEach((key) => {
      map[key] = patch[key];
      changed = true;
    });
    if (changed) set('reviews', map);
    return map;
  }

  async function fetchReviewOne(appid) {
    const url = 'https://store.steampowered.com/appreviews/' + appid
      + '?json=1&language=all&purchase_type=all&num_per_page=0&filter=summary';
    const resp = await fetchJson(url, 15000);
    const summary = (resp && resp.query_summary) || null;
    if (!summary) return null;
    const positive = Number(summary.total_positive) || 0;
    const negative = Number(summary.total_negative) || 0;
    const total = positive + negative;
    if (!total) return null;
    return {
      r: Math.round((positive / total) * 1000) / 10,
      c: Number(summary.total_reviews) || total,
      ts: Date.now(),
    };
  }

  function emitReview(phase) {
    if (reviewJob.onProgress) {
      try { reviewJob.onProgress(reviewJobState(), phase); } catch (e) { /* 进度回调失败不阻断 */ }
    }
  }

  function reviewJobState() {
    return {
      running: reviewJob.running,
      paused: reviewJob.paused,
      done: reviewJob.done,
      total: reviewJob.total,
      failed: reviewJob.failed,
      pending: reviewJob.pending.length,
    };
  }

  async function reviewOne(appid, gen) {
    if (gen !== reviewJob.gen) return;
    try {
      const hit = await fetchReviewOne(appid);
      if (hit) putReviews({ [String(appid)]: hit });
      else reviewJob.failed++;
    } catch (e) {
      reviewJob.failed++;
    }
    reviewJob.done++;
    if (gen === reviewJob.gen) emitReview('progress');
  }

  async function runReview(gen) {
    while (reviewJob.pending.length && gen === reviewJob.gen) {
      const batch = reviewJob.pending.splice(0, reviewJob.limit);
      await Promise.all(batch.map((appid) => reviewOne(appid, gen)));
    }
    if (gen !== reviewJob.gen) return;
    reviewJob.running = false;
    emitReview('done');
  }

  /** 评测缓存是否新鲜 */
  function reviewFresh(appid) {
    const hit = reviewOf(appid);
    if (!hit) return false;
    return (Date.now() - (hit.ts || 0)) < REVIEW_TTL;
  }

  /** 补评测（默认只补吃灰榜头部 REVIEW_CAP 条） */
  function startReviewJob(appids, onProgress, cap) {
    const limit = Math.max(1, cap || REVIEW_CAP);
    const map = reviewMap();
    const now = Date.now();
    const todo = [];
    const seen = Object.create(null);
    (appids || []).forEach((appid) => {
      const key = String(appid);
      if (seen[key]) return;
      seen[key] = 1;
      const hit = map[key];
      if (hit && (now - (hit.ts || 0)) < REVIEW_TTL) return;
      todo.push(Number(appid));
      if (todo.length >= limit) return;
    });
    if (!todo.length) {
      reviewJob.onProgress = onProgress || null;
      if (reviewJob.onProgress) reviewJob.onProgress(reviewJobState(), 'done');
      return reviewJobState();
    }
    reviewJob.running = true;
    reviewJob.paused = false;
    reviewJob.done = 0;
    reviewJob.failed = 0;
    reviewJob.total = todo.length;
    reviewJob.pending = todo;
    reviewJob.onProgress = onProgress || null;
    emitReview('start');
    runReview(++reviewJob.gen);
    return reviewJobState();
  }

  function pauseReviewJob() {
    if (!reviewJob.running) return reviewJobState();
    reviewJob.paused = true;
    reviewJob.gen++;
    reviewJob.running = false;
    reviewJob.pending = [];
    emitReview('pause');
    return reviewJobState();
  }

  // ------------------------- 画像聚合（纯读缓存，不发请求）-------------------------

  /**
   * 库基线：把 games:<steamid> 缓存 + 价格缓存拼成画像引擎的输入。
   * @returns {object|null} null = 这个人还没有游戏库缓存
   */
  function profileBaseline(steamId) {
    const record = peekGames(steamId);
    if (!record) return null;
    const prices = priceMap();
    const entries = record.games || [];
    const rows = [];
    let typedKnown = 0;
    let freeGames = 0;
    let minutes = 0;
    let minutes2weeks = 0;
    let has2weeks = 0;
    let played = 0;
    let neverPlayed = 0;
    entries.forEach((game) => {
      const price = prices[String(game.appid)] || null;
      const type = price && price.t != null ? price.t : null;
      if (type != null) typedKnown++;
      // 类型未知时按「游戏」处理（宁可多算一条，也不能凭空少一条）
      const isGame = type == null ? true : (type === 0 || type === 4);
      const row = {
        appid: Number(game.appid),
        name: (price && price.n) || game.name || ('App ' + game.appid),
        minutes: Number(game.playtime_forever) || 0,
        minutes2w: Number(game.playtime_2weeks) || 0,
        lastPlayed: Number(game.rtime_last_played) || 0,
        icon: game.img_icon_url || '',
        type,
        isGame,
        priceFinal: price ? price.f : null,
        priceOriginal: price ? price.o : null,
        isFree: price ? !!price.fr : null,
      };
      rows.push(row);
      if (!isGame) return;
      if (row.isFree) freeGames++;
      minutes += row.minutes;
      if (row.minutes2w > 0) { minutes2weeks += row.minutes2w; has2weeks++; }
      if (row.minutes > 0) played++; else neverPlayed++;
    });
    const gameRows = rows.filter((row) => row.isGame);
    return {
      steamid: steamId,
      name: friendName(steamId),
      asOf: record.updatedAt || Date.now(),
      ownedEntries: entries.length,
      gameRows,
      typedKnown,
      typeCoveragePct: entries.length ? r1((typedKnown / entries.length) * 100) : 0,
      minutes,
      minutes2weeks,
      has2weeks,
      played,
      neverPlayed,
      freeGames,
      hours: r1(minutes / 60),
    };
  }

  /** P2 时长阶梯：只统计游戏条目，分母 = 有效条目数 */
  function computeLadder(baseline) {
    const buckets = PLAYTIME_TIERS.map(() => ({ count: 0, minutes: 0 }));
    baseline.gameRows.forEach((row) => {
      for (let i = 0; i < PLAYTIME_TIERS.length; i++) {
        const tier = PLAYTIME_TIERS[i];
        if (row.minutes >= tier.minMin && (tier.maxMin === Infinity || row.minutes <= tier.maxMin)) {
          buckets[i].count++;
          buckets[i].minutes += row.minutes;
          break;
        }
      }
    });
    const denom = baseline.gameRows.length || 1;
    const tiers = PLAYTIME_TIERS.map((tier, i) => ({
      key: tier.key,
      label: tier.label,
      emoji: tier.emoji,
      hint: tier.hint,
      minMinutes: tier.minMin,
      maxMinutes: tier.maxMin === Infinity ? null : tier.maxMin,
      count: buckets[i].count,
      pct: r1((buckets[i].count / denom) * 100),
      hours: r1(buckets[i].minutes / 60),
    }));
    const never = tiers[0].count;
    return {
      tiers,
      totalGames: baseline.gameRows.length,
      ownedEntries: baseline.ownedEntries,
      measuredGames: baseline.gameRows.length,
      unknownGames: 0,
      totalHours: baseline.hours,
      neverPlayed: never,
      neverPlayedPct: r1((never / denom) * 100),
      openedEver: baseline.played,
      openedEverPct: r1((baseline.played / denom) * 100),
      basis: '分母 = 库内 ' + baseline.gameRows.length + ' 款游戏条目'
        + (baseline.typedKnown < baseline.ownedEntries
          ? '（总条目 ' + baseline.ownedEntries + '，已识别类型 ' + baseline.typedKnown + '，DLC 等已剔除）'
          : '')
        + '；Steam 的 GetOwnedGames 是权威单源，库内条目天然带时长证据，不存在「时长未知」档',
      evidence: baseline.gameRows.length ? 'complete' : 'missing',
    };
  }

  /** 总体库存概览：原价 / 现价 / 每小时价值 */
  function computeStock(baseline) {
    let originalSum = 0;
    let currentSum = 0;
    let priced = 0;
    let freeGames = 0;
    baseline.gameRows.forEach((row) => {
      if (row.priceOriginal != null && row.priceOriginal > 0) {
        originalSum += row.priceOriginal;
        priced++;
      }
      if (row.priceFinal != null && row.priceFinal > 0) currentSum += row.priceFinal;
      if (row.isFree) freeGames++;
    });
    const total = baseline.gameRows.length || 0;
    const originalTotal = r2(originalSum);
    const hours = baseline.minutes / 60;
    const coveragePct = total ? r1((priced / total) * 100) : 0;
    return {
      stockValueCny: originalTotal,
      stockValueBasis: '库内游戏「当前挂牌原价」之和（proxy，非历史实付价）',
      pricedGames: priced,
      pricedCoveragePct: coveragePct,
      currentValueCny: r2(currentSum),
      freeGames,
      totalHours: r1(hours),
      valuePerHourCny: hours > 0 ? r2(originalTotal / hours) : null,
      valuePerHourBasis: coveragePct < 100
        ? '分母含全部 ' + total + ' 款游戏时长，分子只覆盖 ' + priced + ' 款（' + coveragePct + '%）—— 是**下界**'
        : '全部在库游戏均有原价记录',
    };
  }

  /** P3 清灰倒计时：三级降级 exact → estimated → unavailable */
  function computeCountdown(baseline) {
    const windowDays = PROFILE_WINDOW_DAYS;
    const asOf = baseline.asOf;
    const out = {
      windowDays,
      asOf: new Date(asOf).toISOString(),
      status: 'unavailable',
      method: null,
      confidence: null,
      dailyMinutes: null,
      demandHours: null,
      remainingHours: null,
      remainingGames: baseline.neverPlayed,
      etaDays: null,
      etaDate: null,
      hoursPerUnopenedGame: null,
      demandCoveragePct: null,
      reason: null,
    };
    if (!baseline.gameRows.length) {
      out.reason = '库为空';
      return out;
    }
    if (!baseline.neverPlayed) {
      out.status = 'done';
      out.reason = '库内游戏全部都打开过，没有待清的灰';
      return out;
    }

    // ── 需求侧 D ── 浏览器端没有 HLTB 主线时长，用「已玩游戏时长中位数」兜底
    const playedHours = baseline.gameRows
      .filter((row) => row.minutes > 0)
      .map((row) => row.minutes / 60)
      .sort((a, b) => a - b);
    const medianPlayed = medianOf(playedHours);
    const fallbackHours = medianPlayed && medianPlayed > 0 ? medianPlayed : 10;
    const demandHours = baseline.neverPlayed * fallbackHours;
    out.demandHours = r1(demandHours);
    out.hoursPerUnopenedGame = r1(demandHours / Math.max(1, baseline.neverPlayed));
    out.demandBasis = '浏览器端没有 HLTB 主线时长 —— 需求侧按「已玩游戏的时长中位数 × 未开封款数」估算';

    // ── 速度侧 v ──
    let dailyMinutes = null;
    const ratio2w = baseline.gameRows.length ? baseline.has2weeks / baseline.gameRows.length : 0;
    if (baseline.minutes2weeks > 0 && ratio2w >= 0.5) {
      dailyMinutes = baseline.minutes2weeks / windowDays;
      out.status = 'exact';
      out.method = 'playtime_2weeks';
      out.confidence = 'high';
    } else {
      const cutoff = asOf - windowDays * DAY_MS;
      const active = baseline.gameRows.filter((row) => row.lastPlayed > 0 && row.lastPlayed * 1000 >= cutoff);
      if (active.length > 0 && baseline.minutes > 0) {
        dailyMinutes = baseline.minutes / windowDays;
        out.status = 'estimated';
        out.method = 'last_played_window';
        out.confidence = 'low';
        out.reason = '快照前 ' + windowDays + ' 天有 ' + active.length + ' 款玩过，但 playtime_2weeks 覆盖仅 '
          + r1(ratio2w * 100) + '% —— 用「总时长 ÷ 窗口天数」估算，**偏乐观**';
      } else {
        out.reason = '缺 playtime_2weeks（覆盖 ' + r1(ratio2w * 100) + '%）且快照前 ' + windowDays + ' 天无 last_played 记录 —— 无法估算速度';
        out.status = 'unavailable';
        return out;
      }
    }
    out.dailyMinutes = r1(dailyMinutes);
    if (!dailyMinutes || dailyMinutes <= 0) {
      out.status = 'unavailable';
      out.reason = '速度为 0 —— 无法推算倒计时';
      return out;
    }
    const dailyHours = dailyMinutes / 60;
    const etaDays = demandHours / dailyHours;
    out.etaDays = Math.round(etaDays);
    out.etaDate = new Date(asOf + etaDays * DAY_MS).toISOString().slice(0, 10);
    out.remainingHours = r1(demandHours);
    if (out.status === 'exact') out.reason = null;
    return out;
  }

  /** P4 被冷落的神作：未开封 ∧ 好评率 ≥ 90 ∧ 评测数 ≥ 1000 */
  function computeNeglected(baseline, limit) {
    const cap = limit || 60;
    let rated = 0;
    const hits = [];
    baseline.gameRows.forEach((row) => {
      const review = reviewOf(row.appid);
      if (!review) return;
      rated++;
      if (row.minutes > 0) return;
      if (review.r < NEGLECTED_RATING_MIN) return;
      if (review.c < NEGLECTED_REVIEWS_MIN) return;
      hits.push({ row, review });
    });
    hits.sort((a, b) => (b.review.r - a.review.r) || (b.review.c - a.review.c));
    const total = baseline.gameRows.length || 0;
    return {
      criteria: {
        ratingMin: NEGLECTED_RATING_MIN,
        reviewCountMin: NEGLECTED_REVIEWS_MIN,
        mustBeNeverPlayed: true,
      },
      count: hits.length,
      shownCount: Math.min(hits.length, cap),
      truncated: hits.length > cap,
      items: hits.slice(0, cap).map((hit) => ({
        appid: hit.row.appid,
        name: hit.row.name,
        rating: hit.review.r,
        reviewCount: hit.review.c,
        priceCny: hit.row.priceFinal,
        originalPriceCny: hit.row.priceOriginal,
        icon: hit.row.icon,
      })),
      ratingCoveragePct: total ? r1((rated / total) * 100) : 0,
      ratingCoverageNote: total
        ? '好评率按需拉 appreviews，库内仅 ' + rated + '/' + total + ' 款有值（' + r1((rated / total) * 100)
          + '%）—— 本榜是**已覆盖部分的榜单**，不是全库榜单'
        : '库为空',
    };
  }

  /** P5 最亏 / 最值 / 沉默库存（cost per hour） */
  function computeCph(baseline, limit) {
    const topN = limit || PROFILE_TOP_N;
    const played = [];
    const silent = [];
    baseline.gameRows.forEach((row) => {
      const price = row.priceFinal != null && row.priceFinal > 0 ? row.priceFinal : null;
      const original = row.priceOriginal != null && row.priceOriginal > 0 ? row.priceOriginal : null;
      if (row.minutes > 0) {
        if (price == null) return;
        played.push({
          appid: row.appid,
          name: row.name,
          priceCny: price,
          originalPriceCny: original,
          playtimeMinutes: row.minutes,
          playtimeHours: r1(row.minutes / 60),
          costPerHourCny: r2(price / (row.minutes / 60)),
          icon: row.icon,
        });
        return;
      }
      if (original == null) return;
      silent.push({
        appid: row.appid,
        name: row.name,
        priceCny: price,
        originalPriceCny: original,
        playtimeMinutes: 0,
        playtimeHours: 0,
        costPerHourCny: null,
        icon: row.icon,
      });
    });
    played.sort((a, b) => b.costPerHourCny - a.costPerHourCny);
    silent.sort((a, b) => (b.originalPriceCny || 0) - (a.originalPriceCny || 0));
    return {
      basis: 'cph = 当前折后价 ÷ (playtime_min ÷ 60)，价格是**当前挂牌价**（proxy，非实付价）',
      worst: played.slice(0, topN),
      best: played.slice(-topN).reverse(),
      silentStock: silent.slice(0, topN),
      silentStockCount: silent.length,
      silentStockValueCny: r2(silent.reduce((sum, row) => sum + (row.originalPriceCny || 0), 0)),
      pricedPlayedGames: played.length,
    };
  }

  /** P7 五维人格 */
  function scoreHoarding(ladder) {
    if (ladder.evidence === 'missing') {
      return {
        score: null, personaTag: '无数据', emoji: '❔',
        desc: '库内没有游玩时长数据，无法判定囤货率',
        detail: '有时长证据的游戏 0 款 —— 不把「数据缺失」当成「一次没玩」',
      };
    }
    const pct = ladder.neverPlayedPct || 0;
    let personaTag; let emoji; let desc;
    if (pct >= 60) { personaTag = '电子囤货王'; emoji = '📦'; desc = '未开封率 ' + pct + '%，仓库比游戏库更壮观'; }
    else if (pct >= 35) { personaTag = '收藏囤积者'; emoji = '🗃️'; desc = '未开封率 ' + pct + '%，买得多玩得少'; }
    else if (pct >= 15) { personaTag = '均衡型玩家'; emoji = '⚖️'; desc = '未开封率 ' + pct + '%，买与玩大致匹配'; }
    else { personaTag = '行动派'; emoji = '⚡'; desc = '未开封率 ' + pct + '%，几乎买了就玩'; }
    return {
      score: Math.round(clamp(pct, 0, 100)), personaTag, emoji, desc,
      detail: '未开封 ' + ladder.neverPlayed + '/' + ladder.measuredGames + '（有效条目）',
    };
  }

  function scoreDepth(baseline) {
    const rows = baseline.gameRows
      .filter((row) => row.minutes > 0)
      .map((row) => row.minutes)
      .sort((a, b) => b - a);
    const total = rows.reduce((sum, value) => sum + value, 0);
    if (!rows.length || !total) {
      return { score: null, personaTag: '无数据', emoji: '❔', desc: '没有可用的游玩时长', detail: '时长样本为 0' };
    }
    if (rows.length < 10) {
      return {
        score: null, personaTag: '无数据', emoji: '❔',
        desc: '玩过的游戏太少，时长集中度不可靠',
        detail: '只有 ' + rows.length + ' 款游戏有时长（门槛 10 款）—— Top 10% 占比在这个样本下没有意义',
      };
    }
    const take = Math.max(1, Math.ceil(rows.length * 0.1));
    const top = rows.slice(0, take).reduce((sum, value) => sum + value, 0);
    const concentration = (top / total) * 100;
    let personaTag; let emoji; let desc;
    if (concentration >= 60) { personaTag = '沉浸叙事者'; emoji = '🎭'; desc = 'Top 10% 游戏吃掉 ' + r1(concentration) + '% 的时长'; }
    else if (concentration >= 35) { personaTag = '均衡体验派'; emoji = '🧭'; desc = 'Top 10% 游戏占 ' + r1(concentration) + '% 时长'; }
    else { personaTag = '广撒网型'; emoji = '🕸️'; desc = 'Top 10% 游戏只占 ' + r1(concentration) + '% 时长'; }
    return {
      score: Math.round(clamp(concentration, 0, 100)), personaTag, emoji, desc,
      detail: 'Top ' + take + '/' + rows.length + ' 款占 ' + r1(concentration) + '%，总时长 ' + r1(total / 60) + 'h',
    };
  }

  function scoreBreadth(baseline) {
    const games = baseline.gameRows.length || 0;
    if (!games) return { score: null, personaTag: '无数据', emoji: '❔', desc: '库为空', detail: '0 款' };
    const score = Math.round(clamp(logAnchor(games, BREADTH_ANCHORS), 0, 100));
    let personaTag; let emoji; let desc;
    if (score >= 80) { personaTag = '万机阁主'; emoji = '🏛️'; desc = '库里有 ' + games + ' 款游戏'; }
    else if (score >= 50) { personaTag = '藏书家'; emoji = '📚'; desc = '库里有 ' + games + ' 款游戏'; }
    else { personaTag = '精选党'; emoji = '💎'; desc = '库里有 ' + games + ' 款游戏'; }
    return { score, personaTag, emoji, desc, detail: games + ' 款' };
  }

  function scoreSpend(stock) {
    if (!stock.pricedGames) {
      return {
        score: null, personaTag: '无数据', emoji: '❔',
        desc: '还没有价格数据', detail: '补齐价格后才有消费指数',
      };
    }
    const score = Math.round(clamp(logAnchor(stock.stockValueCny, SPEND_ANCHORS), 0, 100));
    let personaTag; let emoji; let desc;
    if (score >= 75) { personaTag = '氪金大佬'; emoji = '🐋'; desc = '库存挂牌原价 ¥' + r2(stock.stockValueCny); }
    else if (score >= 45) { personaTag = '精打细算'; emoji = '💰'; desc = '库存挂牌原价 ¥' + r2(stock.stockValueCny); }
    else { personaTag = '等等党'; emoji = '⏳'; desc = '库存挂牌原价 ¥' + r2(stock.stockValueCny); }
    return {
      score, personaTag, emoji, desc,
      detail: 'proxy：库存挂牌原价合计（非历史实付价）',
      proxy: true,
    };
  }

  function scoreActivity(countdown) {
    if (countdown.status === 'unavailable' || !countdown.dailyMinutes) {
      return {
        score: null, personaTag: '无数据', emoji: '❔',
        desc: '缺近期活跃数据', detail: countdown.reason || '无 playtime_2weeks / last_played',
      };
    }
    const windowHours = (countdown.dailyMinutes * countdown.windowDays) / 60;
    const score = Math.round(clamp((windowHours / PROFILE_ACTIVITY_FULL_HOURS) * 100, 0, 100));
    let personaTag; let emoji; let desc;
    if (score >= 70) { personaTag = '现役玩家'; emoji = '🔥'; desc = '近 ' + countdown.windowDays + ' 天投入 ' + r1(windowHours) + ' 小时'; }
    else if (score >= 30) { personaTag = '间歇上线'; emoji = '🌗'; desc = '近 ' + countdown.windowDays + ' 天投入 ' + r1(windowHours) + ' 小时'; }
    else { personaTag = '休眠玩家'; emoji = '💤'; desc = '近 ' + countdown.windowDays + ' 天投入 ' + r1(windowHours) + ' 小时'; }
    return {
      score, personaTag, emoji, desc,
      detail: '约 ' + countdown.dailyMinutes + ' 分钟/天（来源 ' + countdown.method
        + (countdown.status === 'estimated' ? '，估算' : '') + '）',
    };
  }

  const PERSONA_QUOTES = {
    电子囤货王: '「仓库是我的 Steam，游戏只是库存的边角料」',
    收藏囤积者: '「打折的时候手比脑子快」',
    均衡型玩家: '「买多少玩多少，账算得清」',
    行动派: '「买来三分钟内开机」',
    沉浸叙事者: '「别人看剧，我通关」',
    均衡体验派: '「什么 genre 都来一点」',
    广撒网型: '「每个游戏三小时，见面就散」',
    万机阁主: '「库的存在本身就是收藏」',
    藏书家: '「有点选择困难」',
    精选党: '「只留真正想玩的」',
    氪金大佬: '「钱只是换了种方式陪在我身边」',
    精打细算: '「每一分钱都花在了刀刃上」',
    等等党: '「好游戏值得等待，好价格更值得等待」',
    现役玩家: '「这周肝到关」',
    间歇上线: '「上线看一眼就下」',
    休眠玩家: '「库还在，人也还在，就是不玩」',
    完美主义者: '「差一个成就我都能再玩一百小时」',
    猎手: '「0.5% 的成就才是成就」',
    观光客: '「奖杯是顺路的风景」',
    弃坑王: '「成就？什么成就？我刚打开游戏」',
  };

  function computePersona(baseline, ladder, countdown, stock, achRows) {
    const byKey = {
      hoarding: Object.assign({ key: 'hoarding', label: '囤货指数', kind: 'behavior' }, scoreHoarding(ladder)),
      depth: Object.assign({ key: 'depth', label: '深度指数', kind: 'behavior' }, scoreDepth(baseline)),
      activity: Object.assign({ key: 'activity', label: '活跃指数', kind: 'behavior' }, scoreActivity(countdown)),
      breadth: Object.assign({ key: 'breadth', label: '广度指数', kind: 'scale' }, scoreBreadth(baseline)),
      spend: Object.assign({ key: 'spend', label: '消费指数', kind: 'wallet' }, scoreSpend(stock)),
      ach: Object.assign({ key: 'ach', label: '成就品味', kind: 'ach' }, scoreAchTaste(achRows)),
    };
    const dims = PERSONA_DIMENSIONS.map((def) => byKey[def.key]);
    const behavior = dims.filter((dim) => dim.kind === 'behavior' && dim.score != null);
    const top = behavior.slice().sort((a, b) => b.score - a.score)[0] || null;
    const peak = behavior.length ? Math.max.apply(null, behavior.map((dim) => dim.score)) : null;
    let rarity = null;
    if (peak !== null) {
      for (let i = 0; i < RARITY_TIERS.length; i++) {
        if (peak >= RARITY_TIERS[i].min) { rarity = RARITY_TIERS[i].key; break; }
      }
    }
    const traits = behavior.filter((dim) => dim.score >= 60).map((dim) => dim.personaTag);
    const missing = dims.filter((dim) => dim.score == null).map((dim) => dim.label);
    return {
      title: top ? top.personaTag : '数据不足',
      subtitle: top ? top.desc : '没有足够的可算数据给出一个称号',
      emoji: top ? top.emoji : '❔',
      rarity,
      rarityLabel: rarity ? (RARITY_TIERS.find((r) => r.key === rarity) || {}).label : null,
      peakBehaviorScore: peak === null ? null : peak,
      rarityBasis: '稀有度 = 行为维度最高分分档（≥85 SSR / ≥70 SR / ≥55 R / 其余 N）；衡量的是「行为有多极端」，不是人群百分位',
      scaleTag: byKey.breadth.personaTag || null,
      scaleScore: byKey.breadth.score == null ? null : byKey.breadth.score,
      walletTag: byKey.spend.personaTag || null,
      walletScore: byKey.spend.score == null ? null : byKey.spend.score,
      achTag: byKey.ach.personaTag || null,
      achScore: byKey.ach.score == null ? null : byKey.ach.score,
      scoreBasis: '称号 = 行为维度（囤货/深度/活跃）中的最高分；规模 / 钱包 / 成就维度不参与称号竞争',
      dimensions: dims.map((dim) => ({
        key: dim.key,
        dimension: dim.label,
        personaTag: dim.personaTag || null,
        kind: dim.kind,
        score: dim.score == null ? null : dim.score,
        desc: dim.desc,
        detail: dim.detail,
        proxy: !!dim.proxy,
      })),
      traits,
      missingDimensions: missing,
      quote: top ? (PERSONA_QUOTES[top.personaTag] || '「游戏人生，乐在其中」') : null,
    };
  }

  /** 画像总聚合：只读缓存，不发任何请求 */
  function profileAggregate(steamId) {
    const id = steamId || myId();
    const baseline = profileBaseline(id);
    if (!baseline) {
      return {
        ok: false,
        steamid: id,
        reason: '还没有这个人的游戏库缓存 —— 先在好友排行页补齐索引',
        generatedAt: Date.now(),
      };
    }
    const ladder = computeLadder(baseline);
    const stock = computeStock(baseline);
    const countdown = computeCountdown(baseline);
    const neglected = computeNeglected(baseline);
    const cph = computeCph(baseline);
    const achRows = achRowsOf(id);
    const persona = computePersona(baseline, ladder, countdown, stock, achRows);
    const appids = baseline.gameRows.map((row) => row.appid);
    return {
      ok: true,
      steamid: id,
      name: baseline.name,
      generatedAt: Date.now(),
      asOf: baseline.asOf,
      baseline: {
        ownedEntries: baseline.ownedEntries,
        games: baseline.gameRows.length,
        typeCoveragePct: baseline.typeCoveragePct,
        typedKnown: baseline.typedKnown,
        played: baseline.played,
        neverPlayed: baseline.neverPlayed,
        minutes: baseline.minutes,
        hours: baseline.hours,
        minutes2weeks: baseline.minutes2weeks,
        has2weeks: baseline.has2weeks,
        freeGames: baseline.freeGames,
      },
      ladder,
      stock,
      countdown,
      neglected,
      cph,
      persona,
      ach: { sampled: achRows.length, unknown: achRows.filter((row) => row.privacy === 'unknown').length },
      coverage: {
        price: priceCoverage(appids),
        review: (function () {
          const map = reviewMap();
          let rated = 0;
          appids.forEach((appid) => { if (map[String(appid)]) rated++; });
          return { rated, total: appids.length, pct: appids.length ? r1((rated / appids.length) * 100) : 0 };
        }()),
      },
    };
  }

  /** 热力分析：阶梯热力格（每款游戏一格）+ 每日活跃热力（近 14 天） */
  function profileHeat(steamId) {
    const id = steamId || myId();
    const baseline = profileBaseline(id);
    if (!baseline) return { ok: false, cells: [], days: [], series: [], max: 0 };
    const tierOf = (minutes) => {
      for (let i = 0; i < PLAYTIME_TIERS.length; i++) {
        const tier = PLAYTIME_TIERS[i];
        if (minutes >= tier.minMin && (tier.maxMin === Infinity || minutes <= tier.maxMin)) return i;
      }
      return 0;
    };
    const cells = baseline.gameRows
      .map((row) => ({
        appid: row.appid,
        name: row.name,
        minutes: row.minutes,
        tier: tierOf(row.minutes),
        price: row.priceOriginal,
      }))
      .sort((a, b) => (a.tier - b.tier) || (b.minutes - a.minutes) || (a.price || 0) - (b.price || 0));

    const days = [];
    const now = Date.now();
    for (let i = DASH_HEAT_DAYS - 1; i >= 0; i--) {
      const ts = now - i * DAY_MS;
      const d = new Date(ts);
      days.push({ key: dayKeyOf(ts), label: (d.getMonth() + 1) + '/' + d.getDate() });
    }
    const snaps = get('snaps') || {};
    const series = dashHeatSeries(snaps[id] || [], days);
    let max = 0;
    series.forEach((value) => { if (value != null && value > max) max = value; });
    return {
      ok: true,
      steamid: id,
      cells,
      tierMeta: PLAYTIME_TIERS.map((tier, index) => ({ index, key: tier.key, label: tier.label, emoji: tier.emoji, hint: tier.hint })),
      days,
      series,
      max,
      total: cells.length,
    };
  }

  /** 吃灰榜（未开封 × 原价降序）—— 画像页的主榜 */
  function profileDustRank(steamId, limit) {
    const id = steamId || myId();
    const baseline = profileBaseline(id);
    if (!baseline) return { ok: false, items: [], totalValueCny: 0, count: 0 };
    const items = baseline.gameRows
      .filter((row) => row.minutes === 0 && row.priceOriginal != null && row.priceOriginal > 0)
      .map((row) => ({
        appid: row.appid,
        name: row.name,
        originalPriceCny: row.priceOriginal,
        priceCny: row.priceFinal,
        icon: row.icon,
        review: reviewOf(row.appid) || null,
      }))
      .sort((a, b) => b.originalPriceCny - a.originalPriceCny);
    return {
      ok: true,
      items: items.slice(0, limit || PROFILE_TOP_N),
      count: items.length,
      totalValueCny: r2(items.reduce((sum, row) => sum + row.originalPriceCny, 0)),
    };
  }

  /** 可画像对象列表（本人 + 已有游戏库缓存的好友） */
  function profileSubjects() {
    const out = [];
    const roster = loadRoster();
    const own = myId();
    if (own) {
      const ownRow = (roster && roster.own) || null;
      out.push({
        steamid: own,
        name: (ownRow && ownRow.personaname) || '我',
        avatar: (ownRow && ownRow.avatar) || '',
        self: true,
        indexed: !!peekGames(own),
      });
    }
    ((roster && roster.friends) || []).forEach((friend) => {
      out.push({
        steamid: friend.steamid,
        name: friend.personaname || friend.steamid,
        avatar: friend.avatar || '',
        self: false,
        indexed: !!peekGames(friend.steamid),
      });
    });
    return out;
  }

    /**
   * 游戏拥有数排行 —— 「排行」的转置视角。
   *
   * 现有 rank(kind) 是**按指标排好友**（谁好友天数多、谁游戏多）；
   * 这里反过来：**按好友拥有数排游戏**（CS2 有多少好友拥有）。
   *
   * ⚠️ 口径与纪律（与本库其他排行一致）：
   *   · 范围 = **好友**（不含本人），用户明确要的是「你的好友内」；
   *   · 只统计**已索引游戏库**的好友 → 必须同时给出「已索引 N / M」覆盖率，
   *     否则「CS2 有 100 人拥有」会被误读成全部好友里的 100 人；
   *   · 每人一款游戏只计一次（seen 去重），重复的 appid 不重复计数；
   *   · 同一游戏名以先遇到的为准（不同好友的库里名字一致）。
   *
   * 纯读缓存，不发请求。聚合量级 = 已索引好友数 × 平均库规模，记忆化后只在索引变化时重算。
   */
  function gameOwnershipRank(opts) {
    const options = opts || {};
    const minOwners = Math.max(1, Number(options.minOwners) || 2);
    const limit = Math.max(1, Number(options.limit) || 120);
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const rosterAt = (roster && roster.updatedAt) || 0;
    const memoKey = libVersion + ':' + rosterAt + ':' + minOwners;
    if (ownershipMemo && ownershipMemo.key === memoKey) return ownershipMemo.result;

    const byApp = new Map();
    let indexed = 0;
    let totalEntries = 0;
    friends.forEach((friend) => {
      const games = peekGames(friend.steamid);
      if (!games) return;
      indexed++;
      const seen = new Set();
      const list = games.games || [];
      totalEntries += list.length;
      for (let i = 0; i < list.length; i++) {
        const game = list[i];
        const appid = Number(game && game.appid);
        if (!appid || seen.has(appid)) continue;
        seen.add(appid);
        let row = byApp.get(appid);
        if (!row) {
          row = { appid, name: '', icon: '', owners: 0, minutes: 0, top: [] };
          byApp.set(appid, row);
        }
        if (!row.name && game.name) row.name = game.name;
        if (!row.icon && game.img_icon_url) row.icon = game.img_icon_url;
        const minutes = Number(game.playtime_forever) || 0;
        row.owners++;
        row.minutes += minutes;
        row.top.push({ steamid: friend.steamid, name: friend.personaname || friend.steamid, avatar: friend.avatar || '', minutes });
      }
    });

    const rows = [];
    byApp.forEach((row) => {
      if (row.owners < minOwners) return;
      row.top.sort((a, b) => b.minutes - a.minutes);
      rows.push({
        appid: row.appid,
        name: row.name || ('App ' + row.appid),
        icon: row.icon,
        owners: row.owners,
        minutes: row.minutes,
        // 只带前 8 位（头像条预览用）；完整拥有者列表用 rankGame(appid) 按需取
        top: row.top.slice(0, 8),
      });
    });
    rows.sort((a, b) => (b.owners - a.owners) || (b.minutes - a.minutes) || (a.name > b.name ? 1 : -1));

    const result = {
      rows: rows.slice(0, limit),
      total: rows.length,
      distinctGames: byApp.size,
      indexed,
      friendTotal: friends.length,
      coveragePct: friends.length ? Math.round((indexed / friends.length) * 1000) / 10 : 0,
      minOwners,
      basis: '范围 = 好友（不含本人）；只统计已索引游戏库的 ' + indexed + ' / ' + friends.length + ' 位好友',
      generatedAt: Date.now(),
    };
    ownershipMemo = { key: memoKey, result };
    return result;
  }

  // ==================== 成就通路（C1~C4）====================
  // 通路：GET /profiles/<steamid>/achievements/<appid>?l=schinese（同源，登录 cookie 自动带上）
  //   → <script id="valve-ssr-data"> → renderContext.queryData（可能是字符串，要二次 parse）
  //   → queries[] 三条：schema / user_achievements / globalpercentages
  // 实测口径（2026-10-25，与 SGLV ACH_PARSE / hub sources/achievements.js 同源，勿凭印象改）：
  //   ① 三条 query 全部以 internal_key 为键，api_name 只存在于 schema；映射不上的点直接丢弃。
  //   ② user_achievements 字段是 unlocked + unlock_time（秒），不是 achieved + unlocktime。
  //   ③ schema.archived 的成就从完成率分母剔除。
  //   ④ user_achievements query 缺失 = 成就私密（unknown）；存在但空 = 公开且 0 解锁。unknown ≠ 0。
  //   ⑤ 页面 0.2~2.3MB/次，必须 1 req/s 串行 + 12h 缓存 + 限量采样，严禁全量扫。

  /** 稀有度五档（与 SGLV 同一口径）：判定用 pct < max（上界归下档）；pct=-1 → null */
  const ACH_TIERS = [
    { key: 'mythic', max: 1, label: '神话', color: '#f43f5e' },
    { key: 'legend', max: 5, label: '传说', color: '#f59e0b' },
    { key: 'rare', max: 20, label: '稀有', color: '#a855f7' },
    { key: 'uncommon', max: 50, label: '少见', color: '#3b82f6' },
    { key: 'common', max: 101, label: '常见', color: '#94a3b8' },
  ];

  function achTierOf(pct) {
    const v = Number(pct);
    if (!Number.isFinite(v) || v < 0) return null;
    for (const t of ACH_TIERS) { if (v < t.max) return t; }
    return ACH_TIERS[ACH_TIERS.length - 1];
  }

  /** 战力权重（与 SGLV 猎手指数同口径）：pct 未知的已解锁项保守按 1 分（unknown ≠ 稀有） */
  const ACH_TIER_WEIGHT = { mythic: 50, legend: 20, rare: 8, uncommon: 3, common: 1 };

  // ★★★ 单位契约（本文件的硬纪律，勿凭印象改）★★★
  //   items[i][3]（unlockAt）**一律秒**。
  //   · SSR 通路：user_achievements.unlock_time 本来就是 Unix 秒 → 原样存
  //   · WebAPI 通路：GetPlayerAchievements.unlocktime 也是 Unix 秒 → 原样存
  //   · 消费方（cutoff7d 等）也必须用秒 —— 库内自洽。
  //   ★ 接入外部数据（hub 的 account_achievement.unlock_at 是**毫秒**；
  //     SGLV 的种子包也是**毫秒**）前**必须先归一**，否则：
  //       毫秒值恒 > 秒制 cutoff → 近 7 天解锁榜会**静默膨胀成「解锁总数」**，
  //       不报错、不归零，数字看着还挺大 → 极难被发现。
  //   归一用 ACH_UNLOCK_AT_MS 判别（<1e11 判秒）：与 export-ach-seed.js 的 toMs() 同阈值。
  const ACH_UNLOCK_AT_MS = 1e11;

  /** items[i][3] 的单位归一：秒 → 原样；毫秒 → 除 1000。返回**秒**。 */
  function achUnlockAtSec(v) {
    const n = Number(v) || 0;
    if (n <= 0) return 0;
    return n < ACH_UNLOCK_AT_MS ? Math.round(n) : Math.round(n / 1000);
  }

  /**
   * 通关日期 = 该游戏**最后一个已解锁成就**的解锁时间。
   * 依据：每个成就都带解锁时间，取最大值就是「全部通关的那一刻」。
   * 一个都没解锁 → null（不推测、不填 0）。
   * 未来时间（客户端时钟错乱 / 脏数据）→ null（防御）。
   *
   * @param {object} row 一行成就（items 形如 [apiName, name, unlocked, unlockAtSec, pct, flags]）
   * @returns {number|null} **秒**级时间戳；无法确证时返回 null
   */
  function achCompletedAt(row) {
    const items = (row && Array.isArray(row.items)) ? row.items : [];
    if (!items.length) return null;
    let latest = 0;
    let achieved = 0;
    for (const it of items) {
      if (!Array.isArray(it)) continue;
      if (Number(it[2]) !== 1) continue;          // 只看已解锁
      achieved++;
      const t = achUnlockAtSec(it[3]);
      if (t > latest) latest = t;
    }
    if (achieved === 0 || latest <= 0) return null;
    if (latest > Math.floor(Date.now() / 1000) + 86400) return null;   // 未来时间 → 脏数据
    return latest;
  }

  /**
   * 一行里「已解锁成就里最低的全球完成率」（越低越稀有）。
   * pct 未知（-1）不参与 —— unknown ≠ 稀有（参与会让未知被当成"最难"）。
   * 一个已知的都没有 → -1（调用方须显式排到一端，见 rarityKey 纪律）。
   */
  function achHardestPct(row) {
    const items = (row && Array.isArray(row.items)) ? row.items : [];
    let hardest = -1;
    for (const it of items) {
      if (!Array.isArray(it)) continue;
      if (((Number(it[5]) || 0) & 2) === 2) continue;   // archived 不算
      if (Number(it[2]) !== 1) continue;                // 只看已解锁
      const pct = Number(it[4]);
      if (!Number.isFinite(pct) || pct < 0) continue;   // pct 未知不参与
      if (hardest < 0 || pct < hardest) hardest = pct;
    }
    return hardest;
  }

  const SSR_RE = /<script[^>]*id=["']valve-ssr-data["'][^>]*>([\s\S]*?)<\/script>/i;

  function extractSsrJson(html) {
    if (typeof html !== 'string' || !html) return null;
    const m = html.match(SSR_RE);
    if (!m) return null;
    try { return JSON.parse(m[1]); } catch (e) { return null; }
  }

  function pickQueries(ssr) {
    if (!ssr || !ssr.renderContext) return [];
    let qd = ssr.renderContext.queryData;
    if (typeof qd === 'string') {
      try { qd = JSON.parse(qd); } catch (e) { return []; }
    }
    return (qd && Array.isArray(qd.queries)) ? qd.queries : [];
  }

  function queryPayload(q) {
    if (!q || typeof q !== 'object') return null;
    if (q.queryData !== undefined && q.queryData !== null) return q.queryData;
    if (q.state && q.state.data !== undefined && q.state.data !== null) return q.state.data;
    return null;
  }

  function findQuery(queries, appid, kind) {
    if (!Array.isArray(queries)) return null;
    const want = Number(appid);
    for (const q of queries) {
      const k = q && q.queryKey;
      if (!Array.isArray(k) || k.length < 3) continue;
      if (String(k[0]) !== 'achievements') continue;
      if (!Number.isFinite(Number(k[1])) || Number(k[1]) !== want) continue;
      if (String(k[2]) !== kind) continue;
      return queryPayload(q);
    }
    return null;
  }

  /** 解析一页 → 精简切片。items 每项 [apiName, name, unlocked(0/1), unlockAt, pct(-1=缺), flags(bit0 hidden, bit1 archived)] */
  function parseAchPage(html, appid) {
    const want = Number(appid);
    if (!Number.isFinite(want) || want <= 0) return { ok: false, reason: 'bad-appid' };
    const ssr = extractSsrJson(html);
    if (!ssr) return { ok: false, reason: 'no-ssr' };
    const queries = pickQueries(ssr);
    if (!queries.length) return { ok: false, reason: 'no-query' };
    const schemaData = findQuery(queries, want, 'schema');
    if (!schemaData) return { ok: false, reason: 'no-schema' };

    const rawGroups = Array.isArray(schemaData.groups) ? schemaData.groups
      : (schemaData.groups && typeof schemaData.groups === 'object' ? Object.keys(schemaData.groups).map((k) => schemaData.groups[k]) : []);
    const defs = [];
    const keyToApi = Object.create(null);
    let archivedCount = 0;
    const seen = Object.create(null);
    for (const g of rawGroups) {
      const list = (g && Array.isArray(g.achievements)) ? g.achievements : [];
      for (const a of list) {
        if (!a || typeof a !== 'object') continue;
        const apiName = String(a.api_name || '').trim();
        if (!apiName || seen[apiName]) continue;   // 主键是 api_name，缺了跳过（绝不拿 internal_key 顶）
        seen[apiName] = 1;
        const archived = a.archived === true;
        defs.push({ apiName, name: String(a.name || apiName), hidden: a.hidden === true, archived });
        const ik = Number(a.internal_key);
        if (Number.isFinite(ik)) keyToApi[ik] = apiName;
        if (archived) archivedCount++;
      }
    }
    if (!defs.length) return { ok: false, reason: 'no-defs' };

    const pctMap = Object.create(null);
    const pctData = findQuery(queries, want, 'globalpercentages');
    const pcts = pctData && pctData.percentages;
    if (pcts && typeof pcts === 'object') {
      for (const k of Object.keys(pcts)) {
        const apiName = keyToApi[Number(k)];
        if (!apiName) continue;                    // 映射不上就放弃（不猜）
        const v = Number(pcts[k]);
        if (Number.isFinite(v)) pctMap[apiName] = v;
      }
    }

    const userData = findQuery(queries, want, 'user_achievements');
    let privacy = 'unknown';
    const unlockedMap = Object.create(null);
    if (userData && typeof userData === 'object') {
      privacy = 'public';
      const ua = userData.achievements;
      if (ua && typeof ua === 'object') {
        for (const k of Object.keys(ua)) {
          const v = ua[k];
          if (!v || typeof v !== 'object' || v.unlocked !== true) continue;
          const apiName = keyToApi[Number(k)] || keyToApi[Number(v.internal_key)];
          if (!apiName) continue;                  // 映射不上就不认（宁少不错）
          const t = Number(v.unlock_time);
          unlockedMap[apiName] = (Number.isFinite(t) && t > 0) ? t : 0;
        }
      }
    }

    let unlocked = 0;
    const items = defs.map((d) => {
      const has = Object.prototype.hasOwnProperty.call(unlockedMap, d.apiName);
      if (has) unlocked++;
      const pct = Number.isFinite(pctMap[d.apiName]) ? pctMap[d.apiName] : -1;
      const flags = (d.hidden ? 1 : 0) | (d.archived ? 2 : 0);
      return [d.apiName, d.name, has ? 1 : 0, has ? unlockedMap[d.apiName] : 0, pct, flags];
    });

    return {
      ok: true, appid: want, privacy,
      total: defs.length,
      activeTotal: defs.length - archivedCount,   // 完成率分母（剔除 archived）
      archived: archivedCount, unlocked, items,
    };
  }

  // ---- 同源 SSR 抓取：串行队列 + 1 req/s + 429 退避 ----
  let achLastAt = 0;
  let achChain = Promise.resolve();

  function achSlot(fn) {
    const run = achChain.then(async () => {
      const gap = Date.now() - achLastAt;
      if (gap < ACH_MIN_INTERVAL) await sleep(ACH_MIN_INTERVAL - gap);
      try { return await fn(); }
      finally { achLastAt = Date.now(); }
    });
    achChain = run.then(() => {}, () => {});
    return run;
  }

  async function requestAchPage(steamId, appid) {
    const url = '/profiles/' + steamId + '/achievements/' + appid + '?l=schinese';
    const controller = new root.AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const resp = await fetch(url, { signal: controller.signal });
      if (!resp || !resp.ok) {
        const err = new Error('HTTP ' + ((resp && resp.status) || 0));
        err.status = (resp && resp.status) || 0;
        throw err;
      }
      return await resp.text();
    } finally { clearTimeout(timer); }
  }

  function peekAch(steamId, appid) {
    const v = get('ach:' + steamId + ':' + appid);
    if (!v || !v.ts) return null;
    if (Date.now() - v.ts > ACH_TTL) return null;
    return v;
  }

  /** 抓 + 解析 + 缓存一页成就 SSR。返回行 {ts, appid, privacy, total, activeTotal, archived, unlocked, items} */
  async function fetchAchPage(steamId, appid, force) {
    const want = Number(appid);
    if (!/^\d{17}$/.test(String(steamId)) || !Number.isFinite(want) || want <= 0) return null;
    if (!force) {
      const cached = peekAch(steamId, want);
      if (cached) return cached;
    }
    return achSlot(async () => {
      if (!force) {
        const again = peekAch(steamId, want);   // 排队期间可能已被并发请求填上
        if (again) return again;
      }
      let html;
      try { html = await requestAchPage(steamId, want); }
      catch (e) {
        if (e && (e.status === 403 || e.status === 404)) {
          const row = { ts: Date.now(), appid: want, privacy: 'unknown', total: 0, activeTotal: 0, archived: 0, unlocked: 0, items: [], blocked: true };
          set('ach:' + steamId + ':' + want, row);
          return row;
        }
        throw e;
      }
      const parsed = parseAchPage(html, want);
      if (!parsed.ok) return null;
      const row = Object.assign({ ts: Date.now(), source: 'ssr' }, parsed);
      set('ach:' + steamId + ':' + want, row);
      return row;
    });
  }

  /** 某人当前新鲜（12h 内）的全部成就行 */
  function achRowsOf(steamId) {
    const prefix = 'ach:' + steamId + ':';
    const now = Date.now();
    const out = [];
    Object.keys(mem).forEach((k) => {
      if (k.indexOf(prefix) !== 0) return;
      const v = mem[k];
      if (v && v.ts && now - v.ts <= ACH_TTL) out.push(v);
    });
    return out;
  }

  function achIndexStats() {
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const meta = get('achmeta') || {};
    let indexed = 0;
    friends.forEach((friend) => { if (meta[friend.steamid]) indexed++; });
    return { indexed, total: friends.length, sampled: achJob.done, running: achJob.running };
  }

  // ---- 有 key 全量层：轻量 WebAPI（几 KB/请求），schema 与 pct 按游戏共享缓存 ----
  function achMetaGet(key) {
    const v = get(key);
    return (v && v.ts && Date.now() - v.ts <= ACH_META_TTL) ? v : null;
  }

  /** GetSchemaForGame：全量成就定义（api_name / 显示名 / hidden）。WebAPI 的 schema 不含已下架成就。 */
  async function fetchAchSchema(appid) {
    const want = Number(appid);
    if (!Number.isFinite(want) || want <= 0) return null;
    const ck = 'achschema:' + want;
    const cached = achMetaGet(ck);
    if (cached) return cached;
    if (!hasKey()) return null;
    try {
      const data = await fetchJson(apiUrl('/ISteamUserStats/GetSchemaForGame/v2/', { appid: want, l: 'schinese' }), 20000);
      const list = (data && data.game && data.game.availableGameStats && data.game.availableGameStats.achievements) || [];
      const defs = [];
      const seen = Object.create(null);
      list.forEach((a) => {
        if (!a) return;
        const apiName = String(a.name || '').trim();
        if (!apiName || seen[apiName]) return;
        seen[apiName] = 1;
        // 实测：hidden 是 0/1 数值（不是布尔）；老游戏用 defaultvalue=1 表达隐藏
        defs.push({
          apiName,
          name: String(a.displayName || apiName),
          hidden: Number(a.hidden) === 1 || a.hidden === true || Number(a.defaultvalue) === 1,
        });
      });
      if (!defs.length) return null;
      return set(ck, { ts: Date.now(), defs });
    } catch (e) { return null; }
  }

  /** 免 key 公共 pct 字典（2~30KB/游戏，按 apiname 键）：全库共享，7 天保鲜 */
  async function fetchAchPct(appid) {
    const want = Number(appid);
    if (!Number.isFinite(want) || want <= 0) return null;
    const ck = 'achpct:' + want;
    const cached = achMetaGet(ck);
    if (cached) return cached;
    try {
      const data = await fetchJson('https://api.steampowered.com/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v0002/?gameid=' + want + '&format=json');
      const list = (data && data.achievementpercentages && data.achievementpercentages.achievements) || [];
      const map = Object.create(null);
      list.forEach((a) => {
        const v = Number(a.percent);
        if (a.name && Number.isFinite(v)) map[a.name] = v;
      });
      return set(ck, { ts: Date.now(), map });   // 空 map 也缓存：该游戏就是没有成就体系，别反复撞
    } catch (e) { return null; }
  }

  /**
   * 有 key 全量拉一人一款：GetPlayerAchievements（几 KB）+ 共享 schema/pct → 与 SSR 行同形状。
   * archived 在 WebAPI schema 里天然缺席（下架即不在 schema）→ activeTotal = total 成立。
   */
  async function fetchAchFull(steamId, appid, force) {
    const want = Number(appid);
    if (!/^\d{17}$/.test(String(steamId)) || !Number.isFinite(want) || want <= 0) return null;
    if (!force) {
      const cached = peekAch(steamId, want);
      if (cached) return cached;
    }
    try {
      const [schema, pctRow] = await Promise.all([fetchAchSchema(want), fetchAchPct(want)]);
      const data = await fetchJson(apiUrl('/ISteamUserStats/GetPlayerAchievements/v0001/', {
        appid: want, steamid: steamId, l: 'schinese',
      }));
      const stats = data && data.playerstats;
      if (!stats || stats.success === false) {
        const row = { ts: Date.now(), appid: want, privacy: 'unknown', total: 0, activeTotal: 0, archived: 0, unlocked: 0, items: [], source: 'webapi' };
        set('ach:' + steamId + ':' + want, row);
        return row;
      }
      const userMap = Object.create(null);
      (stats.achievements || []).forEach((a) => {
        if (!a || !a.apiname) return;
        userMap[a.apiname] = {
          achieved: a.achieved === 1 || a.achieved === true,
          t: Number(a.unlocktime) || 0,
          name: String(a.name || ''),
        };
      });
      let defs = (schema && schema.defs && schema.defs.length) ? schema.defs : null;
      if (!defs) {
        // schema 拉不到时退回用 playerstats 自身（apiname + 本地化名），只是 hidden 未知
        defs = Object.keys(userMap).map((k) => ({ apiName: k, name: userMap[k].name || k, hidden: false }));
      }
      const seen = Object.create(null);
      const items = [];
      let unlocked = 0;
      for (const d of defs) {
        if (!d.apiName || seen[d.apiName]) continue;
        seen[d.apiName] = 1;
        const u = userMap[d.apiName];
        const isUn = !!(u && u.achieved);
        if (isUn) unlocked++;
        const pct = (pctRow && Number.isFinite(pctRow.map[d.apiName])) ? pctRow.map[d.apiName] : -1;
        items.push([d.apiName, (isUn && u.name) || d.name || d.apiName, isUn ? 1 : 0, isUn ? u.t : 0, pct, d.hidden ? 1 : 0]);
      }
      if (!items.length) return null;
      const row = { ts: Date.now(), appid: want, privacy: 'public', total: items.length, activeTotal: items.length, archived: 0, unlocked, items, source: 'webapi' };
      set('ach:' + steamId + ':' + want, row);
      return row;
    } catch (e) { return null; }
  }

  /** 统一入口：有 key 走全量 WebAPI，无 key 走 SSR 采样 —— 行形状一致，聚合层零分支 */
  async function ensureAchRow(steamId, appid, force) {
    const want = Number(appid);
    if (!force) {
      const cached = peekAch(steamId, want);
      if (cached) return cached;
    }
    if (hasKey()) return fetchAchFull(steamId, want, force);
    return fetchAchPage(steamId, want, force);
  }

  /**
   * 每人要拉哪些游戏：
   * 有 key（全量模式）→ 最近在玩 Top2 + 库内时长最高 Top3（去重，最多 5 款，都是几 KB 的轻接口）；
   * 无 key → 维持 SSR 采样口径（最近在玩 Top2）。
   */
  async function achAppsFor(steamId) {
    if (!hasKey()) return recentAppsFor(steamId);
    if (!peekRecent(steamId)) { try { await fetchRecent(steamId); } catch (e) { /* 用空结果继续 */ } }
    const out = [];
    const seen = Object.create(null);
    const push = (g) => {
      const appid = Number(g && g.appid);
      if (!appid || seen[appid]) return;
      seen[appid] = 1;
      out.push({ appid, name: (g && g.name) || '' });
    };
    const recent = peekRecent(steamId);
    ((recent && recent.games) || [])
      .slice().sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0))
      .slice(0, ACH_KEY_RECENT).forEach(push);
    const games = peekGames(steamId);
    ((games && games.games) || [])
      .filter((g) => (Number(g && g.playtime_forever) || 0) > 0)
      .slice().sort((a, b) => (b.playtime_forever || 0) - (a.playtime_forever || 0))
      .slice(0, ACH_KEY_TOP).forEach(push);
    return out;
  }

  /**
   * 每人「最近在玩」的 appid 列表（C3 只取 Top 2）。
   * 有 key → GetRecentlyPlayedGames（已缓存）；无 key → 宿主抓 /games/?tab=recent 页面。
   */
  async function recentAppsFor(steamId, force) {
    if (hasKey()) {
      if (force || !peekRecent(steamId)) { try { await fetchRecent(steamId); } catch (e) { /* 用旧缓存兜底 */ } }
      const recent = peekRecent(steamId);
      const list = (recent && recent.games) || [];
      return list.slice().sort((a, b) => (b.playtime_2weeks || 0) - (a.playtime_2weeks || 0)).slice(0, ACH_JOB_APPS);
    }
    if (host && typeof host.fetchRecentScrape === 'function') {
      try {
        const games = await host.fetchRecentScrape(steamId);
        return (games || []).slice(0, ACH_JOB_APPS);
      } catch (e) { return []; }
    }
    return [];
  }

  // ---- 好友成就采样任务（限量 + 覆盖率 + 渐进出结果）----
  const achJob = {
    running: false, paused: false, done: 0, total: 0, failed: 0,
    pending: [], gen: 0, onProgress: null, onItem: null,
  };

  function emitAch(phase) {
    if (typeof achJob.onProgress !== 'function') return;
    try { achJob.onProgress(Object.assign({ phase }, achJobState())); }
    catch (e) { /* 忽略界面错误 */ }
  }

  /**
   * 拉取对象：**本人 + **在线或 7 天内有活动的好友优先。
   * 有 key（全量模式）：好友上限 ACH_KEY_CAP=60；无 key（SSR 采样）：上限 15。
   * 本人不占好友名额 —— 排行榜要能回答「我在好友里排第几」，本人必须在场。
   */
  function achTargets() {
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const cap = hasKey() ? ACH_KEY_CAP : ACH_JOB_CAP;
    const nowSec = Math.floor(Date.now() / 1000);
    const active = friends.filter((friend) => {
      if ((friend.personastate || 0) > 0) return true;
      if (friend.lastlogoff && (nowSec - friend.lastlogoff) < ACH_ACTIVE_DAYS * 86400) return true;
      return false;
    });
    const rest = friends.filter((friend) => active.indexOf(friend) === -1);
    // ★ ⑥ 采样轮转：离线好友不再系统性缺席。
    //
    // 根因：无 key 路径下 `lastlogoff` 恒为 0（/friends/ 页拿不到，缺失 ≠ 离线），
    //   → `ACH_ACTIVE_DAYS` 那条判据恒 false → active 只剩「此刻在线」的人
    //   → active.concat(rest).slice(0, cap) 每轮都是同一批在线好友
    //   → 15 个名额被在线的人吃光，**离线但成就很多的好友永远排不到**。
    //
    // 改法：给 rest 加一个**持久化轮转游标**，每轮从上次的位置接着往下取，
    //   让采样窗口在好友列表上滑动，而不是每轮都从头开始。
    //   在线好友仍然优先（他们确实更可能解锁新成就），但 rest 里的离线好友会轮流进来。
    //
    // 游标落盘在 `achrot`（{ pos, at }），换名单（好友增删）时按 steamid 定位而非索引下标更稳，
    //   但名单顺序本身也可能变 —— 这里用「steamid 指纹」做锚点：记住上次最后采的那个 steamid，
    //   下次从它后面接着走，名单变了也能续上。
    const rot = get('achrot') || {};
    let startAt = 0;
    if (rot.lastSid) {
      const idx = rest.findIndex((f) => f.steamid === rot.lastSid);
      if (idx >= 0) startAt = idx + 1;
    }
    const rotatedRest = rest.length
      ? rest.slice(startAt).concat(rest.slice(0, startAt))
      : [];
    const targets = active.concat(rotatedRest).slice(0, cap);
    // 记住本轮最后一个目标，下轮从它后面接（在线好友在前面，不影响游标）
    const lastTarget = targets.length ? targets[targets.length - 1] : null;
    set('achrot', { lastSid: lastTarget ? lastTarget.steamid : null, at: Date.now() });
    const self = myId();
    if (/^\d{17}$/.test(self || '') && !targets.some((t) => t.steamid === self)) {
      const own = (roster && roster.own) || {};
      targets.unshift({ steamid: self, personaname: own.personaname || '我', avatar: own.avatar || '', self: true });
    }
    return targets;
  }

  async function indexOneAch(item) {
    const steamId = item.steamid;
    try {
      const apps = await achAppsFor(steamId);
      const rows = [];
      for (const app of apps) {
        const row = await ensureAchRow(steamId, app.appid);
        if (row) rows.push(row);
      }
      const nameByApp = Object.create(null);
      apps.forEach((app) => { const nm = achRealName(app.name); if (nm) nameByApp[String(app.appid)] = nm; });
      const meta = get('achmeta') || {};
      meta[steamId] = {
        ts: Date.now(),
        apps: rows.map((row) => ({ appid: row.appid, name: nameByApp[String(row.appid)] || '' })),
        unknown: rows.length > 0 && rows.every((row) => row.privacy === 'unknown'),
      };
      set('achmeta', meta);
      if (!rows.length) achJob.failed++;
      if (typeof achJob.onItem === 'function') {
        try { achJob.onItem(steamId, rows); } catch (e) { /* 忽略界面错误 */ }
      }
    } catch (e) {
      achJob.failed++;
    }
    achJob.done++;
    emitAch('tick');
  }

  async function runAchIndex(gen) {
    // 有 key：好友级并发 4（全是几 KB 的轻接口）；无 key：好友级串行
    //（SSR 页本身还有 achSlot 全局 1 req/s 队列兜底，双保险）。
    const active = new Set();
    const limit = hasKey() ? ACH_KEY_CONCURRENCY : 1;
    while (gen === achJob.gen) {
      if (achJob.paused) { await sleep(200); continue; }
      while (active.size < limit && achJob.pending.length && gen === achJob.gen && !achJob.paused) {
        const item = achJob.pending.shift();
        const task = indexOneAch(item).finally(() => active.delete(task));
        active.add(task);
      }
      if (!achJob.pending.length && active.size === 0) break;
      if (active.size) await Promise.race(Array.from(active));
      else await sleep(120);
    }
    if (gen !== achJob.gen) return;
    achJob.running = false;
    achJob.paused = false;
    emitAch('done');
  }

  function achJobState() {
    return {
      running: achJob.running, paused: achJob.paused,
      done: achJob.done, total: achJob.total, failed: achJob.failed,
    };
  }

  function startAchIndexJob(opts) {
    const options = opts || {};
    if (achJob.running) return achJobState();
    const targets = achTargets();
    achJob.pending = targets.slice();
    achJob.done = 0;
    achJob.total = targets.length;
    achJob.failed = 0;
    achJob.paused = false;
    achJob.onProgress = options.onProgress || achJob.onProgress;
    achJob.onItem = options.onItem || achJob.onItem;
    achJob.running = targets.length > 0;
    if (!targets.length) { emitAch('done'); return achJobState(); }
    runAchIndex(++achJob.gen);
    emitAch('tick');
    return achJobState();
  }

  function pauseAchIndexJob() {
    if (!achJob.running) return achJobState();
    achJob.paused = true;
    emitAch('pause');
    return achJobState();
  }

  function resumeAchIndexJob() {
    if (!achJob.paused) return achJobState();
    achJob.paused = false;
    achJob.running = true;
    emitAch('tick');
    return achJobState();
  }

  /**
   * 好友圈成就排行聚合（综合总榜 + 4 分榜）：只吃已采样的缓存，绝不发请求。
   * 参与者 = 本人 + 好友 —— 排行榜的核心价值是「我在好友里排第几」。
   * 口径纪律：unknown（私密）不进任何榜，单列 unknownGames；
   * 完美 = 全解锁且 activeTotal ≥ 5；稀有 = 已解锁且 0 ≤ pct < 5；
   * 战力 = Σ 档位权重（神话50/传说20/稀有8/少见3/常见1，pct 未知按 1），
   * 猎手指数 = round(sqrt(已知战力 / (已知解锁数 × 50)) × 100)（收藏质量，与 SGLV 同式）。
   */
  function achRankAggregate() {
    const roster = loadRoster();
    const friends = (roster && roster.friends) || [];
    const self = myId();
    const people = friends.slice();
    const selfInFriends = /^\d{17}$/.test(self || '') && friends.some((friend) => friend.steamid === self);
    if (/^\d{17}$/.test(self || '') && !selfInFriends) {
      const own = (roster && roster.own) || {};
      people.unshift({ steamid: self, personaname: own.personaname || '我', avatar: own.avatar || '' });
    }
    const byId = Object.create(null);
    people.forEach((person) => {
      byId[person.steamid] = {
        steamid: person.steamid,
        name: person.steamid === self ? ((roster && roster.own && roster.own.personaname) || '我') : (person.personaname || person.steamid),
        avatar: person.avatar || '',
        self: person.steamid === self,
        games: 0, unlocked: 0, unlocked7d: 0, rare: 0, perfect: 0, unknown: 0,
        power: 0, hunter: 0,
        // ★ 2.7.0 新增（纯增量字段，旧界面不受影响）：
        //   perfectHardest —— 完美通关游戏里最难那款的全球完成率（越小越硬核，-1 = 无完美/难度未知）
        //   completedGames —— 完美通关的款数（与 perfect 同义，语义更明确，供界面直接用）
        //   lastCompletedAt —— 最近一次通关时间（**秒**）
        //   recentPerfect —— 该人近 30 天内通关的游戏（游戏维度，{appid, game, at}）
        perfectHardest: -1, completedGames: 0, lastCompletedAt: 0,
        recentPerfect: [],
        rates: [],
      };
    });
    const nowSec = Math.floor(Date.now() / 1000);
    const cutoff7d = nowSec - 7 * 86400;
    const cutoff30d = nowSec - 30 * 86400;
    const allRates = [];
    const meta = get('achmeta') || {};
    let indexed = 0;
    people.forEach((person) => {
      const rows = achRowsOf(person.steamid);
      if (!rows.length) return;
      if (person.steamid !== self) indexed++;
      const row0 = byId[person.steamid];
      row0.games = rows.length;
      let powerKnown = 0; let unlockedKnown = 0; let powerAll = 0;
      const nameByApp = Object.create(null);
      ((meta[person.steamid] || {}).apps || []).forEach((a) => {
        if (a && typeof a === 'object') nameByApp[String(a.appid)] = a.name || '';
      });
      for (const r of rows) {
        if (r.privacy === 'unknown') { row0.unknown++; continue; }
        let unlockedActive = 0;
        // ★ ④ 分母一律从 items 重算（不直接用 r.activeTotal）——
        //   存储字段可能把 archived 算进去（老数据 / 快照导入 / hub 行无 archived 列），
        //   于是同一行在 scoreAchTaste（从 items 重算）与这里（用存储字段）算出两个完成率。
        //   items 缺失的老数据才回退到存储字段。
        let activeTotal = 0;
        for (const it of (r.items || [])) {
          if (!Array.isArray(it)) continue;
          if (((Number(it[5]) || 0) & 2) === 2) continue;   // archived 不进统计
          activeTotal++;
          const isUnlocked = it[2] === 1;
          const pct = Number(it[4]);
          if (!isUnlocked) continue;
          unlockedActive++;
          row0.unlocked++;
          // ★ ⑤ 单位防御：it[3] 一律秒；外部喂进来的毫秒值先归一，否则近 7 天榜会静默膨胀
          if (achUnlockAtSec(it[3]) >= cutoff7d) row0.unlocked7d++;
          if (pct >= 0 && pct < ACH_RARE_PCT) row0.rare++;
          const tier = achTierOf(pct);
          const w = tier ? ACH_TIER_WEIGHT[tier.key] : 1;   // pct 未知保守按 1
          powerAll += w;
          if (tier) { powerKnown += w; unlockedKnown++; }
        }
        // ④ 分母：优先用从 items 重算的值；items 缺失的老数据才回退存储字段
        const denom = activeTotal > 0 ? activeTotal : Math.max(0, Number(r.activeTotal) || 0);
        if (denom > 0) {
          const rate = Math.round((unlockedActive / denom) * 1000) / 10;
          const entry = {
            steamid: person.steamid, name: row0.name, avatar: row0.avatar, self: row0.self,
            appid: r.appid, game: nameByApp[String(r.appid)] || ('App ' + r.appid),
            rate, unlocked: unlockedActive, activeTotal: denom,
          };
          row0.rates.push(entry);
          if (denom >= ACH_WALL_MIN_ACTIVE) allRates.push(entry);
        }
        if (denom >= ACH_WALL_MIN_ACTIVE && unlockedActive === denom) {
          row0.perfect++;
          row0.completedGames++;
          // ① 完美通关的「含金量」：该游戏已解锁成就里最低的全球完成率（越小越硬核）
          const h = achHardestPct(r);
          if (h >= 0 && (row0.perfectHardest < 0 || h < row0.perfectHardest)) row0.perfectHardest = h;
          // ② 通关日期 = 该游戏最后一个已解锁成就的解锁时间（秒）
          const doneAt = achCompletedAt(r);
          if (doneAt) {
            if (doneAt > row0.lastCompletedAt) row0.lastCompletedAt = doneAt;
            if (doneAt >= cutoff30d) {
              row0.recentPerfect.push({
                appid: Number(r.appid),
                game: nameByApp[String(r.appid)] || ('App ' + r.appid),
                at: doneAt,
                hardest: h,
                steamid: person.steamid, name: row0.name, avatar: row0.avatar, self: row0.self,
              });
            }
          }
        }
      }
      row0.power = powerAll;
      row0.hunter = unlockedKnown > 0 ? Math.round(Math.sqrt(powerKnown / (unlockedKnown * 50)) * 100) : 0;
      row0.recentPerfect.sort((a, b) => b.at - a.at);
    });
    const withData = people.map((person) => byId[person.steamid]).filter((row) => row.games > 0);
    const unknownGames = withData.reduce((n, row) => n + row.unknown, 0);
    // ★ ③ 总榜排序键改「归一化质量」优先：hunter 与采样规模无关，power/rare/unlocked 都随采样规模放大。
    //   原口径（power 绝对值优先）会让「采样款数多的人」天然占优 —— 采样深度由「最近在玩 Top2」决定，
    //   即活跃度高的好友占优。实测：单款神话 500 分要采 17 款大众游戏（30 分/款）才追平。
    //   绝对量保留为次级排序键（数量信息不丢）。
    const byPower = withData.slice().sort((a, b) =>
      (b.hunter - a.hunter) || (b.power - a.power) || (b.rare - a.rare) || (b.unlocked - a.unlocked));
    const selfRow = byPower.find((row) => row.self) || null;
    const circleSum = (key) => withData.reduce((n, row) => n + row[key], 0);
    const byRecent = withData.filter((row) => row.unlocked7d > 0).sort((a, b) => b.unlocked7d - a.unlocked7d).slice(0, 10);
    const byRare = withData.filter((row) => row.rare > 0).sort((a, b) => b.rare - a.rare).slice(0, 10);
    // ★ ① 完美通关榜改按「最难那款」排序（与 SGLV 完美墙的 rarest 口径一致）：
    //   完美一个 2% 完成率的游戏比完美一个 70% 的值钱得多。款数降为次级键。
    //   perfectHardest = -1（难度未知）必须排到最后 —— 未知值参与比较时须显式排到一端
    //   （同 SGLV 的 rarityKey 纪律，否则 -1 会被当成"最难"顶到榜首）。
    const perfectKey = (row) => (row.perfectHardest < 0 ? 999 : row.perfectHardest);
    const byPerfect = withData.filter((row) => row.perfect > 0)
      .sort((a, b) => (perfectKey(a) - perfectKey(b)) || (b.perfect - a.perfect) || (b.rare - a.rare))
      .slice(0, 10);
    const byRate = allRates.sort((a, b) => b.rate - a.rate).slice(0, 10);
    // ★ ② 「最近通关」是**游戏维度**的榜（不是人维度）→ 单独成卡，界面必须注明，
    //   否则与四张人维度榜并排会让人误读成在比人。
    const recentPerfect = withData
      .reduce((acc, row) => acc.concat(row.recentPerfect || []), [])
      .sort((a, b) => b.at - a.at)
      .slice(0, 10);
    return {
      overall: byPower.slice(0, 50),
      overallTotal: byPower.length,
      myRank: selfRow ? byPower.indexOf(selfRow) + 1 : 0,
      recent7d: byRecent, rareTop: byRare, perfectTop: byPerfect, rateTop: byRate,
      // ★ 2.7.0 新增（纯增量字段）
      recentPerfect,
      indexed, unknownGames,
      friendTotal: friends.length,
      circle: {
        unlocked: circleSum('unlocked'), rare: circleSum('rare'), perfect: circleSum('perfect'),
        d7: circleSum('unlocked7d'),
        // 圈内最近一次通关时间（秒）
        lastCompletedAt: withData.reduce((n, row) => Math.max(n, Number(row.lastCompletedAt) || 0), 0) || null,
      },
      mine: selfRow ? {
        power: selfRow.power, unlocked: selfRow.unlocked, rare: selfRow.rare, perfect: selfRow.perfect,
        hunter: selfRow.hunter, games: selfRow.games,
        perfectHardest: selfRow.perfectHardest, completedGames: selfRow.completedGames,
        lastCompletedAt: selfRow.lastCompletedAt || null,
      } : null,
      mode: hasKey() ? 'webapi-full' : 'ssr-sample',
      coveragePct: friends.length ? Math.round((indexed / friends.length) * 1000) / 10 : 0,
      basis: (hasKey()
        ? '全量模式（WebAPI 轻接口）：本人 + 好友 ≤' + ACH_KEY_CAP + ' 人 ×（最近在玩 Top' + ACH_KEY_RECENT + ' + 时长最高 Top' + ACH_KEY_TOP + '），缓存 ' + Math.round(ACH_TTL / 3600000) + 'h；已索引 '
        : '采样口径（SSR 重接口）：本人 + 每人最近在玩的 Top ' + ACH_JOB_APPS + ' 款，每轮上限 ' + ACH_JOB_CAP + ' 人，缓存 ' + Math.round(ACH_TTL / 3600000) + 'h；已索引 ')
        + indexed + ' / ' + friends.length + ' 位好友',
      generatedAt: Date.now(),
    };
  }

  // ---- C4 画像「成就品味」维 ----
  const ACH_TASTE_ANCHORS = [[1, 20], [5, 40], [20, 60], [50, 80], [100, 100]];

  /** 成就品味：平均全球完成率（越低越硬核）/ 完美率 / 隐藏解锁率 / 稀有收藏数 */
  function scoreAchTaste(rows) {
    const empty = {
      score: null, personaTag: '无数据', emoji: '❔',
      desc: '还没有成就采样 —— 在好友排行页跑一轮成就采样后解锁这一维',
      detail: '已采样 0 款游戏',
    };
    if (!Array.isArray(rows) || !rows.length) return empty;
    const publicRows = rows.filter((r) => r && r.privacy !== 'unknown');
    if (!publicRows.length) {
      return { score: null, personaTag: '成就私密', emoji: '🔒', desc: '成就隐私已关闭或全部被挡', detail: '已采样 ' + rows.length + ' 款，全部 unknown（unknown ≠ 0）' };
    }
    let unlockedCount = 0; let activeDefs = 0;
    let pctSum = 0; let pctN = 0;
    let hiddenTotal = 0; let hiddenOwned = 0;
    let rareOwned = 0; let perfect = 0;
    for (const r of publicRows) {
      let unlockedActive = 0;
      let rowActive = 0;          // ★ ④ 本行的有效成就数（从 items 重算，不用 r.activeTotal）
      for (const it of (r.items || [])) {
        if (!Array.isArray(it)) continue;
        const flags = Number(it[5]) || 0;
        if ((flags & 2) === 2) continue;
        activeDefs++;
        rowActive++;
        const isUnlocked = it[2] === 1;
        const pct = Number(it[4]);
        if ((flags & 1) === 1) { hiddenTotal++; if (isUnlocked) hiddenOwned++; }
        if (!isUnlocked) continue;
        unlockedActive++; unlockedCount++;
        if (pct >= 0) { pctSum += pct; pctN++; }
        if (pct >= 0 && pct < ACH_RARE_PCT) rareOwned++;
      }
      // ④ 分母优先用重算值；items 缺失的老数据才回退存储字段
      const rowDenom = rowActive > 0 ? rowActive : Math.max(0, Number(r.activeTotal) || 0);
      if (rowDenom >= ACH_WALL_MIN_ACTIVE && unlockedActive === rowDenom) perfect++;
    }
    if (!unlockedCount) {
      return {
        score: 0, personaTag: '弃坑王', emoji: '🚪',
        desc: '采样 ' + publicRows.length + ' 款，一个成就都没解锁',
        detail: '解锁 0 / ' + activeDefs + '（有效成就）',
      };
    }
    const avgPct = pctN ? pctSum / pctN : -1;
    const hard = avgPct < 0 ? 50 : Math.round(clamp(100 * (1 - Math.log(avgPct + 1) / Math.log(51)), 0, 100));
    const perfectScore = Math.round(clamp((perfect / publicRows.length) * 100, 0, 100));
    const hiddenScore = hiddenTotal ? Math.round(clamp((hiddenOwned / hiddenTotal) * 100, 0, 100)) : 0;
    const rareScore = Math.round(clamp(logAnchor(rareOwned, ACH_TASTE_ANCHORS), 0, 100));
    const score = Math.round(clamp(0.35 * hard + 0.30 * perfectScore + 0.15 * hiddenScore + 0.20 * rareScore, 0, 100));
    let personaTag; let emoji; let desc;
    if (perfect >= 1 && perfect / publicRows.length >= 0.25) {
      personaTag = '完美主义者'; emoji = '🏆';
      desc = perfect + ' 款全解锁 · 解锁成就平均全球完成率 ' + (avgPct < 0 ? '—' : r1(avgPct) + '%');
    } else if (hard >= 60 || rareScore >= 60) {
      personaTag = '猎手'; emoji = '🎯';
      desc = '解锁里藏着 ' + rareOwned + ' 个稀有成就 · 平均全球完成率 ' + (avgPct < 0 ? '—' : r1(avgPct) + '%');
    } else if (activeDefs > 0 && unlockedCount / activeDefs < 0.1) {
      personaTag = '弃坑王'; emoji = '🚪';
      desc = '完成率 ' + Math.round((unlockedCount / activeDefs) * 100) + '%，开了头就没回去';
    } else {
      personaTag = '观光客'; emoji = '📷';
      desc = '解锁成就平均全球完成率 ' + (avgPct < 0 ? '—' : r1(avgPct) + '%') + '，大众路线走得稳';
    }
    return {
      score, personaTag, emoji, desc,
      detail: '采样 ' + publicRows.length + ' 款 · 解锁 ' + unlockedCount + '/' + activeDefs
        + ' · 完美 ' + perfect + ' · 稀有 ' + rareOwned + ' · 隐藏 ' + hiddenOwned + '/' + hiddenTotal,
    };
  }

  // ==================== 2.8.0 · 本人成就墙（My Wall）====================
  //
  // 与「好友圈排行」**严格分开**：这一层只讲本人，不与人比较（避免维度混淆，
  // 同一理由见 2.7.0 把「最近通关」单独成卡）。
  // 口径沿用 2.7.0 的三条纪律：
  //   · 单位：items[3] 一律秒（见文件头契约）
  //   · 分母：一律从 items 重算（剔 archived）
  //   · 未知（pct=-1 / privacy=unknown）不冒充 0、不冒充稀有
  const ACH_SELF_CAP_NOKEY = 12;      // 无 key：SSR 重接口 0.2~2.3MB/次 + 1 req/s → 12 款是稳妥上限
  const ACH_SELF_CAP_KEY = 30;        // 有 key：轻接口几 KB/款 → 可以多采
  const ACH_SELF_TIMELINE_DAYS = 120; // 解锁日历跨度（约 4 个月）

  /**
   * 本人成就墙的**候选游戏**（纯函数）。
   * 口径：库内玩过的游戏，先按「近两周时长」再按「累计时长」降序，去重后取前 cap。
   * ⚠️ 为什么不全库扫：SSR 通路每款 0.2~2.3MB 且 1 req/s，全库 = 上百 MB，跑不动也等不起。
   *
   * @param {Array} games  游戏库条目 [{appid, name, icon, playtime_forever}]
   * @param {Array} recent 最近在玩条目 [{appid, name, playtime_2weeks}]
   * @param {number} cap   最多取几款（<=0 表示不限）
   * @returns {Array} [{appid, name, icon, playtime_forever, playtime_2weeks}]
   */
  function achSelfApps(games, recent, cap) {
    const map = Object.create(null);
    const put = (g) => {
      if (!g || typeof g !== 'object') return;
      const appid = Number(g.appid);
      if (!appid) return;
      let row = map[appid];
      if (!row) { row = map[appid] = { appid, name: '', icon: '', playtime_forever: 0, playtime_2weeks: 0 }; }
      if (g.name && !row.name) row.name = String(g.name);
      if (g.icon && !row.icon) row.icon = String(g.icon);
      row.playtime_forever = Math.max(row.playtime_forever, Number(g.playtime_forever) || 0);
      row.playtime_2weeks = Math.max(row.playtime_2weeks, Number(g.playtime_2weeks) || 0);
    };
    (Array.isArray(games) ? games : []).forEach(put);
    (Array.isArray(recent) ? recent : []).forEach(put);
    const list = Object.keys(map).map((k) => map[k])
      .filter((r) => r.playtime_forever > 0 || r.playtime_2weeks > 0);
    list.sort((a, b) => (b.playtime_2weeks - a.playtime_2weeks) || (b.playtime_forever - a.playtime_forever));
    const limit = Number(cap) > 0 ? Math.floor(Number(cap)) : list.length;
    return list.slice(0, limit);
  }

  /**
   * 一行成就的**稀有度分布**（五档 + unknown），纯函数。
   * unknown ≠ 稀有：pct 未知的已解锁成就单列，不混进「稀有」档去刷含金量。
   */
  function achTierCounts(items) {
    const counts = { mythic: 0, legend: 0, rare: 0, uncommon: 0, common: 0, unknown: 0 };
    for (const it of (Array.isArray(items) ? items : [])) {
      if (!Array.isArray(it)) continue;
      if (((Number(it[5]) || 0) & 2) === 2) continue;   // archived 不计
      if (Number(it[2]) !== 1) continue;                // 只看已解锁
      const tier = achTierOf(it[4]);
      if (!tier) { counts.unknown++; continue; }        // pct 未知 → unknown
      counts[tier.key]++;
    }
    return counts;
  }

  /** 本地时区的「天序号」→ YYYYMMDD 数字（纯函数，热力图按本地天对齐） */
  function achDayKey(tsSec) {
    const d = new Date(Number(tsSec) * 1000);
    if (!Number.isFinite(d.getTime())) return 0;
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }

  /** YYYYMMDD → 'YYYY-MM-DD' */
  function achDayLabel(key) {
    const k = Number(key);
    if (!k) return '';
    const y = Math.floor(k / 10000);
    const m = Math.floor(k / 100) % 100;
    const d = k % 100;
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }

  /**
   * 解锁时间轴（近 N 天按天的解锁数），纯函数。
   * 返回**稀疏**列表（只含有解锁的日子），未解锁日由界面补零 ——
   * 这里不做日历补位，避免在数据层塞 UI 逻辑。
   * @returns {Array} [{key: YYYYMMDD, label: 'YYYY-MM-DD', count}]
   */
  function achUnlockTimeline(items, days, nowSec) {
    const span = Number(days) > 0 ? Math.floor(Number(days)) : ACH_SELF_TIMELINE_DAYS;
    const now = Number(nowSec) || Math.floor(Date.now() / 1000);
    const from = now - span * 86400;
    const counts = Object.create(null);
    for (const it of (Array.isArray(items) ? items : [])) {
      if (!Array.isArray(it)) continue;
      if (Number(it[2]) !== 1) continue;
      const t = achUnlockAtSec(it[3]);
      if (!t || t < from || t > now) continue;
      const key = achDayKey(t);
      counts[key] = (counts[key] || 0) + 1;
    }
    return Object.keys(counts).map(Number).sort((a, b) => a - b)
      .map((key) => ({ key, label: achDayLabel(key), count: counts[key] }));
  }

  /**
   * 通关日历网格（稠密序列，纯函数）：从 (今天 - span) 到今天逐日补齐，
   * 未解锁的日子 count = 0。界面直接按 weekday 摆格子，不必自己算日历。
   * 用 Date 组件步进（setDate）而不是 +86400 秒 —— 后者在夏令时地区会漂。
   */
  function achCalendarGrid(counts, span, nowSec) {
    const days = Number(span) > 0 ? Math.floor(Number(span)) : ACH_SELF_TIMELINE_DAYS;
    const now = Number(nowSec) || Math.floor(Date.now() / 1000);
    const today = new Date(now * 1000);
    const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days);
    const map = counts || Object.create(null);
    const cells = [];
    let max = 0, total = 0;
    for (let i = 0; i <= days; i++) {
      const key = cursor.getFullYear() * 10000 + (cursor.getMonth() + 1) * 100 + cursor.getDate();
      const count = Number(map[key]) || 0;
      if (count > max) max = count;
      total += count;
      cells.push({
        key,
        label: achDayLabel(key),
        weekday: (cursor.getDay() + 6) % 7,   // 0 = 周一
        count,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    return { cells, max, total, days };
  }

  /**
   * 占位名识别：`App <appid>` 是全代码域的兜底占位（GetRecentlyPlayedGames 不返回名字，
   * 各消费端都会补这一手），不是真游戏名。名字解析不能把它当真名收，
   * 否则占位会写进 achmeta、墙上整墙退化成 App 编号。
   */
  function achRealName(name) {
    const s = String(name == null ? '' : name).trim();
    if (!s || /^App \d+$/.test(s)) return '';
    return s;
  }

  /**
   * 本人成就墙的**聚合**（纯函数，不碰存储、不发请求）。
   * 输入 = 本人的成就行 + 游戏名表；输出 = 界面直接可渲染的结构。
   *
   * @param {Array}  rows     本人成就行（ach:<sid>:<appid> 的值）
   * @param {Array}  metaApps 游戏名 [{appid, name}]
   * @param {Object} opts     { now: 毫秒时间戳 }
   */
  function achSelfWallPure(rows, metaApps, opts) {
    const o = opts || {};
    const nowSec = Math.floor((Number(o.now) || Date.now()) / 1000);
    const nameByApp = Object.create(null);
    (Array.isArray(metaApps) ? metaApps : []).forEach((a) => {
      if (!a || typeof a !== 'object') return;
      const nm = achRealName(a.name);
      if (nm) nameByApp[String(a.appid)] = nm;   // 占位/空名不占位，后面的真名才能补进来
    });
    const tierCounts = { mythic: 0, legend: 0, rare: 0, uncommon: 0, common: 0, unknown: 0 };
    const dayCounts = Object.create(null);
    const apps = [];
    const perfectWall = [];
    const badges = [];
    let defs = 0, unlocked = 0, power = 0, powerKnown = 0, unlockedKnown = 0;
    let perfect = 0, rareOwned = 0, unknownApps = 0, blocked = 0;
    let firstUnlock = 0, lastUnlock = 0, lastCompleted = 0;
    for (const r of (Array.isArray(rows) ? rows : [])) {
      if (!r || typeof r !== 'object') continue;
      const appid = Number(r.appid);
      const game = nameByApp[String(appid)] || (appid ? ('App ' + appid) : '未知游戏');
      if (r.privacy === 'unknown' || r.blocked) {
        // 私密 / 被挡：单列，不冒充 0 解锁（unknown ≠ 0）
        unknownApps++;
        blocked += (r.blocked ? 1 : 0);
        continue;
      }
      const items = Array.isArray(r.items) ? r.items : [];
      const counts = achTierCounts(items);
      for (const k in tierCounts) tierCounts[k] += counts[k];
      let activeTotal = 0, unlockedActive = 0, rowLast = 0;
      for (const it of items) {
        if (!Array.isArray(it)) continue;
        if (((Number(it[5]) || 0) & 2) === 2) continue;   // archived 不进分母
        activeTotal++;
        if (Number(it[2]) !== 1) continue;
        unlockedActive++;
        unlocked++;
        const t = achUnlockAtSec(it[3]);
        if (t) {
          if (!firstUnlock || t < firstUnlock) firstUnlock = t;
          if (t > lastUnlock) lastUnlock = t;
          if (t > rowLast) rowLast = t;
          if (t <= nowSec) {
            const key = achDayKey(t);
            dayCounts[key] = (dayCounts[key] || 0) + 1;
          }
        }
        const pct = Number(it[4]);
        const tier = achTierOf(pct);
        power += tier ? ACH_TIER_WEIGHT[tier.key] : 1;   // pct 未知保守按 1
        if (tier) { powerKnown += ACH_TIER_WEIGHT[tier.key]; unlockedKnown++; }
        if (pct >= 0 && pct < ACH_RARE_PCT) {
          rareOwned++;
          // 稀有成就徽章：墙面上最亮的那些点（pct 越小越靠前）
          badges.push({
            appid, game,
            name: String(it[1] || it[0] || '成就'),
            api: String(it[0] || ''),
            pct,
            at: t,
            tier: tier ? tier.key : null,
          });
        }
      }
      defs += activeTotal;
      const rate = activeTotal > 0 ? Math.round((unlockedActive / activeTotal) * 1000) / 10 : 0;
      const hardest = achHardestPct(r);
      const gp = achGlobalPercentile(items);   // 2.10.0：全球保守分位（单款 = 最稀有已解锁那条）
      const completedAt = achCompletedAt(r);
      const isPerfect = activeTotal >= ACH_WALL_MIN_ACTIVE && unlockedActive === activeTotal;
      if (isPerfect) {
        perfect++;
        if (completedAt && completedAt > lastCompleted) lastCompleted = completedAt;
        perfectWall.push({
          appid, game, hardest, completedAt,
          unlocked: unlockedActive, activeTotal,
          rare: counts.mythic + counts.legend + counts.rare,
        });
      }
      apps.push({
        appid, game, unlocked: unlockedActive, activeTotal, rate,
        perfect: isPerfect, rarest: hardest, completedAt, lastUnlockAt: rowLast,
        counts, tier: achTierOf(hardest) ? achTierOf(hardest).key : null,
        globalTop: gp.top, globalBeat: gp.beat,   // 2.10.0：null = pct 全未知（unknown ≠ 0）
      });
    }
    // 完美墙：按「最难那款」升序（越硬核越前），未知难度排最后（沿用 rarityKey 纪律）
    const perfectKey = (row) => (row.hardest < 0 ? 999 : row.hardest);
    perfectWall.sort((a, b) => (perfectKey(a) - perfectKey(b)) || (b.unlocked - a.unlocked));
    apps.sort((a, b) => (b.rate - a.rate) || (b.unlocked - a.unlocked) || (a.appid - b.appid));
    const timeline = Object.keys(dayCounts).map(Number).sort((a, b) => a - b)
      .map((key) => ({ key, label: achDayLabel(key), count: dayCounts[key] }));
    // 稀有徽章：pct 升序（越稀有越靠前），同 pct 时按解锁时间倒序
    badges.sort((a, b) => (a.pct - b.pct) || (b.at - a.at));
    return {
      apps,
      perfectWall,
      timeline,
      calendar: achCalendarGrid(dayCounts, ACH_SELF_TIMELINE_DAYS, nowSec),
      badges: badges.slice(0, 60),
      badgeTotal: badges.length,
      tierCounts,
      totals: {
        apps: apps.length, defs, unlocked,
        rate: defs > 0 ? Math.round((unlocked / defs) * 1000) / 10 : 0,
        perfect, rareOwned, unknownApps, blocked,
        power,
        hunter: unlockedKnown > 0 ? Math.round(Math.sqrt(powerKnown / (unlockedKnown * 50)) * 100) : 0,
        firstUnlock, lastUnlock, lastCompleted,
      },
    };
  }

  /** 本人成就墙（实例入口）：只读缓存，绝不发请求 */
  function achSelfWall() {
    const self = myId();
    if (!/^\d{17}$/.test(self || '')) return { ok: false, reason: 'no-steamid', apps: [], perfectWall: [], timeline: [], tierCounts: {}, totals: {} };
    const rows = achRowsOf(self);
    const meta = get('achmeta') || {};
    const games = peekGames(self);
    const recent = peekRecent(self);
    // 游戏名解析：achmeta（采集时回写）在前，缺失/占位的由游戏库 / 最近在玩缓存逐款补 ——
    // 老数据（本人采集任务回写名字之前采的）不会因此在墙上退化成「App <appid>」。
    const metaApps = (((meta[self] || {}).apps) || []).slice();
    const pushCacheNames = (list) => {
      (Array.isArray(list) ? list : []).forEach((g) => {
        if (g && g.appid && achRealName(g.name)) metaApps.push({ appid: g.appid, name: g.name });
      });
    };
    pushCacheNames((games && games.games) || []);
    pushCacheNames((recent && recent.games) || []);
    const wall = achSelfWallPure(rows, metaApps, { now: Date.now() });
    wall.ok = true;
    wall.self = self;
    const roster = loadRoster();
    wall.name = ((roster && roster.own && roster.own.personaname) || '') || '我';
    wall.avatar = (roster && roster.own && roster.own.avatar) || '';
    // 游戏图标：库条目带 icon hash（成就行本身不带）
    const iconByApp = Object.create(null);
    ((games && games.games) || []).forEach((g) => {
      if (g && g.appid && g.icon) iconByApp[String(g.appid)] = g.icon;
    });
    (wall.apps || []).forEach((a) => { a.icon = iconByApp[String(a.appid)] || ''; });
    (wall.perfectWall || []).forEach((a) => { a.icon = iconByApp[String(a.appid)] || ''; });
    (wall.badges || []).forEach((b) => { b.icon = iconByApp[String(b.appid)] || ''; });
    // 2.10.0 纯增量：缺口分析（零新增请求）+ 全库全球分位（中位口径）
    wall.gap = achGapAnalysis(rows, metaApps);
    wall.percentile = achLibraryPercentile(rows);
    (wall.gap.nearPerfect || []).forEach((a) => { a.icon = iconByApp[String(a.appid)] || ''; });
    return wall;
  }

  // ---- 本人成就墙的采集任务（只采本人；渐进深度，无 key 走 SSR 限速）----
  const achSelfJob = {
    running: false, done: 0, total: 0, current: '', startedAt: 0, gen: 0,
    onProgress: null, onItem: null,
  };

  function achSelfJobState() {
    return {
      running: achSelfJob.running, done: achSelfJob.done, total: achSelfJob.total,
      current: achSelfJob.current, startedAt: achSelfJob.startedAt,
    };
  }

  function emitSelfAch() {
    if (typeof achSelfJob.onProgress !== 'function') return;
    try { achSelfJob.onProgress(Object.assign({ phase: 'self' }, achSelfJobState())); }
    catch (e) { /* 界面错误不打断采集 */ }
  }

  /**
   * 开始采集「我的成就墙」数据：按候选列表逐款拉取，边采边写库（界面可实时生长）。
   * · 无 key → 串行 1 路（ensureAchRow 内部已过 achSlot 的 1 req/s 限速）
   * · 有 key → 并发 ACH_KEY_CONCURRENCY（轻接口几 KB/款）
   * · 已缓存的款直接命中，不发请求（重复点第二次几乎瞬间完成）
   */
  function startSelfAchJob(opts) {
    const o = opts || {};
    if (typeof o.onProgress === 'function') achSelfJob.onProgress = o.onProgress;
    if (typeof o.onItem === 'function') achSelfJob.onItem = o.onItem;
    if (achSelfJob.running) return Object.assign({ ok: false, reason: 'running' }, achSelfJobState());
    const self = myId();
    if (!/^\d{17}$/.test(self || '')) return { ok: false, reason: 'no-steamid' };
    const cap = Number(o.cap) > 0 ? Math.floor(Number(o.cap)) : (hasKey() ? ACH_SELF_CAP_KEY : ACH_SELF_CAP_NOKEY);
    const games = peekGames(self);
    const recent = peekRecent(self);
    const candidates = achSelfApps((games && games.games) || [], (recent && recent.games) || [], cap);
    if (!candidates.length) return { ok: false, reason: 'no-games' };
    achSelfJob.running = true;
    achSelfJob.done = 0;
    achSelfJob.total = candidates.length;
    achSelfJob.current = '';
    achSelfJob.startedAt = Date.now();
    const gen = ++achSelfJob.gen;
    const limit = hasKey() ? Math.max(1, ACH_KEY_CONCURRENCY) : 1;
    let cursor = 0;
    const worker = async () => {
      while (cursor < candidates.length) {
        if (gen !== achSelfJob.gen) return;          // 被暂停/新一轮 → 立刻收手
        const item = candidates[cursor++];
        achSelfJob.current = item.name || String(item.appid);
        try {
          const row = await ensureAchRow(self, item.appid);
          if (typeof achSelfJob.onItem === 'function') {
            try { achSelfJob.onItem(row, item); } catch (e) { /* 忽略界面错误 */ }
          }
        } catch (e) { /* 单款失败不中断整轮 */ }
        achSelfJob.done++;
        emitSelfAch();
      }
    };
    const workers = [];
    for (let i = 0; i < Math.min(limit, candidates.length); i++) workers.push(worker());
    Promise.all(workers).then(() => {
      if (gen !== achSelfJob.gen) return;
      achSelfJob.running = false;
      achSelfJob.current = '';
      saveSelfAchMeta(self, candidates);
      emitSelfAch();
    }, () => {
      if (gen !== achSelfJob.gen) return;
      achSelfJob.running = false;
      achSelfJob.current = '';
      emitSelfAch();
    });
    return Object.assign({ ok: true }, achSelfJobState());
  }

  /**
   * 本人墙采集结果回写 achmeta（与好友通路 indexOneAch 同形状）：
   * 游戏名落盘，游戏库缓存过期后墙仍能读到真名；旧 meta 里已有的真名保留，只补不覆。
   */
  function saveSelfAchMeta(self, candidates) {
    const nameByApp = Object.create(null);
    (Array.isArray(candidates) ? candidates : []).forEach((c) => {
      const nm = achRealName(c && c.name);
      if (nm) nameByApp[String(c.appid)] = nm;
    });
    const meta = get('achmeta') || {};
    const prev = meta[self] || {};
    (prev.apps || []).forEach((a) => {
      const nm = achRealName(a && a.name);
      if (nm && !nameByApp[String(a.appid)]) nameByApp[String(a.appid)] = nm;
    });
    const rows = achRowsOf(self);
    meta[self] = {
      ts: Date.now(),
      apps: rows.map((row) => ({ appid: row.appid, name: nameByApp[String(row.appid)] || '' })),
      unknown: rows.length > 0 && rows.every((row) => row.privacy === 'unknown'),
    };
    set('achmeta', meta);
  }

  /** 暂停本人成就采集（当前款跑完即止） */
  function pauseSelfAchJob() {
    achSelfJob.gen++;
    achSelfJob.running = false;
    achSelfJob.current = '';
    emitSelfAch();
    return achSelfJobState();
  }

  // ==================== 2.10.0 · 缺口分析 / 全球分位 / 全球档案 / 导出 ====================
  // 口径来源：docs/social-center-global-achievement-gap-2026-11-19.md（§2.5 / §4 / §5）。
  // 三条硬纪律沿用：archived 不进分母；unknown（pct=-1 / privacy=unknown）≠ 0；
  // 「全球分位」是保守下界，文案只能写「前 X% / 至少领先 X%」，绝不写「全球第 N 名」。
  const ACH_GAP_EASY_PCT = 60;   // 「最容易补」门槛：全球 ≥60% 的人拿了而你没拿（对齐 SGLV popularMissing）
  const ACH_GAP_HARD_PCT = 1;    // 「最难啃」门槛：全球 <1%（神话档）且未解锁
  const ACH_GAP_NEAR_MAX = 2;    // 「临门一脚」：差 1~2 个就完美（对齐 SGLV nearPerfect）

  /** appid → 真名表（占位名 `App <appid>` 不当真名，与 achSelfWallPure 同纪律） */
  function achNameMap(metaApps) {
    const m = Object.create(null);
    (Array.isArray(metaApps) ? metaApps : []).forEach((a) => {
      if (!a || typeof a !== 'object') return;
      const nm = achRealName(a.name);
      if (nm) m[String(a.appid)] = nm;
    });
    return m;
  }

  /**
   * 单款游戏的「全球保守分位」（纯函数）。
   * 语义：你解锁了全球完成率 p% 的成就 ⇒ 你是那 p% 之一 ⇒ 你位于前 p%，
   * 至少击败了 (100−p)% 的玩家。取已解锁里**最稀有**的一条 → 最保守的下界。
   * pct 未知 / archived 不参与（unknown ≠ 稀有）。
   * @returns {{known:number, top:number|null, beat:number|null}} top=前 X%，beat=至少领先 X%
   */
  function achGlobalPercentile(items) {
    let min = -1, known = 0;
    for (const it of (Array.isArray(items) ? items : [])) {
      if (!Array.isArray(it)) continue;
      if (((Number(it[5]) || 0) & 2) === 2) continue;
      if (Number(it[2]) !== 1) continue;
      const pct = Number(it[4]);
      if (!Number.isFinite(pct) || pct < 0) continue;
      known++;
      if (min < 0 || pct < min) min = pct;
    }
    if (!known) return { known: 0, top: null, beat: null };
    return { known, top: Math.round(min * 10) / 10, beat: Math.round((100 - min) * 10) / 10 };
  }

  /**
   * 全库「全球分位」（纯函数，中位口径）：100 − median(已解锁且 pct 已知的成就)。
   * 回答「我的收藏整体处在全球分布的哪个位置」—— 不是排名，是保守表达。
   * asOf = 贡献了数据的行里**最旧**的抓取时间（ms）—— 全球率会漂移，界面必须带「截至」。
   */
  function achLibraryPercentile(rows) {
    const pcts = [];
    let asOf = 0;
    for (const r of (Array.isArray(rows) ? rows : [])) {
      if (!r || typeof r !== 'object' || r.privacy === 'unknown' || r.blocked) continue;
      let contributed = false;
      for (const it of (Array.isArray(r.items) ? r.items : [])) {
        if (!Array.isArray(it)) continue;
        if (((Number(it[5]) || 0) & 2) === 2) continue;
        if (Number(it[2]) !== 1) continue;
        const pct = Number(it[4]);
        if (!Number.isFinite(pct) || pct < 0) continue;
        pcts.push(pct);
        contributed = true;
      }
      if (contributed && r.ts && (!asOf || r.ts < asOf)) asOf = r.ts;
    }
    if (!pcts.length) return { known: 0, top: null, beat: null, asOf: 0 };
    pcts.sort((a, b) => a - b);
    const med = medianOf(pcts);
    return {
      known: pcts.length,
      top: Math.round(med * 10) / 10,
      beat: Math.round((100 - med) * 10) / 10,
      asOf,
    };
  }

  /**
   * 缺口分析（纯函数，零新增请求）—— items 本来就是全量成就（未解锁的也在），
   * 此前聚合层只统计已解锁，这里把「你还没拿的」暴露出来。口径对齐 SGLV S4：
   *   · 临门一脚 nearPerfect：有效成就 ≥5 且差 1~2 个；按缺口数升序、再按最稀有已解锁升序；
   *     missingItems 逐条带 pct（界面标注「全球 80% 都拿了」还是「<1% 硬骨头」），按 pct 降序（先易后难）。
   *   · 最容易补 easyMissing：未解锁且 pct ≥60，按 pct 降序（性价比最高的下一个目标），前 40。
   *   · 最难啃 hardMissing：未解锁且 pct <1，按 pct 升序（先别碰），前 40。
   * 私密 / blocked 整款跳过只记账；archived 不进分母；pct 未知的未解锁项计入 missing 总数但不进两榜。
   */
  function achGapAnalysis(rows, metaApps) {
    const nameByApp = achNameMap(metaApps);
    const nearPerfect = [], easyMissing = [], hardMissing = [];
    let games = 0, missing = 0, unknownApps = 0;
    for (const r of (Array.isArray(rows) ? rows : [])) {
      if (!r || typeof r !== 'object') continue;
      const appid = Number(r.appid);
      const game = nameByApp[String(appid)] || (appid ? ('App ' + appid) : '未知游戏');
      if (r.privacy === 'unknown' || r.blocked) { unknownApps++; continue; }
      const items = Array.isArray(r.items) ? r.items : [];
      let activeTotal = 0, unlockedActive = 0;
      const missingItems = [];
      for (const it of items) {
        if (!Array.isArray(it)) continue;
        if (((Number(it[5]) || 0) & 2) === 2) continue;   // archived 不进分母
        activeTotal++;
        if (Number(it[2]) === 1) { unlockedActive++; continue; }
        missing++;
        const pct = Number(it[4]);
        const known = Number.isFinite(pct) && pct >= 0;
        const tier = known ? achTierOf(pct) : null;
        const entry = {
          appid, game,
          api: String(it[0] || ''),
          name: String(it[1] || it[0] || '成就'),
          pct: known ? pct : -1,
          tier: tier ? tier.key : null,
        };
        missingItems.push(entry);
        if (known && pct >= ACH_GAP_EASY_PCT) easyMissing.push(entry);
        if (known && pct < ACH_GAP_HARD_PCT) hardMissing.push(entry);
      }
      if (activeTotal <= 0) continue;
      games++;
      const miss = activeTotal - unlockedActive;
      if (activeTotal >= ACH_WALL_MIN_ACTIVE && miss >= 1 && miss <= ACH_GAP_NEAR_MAX) {
        missingItems.sort((a, b) => (b.pct - a.pct));   // 最容易的先展示；未知(-1)排最后
        nearPerfect.push({
          appid, game, missing: miss, activeTotal, unlocked: unlockedActive,
          rate: Math.round((unlockedActive / activeTotal) * 1000) / 10,
          rarest: achHardestPct(r), missingItems,
        });
      }
    }
    const rarityKey = (g) => (g.rarest < 0 ? 999 : g.rarest);   // unknown 排最后（沿用既有纪律）
    nearPerfect.sort((a, b) => (a.missing - b.missing) || (rarityKey(a) - rarityKey(b)));
    easyMissing.sort((a, b) => (b.pct - a.pct) || (a.appid - b.appid));
    hardMissing.sort((a, b) => (a.pct - b.pct) || (a.appid - b.appid));
    return {
      nearPerfect: nearPerfect.slice(0, 30),
      easyMissing: easyMissing.slice(0, 40),
      hardMissing: hardMissing.slice(0, 40),
      totals: {
        games, missing, unknownApps,
        nearPerfectGames: nearPerfect.length,
        easyMissing: easyMissing.length,
        hardMissing: hardMissing.length,
      },
    };
  }

  // ---- 通道 B：免 Key 全球成就档案（定义 + 中文名 + 描述 + 图标 + hidden + archived + 全球率）----
  // ★ 2026-11-19 实测：IPlayerService/GetGameAchievements/v1 不需要任何 key（假 key 也 200），
  //   15~185KB/款，与通道 A 的 pct 逐条一致（620 的 51 条零差异）。
  // ⚠️ 这是未文档化行为，Steam 随时可能收紧 → 失败即回退通道 A（只有 pct），绝不把整条链路押在它上面。
  // 定义按游戏共享缓存（achdef:<appid>，7 天）—— 个人行 items 形状不变（定义与状态分离，§5.1）。
  const ACH_GAME_META_URL = 'https://api.steampowered.com/IPlayerService/GetGameAchievements/v1/?appid=';

  /** 图标 URL 现算（§5.3 规则，只存文件名不落 URL）：绝对 URL 原样；无扩展名补 .jpg */
  function achIconUrl(appid, icon) {
    const s = String(icon == null ? '' : icon).trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    const file = /\.(jpe?g|png|webp|gif)$/i.test(s) ? s : s + '.jpg';
    return 'https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/' + Number(appid) + '/' + file;
  }

  function parseAchGameMeta(data) {
    const list = (data && data.response && Array.isArray(data.response.achievements)) ? data.response.achievements : [];
    const defs = [];
    const seen = Object.create(null);
    let archived = 0;
    for (const a of list) {
      if (!a || typeof a !== 'object') continue;
      const apiName = String(a.internal_name || '').trim();   // internal_name 即 api_name（可与通道 A 直接对齐）
      if (!apiName || seen[apiName]) continue;
      seen[apiName] = 1;
      const isArch = a.archived === true;
      if (isArch) archived++;
      const raw = a.player_percent_unlocked;
      // ★ 字符串（"12.9"），必须 Number()；空/缺 = 无数据 → -1，不能当 0
      const pct = (raw == null || raw === '') ? -1 : Number(raw);
      defs.push({
        apiName,
        name: String(a.localized_name || '').trim(),   // 可能为空（无中文本地化），展示层回退 apiName
        desc: String(a.localized_desc || ''),
        icon: String(a.icon || ''),
        iconGray: String(a.icon_gray || ''),
        hidden: a.hidden === true,
        archived: isArch,
        pct: Number.isFinite(pct) ? pct : -1,
      });
    }
    return { defs, archived };
  }

  /**
   * 拉一款游戏的全球成就档案（通道 B，免 Key）。7 天共享缓存；空列表也缓存（该游戏无成就体系，别反复撞）。
   * 中文名全空 → 回退 language=english 再拉一次（仅全空时，避免逐条双请求）。
   * 通道 B 失败 → 回退通道 A（fetchAchPct，只有 pct，source='global_pct' 标记降级）。
   */
  async function fetchAchGameMeta(appid, force) {
    const want = Number(appid);
    if (!Number.isFinite(want) || want <= 0) return null;
    const ck = 'achdef:' + want;
    if (!force) {
      const cached = achMetaGet(ck);
      if (cached) return cached;
    }
    try {
      const data = await fetchJson(ACH_GAME_META_URL + want + '&language=schinese', 20000);
      let parsed = parseAchGameMeta(data);
      if (parsed.defs.length && parsed.defs.every((d) => !d.name)) {
        try {
          const en = await fetchJson(ACH_GAME_META_URL + want + '&language=english', 20000);
          const enParsed = parseAchGameMeta(en);
          if (enParsed.defs.length) parsed = enParsed;
        } catch (e) { /* 保留 schinese 结果（名字空但 pct/图标仍在） */ }
      }
      return set(ck, {
        ts: Date.now(), appid: want, source: 'player_service',
        defs: parsed.defs, archived: parsed.archived,
        activeTotal: parsed.defs.length - parsed.archived,
      });
    } catch (e) {
      try {
        const pctRow = await fetchAchPct(want);
        const map = (pctRow && pctRow.map) || null;
        if (map && Object.keys(map).length) {
          const defs = Object.keys(map).map((k) => ({
            apiName: k, name: '', desc: '', icon: '', iconGray: '',
            hidden: false, archived: false, pct: map[k],
          }));
          return set(ck, { ts: Date.now(), appid: want, source: 'global_pct', defs, archived: 0, activeTotal: defs.length });
        }
      } catch (e2) { /* 两条通道都不可用 */ }
      return null;
    }
  }

  /** 同步读档案缓存（不限 TTL —— 图标/描述是稳定定义，过期只影响全球率新鲜度，界面带 ts 展示） */
  function achGameMeta(appid) {
    const v = get('achdef:' + Number(appid));
    return (v && Array.isArray(v.defs)) ? v : null;
  }

  /** 按 apiName 查一条定义（图标/描述用）；没有缓存返回 null */
  function achDefOf(appid, apiName) {
    const meta = achGameMeta(appid);
    if (!meta) return null;
    const want = String(apiName || '');
    for (const d of meta.defs) { if (d.apiName === want) return d; }
    return null;
  }

  // ---- 导出（§5.4 规格：BOM + CRLF + RFC4180；自包含 HTML）----
  const ACH_CSV_HEADER = 'appId,游戏,已解锁成就,成就总数,完成度%,成就API名,成就名,描述,已解锁,解锁时间,全局解锁率%';

  /** 解锁时间 → 'YYYY-MM-DD HH:mm'（本地时区）；无效/未解锁 → 空串（绝不输出 1970） */
  function achExportTime(sec) {
    const n = achUnlockAtSec(sec);
    if (!n) return '';
    const d = new Date(n * 1000);
    if (!Number.isFinite(d.getTime())) return '';
    const p2 = (v) => String(v).padStart(2, '0');
    return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes());
  }

  /** RFC4180 转义：含 " / , / CR / LF 的字段用 " 包裹且内部 " → "" */
  function achCsvCell(v) {
    const s = String(v == null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }

  function achHtmlEsc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  /** 导出用的行过滤：私密/blocked/空行不进导出（unknown ≠ 0，导出去会冒充 0 解锁） */
  function achExportRows(rows) {
    const out = [];
    for (const r of (Array.isArray(rows) ? rows : [])) {
      if (!r || typeof r !== 'object' || r.privacy === 'unknown' || r.blocked) continue;
      const appid = Number(r.appid);
      if (!appid) continue;
      const items = (Array.isArray(r.items) ? r.items : [])
        .filter((it) => Array.isArray(it) && ((Number(it[5]) || 0) & 2) !== 2);   // archived 不进导出
      if (!items.length) continue;
      out.push({ appid, items, row: r });
    }
    return out;
  }

  /**
   * CSV 导出（逐成就一行，游戏字段重复）。表头逐字对齐 Achievement Engine EXPORT_CSV_HEADER。
   * ★ BOM（\uFEFF）开头 —— 否则中文 Excel 打开是乱码；CRLF 行尾；RFC4180 转义。
   * @param {Array}  rows     本人成就行
   * @param {Array}  metaApps [{appid, name}]
   * @param {Object} defMaps  { [appid]: { [apiName]: {desc,...} } }（描述来自通道 B 档案，可缺）
   */
  function buildAchExportCsv(rows, metaApps, defMaps) {
    const nameByApp = achNameMap(metaApps);
    const lines = [ACH_CSV_HEADER];
    for (const g of achExportRows(rows)) {
      const game = nameByApp[String(g.appid)] || ('App ' + g.appid);
      const activeTotal = g.items.length;
      const unlocked = g.items.filter((it) => Number(it[2]) === 1).length;
      const rate = Math.round((unlocked / activeTotal) * 1000) / 10;
      const defs = (defMaps && defMaps[g.appid]) || {};
      for (const it of g.items) {
        const def = defs[String(it[0])] || {};
        const pct = Number(it[4]);
        lines.push([
          g.appid, achCsvCell(game), unlocked, activeTotal, rate,
          achCsvCell(it[0]), achCsvCell(it[1] || it[0]), achCsvCell(def.desc || ''),
          Number(it[2]) === 1 ? 1 : 0, achCsvCell(achExportTime(it[3])),
          (Number.isFinite(pct) && pct >= 0) ? pct : '',
        ].join(','));
      }
    }
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }

  /**
   * 自包含 HTML 导出（无外链、内联样式；每款一个 <section>，完美通关打 data-done="1"）。
   * 与 data-hub hub report 同思路：单文件可直接丢给浏览器 / AI Agent。
   */
  function buildAchExportHtml(rows, metaApps, defMaps, opts) {
    const o = opts || {};
    const nameByApp = achNameMap(metaApps);
    const groups = achExportRows(rows);
    let gUnlocked = 0, gDefs = 0, gPerfect = 0;
    const sections = groups.map((g) => {
      const game = nameByApp[String(g.appid)] || ('App ' + g.appid);
      const activeTotal = g.items.length;
      const unlocked = g.items.filter((it) => Number(it[2]) === 1).length;
      const rate = Math.round((unlocked / activeTotal) * 1000) / 10;
      const perfect = activeTotal >= ACH_WALL_MIN_ACTIVE && unlocked === activeTotal;
      const completedAt = achCompletedAt(g.row);
      const hardest = achHardestPct(g.row);
      gUnlocked += unlocked; gDefs += activeTotal; if (perfect) gPerfect++;
      const defs = (defMaps && defMaps[g.appid]) || {};
      const trs = g.items.map((it) => {
        const def = defs[String(it[0])] || {};
        const isUn = Number(it[2]) === 1;
        const pct = Number(it[4]);
        const pctTxt = (Number.isFinite(pct) && pct >= 0) ? (Math.round(pct * 10) / 10) + '%' : '—';
        const tier = (Number.isFinite(pct) && pct >= 0) ? achTierOf(pct) : null;
        return '<tr class="' + (isUn ? 'un' : 'lk') + '">' +
          '<td>' + (isUn ? '✓' : '—') + '</td>' +
          '<td><b>' + achHtmlEsc(it[1] || it[0]) + '</b>' + (def.desc ? '<small>' + achHtmlEsc(def.desc) + '</small>' : '') + '</td>' +
          '<td>' + achHtmlEsc(achExportTime(it[3])) + '</td>' +
          '<td class="pct ' + (tier ? 't-' + tier.key : '') + '">' + pctTxt + '</td></tr>';
      }).join('');
      const sum = [];
      if (completedAt) sum.push('通关日期 ' + achHtmlEsc(achExportTime(completedAt).slice(0, 10)));
      if (hardest >= 0) sum.push('最稀有已解锁 ' + (Math.round(hardest * 10) / 10) + '%');
      return '<section data-appid="' + g.appid + '"' + (perfect ? ' data-done="1"' : '') + '>' +
        '<h2>' + achHtmlEsc(game) + '<span>' + unlocked + ' / ' + activeTotal + ' · ' + rate + '%' + (perfect ? ' · ★ 完美通关' : '') + '</span></h2>' +
        (sum.length ? '<p class="sum">' + sum.join(' · ') + '</p>' : '') +
        '<table><thead><tr><th>已解锁</th><th>成就</th><th>解锁时间</th><th>全球解锁率</th></tr></thead><tbody>' + trs + '</tbody></table></section>';
    }).join('');
    const genAt = achExportTime(Math.floor((Number(o.now) || Date.now()) / 1000));
    const rateAll = gDefs > 0 ? Math.round((gUnlocked / gDefs) * 1000) / 10 : 0;
    return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>我的成就档案 · ' + achHtmlEsc(o.name || 'Steam') + '</title><style>' +
      'body{margin:0;background:#0b0f16;color:#dbe4ee;font-family:system-ui,"PingFang SC","Microsoft YaHei",sans-serif;font-size:14px}' +
      '.wrap{max-width:960px;margin:0 auto;padding:28px 18px 60px}' +
      'header h1{font-size:22px;margin:0 0 6px}header p{color:#8fa1b8;margin:4px 0;font-size:12.5px;line-height:1.7}' +
      'section{background:#111827;border:1px solid #1f2a3a;border-radius:12px;padding:14px 16px;margin:14px 0}' +
      'section[data-done="1"]{border-color:rgba(251,191,36,.45)}' +
      'h2{font-size:16px;margin:0 0 4px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
      'h2 span{color:#67e8f9;font-size:12.5px;font-weight:600}' +
      '.sum{color:#8fa1b8;font-size:12px;margin:2px 0 8px}' +
      'table{width:100%;border-collapse:collapse;font-size:13px}' +
      'th{color:#64748b;font-weight:600;text-align:left;font-size:11.5px;padding:4px 8px;border-bottom:1px solid #1f2a3a}' +
      'td{padding:5px 8px;border-bottom:1px solid rgba(31,42,58,.5);vertical-align:top}' +
      'tr.lk td{color:#64748b}tr.un td:first-child{color:#34d399}' +
      'td b{font-weight:600}td small{display:block;color:#64748b;font-size:11.5px;margin-top:2px}' +
      '.pct{font-variant-numeric:tabular-nums;white-space:nowrap}' +
      '.t-mythic{color:#fb7185}.t-legend{color:#fbbf24}.t-rare{color:#c084fc}.t-uncommon{color:#60a5fa}.t-common{color:#94a3b8}' +
      'footer{color:#64748b;font-size:11.5px;line-height:1.8;margin-top:22px}' +
      '</style></head><body><div class="wrap">' +
      '<header><h1>我的成就档案' + (o.name ? ' · ' + achHtmlEsc(o.name) : '') + '</h1>' +
      '<p>' + groups.length + ' 款游戏 · 已解锁 ' + gUnlocked + ' / ' + gDefs + '（' + rateAll + '%）· 完美通关 ' + gPerfect + ' 款 · 生成于 ' + achHtmlEsc(genAt) + '</p>' +
      '<p>全球解锁率 = 该游戏被 Steam 计入的玩家中解锁该成就的占比（一位小数，随时间漂移）。' +
      '「—」= 未知（私密/无数据），不当 0。已下架（archived）成就与私密游戏不在本档案内。</p></header>' +
      sections +
      '<footer>由 Steam 社交中心导出 · 数据来自 Steam 官方接口（个人成就 + 全球完成率）· 自包含单文件，无外链。</footer>' +
      '</div></body></html>';
  }

  root.SteamSocialCore = {
    version: VERSION,
    apiVersion: API_VERSION,
    ROSTER_TTL,
    ready,
    attach,
    loadRoster,
    rosterFresh,
    refreshRoster,
    getVac,
    getLevels,
    getMutual,
    fetchMutual,
    seedFriendCounts,
    startFriendCountJob,
    pauseFriendCountJob,
    friendCountJobState,
    peekGames,
    putGames,
    peekRecent,
    putRecent,
    fetchOwned,
    fetchRecent,
    kpi,
    dashAggregate,
    queryFriends,
    startVacFill,
    pauseVacFill,
    startLevelJob,
    pauseLevelJob,
    resumeLevelJob,
    levelJobState,
    rank,
    gameOwnershipRank,
    comparePair,
    compareMany,
    rankGame,
    searchGames,
    indexStats,
    startLibraryIndexJob,
    pauseLibraryIndexJob,
    resumeLibraryIndexJob,
    libraryJobState,
    friendName,
    gameIconUrl,
    // ---- 玩家画像（v2.0.0）----
    profileAggregate,
    profileHeat,
    profileDustRank,
    profileSubjects,
    priceMap,
    priceOf,
    priceCoverage,
    priceTargets,
    startPriceJob,
    pausePriceJob,
    priceJobState,
    reviewMap,
    reviewOf,
    reviewFresh,
    startReviewJob,
    pauseReviewJob,
    reviewJobState,
    // ---- 成就通路（2.3.0 · C1~C4；2.4.0 有 key 全量模式）----
    parseAchPage,
    fetchAchPage,
    fetchAchFull,
    fetchAchSchema,
    fetchAchPct,
    ensureAchRow,
    achAppsFor,
    peekAch,
    achRowsOf,
    achTierOf,
    startAchIndexJob,
    pauseAchIndexJob,
    resumeAchIndexJob,
    achJobState,
    achIndexStats,
    achTargets,
    achRankAggregate,
    // ---- 本人成就墙（2.8.0）----
    achSelfWall,
    startSelfAchJob,
    pauseSelfAchJob,
    achSelfJobState,
    scoreAchTaste,
    refreshRosterFromPage,
    // ---- 全球档案 / 图标 / 定义查询（2.10.0）----
    fetchAchGameMeta,
    achGameMeta,
    achDefOf,
    achIconUrl,
    pure: {
      friendDays,
      isNewFriend,
      computeKpi,
      filterFriends,
      sortFriends,
      comparePairLists,
      compareManyLists,
      // 画像纯函数（口径见 docs/private-database-design.md §4.10）
      computeLadder,
      computeStock,
      computeCountdown,
      computeNeglected,
      computeCph,
      computePersona,
      profileBaseline,
      logAnchor,
      medianOf,
      // 成就通路纯函数（口径见 docs/achievement-plugin-upgrades.md §1）
      parseAchPage,
      parseRosterHtml,
      miniIdToSteamId,
      achTierOf,
      scoreAchTaste,
      // ★ 2.7.0 新增：通关日期 / 完美难度 / 单位归一（纯函数，可独立单测）
      achCompletedAt,
      achHardestPct,
      achUnlockAtSec,
      // ★ 2.8.0 新增：本人成就墙（纯函数，可独立单测）
      achSelfApps,
      achTierCounts,
      achUnlockTimeline,
      achSelfWallPure,
      achCalendarGrid,
      achDayKey,
      achDayLabel,
      // ★ 2.10.0 新增：缺口分析 / 全球分位 / 图标 URL / 导出（纯函数，可独立单测）
      achGapAnalysis,
      achGlobalPercentile,
      achLibraryPercentile,
      achIconUrl,
      achExportTime,
      buildAchExportCsv,
      buildAchExportHtml,
    },
    tiers: {
      PLAYTIME_TIERS,
      RARITY_TIERS,
      PERSONA_DIMENSIONS,
      BREADTH_ANCHORS,
      SPEND_ANCHORS,
      ACH_TIERS,
      ACH_TIER_WEIGHT,
      ACH_RARE_PCT,
      ACH_WALL_MIN_ACTIVE,
      ACH_TTL,
      ACH_META_TTL,
      ACH_JOB_CAP,
      ACH_JOB_APPS,
      ACH_KEY_CAP,
      ACH_KEY_RECENT,
      ACH_KEY_TOP,
      ACH_KEY_CONCURRENCY,
      ACH_GAP_EASY_PCT,
      ACH_GAP_HARD_PCT,
      ACH_GAP_NEAR_MAX,
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
