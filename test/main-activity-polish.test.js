const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const scriptPath = path.resolve(__dirname, '../steam-activity-modern.user.js');
const source = fs.readFileSync(scriptPath, 'utf8');
let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`✗ ${name}\n${error.stack}`);
  }
}

function slice(start, end, from = 0) {
  const startIndex = source.indexOf(start, from);
  assert.notEqual(startIndex, -1, `缺少切片起点: ${start}`);
  const endIndex = source.indexOf(end, startIndex);
  assert.notEqual(endIndex, -1, `缺少切片终点: ${end}`);
  return source.slice(startIndex, endIndex);
}

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(...names) { names.forEach(name => this.values.add(name)); }
  remove(...names) { names.forEach(name => this.values.delete(name)); }
  contains(name) { return this.values.has(name); }
  toggle(name, force) {
    const next = force === undefined ? !this.values.has(name) : force;
    if (next) this.values.add(name);
    else this.values.delete(name);
    return next;
  }
}

function makeLine(text) {
  return { textContent: text, dataset: {}, classList: new FakeClassList() };
}

const classifyCode = slice('function classifyRollupLine', 'const MAIN_LONG_CONTENT_RULES');
const classifyContext = vm.createContext({ document: {} });
vm.runInContext(`${classifyCode}\nglobalThis.api = { classifyRollupLine, enhanceRollupLines };`, classifyContext);
const classifyApi = classifyContext.api;

test('四类中文普通动态分类准确', () => {
  assert.equal(classifyApi.classifyRollupLine(makeLine('甲 与 乙 成为了好友。')), 'friend');
  assert.equal(classifyApi.classifyRollupLine(makeLine('甲 第一次玩 Chant Wizard。')), 'firstplay');
  assert.equal(classifyApi.classifyRollupLine(makeLine('甲 已将 Chant Wizard 添加到自己的愿望单中。')), 'wishlist');
  assert.equal(classifyApi.classifyRollupLine(makeLine('甲 获得了某游戏的成就。')), 'achievement');
});

test('英文分类与未知文本兜底', () => {
  assert.equal(classifyApi.classifyRollupLine(makeLine('A and B are now friends.')), 'friend');
  assert.equal(classifyApi.classifyRollupLine(makeLine('A first played Dota 2.')), 'firstplay');
  assert.equal(classifyApi.classifyRollupLine(makeLine('A added Dota 2 to their wishlist.')), 'wishlist');
  assert.equal(classifyApi.classifyRollupLine(makeLine('A unlocked an achievement.')), 'achievement');
  assert.equal(classifyApi.classifyRollupLine(makeLine('A posted a screenshot.')), null);
});

test('分类 class 会在原地文本变化后更新', () => {
  const line = makeLine('甲 与 乙 成为了好友。');
  const root = { querySelectorAll: () => [line] };
  classifyApi.enhanceRollupLines(root);
  assert.equal(line.classList.contains('sf-rollup-friend'), true);
  line.textContent = '甲 已将 Dota 2 添加到自己的愿望单中。';
  classifyApi.enhanceRollupLines(root);
  assert.equal(line.classList.contains('sf-rollup-friend'), false);
  assert.equal(line.classList.contains('sf-rollup-wishlist'), true);
  assert.equal(line.dataset.sfRollupType, 'wishlist');
});

function makeButton() {
  return {
    attrs: {},
    listeners: {},
    innerHTML: '',
    disabled: false,
    setAttribute(name, value) { this.attrs[name] = value; },
    addEventListener(name, fn) { this.listeners[name] = fn; },
  };
}

function makeTarget(scrollHeight) {
  return {
    scrollHeight,
    dataset: {},
    classList: new FakeClassList(),
    button: null,
    values: {},
    style: {
      setProperty(name, value) { this.owner.values[name] = value; },
    },
    querySelector(selector) {
      return selector === '.sf-main-content-toggle' ? this.button : null;
    },
    appendChild(button) {
      this.button = button;
      this.children = [button];
    },
    children: [],
  };
}

const longRollup = makeTarget(360);
const shortRollup = makeTarget(100);
const longReview = makeTarget(480);
const shortReview = makeTarget(200);
for (const target of [longRollup, shortRollup, longReview, shortReview]) target.style.owner = target;
const longRoot = {
  querySelectorAll(selector) {
    if (selector === '.blotter_daily_rollup_line') return [longRollup, shortRollup];
    if (selector === '.blotter_recommendation_desc') return [longReview, shortReview];
    return [];
  },
};
const longCode = slice('const MAIN_LONG_CONTENT_RULES', 'let _mainActivityClampFrame');
const longContext = vm.createContext({
  CONFIG: { MAIN_ROLLUP_CLAMP_HEIGHT: 144, MAIN_REVIEW_CLAMP_HEIGHT: 280 },
  ICONS: { expand: '[+]', collapse: '[-]' },
  $: () => longRoot,
  el: (tag, attrs) => Object.assign(makeButton(), attrs),
});
vm.runInContext(`${longCode}\nglobalThis.api = { mainClampLongContents, setMainLongExpanded };`, longContext);
const longApi = longContext.api;

test('仅超过各自阈值的内容会折叠', () => {
  longApi.mainClampLongContents();
  assert.equal(longRollup.dataset.sfMainLong, 'rollup');
  assert.equal(longReview.dataset.sfMainLong, 'review');
  assert.equal(longRollup.classList.contains('sf-main-long-clamped'), true);
  assert.equal(longReview.classList.contains('sf-main-long-clamped'), true);
  assert.equal(longRollup.values['--sf-main-clamp-height'], '144px');
  assert.equal(longReview.values['--sf-main-clamp-height'], '280px');
  assert.equal(shortRollup.dataset.sfMainLong, undefined);
  assert.equal(shortReview.dataset.sfMainLong, undefined);
});

test('重复扫描不会重复插入按钮', () => {
  longApi.mainClampLongContents();
  assert.equal(longRollup.children.length, 1);
  assert.equal(longReview.children.length, 1);
});

test('长动态支持展开与重新收起', () => {
  longApi.setMainLongExpanded(longRollup, true);
  assert.equal(longRollup.classList.contains('sf-main-long-expanded'), true);
  assert.equal(longRollup.classList.contains('sf-main-long-clamped'), false);
  assert.equal(longRollup.button.attrs['aria-expanded'], 'true');
  let prevented = false;
  let stopped = false;
  longRollup.button.listeners.click({
    preventDefault() { prevented = true; },
    stopPropagation() { stopped = true; },
  });
  assert.equal(prevented, true);
  assert.equal(stopped, true);
  assert.equal(longRollup.classList.contains('sf-main-long-clamped'), true);
  assert.equal(longRollup.button.attrs['aria-expanded'], 'false');
});

test('汇总与评测使用不同的展开文案', () => {
  assert.match(longRollup.button.innerHTML, /展开全部/);
  assert.match(longReview.button.innerHTML, /展开评测/);
});

const displayCode = slice('function getShotKey', 'function updateOpenBtn');
const displayContext = vm.createContext({
  STEAM_ORIGINAL_IMAGE_SIZE: 5000,
  loadedOriginals: new Set(),
  getSteamOriginalImageUrl: src => `HD:${src}`,
});
vm.runInContext(`${displayCode}\nglobalThis.api = { getDisplaySrc, getOriginalSrc, getShotKey };`, displayContext);
const displayApi = displayContext.api;

test('单图首次打开使用已有缩略图', () => {
  const shot = { m_id: 'single', m_img: 'thumb.jpg', m_baseurl: '' };
  assert.equal(displayApi.getDisplaySrc(shot, false), 'thumb.jpg');
});

test('多图首次打开同样使用缩略图', () => {
  const shot = { m_id: 'multi', m_img: 'gallery-thumb.jpg', m_baseurl: '' };
  assert.equal(displayApi.getDisplaySrc(shot, true), 'gallery-thumb.jpg');
});

test('原图加载完成后才切换高清地址', () => {
  const shot = { m_id: 'cached', m_img: 'thumb.jpg', m_baseurl: '' };
  displayContext.loadedOriginals.add('cached');
  assert.equal(displayApi.getDisplaySrc(shot), 'HD:thumb.jpg');
  const withBase = { m_id: 'base', m_img: 'thumb.jpg', m_baseurl: 'https://img.example/full.jpg' };
  assert.match(displayApi.getOriginalSrc(withBase), /imw=5000&imh=5000/);
});

test('截图 onload 在首次设置 src 之前绑定', () => {
  const openCode = slice('window.openActivityImageView = function', 'function close()');
  assert.ok(openCode.indexOf('imgEl.onload = queueOpenAnim') < openCode.indexOf('navTo(idx);'));
  assert.match(openCode, /openQueued/);
  assert.match(openCode, /close\(\);\s*showToast\('截图加载失败/);
});

test('截图查看器不再有人工初始化延迟', () => {
  assert.equal(source.includes('setTimeout(() => setupActivityImageViewer(), 500)'), false);
  assert.match(source, /setupActivityImageViewer\(\);/);
  assert.match(source, /if \(openBtn\) openBtn\.style\.display = '';/);
});

test('四色使用指定的蓝绿黄紫', () => {
  assert.match(source, /sf-rollup-friend\{background:rgba\(56,189,248/);
  assert.match(source, /sf-rollup-firstplay\{background:rgba\(52,211,153/);
  assert.match(source, /sf-rollup-wishlist\{background:rgba\(250,204,21/);
  assert.match(source, /sf-rollup-achievement\{background:rgba\(168,85,247/);
  assert.match(source, /sf-rollup-wishlist[^}]+#facc15/);
});

test('汇总行为头像保留左侧空间，昵称不会被头像遮挡', () => {
  // Steam 原生把 .blotter_rollup_avatar 绝对定位在 left:14px，靠汇总行 padding-left:40px 让位；
  // 覆盖 padding 会把留白压没，头像就会盖住昵称。
  assert.match(source, /#blotter_content \.blotter_daily_rollup_line\{position:relative!important\}/);
  assert.match(source, /#blotter_content \.blotter_rollup_avatar\{left:4px!important\}/);
  assert.match(source, /padding:6px 10px 6px 40px!important/);
  assert.equal(source.includes('padding:6px 10px 6px 12px!important'), false);
});

test('日期标题包含渐变和右侧延伸线', () => {
  assert.match(source, /#blotter_content \.blotter_day_header\{[^}]+border-left:2px solid var\(--sf-accent\)/);
  assert.match(source, /#blotter_content \.blotter_day_header::after\{[^}]+flex:1 1 auto/);
});

test('长内容样式不污染瀑布流', () => {
  assert.match(source, /#sf-wf-overlay \.sf-main-content-toggle\{display:none!important\}/);
  assert.match(source, /#blotter_content \.sf-main-long-content\.sf-main-long-clamped/);
});

test('首屏和新内容都会执行普通动态增强', () => {
  assert.match(source, /waitForElement\('#blotter_content', setupMainActivityEnhancements\)/);
  const observerCode = slice('function observeNewContent()', '// ==================== 动态页面图片查看器');
  assert.match(observerCode, /enhanceMainActivityFeed\(\);/);
});

/* ==================== v4.32.0 瀑布流：热门筛选 + 远程接力 + 纯图性能 ==================== */

test('热门 chips 可按游戏筛选（接线完整）', () => {
  assert.match(source, /function wfApplyHotFilter\(appid\)/);
  assert.match(source, /function wfHotBlocksFor\(appid, hot\)/);
  assert.match(source, /wfHotFilterApp: null/);
  assert.match(source, /makeChip\(null, '全部', 0/);
  assert.match(source, /sf-wf-hot-active/);
  // 热门分析保留每游戏块集合；筛选后失效回「全部」
  assert.match(source, /blocks: rec\.blocks/);
  assert.match(source, /state\.wfHotFilterApp = null;/);
});

test('加载更多耗尽后接力从 Steam 拉后台内容', () => {
  assert.match(source, /function wfUpdateLoadMoreState\(\)/);
  assert.match(source, /function wfSteamHasMore\(\)/);
  assert.match(source, /从 Steam 加载更多动态/);
  assert.match(source, /loadBtn\.dataset\.sfRemote === '1'/);
  // 刷新合并：热门/纯图改增量，不再整墙重建（丢滚动位置的旧路径已移除）
  const refreshCode = slice('async function wfRefreshActivities', 'function closeWaterfallView');
  assert.equal(refreshCode.includes('wfSwitchMode(state.wfMode, { force: true })'), false);
  assert.match(refreshCode, /wfCollectImages\(true\)/);
  assert.match(refreshCode, /wfHotBlocksFor\(state\.wfHotFilterApp/);
  // 关闭浮窗时重置筛选与去重集
  const closeCode = slice('function closeWaterfallView', '// ==================== 游戏封面展开优化');
  assert.match(closeCode, /state\.wfHotFilterApp = null;/);
  assert.match(closeCode, /state\.wfImgSeen = null;/);
});

test('纯图批处理降 reflow：整批一次读布局 + Fragment + 占位淡入', () => {
  const batchCode = slice('function wfAppendImageBatch', 'function wfPimgMarkReady');
  assert.equal(batchCode.includes('findShortestCol'), false);
  assert.match(batchCode, /createDocumentFragment/);
  assert.match(batchCode, /decoding: 'async'/);
  assert.match(batchCode, /sf-pimg-img/);
  assert.match(batchCode, /wfEnsurePimgReadyListener/);
  // 委托 load/error 监听锁宽高比；屏外卡片 content-visibility 跳过渲染
  assert.match(source, /grid\.addEventListener\('load', wfPimgMarkReady, true\)/);
  assert.match(source, /grid\.addEventListener\('error', wfPimgMarkReady, true\)/);
  assert.match(source, /\.sf-pimg-card\{content-visibility:auto!important;contain-intrinsic-size:auto 260px!important\}/);
  // 新 CSS 段已注册进合并数组，且 fading 规则声明在 ready 之后（高清替换可覆盖）
  assert.match(source, /CSS_WF_PUREIMG, CSS_WF_V432,/);
  const v432 = slice('const CSS_WF_V432', '// ==================== 好友面板 v4.0');
  assert.ok(v432.indexOf('sf-pimg-ready') < v432.indexOf('sf-pimg-fading'));
});

test('wfHotBlocksFor：按游戏/全量/未知 appid 三种取块口径', () => {
  const code = slice('function wfHotEntryFor', '// ==================== v4.26.0 纯图模式：收集全部截图');
  const b1 = { id: 1 }, b2 = { id: 2 }, b3 = { id: 3 }, b4 = { id: 4 };
  const ctx = vm.createContext({ $$: () => [b1, b2, b3, b4] });
  vm.runInContext(`${code}\nglobalThis.api = { wfHotEntryFor, wfHotBlocksFor };`, ctx);
  const hot = {
    games: [{ appid: '10', blocks: new Set([b1, b2]) }, { appid: 20, blocks: new Set([b3]) }],
    blockSet: new Set([b1, b2, b3]),
  };
  // vm 跨 realm 数组原型不同，deepStrictEqual 会拒绝 → 比较 id 序列
  const ids = r => Array.from(r).map(b => b.id);
  assert.deepEqual(ids(ctx.api.wfHotBlocksFor('10', hot)), [1, 2]);
  assert.deepEqual(ids(ctx.api.wfHotBlocksFor(20, hot)), [3]); // 数字 appid 也能匹配（String 归一）
  assert.deepEqual(ids(ctx.api.wfHotBlocksFor(null, hot)), [1, 2, 3]); // 全量：文档顺序，不含非热门 b4
  assert.deepEqual(ids(ctx.api.wfHotBlocksFor('999', hot)), []); // 未知游戏 → 空
  assert.deepEqual(ids(ctx.api.wfHotBlocksFor('10', null)), []);
});

/* ==================== v4.38.0 热门 chips 同名重复（合集块名字串味） ==================== */

// 造 DOM 替身：anchor 只暴露 getAttribute('href') / textContent，block 只暴露 querySelectorAll
function hotCtx(blocks, types) {
  const code = slice('const SF_CJK_RE', '// ==================== v4.26.0 纯图模式：收集全部截图');
  const ctx = vm.createContext({
    $$: () => blocks,
    getBlockType: b => (types && types[b.id]) || 'game',
    CONFIG: { WF_HOT_MIN_COUNT: 3 },
    state: { wfHotResult: null },
  });
  vm.runInContext(
    `${code}\nglobalThis.api = { sfDecodeAppSlug, sfAppNameScore, sfAppNameCandidates, sfPickName, extractBlockGameInfo, sfHotNameKey, analyzeHotGames, wfHotBlocksFor };`,
    ctx
  );
  return ctx;
}
// href 列表 → block；text 为空模拟 logo 链接（Steam 的购买块首图链接没有文字）
function hotBlock(id, anchors) {
  return {
    id,
    querySelectorAll: () => anchors.map(([href, text]) => ({
      getAttribute: name => (name === 'href' ? href : null),
      textContent: text || '',
    })),
  };
}
const storeApp = (appid, slug, text) => [`https://store.steampowered.com/app/${appid}/${slug}`, text];
const communityApp = (appid, text) => [`https://steamcommunity.com/app/${appid}`, text];

test('extractBlockGameInfo：合集块里每个 appid 各自取名（不再第一款名字通吃）', () => {
  const bundle = hotBlock(1, [
    storeApp('3166220', 'Harukuru_HD_Spring_has_come_true', 'Harukuru HD. - Spring has come true? -'),
    ['https://steamcommunity.com/app/3166220', ''],
    storeApp('4150720', '酒鬼女神的酒诡', '酒鬼女神的酒诡'),
  ]);
  const ctx = hotCtx([bundle]);
  const info = ctx.api.extractBlockGameInfo(bundle);
  assert.deepEqual(Array.from(info.appids), ['3166220', '4150720']);
  assert.match(info.names['3166220'], /Harukuru/);
  assert.equal(info.names['4150720'], '酒鬼女神的酒诡');
  // 兼容字段：块内可信度最高的名字（纯图模式的卡片小标题仍用它）
  assert.equal(info.name, '酒鬼女神的酒诡');
  // 旧实现：整块只取第一个有文本的链接，会把 Harukuru 叫成「酒鬼女神的酒诡」
  assert.doesNotMatch(info.names['3166220'], /酒鬼/);
});

test('sfDecodeAppSlug / sfAppNameScore：slug 兜底与中文优先', () => {
  const ctx = hotCtx([]);
  assert.equal(ctx.api.sfDecodeAppSlug('https://store.steampowered.com/app/4528660/%E8%BF%AA%E8%AF%BA'), '迪诺');
  assert.equal(ctx.api.sfDecodeAppSlug('https://store.steampowered.com/app/1307690/The_Darkest_Tales'), 'The Darkest Tales');
  assert.equal(ctx.api.sfDecodeAppSlug('https://steamcommunity.com/app/379430'), ''); // 无 slug
  assert.equal(ctx.api.sfDecodeAppSlug('https://store.steampowered.com/app/1/'), '');
  // 中文名排在英文名之前（用户界面是中文，跨块取名要稳定）
  assert.ok(ctx.api.sfAppNameScore('波斯王子：失落的王冠') > ctx.api.sfAppNameScore('Prince of Persia The Lost Crown'));
  assert.equal(ctx.api.sfAppNameScore('Prince of Persia The Lost Crown'), 2);
  assert.equal(ctx.api.sfAppNameScore(''), 0);
  // 同 appid 既有文本又有 slug 时选文本（slug 少标点、英文，只当兜底）
  assert.equal(
    ctx.api.sfPickName([
      { name: 'Harukuru HD Spring has come true', score: 1 },
      { name: 'Harukuru HD. - Spring has come true? -', score: 2 },
    ]).name,
    'Harukuru HD. - Spring has come true? -'
  );
});

test('analyzeHotGames：合集块不再产出两个同名 chips', () => {
  // 真机数据形状：一条「新拥有 2 款游戏」同时挂 Harukuru 与 酒鬼，之后又单独出现酒鬼两次
  const b1 = hotBlock(1, [
    storeApp('3166220', 'Harukuru_HD_Spring_has_come_true', 'Harukuru HD. - Spring has come true? -'),
    storeApp('4150720', '酒鬼女神的酒诡', '酒鬼女神的酒诡'),
  ]);
  const b2 = hotBlock(2, [storeApp('4150720', '酒鬼女神的酒诡', '酒鬼女神的酒诡')]);
  const b3 = hotBlock(3, [storeApp('4150720', '酒鬼女神的酒诡', '酒鬼女神的酒诡')]);
  const ctx = hotCtx([b1, b2, b3]);
  const hot = ctx.api.analyzeHotGames();
  assert.equal(hot.games.length, 1); // 旧实现会出「酒鬼 ×3」+「酒鬼 ×1」两条
  assert.equal(hot.games[0].name, '酒鬼女神的酒诡');
  assert.equal(hot.games[0].count, 3);
  assert.deepEqual(Array.from(hot.games[0].appids), ['4150720']);
  // 名字不再按 appid 串味
  assert.doesNotMatch(source, /if \(!rec\.name && name\) rec\.name = name;/);
});

test('analyzeHotGames：同一游戏的不同 appid 按名字归并成一个条目', () => {
  const base = hotBlock(1, [communityApp('111', 'Foo')]);
  const deluxe = hotBlock(2, [communityApp('222', 'Foo')]); // 豪华版是另一个 appid，同名
  const again = hotBlock(3, [communityApp('111', 'Foo')]);
  const ctx = hotCtx([base, deluxe, again]);
  const hot = ctx.api.analyzeHotGames();
  assert.equal(hot.games.length, 1);
  assert.equal(hot.games[0].count, 3); // 单看 appid 都不到阈值，合并后才够
  assert.deepEqual(Array.from(hot.games[0].appids).sort(), ['111', '222']);
  // chips 点选任一 appid 都能筛到这条
  assert.deepEqual(Array.from(ctx.api.wfHotBlocksFor('222', hot)).map(b => b.id), [1, 2, 3]);
});

test('analyzeHotGames：同块出现本体 + 豪华版只计 1 次（不把热度翻倍）', () => {
  const bundle = hotBlock(1, [communityApp('111', 'Foo'), communityApp('222', 'Foo')]);
  const b2 = hotBlock(2, [communityApp('111', 'Foo')]);
  const b3 = hotBlock(3, [communityApp('222', 'Foo')]);
  const ctx = hotCtx([bundle, b2, b3]);
  const hot = ctx.api.analyzeHotGames();
  assert.equal(hot.games.length, 1);
  assert.equal(hot.games[0].count, 3); // 按 appid 各计会得到 4
});

test('analyzeHotGames：跨块补名字（某块只有 logo 链接也不出现 App xxxxxxx）', () => {
  const logoOnly = hotBlock(1, [['https://store.steampowered.com/app/333/', '']]);
  const named = hotBlock(2, [communityApp('333', 'Bar')]);
  const b3 = hotBlock(3, [['https://store.steampowered.com/app/333/', '']]);
  const ctx = hotCtx([logoOnly, named, b3]);
  const hot = ctx.api.analyzeHotGames();
  assert.equal(hot.games.length, 1);
  assert.equal(hot.games[0].name, 'Bar');
  assert.equal(hot.games[0].count, 3);
});

test('chips 选中态按 appids 匹配（归并条目刷新后不丢高亮）', () => {
  assert.match(source, /const activeEntry = wfHotEntryFor\(state\.wfHotFilterApp, hot\);/);
  assert.match(source, /activeEntry === g/);
  // 「筛选已失效」的两处判断（切模式 / 刷新增量）也要按 appids 归一
  assert.equal((source.match(/!wfHotEntryFor\(state\.wfHotFilterApp, state\.wfHotResult\)/g) || []).length, 2);
});

test('analyzeHotGames：同一 appid 多块里中英文混排时取中文名', () => {
  const en = hotBlock(1, [communityApp('2751000', 'Prince of Persia The Lost Crown')]);
  const zh = hotBlock(2, [storeApp('2751000', '%E6%B3%A2%E6%96%AF%E7%8E%8B%E5%AD%90', '波斯王子：失落的王冠')]);
  const zh2 = hotBlock(3, [communityApp('2751000', '波斯王子：失落的王冠')]);
  const ctx = hotCtx([en, zh, zh2]);
  const hot = ctx.api.analyzeHotGames();
  assert.equal(hot.games.length, 1);
  assert.equal(hot.games[0].name, '波斯王子：失落的王冠');
});

test('wfCollectImages 增量采集：只产出新图且跨批次去重', () => {
  const code = slice('function wfImageKey', '// ==================== v4.28.0 纯图模式：高清原图后台加载');
  const mkImg = src => ({ getAttribute: () => null, src });
  const mkBlock = imgs => ({
    dataset: { sfDate: '11-01' },
    querySelector: () => null,
    querySelectorAll: () => imgs,
  });
  const blockA = mkBlock([mkImg('https://cdn.example/shot1_116x65.jpg'), mkImg('https://cdn.example/shot1_116x65.jpg')]);
  const blockB = mkBlock([mkImg('https://cdn.example/shot2_116x65.jpg')]);
  const blocks = [blockA];
  const ctx = vm.createContext({
    $$: () => blocks,
    getBlockType: () => 'screenshot',
    extractBlockGameInfo: () => ({ appids: ['10'], name: 'GameA' }),
    getHighResImageUrl: img => `HD:${img.src}`,
    isSteamUserImageUrl: () => false, // wfMidThumbSrc 原样返回，简化断言
    getSteamOriginalImageUrl: src => `ORIG:${src}`,
    STEAM_ORIGINAL_IMAGE_SIZE: 5000,
    state: { wfImgSeen: null },
    window: { location: { href: 'https://steamcommunity.com/' } },
    URL,
  });
  vm.runInContext(`${code}\nglobalThis.api = { wfImageKey, wfCollectImages };`, ctx);
  const full = ctx.api.wfCollectImages();
  assert.equal(full.length, 1); // 同块内重复图去重
  assert.equal(full[0].src, 'HD:https://cdn.example/shot1_116x65.jpg');
  assert.equal(full[0].gameName, 'GameA');
  assert.equal(ctx.api.wfCollectImages(true).length, 0); // 无新块 → 增量空
  blocks.push(blockB); // 后台新动态入主池
  const inc = ctx.api.wfCollectImages(true);
  assert.equal(inc.length, 1); // 只产出新图，旧图不重复
  assert.match(inc[0].src, /shot2/);
  assert.equal(ctx.api.wfCollectImages(true).length, 0);
  assert.equal(ctx.api.wfCollectImages().length, 2); // 全量重采（切模式）重置去重集
});

/* ==================== v4.33.0 多截图缩略图条：选中态初始化溢出修复 ==================== */

test('缩略图条 72px 归一规则扩到条内所有 img/缩略图项', () => {
  const css = slice('const CSS_SCREENSHOTS_V433', '// ==================== 好友面板 v4.0');
  assert.match(css, /\.highlight_strip img\{height:72px!important;width:auto!important/);
  assert.match(css, /\.highlight_strip \.blotter_screenshot_gallery_image,\.highlight_strip \.highlight_strip_item\{height:72px!important/);
  // 条内禁用缩放类属性，防止选中项被放大；:has 规则独立成段（旧内核不识别时不拖垮整条）
  assert.match(css, /\.highlight_strip \.blotter_screenshot_gallery_image,\.highlight_strip \.highlight_strip_item,\.highlight_strip img\{transform:none!important;scale:1!important;zoom:1!important\}/);
  assert.match(css, /\.highlight_strip a:has\(img\)\{height:72px!important/);
  // 新 CSS 段已注册进合并数组
  assert.match(source, /CSS_WF_PUREIMG, CSS_WF_V432, CSS_SCREENSHOTS_V433,/);
});

test('缩略图条内联尺寸归一化：剥离原生画廊写入的过期布局值', () => {
  const code = slice('const SF_STRIP_INLINE_PROPS', 'function fixWidth()');
  const mkNode = props => {
    const styles = new Map(Object.entries(props));
    return {
      style: {
        getPropertyValue: p => styles.get(p) || '',
        removeProperty: p => { styles.delete(p); },
      },
      querySelectorAll: () => [],
      _styles: styles,
    };
  };
  const clean = mkNode({});
  const dirty = mkNode({ height: '84px', width: '202px', transform: 'scale(1.15)', 'max-height': '90px' });
  const scroller = {
    style: { width: '555px', removeProperty(p) { delete this[p]; } },
    querySelectorAll: () => [dirty, clean],
  };
  const strip = { querySelectorAll: () => [dirty, clean] };
  const ctx = vm.createContext({ $$: sel => (sel === '.highlight_strip_scroll' ? [scroller] : [strip, scroller]) });
  vm.runInContext(`${code}\nglobalThis.api = { normalizeHighlightStrips };`, ctx);
  ctx.api.normalizeHighlightStrips();
  assert.equal(scroller.style.width, undefined); // scroller 过期内联 width 被剥
  assert.equal(dirty._styles.size, 0); // height/width/transform/max-height 全部剥离
  assert.equal(clean._styles.size, 0); // 无内联值的节点不被误伤
});

test('样式变更观察覆盖子树并防抖，fixWidth 接管归一化', () => {
  assert.match(source, /const fixWidthDebounced = debounce\(fixWidth, 150\);/);
  assert.match(source, /new MutationObserver\(fixWidthDebounced\)/);
  assert.match(source, /attributeFilter: \['style'\], subtree: true/);
  // fixWidth 主流程保留，剥离内联尺寸改由归一化统一处理
  const fwCode = slice('function fixWidth()', '// ==================== v4.6 动态日期显示');
  assert.match(fwCode, /if \(e2\?\.style\.width\) e2\.removeAttribute\('style'\);/);
  assert.match(fwCode, /normalizeHighlightStrips\(\);/);
  assert.equal(fwCode.includes('highlight_strip_scroll'), false); // 旧的只清 scroller width 的路径已移入归一化
});

// ===== v4.34.0 图片查看器增强（翻转 / 长图滚动 / 复位）=====
const viewerEnhanceCode = slice(
  '// ==================== v4.34.0 图片查看器增强纯函数',
  '// ==================== /v4.34.0 图片查看器增强纯函数'
);
const viewerEnhanceCtx = vm.createContext({});
vm.runInContext(`${viewerEnhanceCode}\nglobalThis.api = { sfBuildTransform, sfLongScrollStep, sfViewResetState };`, viewerEnhanceCtx);
const veApi = viewerEnhanceCtx.api;

test('sfBuildTransform 叠加缩放/旋转/双轴翻转', () => {
  assert.equal(veApi.sfBuildTransform(1, 0, 0, 0, false, false), 'scale(1) translate(0px, 0px)');
  assert.equal(veApi.sfBuildTransform(2, 10, -5, 90, false, false), 'scale(2) translate(10px, -5px) rotate(90deg)');
  assert.equal(veApi.sfBuildTransform(1, 0, 0, 0, true, false), 'scale(1) translate(0px, 0px) scaleX(-1)');
  assert.equal(veApi.sfBuildTransform(1, 0, 0, 0, true, true), 'scale(1) translate(0px, 0px) scaleX(-1) scaleY(-1)');
  assert.equal(veApi.sfBuildTransform(1.5, 0, 0, 180, true, false), 'scale(1.5) translate(0px, 0px) rotate(180deg) scaleX(-1)');
});

test('sfLongScrollStep 长图滚动：未溢出时直接翻页', () => {
  const r1 = veApi.sfLongScrollStep(0, 120, 1, 400, 800); // 图 400 < 容器 800
  assert.equal(r1.shouldNext, true);
  assert.equal(r1.shouldPrev, false);
  assert.equal(r1.nextOffsetY, 0);
  const r2 = veApi.sfLongScrollStep(0, -120, 1, 400, 800);
  assert.equal(r2.shouldPrev, true);
  assert.equal(r2.shouldNext, false);
});

test('sfLongScrollStep 长图滚动：可平移区间内只平移不翻页', () => {
  // 图高 2000 * zoom1 - 容器 800 = 1200, panLimit = 600
  const r = veApi.sfLongScrollStep(0, 120, 1, 2000, 800, 80);
  assert.equal(r.shouldNext, false);
  assert.equal(r.shouldPrev, false);
  assert.equal(r.nextOffsetY, -80);
  assert.equal(veApi.sfLongScrollStep(-80, -120, 1, 2000, 800, 80).nextOffsetY, 0);
});

test('sfLongScrollStep 长图滚动：滚到底触发下一张并归零', () => {
  // panLimit=100, 当前已在 -90, 再向下滚 -> 越界 -> 翻页
  const r = veApi.sfLongScrollStep(-90, 120, 1, 1200, 1000, 40);
  assert.equal(r.shouldNext, true);
  assert.equal(r.nextOffsetY, 0);
  // 向上同理
  const r2 = veApi.sfLongScrollStep(90, -120, 1, 1200, 1000, 40);
  assert.equal(r2.shouldPrev, true);
  assert.equal(r2.nextOffsetY, 0);
});

test('sfLongScrollStep 长图滚动：zoom 缩放平移量（屏幕像素换算到 scale 前）', () => {
  // zoom=2, step=80 -> 位移 40
  const r = veApi.sfLongScrollStep(0, 120, 2, 4000, 800, 80);
  assert.equal(r.nextOffsetY, -40);
});

test('sfViewResetState 复位含翻转与滚轮模式', () => {
  const s = veApi.sfViewResetState();
  assert.equal(s.zoom, 1);
  assert.equal(s.rotation, 0);
  assert.equal(s.flipH, false);
  assert.equal(s.flipV, false);
  assert.equal(s.wheelMode, 'zoom');
});

test('两个 overlay 都接了翻转/长图滚动/复位按钮与快捷键', () => {
  // 活动页 overlay
  assert.match(source, /id="sf-act-fliph"[^>]*>\$\{ICONS\.flipH\}/);
  assert.match(source, /id="sf-act-flipv"[^>]*>\$\{ICONS\.flipV\}/);
  assert.match(source, /id="sf-act-mode"/);
  assert.match(source, /id="sf-act-reset"/);
  // 详情页 overlay
  assert.match(source, /id="sf-ov-fliph"[^>]*>\$\{ICONS\.flipH\}/);
  assert.match(source, /id="sf-ov-flipv"[^>]*>\$\{ICONS\.flipV\}/);
  assert.match(source, /id="sf-ov-mode"/);
  assert.match(source, /id="sf-ov-reset"/);
  // 快捷键 H/V/W/0 两套都在
  assert.match(source, /e\.key === 'h' \|\| e\.key === 'H'\) interaction\.flipHDo\(\)/);
  assert.match(source, /e\.key === '0'\) interaction\.resetView\(\)/);
  assert.match(source, /case 'h': case 'H': document\.querySelector\('#sf-ov-fliph'\)/);
  assert.match(source, /case '0': document\.querySelector\('#sf-ov-reset'\)/);
});

test('滚轮事件接线到长图滚动且滚到底翻页回调已绑定', () => {
  assert.match(source, /wheelMode === 'scroll'/);
  assert.match(source, /sfLongScrollStep\(offsetY, e\.deltaY, zoom, imgH, wrapH/);
  assert.match(source, /onLongScrollNext\?\.\(\)/);
  assert.match(source, /onLongScrollNext: \(\) => navTo\(idx \+ 1\)/);
  assert.match(source, /onLongScrollNext: \(\) => nav\(1\)/);
});

// ===== v4.34.0 批量点赞（借鉴 Steam_Zoom_Like）=====
const bulkLikeCode = slice(
  '// ==================== v4.34.0 批量点赞纯函数',
  '// ==================== /v4.34.0 批量点赞纯函数'
);
const bulkLikeCtx = vm.createContext({});
vm.runInContext(`${bulkLikeCode}\nglobalThis.api = { LIKE_TYPES, LIKE_INTERVAL, LIKE_MAX, sfLikeBlockType, sfLikeVoteSelector, sfLikeShouldVote };`, bulkLikeCtx);
const blApi = bulkLikeCtx.api;

function clsSet(...names) { const s = new Set(names); return n => s.has(n); }

test('sfLikeBlockType 按 class 判定四种动态类型（contains 非精确匹配）', () => {
  assert.equal(blApi.sfLikeBlockType(clsSet('blotter_recommendation', 'extra')), 'review');
  assert.equal(blApi.sfLikeBlockType(clsSet('blotter_gamepurchase')), 'game');
  assert.equal(blApi.sfLikeBlockType(clsSet('blotter_screenshot')), 'screenshot');
  assert.equal(blApi.sfLikeBlockType(clsSet('blotter_workshopitempublished')), 'other');
  assert.equal(blApi.sfLikeBlockType(clsSet()), 'other');
});

test('sfLikeVoteSelector 评测与普通动态用不同按钮选择器且排除已赞', () => {
  assert.match(blApi.sfLikeVoteSelector('review'), /UserReviewVoteUp.*not\(\.btn_active\)/);
  assert.match(blApi.sfLikeVoteSelector('screenshot'), /vote_up.*not\(\.active\)/);
  assert.match(blApi.sfLikeVoteSelector('other'), /vote_up.*not\(\.active\)/);
});

test('sfLikeShouldVote 三条件：勾选 + 未处理 + 有按钮', () => {
  const checked = { review: true, game: false };
  assert.equal(blApi.sfLikeShouldVote('review', checked, false, {}), true);
  assert.equal(blApi.sfLikeShouldVote('review', checked, true, {}), false); // 已处理
  assert.equal(blApi.sfLikeShouldVote('review', checked, false, null), false); // 无按钮
  assert.equal(blApi.sfLikeShouldVote('game', checked, false, {}), false); // 未勾选
});

test('批量点赞节流 400ms + 单次上限 200（修复原版 100ms 无上限）', () => {
  assert.equal(blApi.LIKE_INTERVAL, 400);
  assert.equal(blApi.LIKE_MAX, 200);
});

test('批量点赞修复原版粗糙点：空检查/点击后标记/自动停/异常兜底/暂停', () => {
  assert.match(source, /content\.classList\.contains\(cls\)/); // classList 而非精确相等
  assert.match(source, /btn\.click\(\);[\s\S]{0,320}state\.bulkLike\.seen\.add/); // 点击成功后才标记
  assert.match(source, /if \(!candidates\.length\) \{ bulkLikeStop\(/); // 无目标自动停
  assert.match(source, /if \(bl\.processed >= LIKE_MAX\) \{ bulkLikeStop\(/); // 上限自动停
  assert.match(source, /try \{[\s\S]{0,120}btn\.click\(\)/); // click 有 try/catch
  assert.match(source, /catch \(e\) \{[\s\S]{0,200}state\.bulkLike\.seen\.add\(content\)/); // 异常兜底
  assert.match(source, /function bulkLikeToggle\(\)[\s\S]{0,120}bulkLikeStop\('已暂停'\)/); // 可暂停
  assert.match(source, /beforeunload[\s\S]{0,120}bulkLikeStop\(\)/); // 卸载清理
});

test('批量点赞 UI 接线：悬浮按钮入口 + 类型勾选 + 写操作警告', () => {
  assert.match(source, /id: 'sf-bulk-like-btn'/);
  assert.match(source, /function createBulkLikeButton\(\) \{/);
  assert.match(source, /btn\.addEventListener\('click', bulkLikeQuickStart\)/);
  assert.match(source, /data-bl-type="\$\{t\.type\}"/);
  assert.match(source, /操作会真实点赞并写入你的 Steam 账号/);
  assert.match(source, /sf-bulk-like-types/); // 勾选持久化
});

// ===== v4.35.0：批量点赞入口改为右下角悬浮按钮 + 设置浮窗居中 =====
test('v4.35.0 批量点赞入口已移出筛选条（侧边分类导航模式下也要可达）', () => {
  // ① 筛选条里不能再有批量点赞按钮 —— 侧栏模式会把整条筛选条隐藏
  const filterBar = slice('function createFilterBar() {', '\n}\n');
  assert.ok(!/sf-bulk-like-btn/.test(filterBar), '筛选条里不得再有批量点赞入口');
  // ② 入口必须是 body 直属的悬浮按钮（不受 #sf-filter-bar 隐藏影响）
  const fab = slice('function createBulkLikeButton() {', '\n}\n');
  assert.match(fab, /id: 'sf-bulk-like-btn'/);
  assert.match(fab, /document\.body\.appendChild\(btn\)/, '悬浮按钮必须挂在 body 上');
  assert.match(fab, /btn\.addEventListener\('click', bulkLikeQuickStart\)/);
  // ③ 侧栏模式不得把它一起隐藏
  assert.ok(!/sf-sidebar-mode[^{]*\{[^}]*sf-bulk-like-btn[^}]*display:none/.test(source),
    '侧边分类导航模式下不得隐藏批量点赞入口');
  // ④ 进页面时必须真的创建它
  assert.match(source, /createBulkLikeButton\(\);/);
});

test('v4.35.0 批量点赞按钮并入右下角 FAB 栈（位置/配色/运行态）', () => {
  // FAB 基础样式表里必须带上它（否则就是个没有定位的裸按钮）
  const fabCss = slice('const CSS_FAB = `', '`;');
  assert.match(fabCss, /#sf-bulk-like-btn\{position:fixed/);
  assert.match(fabCss, /#sf-bulk-like-btn svg\{width:24px/);
  // 自己的配色与纵向位置（v4.37.1：在回顶部按钮之下）
  const blCss = slice('const CSS_BULK_LIKE = `', '`;');
  assert.match(blCss, /#sf-bulk-like-btn\{bottom:calc\(270px \+ var\(--sf-fab-lift,0px\)/);
  // v4.37.2：静态态并入统一玻璃底，只用玫瑰色描边标识语义（不再整块渐变）
  assert.match(blCss, /#sf-bulk-like-btn\{[^}]*border:1px solid rgba\(244,63,94,\.35\)/);
  // 运行态高亮 + 计数角标
  assert.match(blCss, /\.sf-bulk-like-btn\.sf-bl-running\{/);
  assert.match(blCss, /prefers-reduced-motion[\s\S]{0,120}sf-bulk-like-btn\.sf-bl-running\{animation:none/);
  assert.match(blCss, /\.sf-bl-badge\{/);
  assert.match(blCss, /#sf-bulk-like-btn\.sf-bl-running \.sf-bl-badge\{display:block/);
  // 移动端跟其余 FAB 同尺寸，bottom 偏移跟着上移
  assert.match(blCss, /@media\(max-width:600px\)\{#sf-bulk-like-btn\{bottom:calc\(206px \+ var\(--sf-fab-lift,0px\)/);
  // 运行中计数角标的数据来自 state
  assert.match(source, /const badge = btn\.querySelector\('\.sf-bl-badge'\)/);
  assert.match(source, /badge\.textContent = String\(bl\.processed\)/);
});

test('v4.35.0 批量点赞设置浮窗居中 + 遮罩 + Esc/点遮罩关闭', () => {
  const blCss = slice('const CSS_BULK_LIKE = `', '`;');
  // 遮罩：整屏 + 居中
  assert.match(blCss, /\.sf-bl-overlay\{position:fixed!important;inset:0!important/);
  assert.match(blCss, /\.sf-bl-overlay\{[^}]*align-items:center!important;justify-content:center!important/);
  // 面板本身不再靠 top/right 定位（此前是右上角固定小卡）
  assert.ok(!/\.sf-bulk-like-panel\{[^}]*top:64px/.test(blCss), '面板不得再固定在右上角');
  assert.ok(!/\.sf-bulk-like-panel\{[^}]*right:24px/.test(blCss), '面板不得再靠 right 定位');
  assert.match(blCss, /\.sf-bulk-like-panel\{[^}]*width:400px/);
  // 遮罩打开态 + 面板入场动画
  assert.match(blCss, /\.sf-bl-overlay\.sf-bl-open\{/);
  assert.match(blCss, /\.sf-bl-overlay\.sf-bl-open \.sf-bulk-like-panel\{/);
  // JS：遮罩挂载 + 点击遮罩关闭 + Esc 关闭
  assert.match(source, /className: 'sf-bl-overlay', id: 'sf-bl-overlay'/);
  assert.match(source, /if \(e\.target === overlay\) closeBulkLikePanel\(\)/);
  assert.match(source, /document\.addEventListener\('keydown', bulkLikePanelEscHandler\)/);
  assert.match(source, /if \(e\.key === 'Escape'\) closeBulkLikePanel\(\)/);
  // 关闭时要把 Esc 监听摘掉（否则反复开关会叠加监听）
  assert.match(source, /function closeBulkLikePanel\(\) \{[\s\S]{0,200}document\.removeEventListener\('keydown', bulkLikePanelEscHandler\)/);
});

// ===== v4.34.0 方案B：一键触发 + Shift 进配置 =====
test('批量点赞一键触发：左键开始/停止、Shift 进配置、停止冒泡防误筛', () => {
  assert.match(source, /function bulkLikeQuickStart\(e\) \{/);
  assert.match(source, /bulkLikeQuickStart[\s\S]{0,120}e\.stopPropagation\(\)/); // 阻止 row 委托
  assert.match(source, /if \(e\.shiftKey\) \{ toggleBulkLikePanel\(\); return; \}/); // Shift 进配置
  assert.match(source, /if \(!anyChecked\)[\s\S]{0,220}toggleBulkLikePanel\(\)/); // 无勾选开面板引导
  assert.match(source, /showToast\('请先在面板勾选要点赞的动态类型', 'warn'\)/); // 引导文案
  assert.match(source, /bulkLikeToggle\(\); \/\/ 已勾选：左键/); // 左键=开始/停止切换
});

test('批量点赞按钮状态同步：运行中高亮 + 文案 + 面板未开也同步', () => {
  assert.match(source, /function syncBulkLikeButton\(\) \{/);
  assert.match(source, /syncBulkLikeButton\(\); \/\/ 面板未打开时也要同步/);
  assert.match(source, /btn\.classList\.toggle\('sf-bl-running', !!bl\.running\)/);
  assert.match(source, /bl\.running \? `停止 \$\{bl\.processed\}` : '批量点赞'/);
  assert.match(source, /\.sf-bulk-like-btn\.sf-bl-running\{/); // 高亮 CSS
  assert.match(source, /prefers-reduced-motion[\s\S]{0,80}sf-bulk-like-btn\.sf-bl-running\{animation:none/); // 无障碍
});

test('批量点赞面板提示左键/Shift 操作方式', () => {
  assert.match(source, /左键点右下角悬浮按钮一键开始\/停止，Shift\+点击打开本面板/);
});

// ===== v4.34.0 图库导出（借鉴 Picviewer CE+ 批量导出原图地址）=====
const galleryExportCode = slice(
  '// ==================== v4.34.0 图库导出纯函数',
  '// ==================== /v4.34.0 图库导出纯函数'
);
const galleryExportCtx = vm.createContext({ Date });
vm.runInContext(`${galleryExportCode}\nglobalThis.api = { sfBuildImageExport, sfExportFilename };`, galleryExportCtx);
const geApi = galleryExportCtx.api;

test('sfBuildImageExport 提取原图链接并保留元数据', () => {
  const images = [
    { src: 'http://a/full1.jpg', preview: 'http://a/thumb1.jpg', gameName: 'Game A', dateText: '今天' },
    { src: '', preview: 'http://a/only.jpg', gameName: 'Game B', dateText: '' },
    { src: 'http://a/full3.jpg' },
  ];
  const out = geApi.sfBuildImageExport(images);
  assert.equal(out.count, 3);
  assert.equal(out.text, 'http://a/full1.jpg\nhttp://a/only.jpg\nhttp://a/full3.jpg');
  assert.equal(out.json.length, 3);
  assert.equal(out.json[0].gameName, 'Game A');
  assert.equal(out.json[1].url, 'http://a/only.jpg'); // 无 src 时用 preview
  assert.equal(out.json[2].gameName, '');
});

test('sfBuildImageExport 空输入与非法输入不崩', () => {
  assert.equal(geApi.sfBuildImageExport([]).count, 0);
  assert.equal(geApi.sfBuildImageExport(null).count, 0);
  assert.equal(geApi.sfBuildImageExport([{}, null, { src: '' }]).count, 0);
});

test('sfExportFilename 生成带时间戳的安全文件名', () => {
  assert.match(geApi.sfExportFilename(), /^steam-gallery-\d{8}-\d{4}$/);
});

test('图库导出接线：仅纯图模式显示 + 复制原图 + Shift 下载 JSON', () => {
  assert.match(source, /id="sf-wf-export-btn"/);
  assert.match(source, /exportBtn\.style\.display = mode === 'pureimg' \? '' : 'none'/);
  assert.match(source, /sfBuildImageExport\(state\.wfImages\)/);
  assert.match(source, /navigator\.clipboard\.writeText\(data\.text\)/);
  assert.match(source, /execCommand\('copy'\)/); // 复制回退
  assert.match(source, /e\.shiftKey[\s\S]{0,200}downloadJsonFile/);
  assert.match(source, /downloadJsonFile\(sfExportFilename\(\) \+ '\.json'/);
});

// ===== v4.37.0：改名为「好友动态与社交中心」+ 社交中心页首入口 =====
test('v4.37.0 脚本改名并升版', () => {
  assert.match(source, /\/\/ @name\s+Steam 好友动态与社交中心/);
  assert.match(source, /\/\/ @version\s+4\.44\.0/);
  assert.match(source, /\/\/ @description[^\n]*社交中心深度大盘/);
});

test('v4.42.0 动态页隐藏页首默认入口，改为右侧边缘拉手', () => {
  // 页首 Hero 入口整体移除（函数 / 样式 / 关闭记忆 / 设置按钮同步）
  assert.doesNotMatch(source, /createSocialHero|CSS_SOCIAL_HERO|sf-social-hero|sf-sh-settings|sfSocialHeroDismissed|syncSocialHeroSettingsBtn/);
  const edgeFn = slice('function createSocialEdgeHandle() {', '\n}\n');
  assert.match(edgeFn, /id: 'sf-ssc-edge'/);
  assert.match(edgeFn, /document\.body\.appendChild\(btn\)/);
  assert.match(edgeFn, /if \(Center\.isOpen\(\)\) \{ Center\.close\(\); return; \}/);
  assert.match(edgeFn, /closeSglvPanelIfOpen\(\)/);
  assert.match(edgeFn, /Center\.open\(\)/);
  // 必须在首屏初始化路径里创建（含 DOM 迟到兜底）
  assert.match(source, /waitForElement\('#blotter_page', \(\) => \{[\s\S]{0,200}createSocialEdgeHandle\(\)/);
  assert.match(source, /if \(!\$\('#sf-ssc-edge'\)\) createSocialEdgeHandle\(\)/);
  assert.match(source, /CSS_PAGE_ENHANCED, CSS_TOAST, CSS_MAIN_ACTIVITY, CSS_MOBILE, CSS_BULK_LIKE, CSS_SOCIAL_EDGE, CSS_V440_LIB/);
  // 变异自检：把 Hero 入口塞回去必须被抓到
  const broken = source.replace('function createSocialEdgeHandle() {', 'function createSocialHero() {}\nfunction createSocialEdgeHandle() {');
  assert.throws(() => assert.doesNotMatch(broken, /createSocialHero/));
});

test('v4.42.0 侧边拉手样式：右侧固定 / 打开停靠翻转 / 全屏隐藏 / 响应式与动效降级', () => {
  const edgeCss = slice('const CSS_SOCIAL_EDGE = `', '`;');
  assert.match(edgeCss, /#sf-ssc-edge\{[^}]*position:fixed!important;right:0!important;top:calc\(50% - 72px\)!important[^}]*width:22px!important;height:64px!important/);
  assert.match(edgeCss, /#sf-ssc-edge\{[^}]*linear-gradient\(135deg,#22d3ee 0%,#3b82f6 55%,#6366f1 100%\)!important/);
  assert.match(edgeCss, /#sf-ssc-edge\{[^}]*z-index:1000004!important/);
  assert.match(edgeCss, /#sf-ssc-edge:hover\{width:28px!important/);
  assert.match(edgeCss, /#sf-ssc-edge:focus-visible\{outline:2px solid #22d3ee!important/);
  assert.match(edgeCss, /#sf-ssc-edge\.sf-open\{right:min\(600px,100vw\)!important\}/);
  assert.match(edgeCss, /#sf-ssc-edge\.sf-open::after\{transform:rotate\(180deg\)!important\}/);
  assert.match(edgeCss, /#sf-ssc-edge\.sf-hidden\{opacity:0!important;visibility:hidden!important/);
  assert.match(edgeCss, /@media\(max-width:640px\)\{body\.sf-ssc-side-open #sf-ssc-edge\{display:none!important\}\}/);
  assert.match(edgeCss, /@media\(max-width:600px\)\{#sf-ssc-edge\{top:calc\(50% - 60px\)!important\}\}/);
  assert.match(edgeCss, /@media\(max-height:640px\)\{#sf-ssc-edge\{top:110px!important\}\}/);
  assert.match(edgeCss, /@media\(prefers-reduced-motion:reduce\)\{#sf-ssc-edge,#sf-ssc-edge::after\{transition:none!important\}\}/);
  // 侧边导航社交项样式仍保留
  assert.match(edgeCss, /\.sf-sidebar-social\{/);
});

test('v4.37.0 侧边导航新增社交中心固定入口（不受分类筛选影响）', () => {
  const navFn = slice('function createSidebarNav() {', '\n}\n');
  assert.match(navFn, /sf-sidebar-social/);
  assert.match(navFn, /dataset: \{ action: 'social' \}/);
  assert.match(navFn, /socialItem\.addEventListener\('click', openSocialCenter\)/);
  // 不得混进 FILTER_ITEMS（否则会被当成分类筛选并参与计数）
  const filterItems = slice('const FILTER_ITEMS = [', '];');
  assert.ok(!/social/.test(filterItems));
});

test('v4.37.0 社交中心 FAB 提示补全能力面', () => {
  assert.match(source, /btn\.title = '社交中心 · 深度大盘 \/ 玩家画像 \/ 成就墙 \/ 排行 \/ 比对'/);
});

test('v4.37.0 改名迁移：检测旧版双份 UI 并提示删除', () => {
  const fn = slice('function warnLegacyDuplicate() {', '\n}\n');
  assert.match(fn, /querySelectorAll\('#sf-filter-bar'\)\.length/);
  assert.match(fn, /querySelectorAll\('#sf-social-btn'\)\.length/);
  assert.match(fn, /bars <= 1 && socialBtns <= 1/);
  assert.match(fn, /showToast\('检测到旧版「Steam 好友动态」仍在运行/);
  assert.match(source, /warnLegacyDuplicate\(\);/);
});

test('v4.37.1 回顶部按钮位于点赞按钮之上（隐藏时不留空洞）', () => {
  const fabCss = slice('const CSS_FAB = `', '`;');
  assert.match(fabCss, /#sf-top-btn\{bottom:calc\(330px \+ var\(--sf-fab-lift,0px\)/);
  const mobileCss = slice("const CSS_MOBILE = '", "';");
  assert.match(mobileCss, /#sf-top-btn\{bottom:calc\(254px \+ var\(--sf-fab-lift,0px\)/);
  const blCss = slice('const CSS_BULK_LIKE = `', '`;');
  assert.match(blCss, /#sf-bulk-like-btn\{bottom:calc\(270px \+ var\(--sf-fab-lift,0px\)/);
  assert.match(blCss, /@media\(max-width:600px\)\{#sf-bulk-like-btn\{bottom:calc\(206px \+ var\(--sf-fab-lift,0px\)/);
});

test('v4.39.0 回顶部改为可中断 rAF 缓动滚动', () => {
  const glideFn = slice('function sfGlideTo(target) {', '\n}\n');
  assert.match(glideFn, /requestAnimationFrame\(step\)/);
  assert.match(glideFn, /sfPrefersReducedMotion\(\)/);
  assert.match(glideFn, /sfLockScrollBehavior\(\)/);
  const haltFn = slice('function sfHaltGlide() {', '\n}\n');
  assert.match(haltFn, /cancelAnimationFrame\(sfGlideRaf\)/);
  const panelFn = slice('function createFriendPanel() {', '\n}\n');
  assert.match(panelFn, /topBtn\.addEventListener\('click', \(\) => sfGlideTo\(0\)\)/);
  assert.match(panelFn, /window\.addEventListener\('wheel', sfHaltGlide, \{ passive: true, capture: true \}\)/);
  assert.match(panelFn, /window\.addEventListener\('touchstart', sfHaltGlide, \{ passive: true, capture: true \}\)/);
  assert.match(panelFn, /window\.addEventListener\('keydown', onGlideKeydown/);
});

test('v4.39.0 FAB 栈避让可视视口遮挡', () => {
  const liftFn = slice('function setupFabViewportLift() {', '\n}\n');
  assert.match(liftFn, /window\.visualViewport/);
  assert.match(liftFn, /innerHeight - vv\.height/);
  assert.match(liftFn, /--sf-fab-lift/);
  assert.match(liftFn, /removeEventListener\('resize', schedule\)/);
  assert.match(source, /setupFabViewportLift\(\);/);
  const fabCss = slice('const CSS_FAB = `', '`;');
  assert.equal((fabCss.match(/var\(--sf-fab-lift,0px\)/g) || []).length, 5);
  const mobileCss = slice("const CSS_MOBILE = '", "';");
  assert.equal((mobileCss.match(/var\(--sf-fab-lift,0px\)/g) || []).length, 5);
  const blCss = slice('const CSS_BULK_LIKE = `', '`;');
  assert.equal((blCss.match(/var\(--sf-fab-lift,0px\)/g) || []).length, 2);
});

// ===== v4.40.0：好友列表兜底修复 + 游戏库标签筛选 + 交互细节 =====
test('v4.40.0 好友列表 DOM 兜底不再引用未定义 steamid（回归）', () => {
  const fn = slice('function collectDomFriends(rc) {', '\nfunction patchHubLevel');
  assert.match(fn, /friends\.push\(\{\s*steamid: steamId,/);
  assert.doesNotMatch(fn, /friends\.push\(\{\s*steamid,/);
  // 变异自检：把修复改回去，断言必须能抓到
  const broken = fn.replace('steamid: steamId,', 'steamid,');
  assert.throws(() => assert.doesNotMatch(broken, /friends\.push\(\{\s*steamid,/));
});

test('v4.40.0 游戏库核心标签纯逻辑（解析 / 匹配 / 计数 / 筛选条）', () => {
  const code = slice('const SF_CORE_TAGS = [', 'const SF_OWNED_TAGS_KEY');
  const fns = slice('function sfCoreTagsOf(', 'async function ensureOwnedTags');
  const sb = vm.createContext({ console, esc: (s) => String(s == null ? '' : s) });
  vm.runInContext(`${code}\n${fns}\nthis.api = { SF_CORE_TAGS, SF_CORE_TAG_IDS, sfCoreTagsOf, sfTagMatches, sfTagCounts, sfTagBarHtml };`, sb);
  const api = sb.api;
  assert.equal(api.SF_CORE_TAGS.length, 12);
  assert.deepEqual(Array.from(api.SF_CORE_TAG_IDS), [19, 21, 122, 9, 599, 492, 597, 1667, 1774, 3859, 1716, 3964]);
  const map = { '1': [19, 21, 999], '2': [19], '3': null, '4': [492, 122] };
  assert.deepEqual(Array.from(api.sfCoreTagsOf(1, map)), [19, 21]);
  assert.deepEqual(Array.from(api.sfCoreTagsOf(3, map)), []);
  assert.deepEqual(Array.from(api.sfCoreTagsOf(999, map)), []);
  assert.equal(api.sfTagMatches(1, map, [], 'any'), true);
  assert.equal(api.sfTagMatches(1, map, [19], 'any'), true);
  assert.equal(api.sfTagMatches(2, map, [21], 'any'), false);
  assert.equal(api.sfTagMatches(1, map, [19, 21], 'all'), true);
  assert.equal(api.sfTagMatches(2, map, [19, 21], 'all'), false);
  assert.equal(api.sfTagMatches(1, map, [19, 21], 'any'), true);
  assert.equal(api.sfTagMatches(3, map, [19], 'any'), false);
  assert.equal(api.sfTagMatches(1, map, [999], 'any'), true);
  const counts = api.sfTagCounts([{ appid: 1 }, { appid: 2 }, { appid: 3 }, { appid: 4 }], map);
  assert.equal(counts[19], 2);
  assert.equal(counts[21], 1);
  assert.equal(counts[122], 1);
  assert.equal(counts[1667], 0);
  assert.equal(Object.keys(counts).length, 12);
  const html = api.sfTagBarHtml([{ appid: 1 }, { appid: 2 }], map, [], 'any', { loading: false, error: false });
  assert.match(html, /data-sf-tag="all" aria-pressed="true"/);
  assert.match(html, /data-sf-tag="19"[^>]*title="动作 · 2 款"/);
  assert.doesNotMatch(html, /data-sf-tagmode/);
  const html2 = api.sfTagBarHtml([{ appid: 1 }, { appid: 2 }], map, [19, 21], 'all', { loading: false, error: false });
  assert.match(html2, /data-sf-tagmode="any"/);
  assert.match(html2, /data-sf-tagmode="all"[^>]*class="sf-lib-tagmode-btn active"|class="sf-lib-tagmode-btn active"[^>]*data-sf-tagmode="all"/);
  const html3 = api.sfTagBarHtml([{ appid: 1 }], {}, [], 'any', { loading: true, done: 0, total: 10 });
  assert.match(html3, /识别标签 0\/10/);
  const html4 = api.sfTagBarHtml([{ appid: 1 }], map, [], 'any', { loading: false, error: true });
  assert.match(html4, /id="sf-lib-tagretry"/);
  // 变异自检：同时包含退化成任一匹配必须被断言抓到
  const mutated = fns.replace("if (mode === 'all') return sel.every(id => have.includes(id));", "if (mode === 'all') return sel.some(id => have.includes(id));");
  const sb2 = vm.createContext({ console, esc: (s) => String(s == null ? '' : s) });
  vm.runInContext(`${code}\n${mutated}\nthis.api = { sfTagMatches };`, sb2);
  assert.equal(sb2.api.sfTagMatches(2, map, [19, 21], 'all'), true);
});

test('v4.40.0 游戏库标签筛选接线与标签拉取约束', () => {
  const libFn = slice('async function renderLibLibrary(body, owned, steamId) {', '\nasync function renderLibRecent');
  assert.match(libFn, /id="sf-lib-search"/);
  assert.match(libFn, /id="sf-lib-sort"/);
  assert.match(libFn, /sf-lib-tagbar/);
  assert.match(libFn, /ensureOwnedTags\(allGames/);
  assert.match(libFn, /sfTagMatches\(g\.appid, map, sel, lib\.mode\)/);
  assert.match(libFn, /sfTagBarHtml\(base, map, lib\.tags, lib\.mode/);
  assert.match(libFn, /id="sf-lib-empty-reset"/);
  assert.match(libFn, /currentPage = 1/);
  assert.match(libFn, /state\.libPanel\.library/);
  const fetchFn = slice('async function ensureOwnedTags(games, onProgress) {', '\nasync function renderLibLibrary');
  assert.match(fetchFn, /IStoreBrowseService\/GetItems\/v1\?input_json=/);
  assert.match(fetchFn, /include_tag_count: 20/);
  assert.match(fetchFn, /gmFetchJson\(url, 20000\)/);
  assert.match(fetchFn, /SF_TAGS_BATCH/);
  assert.match(fetchFn, /_sfOwnedTagsRetryAfter = Date\.now\(\) \+ 5 \* 60 \* 1000/);
  assert.match(fetchFn, /sfSaveOwnedTagsMap\(\)/);
  assert.match(fetchFn, /SF_TAGS_CONCURRENCY/);
});

test('v4.40.0 浮窗交互细节（标签提示 / 键盘 / 滚动锁定 / 设置闭环）', () => {
  const panelFn = slice('function ensureLibPanel() {', '\nasync function openPersonalLibrary');
  assert.match(panelFn, /role="tablist"/);
  assert.match(panelFn, /role="tab" aria-selected="true"/);
  assert.match(panelFn, /title="游戏库：搜索 \/ 排序 \/ 按标签筛选全部游戏"/);
  assert.match(panelFn, /title="关闭 \(Esc\)"/);
  assert.match(panelFn, /ArrowLeft/);
  assert.match(panelFn, /ArrowRight/);
  assert.match(panelFn, /switchLibTab\(target\.dataset\.tab\)/);
  const switchFn = slice('function switchLibTab(tab) {', '\nfunction ensureLibPanel');
  assert.match(switchFn, /setAttribute\('aria-selected'/);
  assert.match(switchFn, /scrollIntoView/);
  const openFn = slice('async function openPersonalLibrary(steamId, tab) {', '\nfunction _sfUpdateBodyLock');
  assert.match(openFn, /_sfUpdateBodyLock\(\)/);
  const closeFn = slice('function closeLibPanel() {', '\n// ==================== 库主渲染');
  assert.match(closeFn, /_sfUpdateBodyLock\(\)/);
  const lockFn = slice('function _sfUpdateBodyLock() {', '\nfunction closeLibPanel');
  assert.match(lockFn, /ssc-root\.ssc-open/);
  assert.match(lockFn, /document\.body\.style\.overflow/);
  const hostFn = slice('const SOCIAL_HOST = {', '\nfunction mountSocialCenter');
  assert.match(hostFn, /openSettings\(after\)/);
  assert.match(hostFn, /openSettingsPanel\(reopen, reopen\)/);
  assert.match(hostFn, /center\.close\(\)/);
  const closeSettingsFn = slice('function closeSettingsPanel() {', '\n// 兼容旧 API Key 对话框调用');
  assert.match(closeSettingsFn, /state\.settingsPanel\.onClose/);
  assert.match(closeSettingsFn, /typeof cb === 'function'/);
  const openSettingsFn = slice('function openSettingsPanel(pendingAction, onClose) {', '\nfunction closeSettingsPanel');
  assert.match(openSettingsFn, /onClose\)/);
  // 变异自检：去掉关闭回调调用，断言必须变红
  const broken = closeSettingsFn.replace("if (typeof cb === 'function') {", "if (false) {");
  assert.doesNotMatch(broken, /if \(typeof cb === 'function'\) \{/);
  // 无 Key 时的引导卡：3 步上手 + 面板内输入保存
  const keyHint = slice("  // 没有 API Key 时显示引导（3 步上手 + 面板内直接填写，保存后自动继续）", '    return;\n  }');
  assert.match(keyHint, /sf-lib-key-steps/);
  assert.match(keyHint, /id="sf-lib-key-input"/);
  assert.match(keyHint, /id="sf-lib-key-save"/);
  assert.match(keyHint, /Key 看起来太短了/);
});

test('v4.42.0 侧边拉手与 SGLV 个人信息面板兼容（互斥 / 让位 / 层级）', () => {
  // 1) 拉手让位与 SGLV 拉手隐藏
  const edgeCss = slice('const CSS_SOCIAL_EDGE = `', '`;');
  assert.match(edgeCss, /body\.sgis-open #sf-ssc-edge\{right:440px!important\}/);
  assert.match(edgeCss, /body\.sf-ssc-side-open #sgis-fab\{display:none!important\}/);
  // 2) 收起 SGLV：点它的拉手走内部 togglePanel
  const closeSglvFn = slice('function closeSglvPanelIfOpen() {', '\n}\n');
  assert.match(closeSglvFn, /document\.body\.classList\.contains\('sgis-open'\)/);
  assert.match(closeSglvFn, /document\.getElementById\('sgis-fab'\)/);
  assert.match(closeSglvFn, /fab\.click\(\)/);
  // 3) 同步拉手状态 + body 协作类
  const syncFn = slice('function syncSocialCenterEdge() {', '\n}\n');
  assert.match(syncFn, /classList\.toggle\('sf-ssc-side-open', side\)/);
  assert.match(syncFn, /classList\.toggle\('sf-ssc-full-open', full\)/);
  assert.match(syncFn, /edge\.classList\.toggle\('sf-open', side\)/);
  assert.match(syncFn, /edge\.classList\.toggle\('sf-hidden', full\)/);
  assert.match(syncFn, /edge\.setAttribute\('aria-expanded', side \? 'true' : 'false'\)/);
  assert.match(syncFn, /if \(side\) closeSglvPanelIfOpen\(\)/);
  // 4) 观察者：SGLV 面板打开时自动收起本侧边窗口（全屏不受影响）
  const watchFn = slice('function setupSocialCenterWatch() {', '\n}\n');
  assert.match(watchFn, /if \(n && n\.id === 'ssc-root'\) \{ attachRoot\(\); syncSocialCenterEdge\(\); \}/);
  assert.match(watchFn, /_sscEdgeRootObs\.observe\(root, \{ attributes: true, attributeFilter: \['class'\] \}\)/);
  assert.match(watchFn, /if \(document\.body\.classList\.contains\('sgis-open'\)\)/);
  assert.match(watchFn, /!root\.classList\.contains\('ssc-full'\)/);
  assert.match(watchFn, /Center\.close\(\)/);
  assert.match(watchFn, /registerCleanup\(/);
  // 5) 入口（FAB / 侧边导航 / 拉手）打开前都先收起 SGLV
  const openFn = slice('function openSocialCenter(e) {', '\n// ==================== v4.42.0');
  assert.match(openFn, /closeSglvPanelIfOpen\(\);/);
  assert.match(openFn, /setupSocialCenterWatch\(\);/);
  // 6) 层级：本脚本拉手 1000004 高于 SGLV 拉手 1000003；社交中心根 1000010 高于 SGLV 面板 1000002，
  //    且低于设置浮窗 1000020/1000021（从社交中心齿轮打开的设置必须可见）
  const sscLib = fs.readFileSync(path.join(__dirname, '..', 'libs', 'steam-social-center.lib.js'), 'utf8');
  const libZ = Number((sscLib.match(/#ssc-root\{[^}]*z-index:(\d+)/) || [])[1]);
  assert.ok(libZ > 1000003 && libZ < 1000020, `社交中心根 z-index ${libZ} 应在 SGLV 拉手之上、设置浮窗之下`);
  const settingsZ = Number((source.match(/#sf-settings-panel\{[^}]*z-index:(\d+)/) || [])[1]);
  assert.ok(settingsZ > libZ, `设置面板 z-index ${settingsZ} 应高于社交中心根 ${libZ}`);
  // 变异自检：去掉 SGLV 让位 / 互斥，断言必须变红
  const brokenYield = edgeCss.replace('body.sgis-open #sf-ssc-edge{right:440px!important}', '');
  assert.doesNotMatch(brokenYield, /body\.sgis-open #sf-ssc-edge/);
  const brokenClose = closeSglvFn.replace('fab.click()', '/* removed */');
  assert.doesNotMatch(brokenClose, /fab\.click\(\)/);
});

test('v4.40.2 交互细节：Esc 分层 / 焦点圈定 / 失败重试 / 分页与标签焦点', () => {
  // 1) 空结果不缓存 + 失败态可重试 / 检查 Key
  const fetchFn = slice('async function fetchOwnedGamesApi(steamId) {', 'async function fetchRecentlyPlayedApi');
  assert.match(fetchFn, /if \(result && result\.games && result\.games\.length\) cache\.set\(cacheKey, result\)/);
  const errorState = slice("  if (!owned || !owned.games?.length) {", '\n  // 更新 stats');
  assert.match(errorState, /id="sf-lib-owned-retry"/);
  assert.match(errorState, /id="sf-lib-owned-settings"/);
  assert.match(errorState, /cache\.data\.delete\(`owned_api_\$\{steamId\}`\)/);
  assert.match(errorState, /state\.libPanel\.data = null;/);
  // 变异自检：空结果照旧缓存 → 重试永远命中空缓存
  const brokenFetch = fetchFn.replace('if (result && result.games && result.games.length) cache.set(cacheKey, result);', 'cache.set(cacheKey, result);');
  assert.doesNotMatch(brokenFetch, /if \(result && result\.games && result\.games\.length\) cache\.set\(cacheKey, result\)/);

  // 2) Esc 分层：设置浮窗叠在浮窗上时，浮窗不抢 Esc / Tab；浮窗 Tab 圈定
  const panelFn = slice('function ensureLibPanel() {', '\nasync function openPersonalLibrary');
  assert.match(panelFn, /panel\.setAttribute\('role', 'dialog'\)/);
  assert.match(panelFn, /panel\.setAttribute\('aria-modal', 'true'\)/);
  assert.match(panelFn, /if \(state\.settingsPanel\.open\) return;/);
  assert.match(panelFn, /if \(e\.key === 'Tab'\) \{ _sfTrapFocus\(e, panel\); return; \}/);
  assert.match(panelFn, /openSettingsPanel\(null, \(\) => \{ if \(state\.libPanel\.open\) renderLibTab\(\); \}\);/);
  // 变异自检：去掉设置浮窗优先判断 → Esc 会一次关掉两层
  const brokenPanel = panelFn.replace('if (state.settingsPanel.open) return;', '/* removed */');
  assert.doesNotMatch(brokenPanel, /if \(state\.settingsPanel\.open\) return;/);

  // 3) 浮窗打开 / 关闭焦点管理 + 焦点圈定实现
  const openFn = slice('async function openPersonalLibrary(steamId, tab) {', '\nlet _sfLibPrevFocus');
  assert.match(openFn, /_sfLibPrevFocus = document\.activeElement;/);
  assert.match(openFn, /activeTab\.focus/);
  const closeFn = slice('function closeLibPanel() {', '\n// ==================== 库主渲染');
  assert.match(closeFn, /const back = _sfLibPrevFocus;[\s\S]*?back\.focus/);
  const trapFn = slice('function _sfTrapFocus(e, root) {', '\nfunction _sfUpdateBodyLock');
  assert.match(trapFn, /!root\.contains\(active\)/);
  assert.match(trapFn, /e\.shiftKey && active === first/);
  assert.match(trapFn, /!e\.shiftKey && active === last/);
  // 变异自检：去掉首尾回绕 → 焦点会逃出浮窗
  const brokenTrap = trapFn.replace('if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }', '');
  assert.doesNotMatch(brokenTrap, /e\.shiftKey && active === first/);

  // 4) 设置浮窗：焦点进入 API Key 输入框、关闭回焦、清理 pendingAction、Tab 圈定
  const settingsFn = slice('let _sfSettingsPrevFocus = null;', '\n// 兼容旧 API Key 对话框调用');
  assert.match(settingsFn, /_sfSettingsPrevFocus = document\.activeElement;/);
  assert.match(settingsFn, /keyInput\.focus/);
  assert.match(settingsFn, /if \(!state\.settingsPanel\.open\) return;/);
  assert.match(settingsFn, /state\.settingsPanel\.pendingAction = null;/);
  const ensureSettingsFn = slice('function ensureSettingsPanel() {', '\nfunction detectSteamIdFromPage');
  assert.match(ensureSettingsFn, /panel\.setAttribute\('role', 'dialog'\)/);
  assert.match(ensureSettingsFn, /if \(e\.key === 'Tab'\) \{ _sfTrapFocus\(e, panel\); return; \}/);

  // 5) 游戏库：标签条焦点保持 + 分页回顶/焦点保持 + 隐藏原生搜索清除按钮
  const libFn = slice('async function renderLibLibrary(body, owned, steamId) {', '\nasync function renderLibRecent');
  assert.match(libFn, /let focusSel = '';/);
  assert.match(libFn, /again\.focus\(\{ preventScroll: true \}\)/);
  assert.match(libFn, /const scrollListTop = \(\) => \{/);
  assert.match(libFn, /listWrap\.scrollIntoView\(\{ block: 'start' \}\)/);
  assert.match(libFn, /data-sf-page/);
  // 变异自检：翻页不再滚回列表顶部
  const brokenLib = libFn.replace('      scrollListTop();\n', '');
  assert.doesNotMatch(brokenLib, /scrollListTop\(\);/);
  const libCss = slice('const CSS_V440_LIB = `', '`;');
  assert.match(libCss, /\.sf-lib-search::-webkit-search-cancel-button/);
  assert.match(libCss, /\.sf-hub-search::-webkit-search-cancel-button/);
});

test('v4.41.0 侧边窗口联动：默认不锁页面滚动，仅全屏锁', () => {
  const lockFn = slice('function _sfUpdateBodyLock() {', '\nfunction closeLibPanel');
  assert.match(lockFn, /#ssc-root\.ssc-open\.ssc-full/);
  assert.match(lockFn, /sscFull \|\| state\.libPanel\.open/);
  const brokenLock = lockFn.replace('#ssc-root.ssc-open.ssc-full', '#ssc-root.ssc-open');
  assert.doesNotMatch(brokenLock, /#ssc-root\.ssc-open\.ssc-full/);

  // 设置面板需盖在社交中心侧边窗口之上
  assert.match(source, /#sf-settings-panel\{[^}]*z-index:1000021!important/);
  assert.match(source, /\.sf-settings-overlay\{[^}]*z-index:1000020/);
  // 设置已配置 Key 时不再提示「请填写 API Key」
  const openSettingsFn = slice('function openSettingsPanel(pendingAction, onClose) {', '\nfunction closeSettingsPanel');
  assert.match(openSettingsFn, /保存后自动返回刚才的页面；直接关闭也会返回。/);
  assert.match(openSettingsFn, /请填写 Steam Web API Key 并保存，保存后将自动返回刚才的页面。/);
});

test('v4.43.0 侧边拉手显示模式：默认有 SGLV 拉手时隐藏 + 设置项可切换', () => {
  // 1) 状态默认 auto（非法值回落 auto）
  assert.match(source, /sscEdgeMode: \(\(\) => \{ try \{ const m = localStorage\.getItem\('sf-ssc-edge-mode'\); return m === 'always' \|\| m === 'off' \? m : 'auto'; \} catch \(e\) \{ return 'auto'; \} \}\)\(\),/);
  const edgeCss = slice('const CSS_SOCIAL_EDGE = `', '`;');
  assert.match(edgeCss, /#sf-ssc-edge\.sf-mode-hidden\{display:none!important\}/);
  // 2) auto：检测到 SGLV 拉手（#sgis-fab）时隐藏本拉手
  const applyFn = slice('function applySocialEdgeMode() {', '\nfunction setSocialEdgeMode');
  assert.match(applyFn, /mode === 'off' \|\| \(mode === 'auto' && !!document\.getElementById\('sgis-fab'\)\)/);
  assert.match(applyFn, /edge\.classList\.toggle\('sf-mode-hidden', hide\)/);
  assert.match(applyFn, /edge\.dataset\.sfEdgeMode = mode/);
  // 3) 切换模式持久化 + 立即生效 + 设置项状态提示
  const setFn = slice('function setSocialEdgeMode(mode) {', '\n// SGLV 兼容');
  assert.match(setFn, /localStorage\.setItem\('sf-ssc-edge-mode', state\.sscEdgeMode\)/);
  assert.match(setFn, /applySocialEdgeMode\(\)/);
  assert.match(setFn, /#sf-settings-edge-status/);
  // 4) 设置面板：三档下拉 + 打开时回填
  const settingsFn = slice('function ensureSettingsPanel() {', '\nfunction detectSteamIdFromPage');
  assert.match(settingsFn, /id="sf-settings-edge-mode"/);
  assert.match(settingsFn, /<option value="auto">/);
  assert.match(settingsFn, /<option value="always">/);
  assert.match(settingsFn, /<option value="off">/);
  assert.match(settingsFn, /edgeModeSel\.addEventListener\('change', \(\) => setSocialEdgeMode\(edgeModeSel\.value\)\)/);
  const openSettingsFn = slice('function openSettingsPanel(pendingAction, onClose) {', '\nfunction closeSettingsPanel');
  assert.match(openSettingsFn, /edgeModeSel\.value = state\.sscEdgeMode/);
  // 5) 创建时应用 + 观察者跟踪 SGLV 拉手出现/移除
  const edgeFn = slice('function createSocialEdgeHandle() {', '\n}\n');
  assert.match(edgeFn, /document\.body\.appendChild\(btn\);\n  applySocialEdgeMode\(\);/);
  const watchFn = slice('function setupSocialCenterWatch() {', '\n}\n');
  assert.match(watchFn, /if \(n && n\.id === 'sgis-fab'\) edgeDirty = true;/);
  assert.match(watchFn, /if \(edgeDirty\) applySocialEdgeMode\(\);/);
  // 变异自检：auto 不再检测 SGLV 拉手 → 两个拉手会并排
  const brokenAuto = applyFn.replace("mode === 'auto' && !!document.getElementById('sgis-fab')", "mode === 'auto' && false");
  assert.doesNotMatch(brokenAuto, /mode === 'auto' && !!document\.getElementById\('sgis-fab'\)/);
  // 变异自检：设置项不接线 → 切换无效
  const brokenWire = settingsFn.replace("edgeModeSel.addEventListener('change', () => setSocialEdgeMode(edgeModeSel.value));", '');
  assert.doesNotMatch(brokenWire, /edgeModeSel\.addEventListener\('change'/);
});

test('v4.44.0 磨砂质感：动态卡片描边 / 侧边导航胶囊 / 操作按钮', () => {
  // 1) 全局玻璃令牌：默认近实色，支持 backdrop-filter 才放半透明
  const vars = slice('const CSS_VARS = ', '\n');
  assert.match(vars, /--sf-blur:none/);
  assert.match(vars, /@supports \(\(backdrop-filter:blur\(1px\)\) or \(-webkit-backdrop-filter:blur\(1px\)\)\)\{:root\{--sf-glass:rgba\(23,27,35,\.66\)/);
  assert.match(vars, /--sf-blur:blur\(22px\) saturate\(1\.35\)/);
  assert.match(vars, /--sf-card-shadow:/);
  assert.match(vars, /--sf-card-grad:radial-gradient\(120% 90% at 0% 0%,rgba\(91,137,214,\.13\)/);

  // 2) 动态卡片：共享玻璃底 + 悬停流光描边（首帧静态兜底，prefers-reduced-motion 关闭动画）
  const mainCss = slice('const CSS_MAIN_ACTIVITY = `', '`;');
  assert.match(mainCss, /@property --sf-bangle\{syntax:'<angle>';initial-value:0deg;inherits:false\}/);
  assert.match(mainCss, /@keyframes sf-border-spin\{to\{--sf-bangle:360deg\}\}/);
  assert.match(mainCss, /@keyframes sf-sheen-sweep\{/);
  assert.match(mainCss, /#blotter_content \.blotter_block\{[^}]*background-image:var\(--sf-card-grad\)!important/);
  assert.match(mainCss, /#blotter_content \.blotter_block\{[^}]*backdrop-filter:var\(--sf-blur\)!important/);
  assert.match(mainCss, /#blotter_content \.blotter_block::after\{[^}]*mask-composite:exclude/);
  assert.match(mainCss, /#blotter_content \.blotter_block:hover::before\{[^}]*sf-sheen-sweep/);
  assert.match(mainCss, /#blotter_content \.blotter_block:hover::after\{[^}]*sf-border-spin/);
  assert.match(mainCss, /prefers-reduced-motion:reduce[\s\S]*?hover::after\{animation:none!important\}/);

  // 3) 侧边导航：磨砂玻璃底 + 胶囊条目 + 每分类独立色相变量 + 激活指示条
  const sidebarCss = slice('const CSS_SIDEBAR = `', '`;');
  assert.match(sidebarCss, /#sf-sidebar-nav\{[^}]*backdrop-filter:var\(--sf-blur\)!important/);
  assert.match(sidebarCss, /#sf-sidebar-nav\{[^}]*background-image:radial-gradient/);
  assert.match(sidebarCss, /\.sf-sidebar-item\{[^}]*margin:2px 10px!important/);
  assert.match(sidebarCss, /\.sf-sidebar-item\{[^}]*border-radius:10px!important/);
  assert.match(sidebarCss, /\.sf-sidebar-item\.active\{[^}]*rgba\(var\(--nav-rgb,102,192,244\),\.22\)/);
  assert.match(sidebarCss, /\.sf-sidebar-item\.active::before\{opacity:1!important;transform:scaleY\(1\)!important\}/);
  assert.match(sidebarCss, /\.sf-sidebar-item\[data-filter="wishlist"\]\{--nav-rgb:16,185,129;--nav-c:#34d399\}/);
  assert.match(sidebarCss, /\.sf-sidebar-item\[data-filter="hot"\]\{--nav-rgb:236,72,153;--nav-c:#f9a8d4\}/);
  const edgeCss = slice('const CSS_SOCIAL_EDGE = `', '`;');
  assert.match(edgeCss, /\.sf-sidebar-social\{[^}]*border-radius:10px!important/);
  assert.match(edgeCss, /\.sf-sidebar-social::before\{display:none!important\}/);

  // 4) 操作按钮：动态评论/筛选/加载更多/展开按钮有 hover 抬升与 focus-visible
  const controlsCss = slice('const CSS_CONTROLS = `', '`;');
  assert.match(controlsCss, /\.btn_grey_grey:hover,\.btn_grey_white_innerfade:hover\{[^}]*translateY\(-1px\)!important/);
  assert.match(controlsCss, /\.btn_grey_grey:active,\.btn_grey_white_innerfade:active\{/);
  assert.match(controlsCss, /\.btn_grey_grey:focus-visible,\.btn_grey_white_innerfade:focus-visible\{/);
  const filterCss = slice('const CSS_FILTER = `', '`;');
  assert.match(filterCss, /\.sf-filter-btn\{[^}]*box-shadow:inset 0 1px 0 rgba\(255,255,255,\.06\)!important/);
  assert.match(filterCss, /\.sf-filter-btn\.active\{[^}]*linear-gradient\(135deg,#6cc8f8/);
  assert.match(filterCss, /\.sf-filter-btn:focus-visible\{/);
  const loadCss = slice('const CSS_LOAD_EMPTY = `', '`;');
  assert.match(loadCss, /\.sf-load-btn:active\{/);
  assert.match(loadCss, /\.sf-load-btn:focus-visible\{/);
  assert.match(mainCss, /\.sf-main-content-toggle:hover\{[^}]*translateY\(-1px\)!important/);
  assert.match(mainCss, /\.sf-main-content-toggle:focus-visible\{/);
  const fabCss = slice('const CSS_FAB = `', '`;');
  assert.match(fabCss, /#sf-social-btn:focus-visible/);

  // 变异自检：去掉描边旋转关键帧 / 去掉侧边栏模糊 → 守卫必须变红
  assert.doesNotMatch(mainCss.replace(/@keyframes sf-border-spin\{[^}]*\}/, ''), /@keyframes sf-border-spin/);
  assert.doesNotMatch(sidebarCss.replace(/backdrop-filter:var\(--sf-blur\)!important/g, ''), /#sf-sidebar-nav\{[^}]*backdrop-filter:var\(--sf-blur\)!important/);
});

test('版本号已更新', () => {
  assert.match(source, /\/\/ @version\s+4\.44\.0/);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
