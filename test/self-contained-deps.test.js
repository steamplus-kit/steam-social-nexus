'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const REPO_RAW = 'https://raw.githubusercontent.com/SmallRob/steam-social-nexus/main/';

function parseHeader(src) {
  const match = src.match(/\/\/ ==UserScript==([\s\S]*?)\/\/ ==\/UserScript==/);
  assert(match, '缺少 UserScript 头部');
  const fields = [];
  const re = /^\/\/\s+@(\S+)\s+(.+)$/gm;
  let m;
  while ((m = re.exec(match[1]))) {
    const value = m[1] === 'resource' ? m[2].trim().split(/\s+/).pop() : m[2].trim();
    fields.push({ key: m[1], value });
  }
  return fields;
}

function validateSource(src) {
  const fields = parseHeader(src);
  const values = (key) => fields.filter((f) => f.key === key).map((f) => f.value);
  const requires = values('require');
  const resources = values('resource');

  assert.strictEqual(requires.length, 3, '@require 应为 3 个自仓库库文件');
  assert.strictEqual(resources.length, 2, '@resource 应为 2 个自仓库数据文件');

  for (const url of [...requires, ...resources]) {
    assert(url.startsWith(REPO_RAW), `外部或未钉 main 分支的依赖 URL: ${url}`);
    const localRel = url.slice(REPO_RAW.length);
    assert(fs.existsSync(path.join(ROOT, localRel)), `本地映射文件不存在: ${localRel}`);
  }

  const expectedConnect = ['api.steampowered.com', 'raw.githubusercontent.com', 'store.steampowered.com'];
  assert.deepStrictEqual(values('connect').sort(), expectedConnect, '@connect 白名单漂移');

  for (const key of ['updateURL', 'downloadURL']) {
    assert.deepStrictEqual(values(key), [REPO_RAW + 'steam-activity-modern.user.js'], `@${key} 指向异常`);
  }

  for (const forbidden of [
    'scriptcat.org/lib/',
    'cdn.jsdelivr.net',
    'fastly.jsdelivr.net',
    'steam-namespace',
    'SmallFork/json',
    'aiseartifacts',
  ]) {
    assert(!src.includes(forbidden), `仍残留外部代码/数据托管引用: ${forbidden}`);
  }

  const readConst = (name) => {
    const m = src.match(new RegExp(name + "\\s*:\\s*'([^']+)'"));
    assert(m, `找不到 CONFIG.${name}`);
    return m[1];
  };
  const dataUrls = {
    delisted: readConst('DELISTED_DB_URL'),
    aaa: readConst('ANNUAL_AAA_URL'),
    series: readConst('SERIES_DATA_URL'),
    video: readConst('VEDIO_SERIES_DATA_URL'),
  };
  for (const [label, url] of Object.entries(dataUrls)) {
    assert(url.startsWith(REPO_RAW + 'data/'), `CONFIG ${label} 数据 URL 不在本仓库 data/ 下: ${url}`);
    const file = path.join(ROOT, url.slice(REPO_RAW.length));
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert(parsed && typeof parsed === 'object', `数据文件内容无效: ${file}`);
  }

  const constVer = (name) => {
    const m = src.match(new RegExp("const " + name + " = '([^']+)'"));
    assert(m, `找不到 ${name}`);
    return m[1];
  };
  const libVersion = (file) => {
    const libSrc = fs.readFileSync(path.join(ROOT, 'libs', file), 'utf8');
    const m = libSrc.match(/\/\/ @version\s+(\S+)/);
    assert(m, `${file} 缺少 @version`);
    return m[1];
  };
  assert.strictEqual(libVersion('steam-social-core.lib.js'), constVer('SOCIAL_LIB_CORE'), 'Core 库版本与主脚本常量不一致');
  assert.strictEqual(libVersion('steam-social-center.lib.js'), constVer('SOCIAL_LIB_CENTER'), 'Center 库版本与主脚本常量不一致');

  return true;
}

function run() {
  let passed = 0;
  const ok = (name) => { passed++; console.log(`  ok - ${name}`); };

  const mainSrc = fs.readFileSync(path.join(ROOT, 'steam-activity-modern.user.js'), 'utf8');
  assert.strictEqual(validateSource(mainSrc), true);
  ok('主脚本 @require/@resource/CONFIG 数据全部自包含并映射到本地文件');

  assert(valuesLicenseOk(), 'LICENSE 不符合 MITNC-1.0 约定');
  ok('LICENSE 为 MITNC-1.0 且版权归属正确');

  const mutations = [
    ['@require 改回外部 CDN', (s) => s.replace(`${REPO_RAW}libs/steam-social-core.lib.js`, 'https://cdn.jsdelivr.net/gh/SmallRob/steam-namespace@main/libs/x.js')],
    ['CONFIG 数据改回第三方仓库', (s) => s.replace(`${REPO_RAW}data/game_series.json`, 'https://fastly.jsdelivr.net/gh/SmallFork/json@main/game_series.json')],
    ['@require 本地文件路径改错', (s) => s.replace(`${REPO_RAW}libs/sglv-plugin-host.lib.js`, `${REPO_RAW}libs/missing-host.lib.js`)],
  ];
  for (const [name, mutate] of mutations) {
    const mutated = mutate(mainSrc);
    assert.notStrictEqual(mutated, mainSrc, `变异未生效: ${name}`);
    let caught = false;
    try { validateSource(mutated); } catch (_) { caught = true; }
    assert(caught, `守卫漏检变异: ${name}`);
    ok(`变异自检：${name} 被拦下`);
  }

  console.log(`\n全部通过（${passed} 项）`);
}

function valuesLicenseOk() {
  const lic = fs.readFileSync(path.join(ROOT, 'LICENSE'), 'utf8');
  return lic.includes('MIT + NO CLAUDE License (MITNC-1.0)')
    && lic.includes('Copyright (c) 2026 SmallFork & SmallRob')
    && lic.includes('NO CLAUDE EXCLUSION');
}

if (require.main === module) run();
module.exports = { validateSource };
