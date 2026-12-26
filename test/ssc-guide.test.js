/**
 * SteamSocialCenter 3.13.1 —— 上手指引 / 页面说明 / 上手清单 / 空状态按钮 / 键盘细节 回归测试
 * 静态守卫 + 变异自检
 * 用法：node steam-activity/test/ssc-guide.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');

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

function collectProblems(src) {
  const p = [];
  const header = src.slice(0, src.indexOf('// ==/UserScript=='));
  if (!/@version\s+3\.13\.1/.test(header)) p.push('center 头版本号不是 3.13.1');
  if (!src.includes("const VERSION = '3.13.1';")) p.push('center 内部 VERSION 不是 3.13.1');
  if (!/@require\s+https:\/\/raw\.githubusercontent\.com\/SmallRob\/steam-social-nexus\/main\/libs\/steam-social-center\.lib\.js/.test(hostSrc)) p.push('宿主 @require 未指向本仓库 center 库');
  if (!/const SOCIAL_LIB_CENTER = '3\.13\.1'/.test(hostSrc)) p.push('宿主 SOCIAL_LIB_CENTER 未同步 3.13.1');

  // ---- CSS ----
  for (const sel of ['.ssc-guide{', '.ssc-guide-card{', '.ssc-intro{', '.ssc-setup{', '.ssc-step{', '.ssc-help{', '.ssc-gpage{']) {
    if (!src.includes(sel)) p.push('缺少样式 ' + sel);
  }
  if (!src.includes('.ssc-empty .ssc-empty-actions')) p.push('空状态按钮容器样式缺失');

  // ---- DOM 结构 ----
  if (!src.includes('id="ssc-guide"')) p.push('缺少上手指引弹层 #ssc-guide');
  if (!src.includes('class="ssc-help"')) p.push('顶栏缺少「?」使用指南按钮');
  if (!src.includes('id="ssc-guide-ok"')) p.push('指南缺少「开始探索」按钮');
  for (const key of ['dash', 'profile', 'wall', 'data', 'rank', 'ach', 'compare']) {
    if (!src.includes("introHtml('" + key + "')")) p.push('页面缺少说明条 introHtml(' + key + ')');
  }
  if (!src.includes('role="tablist"')) p.push('顶栏标签缺少 tablist 语义');
  if (!src.includes('aria-selected="true"')) p.push('顶栏标签缺少 aria-selected');
  if (!src.includes('data-ssc-act="key"')) p.push('Key 横幅缺少「填写 API Key」按钮');
  if (!src.includes('title="关闭 (Esc)"')) p.push('关闭按钮缺少 Esc 提示');

  // ---- 引导 / 清单逻辑 ----
  const guideFn = src.slice(src.indexOf('let guideOpen = false;'), src.indexOf('function init(nextHost)'));
  for (const name of ['hasSeenGuide', 'markGuideSeen', 'introHtml', 'actBtn', 'setupStatus', 'setupStepsHtml', 'setupCardHtml', 'openGuide', 'closeGuide', 'requestSettings', 'startIndexAction', 'onRootAct', 'trapFocus', 'focusTopTab']) {
    if (!new RegExp('function ' + name + '\\(').test(guideFn)) p.push('缺少函数 ' + name);
  }
  if (!/guidePrevFocus/.test(guideFn)) p.push('指南关闭后未回焦（guidePrevFocus）');
  if (!/if \(!g \|\| guideOpen\) return;/.test(guideFn)) p.push('指南重复打开未做保护');
  if (!/localStorage\.getItem\(GUIDE_KEY\)/.test(guideFn)) p.push('未持久化已看过指南标记');
  if (!/localStorage\.setItem\(GUIDE_KEY, '1'\)/.test(guideFn)) p.push('关闭指南未写入已看过标记');
  if (!/host\.openSettings\(after\)/.test(guideFn)) p.push('未接宿主 openSettings 设置闭环');
  if (!/core\.startLibraryIndexJob\(onIndex\)/.test(guideFn)) p.push('清单「补齐索引」未启动索引任务');
  if (!/if \(!safeKey\(\)\) \{ requestSettings\(\); return; \}/.test(guideFn)) p.push('无 Key 时未引导去设置');

  // ---- 首次打开自动弹指南 ----
  const openFn = src.slice(src.indexOf('async function open() {'), src.indexOf('function close() {'));
  if (!/if \(!hasSeenGuide\(\)\)/.test(openFn)) p.push('首次打开未自动弹出上手指引');
  if (!/openGuide\(\)/.test(openFn)) p.push('首次打开未调用 openGuide');
  if (!/centerPrevFocus = document\.activeElement/.test(openFn)) p.push('打开社交中心未记录触发焦点');
  if (!/curTab\.focus/.test(openFn)) p.push('打开社交中心未把焦点移入顶栏标签');
  const closeFn = src.slice(src.indexOf('function close() {'), src.indexOf('function onKey(e)'));
  if (!/if \(guideOpen\) closeGuide\(\);/.test(closeFn)) p.push('关闭社交中心未同步收起指南');
  if (!/centerPrevFocus/.test(closeFn) || !/back\.focus/.test(closeFn)) p.push('关闭社交中心未回焦到触发元素');

  // ---- Esc 逐层关闭 + Tab 焦点圈定 ----
  const onKeyFn = src.slice(src.indexOf('function onKey(e) {'), src.indexOf('function safeKey()'));
  if (!/if \(e\.key === 'Escape'\) \{ e\.preventDefault\(\); closeGuide\(\); \}/.test(onKeyFn)) p.push('Esc 未优先关闭指南');
  if (!/if \(e\.key === 'Tab'\) \{ trapFocus\(e, \$\('#ssc-guide'\)\); return; \}/.test(onKeyFn)) p.push('指南未圈定 Tab 焦点');
  if (!/if \(e\.key === 'Tab'\) \{[\s\S]{0,160}?trapFocus\(e, rootEl\)/.test(onKeyFn)) p.push('社交中心未圈定 Tab 焦点');
  if (!/if \(picker && picker\.pop && !picker\.pop\.hidden\) \{ closePicker\(\); return; \}/.test(onKeyFn)) p.push('Esc 未优先关闭选择器');
  if (!/active\.id === 'ssc-q' && active\.value/.test(onKeyFn)) p.push('Esc 未先清空好友搜索词');
  if (!/active\.id === 'ssc-game-q' && active\.value/.test(onKeyFn)) p.push('Esc 未先清空游戏搜索词');
  if (!/active\.id === 'ssc-achmeta-q' && active\.value/.test(onKeyFn)) p.push('Esc 未先清空成就档案输入');
  const pickerKeyFn = src.slice(src.indexOf('function onPickerKey(e) {'), src.indexOf('function paintPicker()'));
  if (!/if \(e\.key === 'Tab'\) \{[\s\S]*?e\.preventDefault\(\)[\s\S]*?closePicker\(\);[\s\S]*?back\.focus\(\)/.test(pickerKeyFn)) p.push('选择器 Tab 未把焦点还给触发器');

  // ---- 标签切换细节 ----
  const showPageFn = src.slice(src.indexOf('function showPage(next) {'), src.indexOf('async function open() {'));
  if (!/btn\.setAttribute\('aria-selected', on \? 'true' : 'false'\)/.test(showPageFn)) p.push('切换页面未同步 aria-selected');
  if (!/btn\.scrollIntoView\(\{ inline: 'nearest', block: 'nearest' \}\)/.test(showPageFn)) p.push('切换页面未把当前标签滚入视口');
  if (!/ArrowLeft/.test(src) || !/ArrowRight/.test(src)) p.push('顶栏标签缺少 ←/→ 键盘切换');

  // ---- 大盘清单 + 空状态按钮 ----
  const dashFn = src.slice(src.indexOf('function dashHtml(d, live) {'), src.indexOf('function recentRankHtml('));
  if (!/const setup = setupCardHtml\(\);/.test(dashFn)) p.push('大盘未渲染上手清单');
  if ((dashFn.match(/setup/g) || []).length < 3) p.push('大盘空态/正常态未都挂上手清单');
  if (!/actBtn\('填写 API Key', 'key'/.test(dashFn)) p.push('大盘空态缺少填写 Key 按钮');
  const emptyCtas = [
    "actBtn('补齐深度数据', 'index'",
    "actBtn('刷新好友名单', 'roster'",
    "actBtn('补齐索引', 'index'",
    "actBtn('采样一轮成就', 'ach'",
    "actBtn('去好友排行补齐索引', 'goto'",
    "actBtn('采集我的成就', 'wall'",
  ];
  for (const cta of emptyCtas) {
    if (!src.includes(cta)) p.push('空状态缺少按钮 ' + cta);
  }
  if (!src.includes("if (act === 'key') { requestSettings(); return; }")) p.push('data-ssc-act 未处理 key');
  if (!/if \(act === 'goto'\) \{[\s\S]{0,240}?showPage\(target\);[\s\S]{0,80}?focusTopTab\(target\);/.test(src)) p.push('data-ssc-act 未处理 goto');

  // ---- 工具按钮提示 ----
  for (const t of ['索引好友游戏库与近两周游玩数据（', '索引好友游戏库，用于排行 / 比对 / 画像（', '采样好友圈成就（', '采集你自己所有游戏的成就（']) {
    if (!src.includes('title="' + t)) p.push('工具按钮缺少 title 提示：' + t);
  }
  return p;
}

console.log('[1] Center 3.13.1 上手指引 / 提示守卫');
const problems = collectProblems(centerSrc);
ok(problems.length ? '守卫失败: ' + problems.join('；') : '全部引导/提示/交互守卫通过', problems.length === 0);

console.log('\n[2] 变异自检');
function mutateCheck(name, fn, expectHit) {
  const mutated = fn(centerSrc);
  const hits = collectProblems(mutated);
  const caught = hits.some(h => h.includes(expectHit));
  ok(`变异「${name}」被拦下${caught ? '' : '（漏检）'}`, mutated !== centerSrc && caught);
}
mutateCheck('首次打开不弹指南', s => s.replace("if (!hasSeenGuide()) {\n      setTimeout(() => { if (opened && !hasSeenGuide() && !guideOpen) openGuide(); }", "if (false) {\n      setTimeout(() => { if (opened && !hasSeenGuide() && !guideOpen) openGuide(); }"), '首次打开未自动弹出上手指引');
mutateCheck('Esc 不先关指南', s => s.replace("if (e.key === 'Escape') { e.preventDefault(); closeGuide(); }", "/* removed */"), 'Esc 未优先关闭指南');
mutateCheck('切换页面不同步 aria-selected', s => s.replace("btn.setAttribute('aria-selected', on ? 'true' : 'false');", ''), 'aria-selected');
mutateCheck('指南按钮不接宿主设置', s => s.replace('host.openSettings(after);', '/* removed */'), 'openSettings');
mutateCheck('大盘去掉上手清单', s => s.replace('const setup = setupCardHtml();', "const setup = '';"), '大盘未渲染上手清单');
mutateCheck('去掉空状态填写 Key 按钮', s => s.replace("actBtn('填写 API Key', 'key', { primary: true, title: '打开设置填写 Steam Web API Key' }) + actBtn('打开使用指南', 'guide', { title: '查看上手指引' })", "''"), '填写 Key 按钮');
mutateCheck('指南去掉 Tab 焦点圈定', s => s.replace("if (e.key === 'Tab') { trapFocus(e, $('#ssc-guide')); return; }", '/* removed */'), '指南未圈定 Tab 焦点');
mutateCheck('社交中心去掉 Tab 焦点圈定', s => s.replace("if (viewMode === 'full' || (rootEl && rootEl.contains(document.activeElement))) trapFocus(e, rootEl);", '/* removed */'), '社交中心未圈定 Tab 焦点');
mutateCheck('成就墙输入框 Esc 直接关面板', s => s.replace("if (active && active.id === 'ssc-achmeta-q' && active.value) {\n      e.preventDefault();\n      active.value = '';\n      return;\n    }", '/* removed */'), 'Esc 未先清空成就档案输入');
mutateCheck('选择器 Tab 不还焦点', s => s.replace("if (e.key === 'Tab') {\n      // v3.12.1：Tab 关闭选择器并把焦点还给触发器（不逃出社交中心）\n      e.preventDefault();\n      const back = picker.trigger;\n      closePicker();\n      if (back && document.body.contains(back)) back.focus();\n      return;\n    }", "if (e.key === 'Tab') { closePicker(); return; }"), '选择器 Tab 未把焦点还给触发器');
mutateCheck('关闭社交中心不回焦', s => s.replace("if (back && back !== document.body && document.body.contains(back) && typeof back.focus === 'function') {\n      try { back.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }\n    }", '/* removed */'), '关闭社交中心未回焦到触发元素');

console.log('\n' + (failures.length ? `${failures.length} FAILED / ${passed} passed` : `全部通过（${passed} 项：守卫 + 变异）`));
if (failures.length) process.exit(1);
