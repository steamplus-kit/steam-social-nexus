// 生成 steam-activity-modern.user.js 好友对比 tab 的独立视觉预览页。
// 用法: node gen-main-cmp-preview.js  → 产出 preview-main-cmp.html
// CSS 常量 / cmpVennSvg / ICONS 直接从主脚本源码提取，保证样式与实际一致。
'use strict';
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'steam-activity-modern.user.js'), 'utf8');

function grab(re, label) {
  const m = src.match(re);
  if (!m) throw new Error('提取失败: ' + label);
  return m[1];
}

const CSS_VARS = grab(/const CSS_VARS = '([\s\S]*?)';\n/, 'CSS_VARS');
const CSS_FA_PANEL = grab(/const CSS_FA_PANEL = '([\s\S]*?)';\n/, 'CSS_FA_PANEL');
const CSS_FA_OVERVIEW = grab(/const CSS_FA_OVERVIEW = '([\s\S]*?)';\n/, 'CSS_FA_OVERVIEW');
const CSS_FA_V46 = grab(/const CSS_FA_V46 = '([\s\S]*?)';\n/, 'CSS_FA_V46');
const CSS_FA_CMP_V2 = grab(/const CSS_FA_CMP_V2 = '([\s\S]*?)';\n/, 'CSS_FA_CMP_V2');
const VENN = grab(/function cmpVennSvg\([\s\S]*?\n\}/, 'cmpVennSvg');

const iconsBlock = grab(/const ICONS = \{([\s\S]*?)\n\};/, 'ICONS');
const icons = {};
let im;
const iconRe = /(\w+): ('[\s\S]*?'),\n/g;
while ((im = iconRe.exec(iconsBlock))) icons[im[1]] = im[2];
['compare', 'clock', 'library', 'friends', 'activity', 'shield', 'refresh', 'close', 'chartBar'].forEach((key) => {
  if (!icons[key]) throw new Error('ICONS 缺少: ' + key);
});

// 模板里 \` 与 \${ 是转义，用于在生成的 HTML 里输出字面量反引号 / ${}
const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>好友对比 tab 预览 · steam-activity-modern v4.11.0</title>
<style>
html,body{margin:0;height:100%;background:#171a21}
${CSS_VARS}
${CSS_FA_PANEL}
${CSS_FA_OVERVIEW}
${CSS_FA_V46}
${CSS_FA_CMP_V2}
</style>
</head>
<body>
<script>
'use strict';
const ICONS = {
  compare: ${icons.compare},
  clock: ${icons.clock},
  library: ${icons.library},
  friends: ${icons.friends},
  activity: ${icons.activity},
  shield: ${icons.shield},
  refresh: ${icons.refresh},
  close: ${icons.close},
  chartBar: ${icons.chartBar},
};
${VENN}

// ============ 样例对比数据 ============
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="184" height="69"><rect width="184" height="69" rx="8" fill="#16202e"/><path d="M92 16l16 12v18l-16 10-16-10V28z" fill="none" stroke="#475569" stroke-width="2" stroke-linejoin="round"/></svg>');
const cap = (appid) => 'https://cdn.cloudflare.steamstatic.com/steam/apps/' + appid + '/capsule_231x87.jpg';
const shared = [
  { appid: 570, name: 'Dota 2', myPlaytime: 90000, friendPlaytime: 50000 },
  { appid: 730, name: 'Counter-Strike 2', myPlaytime: 50000, friendPlaytime: 33000 },
  { appid: 1245620, name: 'ELDEN RING', myPlaytime: 30000, friendPlaytime: 15000 },
  { appid: 230290, name: 'Happy Wheels', myPlaytime: 15000, friendPlaytime: 900 },
];
const myOnly = [
  { appid: 271590, name: 'GTA V', myPlaytime: 55000 },
  { appid: 108600, name: 'Starbound', myPlaytime: 30000 },
  { appid: 322330, name: "Don't Starve Together", myPlaytime: 26000 },
  { appid: 105600, name: 'Terraria', myPlaytime: 22000 },
  { appid: 255710, name: 'Cities: Skylines', myPlaytime: 18000 },
  { appid: 251570, name: '7 Days to Die', myPlaytime: 12000 },
  { appid: 387990, name: 'SAO Utils 2', myPlaytime: 9000 },
  { appid: 236390, name: 'EU IV', myPlaytime: 9000 },
  { appid: 2933620, name: 'TBH: Task Bar Hero', myPlaytime: 8000 },
  { appid: 1091500, name: 'Sakura Dungeon', myPlaytime: 4000 },
  { appid: 1174180, name: '神都夜行录', myPlaytime: 2400 },
  { appid: 35450, name: 'BikeKing', myPlaytime: 700 },
];
const friendOnly = [
  { appid: 427520, name: 'Factorio', friendPlaytime: 60000 },
  { appid: 238960, name: 'Path of Exile', friendPlaytime: 45000 },
  { appid: 413150, name: 'Stardew Valley', friendPlaytime: 28000 },
  { appid: 632360, name: 'DEATH OR ALIVE Xtreme', friendPlaytime: 7000 },
];
for (let i = 0; i < 30; i++) {
  friendOnly.push({ appid: 9000100 + i, name: '独占游戏 ' + String(i + 5).padStart(2, '0'), friendPlaytime: 500 + i * 733 });
}
const cmp = {
  sharedCount: shared.length,
  myOnlyCount: myOnly.length,
  friendOnlyCount: friendOnly.length,
  myTotalMinutes: shared.reduce((s, g) => s + g.myPlaytime, 0) + myOnly.reduce((s, g) => s + g.myPlaytime, 0),
  friendTotalMinutes: shared.reduce((s, g) => s + g.friendPlaytime, 0) + friendOnly.reduce((s, g) => s + g.friendPlaytime, 0),
  shared, myOnly, friendOnly,
};

// ============ 面板结构（复刻 ensureFaPanel） ============
const panel = document.createElement('div');
panel.id = 'sf-fa-panel';
panel.className = 'sfp-open';
panel.innerHTML = \`
  <div class="sf-fa-header">
    <div class="sf-fa-title"><span>动态</span></div>
    <button class="sf-fa-close" aria-label="关闭">\${ICONS.close}</button>
  </div>
  <div class="sf-fa-tabs">
    <button class="sf-fa-tab">\${ICONS.activity}<span>概览</span></button>
    <button class="sf-fa-tab">\${ICONS.library}<span>游戏库</span></button>
    <button class="sf-fa-tab active">\${ICONS.compare}<span>对比</span></button>
    <button class="sf-fa-tab">\${ICONS.chartBar}<span>分析</span></button>
  </div>
  <div class="sf-fa-body" id="sf-fa-body"></div>
\`;
document.body.appendChild(panel);
const body = panel.querySelector('#sf-fa-body');

// ============ 对比正文（复刻 renderFaCompare） ============
const kpiGrid = document.createElement('div');
kpiGrid.className = 'sf-fa-cmp-kpi-grid';
const myH = (cmp.myTotalMinutes / 60).toFixed(1);
const fH = (cmp.friendTotalMinutes / 60).toFixed(1);
kpiGrid.innerHTML = \`
  <div class="sf-fa-cmp-kpi shared">
    <div class="sf-fa-cmp-kpi-ico">\${ICONS.compare}</div>
    <div class="sf-fa-cmp-kpi-val">\${cmp.sharedCount}</div>
    <div class="sf-fa-cmp-kpi-lbl">共同游戏</div>
  </div>
  <div class="sf-fa-cmp-kpi mine">
    <div class="sf-fa-cmp-kpi-ico">\${ICONS.library}</div>
    <div class="sf-fa-cmp-kpi-val">\${cmp.myOnlyCount}</div>
    <div class="sf-fa-cmp-kpi-lbl">我独有</div>
  </div>
  <div class="sf-fa-cmp-kpi theirs">
    <div class="sf-fa-cmp-kpi-ico">\${ICONS.friends}</div>
    <div class="sf-fa-cmp-kpi-val">\${cmp.friendOnlyCount}</div>
    <div class="sf-fa-cmp-kpi-lbl">他独有</div>
  </div>
  <div class="sf-fa-cmp-kpi time">
    <div class="sf-fa-cmp-kpi-ico">\${ICONS.clock}</div>
    <div class="sf-fa-cmp-kpi-val" style="font-size:14px">\${myH}h / \${fH}h</div>
    <div class="sf-fa-cmp-kpi-lbl">我 / 他 总时长</div>
  </div>
\`;
body.appendChild(kpiGrid);

const ovSec = document.createElement('div');
ovSec.className = 'sf-fa-cmp-overview';
ovSec.id = 'sf-fa-cmp-overview';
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
    ovSec.querySelectorAll('[data-w]').forEach((b) => {
      b.style.width = Math.max(0, Math.min(100, Number(b.dataset.w) || 0)) + '%';
    });
  });
}
renderCmpOverview();

const dimRow = document.createElement('div');
dimRow.className = 'sf-fa-subcats';
const dims = [
  { key: 'shared', label: '都有 (' + cmp.sharedCount + ')', icon: ICONS.activity },
  { key: 'mine', label: '我独有 (' + cmp.myOnlyCount + ')', icon: ICONS.library },
  { key: 'theirs', label: '他独有 (' + cmp.friendOnlyCount + ')', icon: ICONS.shield },
];
let activeDim = 'shared';
const dimBtns = [];
dims.forEach((d, i) => {
  const btn = document.createElement('button');
  btn.className = 'sf-fa-subcat' + (i === 0 ? ' active' : '');
  btn.innerHTML = d.icon + '<span>' + d.label + '</span>';
  btn.addEventListener('click', () => {
    activeDim = d.key;
    dimBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    renderDimList();
  });
  dimBtns.push(btn);
  dimRow.appendChild(btn);
});
body.appendChild(dimRow);

const listEl = document.createElement('div');
listEl.id = 'sf-fa-cmp-list';
body.appendChild(listEl);

const PAGE_SIZE = 30;
let currentPage = 1;
function cmpBarHtml(label, side, minutes, max) {
  const pct = Math.max(0, Math.min(100, minutes / max * 100));
  const txt = minutes > 0 ? (minutes / 60).toFixed(1) + 'h' : '未玩';
  return '<div class="sf-fa-cmp-bar ' + side + '"><span class="sf-fa-cmp-bar-lbl">' + label + '</span><span class="sf-fa-cmp-bar-track"><i data-w="' + pct.toFixed(1) + '"></i></span><b>' + txt + '</b></div>';
}
function renderDimList() {
  let games;
  if (activeDim === 'shared') games = [...cmp.shared].sort((a, b) => (b.myPlaytime + b.friendPlaytime) - (a.myPlaytime + a.friendPlaytime));
  else if (activeDim === 'mine') games = [...cmp.myOnly].sort((a, b) => b.myPlaytime - a.myPlaytime);
  else games = [...cmp.friendOnly].sort((a, b) => b.friendPlaytime - a.friendPlaytime);

  listEl.innerHTML = '';
  const totalPages = Math.max(1, Math.ceil(games.length / PAGE_SIZE));
  if (currentPage > totalPages) currentPage = totalPages;
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = games.slice(start, start + PAGE_SIZE);
  const grid = document.createElement('div');
  grid.className = 'sf-fa-cmp-grid';

  let pageMax = 1;
  if (activeDim === 'shared') pageItems.forEach((g) => { pageMax = Math.max(pageMax, g.myPlaytime + g.friendPlaytime); });
  else if (activeDim === 'mine') pageItems.forEach((g) => { pageMax = Math.max(pageMax, g.myPlaytime || 0); });
  else pageItems.forEach((g) => { pageMax = Math.max(pageMax, g.friendPlaytime || 0); });

  pageItems.forEach((g) => {
    const card = document.createElement('a');
    card.className = 'sf-fa-cmp-card';
    card.href = 'https://store.steampowered.com/app/' + g.appid;
    card.target = '_blank';
    card.rel = 'noopener';
    let barsHtml = '';
    if (activeDim === 'shared') {
      barsHtml = '<div class="sf-fa-cmp-bars">' + cmpBarHtml('我', 'mine', g.myPlaytime, pageMax) + cmpBarHtml('他', 'theirs', g.friendPlaytime, pageMax) + '</div>';
    } else if (activeDim === 'mine') {
      barsHtml = '<div class="sf-fa-cmp-bars">' + cmpBarHtml('我', 'mine', g.myPlaytime, pageMax) + '</div>';
    } else {
      barsHtml = '<div class="sf-fa-cmp-bars">' + cmpBarHtml('他', 'theirs', g.friendPlaytime, pageMax) + '</div>';
    }
    card.innerHTML = \`
      <div class="sf-fa-cmp-cover"><img src="\${cap(g.appid)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='\${FALLBACK}'"></div>
      <div class="sf-fa-cmp-name">\${g.name}</div>
      \${barsHtml}
    \`;
    grid.appendChild(card);
  });
  listEl.appendChild(grid);
  requestAnimationFrame(() => {
    listEl.querySelectorAll('.sf-fa-cmp-bar-track i[data-w]').forEach((b) => {
      b.style.width = Math.max(0, Math.min(100, Number(b.dataset.w) || 0)) + '%';
    });
  });

  if (totalPages > 1) {
    const pagi = document.createElement('div');
    pagi.className = 'sf-fa-pagination';
    const prevBtn = document.createElement('button');
    prevBtn.className = 'sf-fa-page-btn';
    prevBtn.textContent = '‹';
    prevBtn.disabled = currentPage === 1;
    prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderDimList(); } });
    pagi.appendChild(prevBtn);
    const info = document.createElement('span');
    info.className = 'sf-fa-page-info';
    info.textContent = currentPage + ' / ' + totalPages;
    pagi.appendChild(info);
    const nextBtn = document.createElement('button');
    nextBtn.className = 'sf-fa-page-btn';
    nextBtn.textContent = '›';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderDimList(); } });
    pagi.appendChild(nextBtn);
    listEl.appendChild(pagi);
  }
}
renderDimList();

const refreshRow = document.createElement('div');
refreshRow.className = 'sf-fa-cmp-refresh-row';
const refreshBtn = document.createElement('button');
refreshBtn.className = 'sf-fa-cmp-refresh-btn';
refreshBtn.innerHTML = ICONS.refresh + '<span>刷新对比数据</span>';
refreshRow.appendChild(refreshBtn);
body.appendChild(refreshRow);

// ============ 视觉验证阶段驱动器 ============
window.__wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
window.__stage = async (n) => {
  if (n === 0) { body.scrollTop = 0; return 'shared'; }
  dimBtns[n === 1 ? 1 : 2].click();
  await __wait(800);
  return n === 1 ? 'mine' : 'theirs';
};
window.__SSC_READY__ = true;
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(__dirname, 'preview-main-cmp.html'), html, 'utf8');
console.log('OK → test/preview-main-cmp.html (' + (html.length / 1024).toFixed(1) + ' KB)');
console.log('CSS 常量: VARS=' + CSS_VARS.length + ' PANEL=' + CSS_FA_PANEL.length + ' OVERVIEW=' + CSS_FA_OVERVIEW.length + ' V46=' + CSS_FA_V46.length + ' CMP_V2=' + CSS_FA_CMP_V2.length);
