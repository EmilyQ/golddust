#!/usr/bin/env node
'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function log(msg) {
  console.log(`[postpack-check] ${msg}`);
}

function fail(msg) {
  console.error(`[postpack-check] ${msg}`);
  process.exit(1);
}

function electronModuleVersion(executable) {
  const result = spawnSync(
    executable,
    ['-e', 'console.log(process.versions.modules)'],
    {
      encoding: 'utf8',
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      timeout: 120_000,
    },
  );
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    fail(`无法读取 Electron NODE_MODULE_VERSION (${executable}): ${detail || result.status}`);
  }
  const version = Number(String(result.stdout).trim().split(/\s+/).pop());
  if (!Number.isFinite(version)) {
    fail(`无效的 NODE_MODULE_VERSION: ${JSON.stringify(result.stdout)}`);
  }
  return version;
}

function requireBetterSqliteInPack(executable, resourcesDir, label) {
  const code = `
const path = require('path');
process.chdir(${JSON.stringify(resourcesDir)});
require('better-sqlite3');
console.log('OK');
`;
  const result = spawnSync(executable, ['-e', code], {
    encoding: 'utf8',
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
    timeout: 120_000,
  });
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    fail(`${label}: 无法在打包产物中加载 better-sqlite3\n${detail}`);
  }
  log(`${label}: better-sqlite3 加载成功 (stdout: ${String(result.stdout).trim()})`);
}

function findMacAppBundle() {
  const macDir = path.join(DIST, 'mac-arm64');
  if (!fs.existsSync(macDir)) return null;
  const entries = fs.readdirSync(macDir).filter((name) => name.endsWith('.app'));
  if (entries.length === 0) return null;
  return path.join(macDir, entries[0]);
}

function checkMac() {
  const appBundle = findMacAppBundle();
  if (!appBundle) {
    log('未找到 mac-arm64 .app,跳过 mac 检查。');
    return;
  }
  const exe = path.join(appBundle, 'Contents/MacOS', path.basename(appBundle, '.app'));
  const resources = path.join(appBundle, 'Contents/Resources');
  const unpackedSqlite = path.join(
    resources,
    'app.asar.unpacked/node_modules/better-sqlite3/build/Release/better_sqlite3.node',
  );
  if (!fs.existsSync(exe)) fail(`mac 可执行文件不存在: ${exe}`);
  if (!fs.existsSync(unpackedSqlite)) {
    fail(`mac 未找到 unpacked better_sqlite3.node: ${unpackedSqlite}`);
  }
  const want = electronModuleVersion(exe);
  log(`mac 打包 Electron NODE_MODULE_VERSION ${want}`);
  requireBetterSqliteInPack(exe, resources, 'mac');
}

function checkWinUnpacked() {
  const winDir = path.join(DIST, 'win-unpacked');
  if (!fs.existsSync(winDir)) {
    log('未找到 win-unpacked,跳过 Windows 检查。');
    return;
  }
  const entries = fs.readdirSync(winDir).filter((name) => name.endsWith('.exe'));
  if (entries.length === 0) fail(`win-unpacked 中未找到 .exe: ${winDir}`);
  const exe = path.join(winDir, entries[0]);
  const resources = path.join(winDir, 'resources');
  const unpackedSqlite = path.join(
    resources,
    'app.asar.unpacked/node_modules/better-sqlite3/build/Release/better_sqlite3.node',
  );
  if (!fs.existsSync(unpackedSqlite)) {
    fail(`Windows 未找到 unpacked better_sqlite3.node: ${unpackedSqlite}`);
  }
  const stat = fs.statSync(unpackedSqlite);
  if (stat.size < 1024) {
    fail(`Windows better_sqlite3.node 异常偏小 (${stat.size} bytes)`);
  }

  if (process.platform === 'win32') {
    const want = electronModuleVersion(exe);
    log(`win 打包 Electron NODE_MODULE_VERSION ${want}`);
    requireBetterSqliteInPack(exe, resources, 'win');
    return;
  }

  const devElectron = path.join(
    ROOT,
    'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron',
  );
  if (!fs.existsSync(devElectron)) {
    log('Windows 产物存在 native .node;当前非 win32 无法运行 win 可执行文件,已做文件存在性检查。');
    return;
  }
  const want = electronModuleVersion(devElectron);
  log(
    `Windows 产物: better_sqlite3.node 已打包 (${stat.size} bytes);` +
      `本机构建 Electron NODE_MODULE_VERSION ${want}(跨平台无法在 macOS 上运行 win.exe 做 require 探测)。`,
  );
}

function listArtifacts() {
  if (!fs.existsSync(DIST)) return;
  const names = fs
    .readdirSync(DIST)
    .filter((name) => /\.(dmg|exe|blockmap)$/.test(name) && !name.startsWith('.'))
    .sort();
  if (names.length > 0) {
    log(`安装包产物: ${names.join(', ')}`);
  }
}

function main() {
  log(`检查目录: ${DIST}`);
  checkMac();
  checkWinUnpacked();
  listArtifacts();
  log('全部检查通过。');
}

main();