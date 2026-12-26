/**
 * SteamSocialCenter 3.13.1 —— 侧边窗口默认 / 全屏切换 / 顶栏设置入口 / 宿主侧边拉手与 SGLV 兼容 回归测试
 * 静态守卫 + 行为断言 + 变异自检
 * 用法：node steam-activity/test/ssc-view-mode.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CENTER_PATH = path.join(__dirname, '..', 'libs', 'steam-social-center.lib.js');
const HOST_PATH = path.join(__dirname, '..', 'steam-activity-modern.user.js');
const centerSrc = fs.readFileSync(CENTER_PATH, 'utf8');
const hostSrc = fs.readFileSync(HOST_PATH, 'utf8');

let passed = 0;
const failures = [];
function ok(label, condition, extra) {
  if (condition) { passed++; console.log('  ok    ' + label); }
  else { failures.push(label + (extra ? ' — ' + extra : '')); console.log('  FAIL  ' + label + (extra ? ' — ' + extra : '')); }
}

function collectProblems(src, host) {
  const p = [];
  const header = src.slice(0, src.indexOf('// ==/UserScript=='));
  if (!/@version\s+3\.13\.1/.test(header)) p.push('center 头版本号不是 3.13.1');
  if (!src.includes("const VERSION = '3.13.1';")) p.push('center 内部 VERSION 不是 3.13.1');
  if (!/@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-center\.lib\.js/.test(host)) p.push('宿主 @require 未指向本仓库 center 库');
  if (!/const SOCIAL_LIB_CENTER = '3\.13\.1'/.test(host)) p.push('宿主 SOCIAL_LIB_CENTER 未同步 3.13.1');

  // ---- CSS：默认侧边窗口 + 全屏类 ----
  if (!/#ssc-root\{[^}]*right:0[^}]*width:min\(600px,100vw\)[^}]*transform:translateX\(100%\)/.test(src)) p.push('默认根容器不是右侧滑入的侧边窗口');
  // 3.13.1 SGLV 兼容：根容器必须盖过 SGLV 面板（1000002）与拉手（1000003）
  const ziMatch = src.match(/#ssc-root\{[^}]*z-index:(\d+)/);
  if (!ziMatch || Number(ziMatch[1]) <= 1000003) p.push('#ssc-root z-index 未高于 SGLV 面板/拉手（1000002/1000003）');
  if (!/#ssc-root\.ssc-open\{[^}]*opacity:1;visibility:visible;transform:translateX\(0\)/.test(src)) p.push('打开态未滑入');
  if (!/#ssc-root\.ssc-full\{[^}]*left:0;width:auto[^}]*transform:none/.test(src)) p.push('缺少 .ssc-full 全屏规则');
  if (!/#ssc-root\{[^}]*overflow:clip/.test(src)) p.push('根容器不是 overflow:clip（可被 scrollIntoView 滚动顶偏）');
  if (!/@media \(prefers-reduced-motion:reduce\)\{#ssc-root,#ssc-root \*/.test(src)) p.push('减弱动效规则未覆盖根节点（滑入过渡仍在，focus 会失败）');
  if (!/const retry = \(\) => \{[\s\S]{0,220}?focusCurTab\(\)/.test(src) || !/addEventListener\('transitionend', onEnd\)/.test(src)) p.push('滑入过渡结束后未补一次焦点');
  if (!/\.ssc-side \.ssc-top\{[^}]*flex-wrap:wrap/.test(src)) p.push('侧边模式顶栏未换行平铺全部标签');
  if (!/\.ssc-gear,\.ssc-mode\{/.test(src)) p.push('缺少顶栏设置/全屏按钮样式');
  if (!/\.ssc-guide-card\{width:min\(680px,100%\)/.test(src)) p.push('指南卡宽度未适配侧边窗口（仍按视口宽度会溢出）');
  for (const sel of ['#ssc-root.ssc-side .ssc-dash-stage', '#ssc-root.ssc-side .ssc-kpis', '#ssc-root.ssc-side .ssc-hero', '#ssc-root.ssc-side .ssc-pf-grid', '#ssc-root.ssc-side .ssc-ach-layout', '#ssc-root.ssc-side .ssc-cmp-overview']) {
    if (!src.includes(sel)) p.push('侧边窗口缺少窄屏布局覆盖: ' + sel);
  }

  // ---- 顶栏按钮 ----
  if (!src.includes('class="ssc-gear"') || !src.includes('class="ssc-mode"')) p.push('顶栏缺少设置齿轮或全屏切换按钮');
  if (!src.includes("gearBtn.addEventListener('click', () => requestSettings())")) p.push('设置齿轮未接 requestSettings');
  if (!src.includes("modeBtn.addEventListener('click', () => setMode(viewMode === 'full' ? 'side' : 'full'))")) p.push('全屏按钮未接 setMode');
  if (!src.includes('I.gear') || !src.includes('I.expand') || !src.includes('I.side')) p.push('缺少 gear/expand/side 图标');

  // ---- 模式状态 / 持久化 / body 滚动 ----
  if (!src.includes("const VIEW_MODE_KEY = 'ssc_view_mode';")) p.push('缺少模式持久化 key');
  if (!/let viewMode = 'side';/.test(src)) p.push('默认视图模式不是侧边窗口 side');
  if (!/root\.localStorage\.setItem\(VIEW_MODE_KEY, m\)/.test(src)) p.push('切换模式未写入 localStorage');
  if (!/function loadViewMode\(\) \{[\s\S]*?return saved === 'full' \? 'full' : 'side';/.test(src)) p.push('loadViewMode 兜底不是 side');
  if (!/function applyMode\(\) \{[\s\S]*?classList\.toggle\('ssc-full', full\)[\s\S]*?classList\.toggle\('ssc-side', !full\)/.test(src)) p.push('applyMode 未同步 ssc-full / ssc-side');
  if (!/function applyMode\(\) \{[\s\S]*?btn\.title = label;[\s\S]*?aria-pressed/.test(src)) p.push('applyMode 未更新全屏按钮文案/状态');
  if (!/if \(opened\) document\.body\.style\.overflow = viewMode === 'full' \? 'hidden' : '';/.test(src)) p.push('切换模式未按全屏/侧边更新 body 滚动锁');
  const openFn = src.slice(src.indexOf('async function open() {'), src.indexOf('function close() {'));
  if (!/if \(viewMode === 'full'\) document\.body\.style\.overflow = 'hidden';/.test(openFn)) p.push('open() 未按模式决定是否锁 body');
  if (/^\s*document\.body\.style\.overflow = 'hidden';/m.test(openFn)) p.push('open() 仍无条件锁 body');
  const closeFn = src.slice(src.indexOf('function close() {'), src.indexOf('function onKey(e)'));
  if (!/if \(viewMode === 'full'\) document\.body\.style\.overflow = '';/.test(closeFn)) p.push('close() 未按模式恢复 body 滚动');
  const onKeyFn = src.slice(src.indexOf('function onKey(e) {'), src.indexOf('function safeKey()'));
  if (!/if \(viewMode === 'full' \|\| \(rootEl && rootEl\.contains\(document\.activeElement\)\)\) trapFocus\(e, rootEl\);/.test(onKeyFn)) p.push('侧边窗口模式 Tab 圈定未区分焦点是否在面板内');

  // ---- 设置入口与引导 ----
  if (!src.includes("data-ssc-act=\"key\" title=\"打开设置（修改 API Key / SteamID / 缓存）\">设置</button>")) p.push('上手第 1 步已填 Key 后缺少设置入口');
  if (!src.includes('右上角齿轮可直接打开设置')) p.push('指南未说明顶栏设置齿轮');
  if (!src.includes('全屏 / 侧边窗口')) p.push('指南未说明全屏/侧边窗口切换');

  // ---- 宿主联动 ----
  if (!/function _sfUpdateBodyLock\(\) \{[\s\S]*?#ssc-root\.ssc-open\.ssc-full[\s\S]*?state\.libPanel\.open/.test(host)) p.push('宿主 _sfUpdateBodyLock 未改为仅全屏锁滚动');
  if (!/#sf-settings-panel\{[^}]*z-index:1000021!important/.test(host)) p.push('设置面板 z-index 未高于社交中心（会被侧边窗口盖住）');
  // v4.42.0：动态页隐藏默认入口（页首 Hero 已移除），改为右侧边缘拉手
  if (/createSocialHero|CSS_SOCIAL_HERO|sf-social-hero|sf-sh-settings/.test(host)) p.push('宿主仍残留页首 Hero 入口（应在动态页隐藏默认入口）');
  if (!/const CSS_SOCIAL_EDGE = `/.test(host)) p.push('宿主缺少侧边拉手样式 CSS_SOCIAL_EDGE');
  if (!/#sf-ssc-edge\{[^}]*position:fixed!important;right:0!important[^}]*z-index:1000004!important/.test(host)) p.push('侧边拉手未固定在右侧边缘 / z-index 不对');
  if (!/#sf-ssc-edge\.sf-open\{right:min\(600px,100vw\)!important\}/.test(host)) p.push('拉手打开时未停靠面板左缘');
  if (!/#sf-ssc-edge\.sf-open::after\{transform:rotate\(180deg\)!important\}/.test(host)) p.push('拉手打开时箭头未翻转');
  if (!/#sf-ssc-edge\.sf-hidden\{/.test(host)) p.push('缺少全屏时隐藏拉手的规则');
  if (!/#sf-ssc-edge\.sf-mode-hidden\{display:none!important\}/.test(host)) p.push('缺少拉手显示模式隐藏规则');
  if (!/function applySocialEdgeMode\(\)/.test(host)) p.push('宿主缺少拉手显示模式逻辑');
  if (!/id="sf-settings-edge-mode"/.test(host)) p.push('设置面板缺少侧边拉手显示模式选项');
  if (!/function closeSglvPanelIfOpen\(\)/.test(host)) p.push('宿主缺少 SGLV 面板互斥收起函数');
  if (!/body\.sgis-open #sf-ssc-edge\{right:440px!important\}/.test(host)) p.push('SGLV 面板打开时拉手未让位 440px');
  if (!/body\.sf-ssc-side-open #sgis-fab\{display:none!important\}/.test(host)) p.push('本侧边窗口打开时未隐藏 SGLV 拉手');
  if (!/function syncSocialCenterEdge\(\)/.test(host)) p.push('宿主缺少拉手状态同步函数');
  if (!/function setupSocialCenterWatch\(\)/.test(host)) p.push('宿主缺少 #ssc-root / body 观察者');
  if (!/function createSocialEdgeHandle\(\)/.test(host)) p.push('宿主缺少拉手创建函数');
  if (!/if \(side\) closeSglvPanelIfOpen\(\);/.test(host)) p.push('侧边窗口打开时未自动收起 SGLV 面板');
  if (!/if \(document\.body\.classList\.contains\('sgis-open'\)\) \{[\s\S]{0,320}?Center\.close\(\)/.test(host)) p.push('SGLV 面板打开时未自动收起本侧边窗口');
  if (!/if \(Center\.isOpen\(\)\) \{ Center\.close\(\); return; \}/.test(host.slice(host.indexOf('function createSocialEdgeHandle()'), host.indexOf('function createSocialEdgeHandle()') + 1600))) p.push('点击拉手未支持折叠已打开的社交中心');
  return p;
}

console.log('[1] Center 3.13.1 侧边窗口 / 全屏 / 设置入口 / 拉手与 SGLV 兼容守卫');
const problems = collectProblems(centerSrc, hostSrc);
ok(problems.length ? '守卫失败: ' + problems.join('；') : '全部侧边窗口 / 设置入口守卫通过', problems.length === 0);

console.log('\n[2] loadViewMode 行为断言');
const loadFnSrc = centerSrc.slice(centerSrc.indexOf('function loadViewMode() {'), centerSrc.indexOf('function applyMode() {'));
function runLoadMode(storage) {
  const ctx = { root: { localStorage: storage }, VIEW_MODE_KEY: 'ssc_view_mode' };
  vm.createContext(ctx);
  vm.runInContext(loadFnSrc + '\nthis.__out = loadViewMode();', ctx);
  return ctx.__out;
}
ok('未保存偏好 → side', runLoadMode({ getItem: () => null }) === 'side');
ok("保存 full → full", runLoadMode({ getItem: () => 'full' }) === 'full');
ok('非法值 → side', runLoadMode({ getItem: () => 'windowed' }) === 'side');
ok('localStorage 抛错 → side', runLoadMode({ getItem: () => { throw new Error('denied'); } }) === 'side');

console.log('\n[3] 变异自检');
function mutateCheck(name, fn, expectHit) {
  const mutated = fn(centerSrc);
  const hits = collectProblems(mutated, hostSrc);
  const caught = hits.some(h => h.includes(expectHit));
  ok(`变异「${name}」被拦下${caught ? '' : '（漏检）'}`, mutated !== centerSrc && caught);
}
mutateCheck('默认改回全屏', s => s.replace("let viewMode = 'side';", "let viewMode = 'full';"), '默认视图模式不是侧边窗口');
mutateCheck('打开时无条件锁 body', s => s.replace("if (viewMode === 'full') document.body.style.overflow = 'hidden';", "document.body.style.overflow = 'hidden';"), '仍无条件锁 body');
mutateCheck('去掉设置齿轮接线', s => s.replace("gearBtn.addEventListener('click', () => requestSettings());", ''), '设置齿轮未接 requestSettings');
mutateCheck('去掉全屏按钮接线', s => s.replace("modeBtn.addEventListener('click', () => setMode(viewMode === 'full' ? 'side' : 'full'));", ''), '全屏按钮未接 setMode');
mutateCheck('去掉侧边窄屏覆盖', s => s.split('#ssc-root.ssc-side .ssc-dash-stage').join('#ssc-root.ssc-side .ssc-removed'), '侧边窗口缺少窄屏布局覆盖');
mutateCheck('去掉滑入结束后的补焦', s => s.replace("rootEl.addEventListener('transitionend', onEnd);", ''), '滑入过渡结束后未补一次焦点');
function mutateHostCheck(name, fn, expectHit) {
  const mutated = fn(hostSrc);
  const hits = collectProblems(centerSrc, mutated);
  const caught = hits.some(h => h.includes(expectHit));
  ok(`变异「${name}」被拦下${caught ? '' : '（漏检）'}`, mutated !== hostSrc && caught);
}
mutateHostCheck('宿主改回只要打开就锁滚动', s => s.replace('#ssc-root.ssc-open.ssc-full', '#ssc-root.ssc-open'), '宿主 _sfUpdateBodyLock 未改为仅全屏锁滚动');
mutateHostCheck('设置面板 z-index 被压回社交中心之下', s => s.replace('z-index:1000021!important', 'z-index:10005!important'), '设置面板 z-index 未高于社交中心');
mutateCheck('根容器 z-index 压回 SGLV 之下', s => s.replace('#ssc-root{position:fixed;top:0;right:0;bottom:0;left:auto;width:min(600px,100vw);max-width:100vw;z-index:1000010;', '#ssc-root{position:fixed;top:0;right:0;bottom:0;left:auto;width:min(600px,100vw);max-width:100vw;z-index:100000;'), 'z-index 未高于 SGLV');
mutateHostCheck('页首 Hero 入口回流', s => s.replace('function createSocialEdgeHandle() {', 'function createSocialHero() {}\nfunction createSocialEdgeHandle() {'), '仍残留页首 Hero 入口');
mutateHostCheck('去掉拉手打开停靠', s => s.replace('#sf-ssc-edge.sf-open{right:min(600px,100vw)!important}', ''), '拉手打开时未停靠面板左缘');
mutateHostCheck('去掉 SGLV 拉手让位', s => s.replace('body.sgis-open #sf-ssc-edge{right:440px!important}', ''), '拉手未让位 440px');
mutateHostCheck('去掉本侧边打开时隐藏 SGLV 拉手', s => s.replace('body.sf-ssc-side-open #sgis-fab{display:none!important}', ''), '未隐藏 SGLV 拉手');
mutateHostCheck('去掉拉手折叠分支', s => s.replace('    if (Center.isOpen()) { Center.close(); return; }\n    if (state.wfOpen) closeWaterfallView();', '    if (state.wfOpen) closeWaterfallView();'), '点击拉手未支持折叠');
mutateHostCheck('去掉拉手显示模式隐藏规则', s => s.replace('#sf-ssc-edge.sf-mode-hidden{display:none!important}', ''), '缺少拉手显示模式隐藏规则');
mutateHostCheck('去掉设置面板拉手模式选项', s => s.replace('id="sf-settings-edge-mode"', 'id="sf-settings-edge-mode-removed"'), '设置面板缺少侧边拉手显示模式选项');

console.log('\n' + (failures.length ? `${failures.length} FAILED / ${passed} passed` : `全部通过（${passed} 项：守卫 + 行为 + 变异）`));
if (failures.length) process.exit(1);
