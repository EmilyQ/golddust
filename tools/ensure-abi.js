#!/usr/bin/env node
'use strict';

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const RUNTIME = process.argv[2];

const SQLITE_NODE = path.join(
  ROOT,
  'node_modules/better-sqlite3/build/Release/better_sqlite3.node',
);
const SQLITE_GYPI = path.join(ROOT, 'node_modules/better-sqlite3/build/config.gypi');
const SQLITE_FORGE = path.join(
  ROOT,
  'node_modules/better-sqlite3/build/Release/.forge-meta',
);

function log(msg) {
  console.log(`[ensure-abi] ${msg}`);
}

function fail(msg) {
  console.error(`[ensure-abi] ${msg}`);
  process.exit(1);
}

function getElectronExecutable() {
  const electronRoot = path.join(ROOT, 'node_modules/electron');
  let candidate;
  if (process.platform === 'darwin') {
    candidate = path.join(electronRoot, 'dist/Electron.app/Contents/MacOS/Electron');
  } else if (process.platform === 'win32') {
    candidate = path.join(electronRoot, 'dist/electron.exe');
  } else {
    candidate = path.join(electronRoot, 'dist/electron');
  }
  if (fs.existsSync(candidate)) return candidate;
  fail(
    'Electron 可执行文件未找到,请先执行 npm install(会运行 electron postinstall)。',
  );
}

function targetModuleVersion(runtime) {
  if (runtime === 'node') {
    return Number(process.versions.modules);
  }
  if (runtime === 'electron') {
    const electron = getElectronExecutable();
    const result = spawnSync(
      electron,
      ['-e', 'console.log(process.versions.modules)'],
      {
        encoding: 'utf8',
        timeout: 60_000,
        env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      },
    );
    if (result.status !== 0) {
      const detail = (result.stderr || result.stdout || '').trim();
      fail(`无法读取 Electron NODE_MODULE_VERSION: ${detail || result.status}`);
    }
    const version = Number(String(result.stdout).trim().split(/\s+/).pop());
    if (!Number.isFinite(version)) {
      fail(`Electron 返回无效的 NODE_MODULE_VERSION: ${JSON.stringify(result.stdout)}`);
    }
    return version;
  }
  fail(`未知目标运行时 "${runtime}",请使用 node 或 electron。`);
}

function readRecordedBuildModuleVersion() {
  const fromGypi = (() => {
    if (!fs.existsSync(SQLITE_GYPI)) return null;
    const text = fs.readFileSync(SQLITE_GYPI, 'utf8');
    const match = text.match(/"node_module_version":\s*(\d+)/);
    return match ? Number(match[1]) : null;
  })();
  const fromForge = (() => {
    if (!fs.existsSync(SQLITE_FORGE)) return null;
    const text = fs.readFileSync(SQLITE_FORGE, 'utf8').trim();
    const match = text.match(/--(\d+)\s*$/);
    return match ? Number(match[1]) : null;
  })();
  if (fromForge != null) return fromForge;
  return fromGypi;
}

function canLoadInRuntime(runtime) {
  if (!fs.existsSync(SQLITE_NODE)) return false;
  const executable =
    runtime === 'node' ? process.execPath : getElectronExecutable();
  const env =
    runtime === 'electron'
      ? { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
      : process.env;
  const result = spawnSync(executable, ['-e', "require('better-sqlite3')"], {
    cwd: ROOT,
    stdio: 'pipe',
    env,
    timeout: 60_000,
  });
  return result.status === 0;
}

function runRebuild(runtime) {
  if (runtime === 'electron') {
    log('正在为 Electron 重编译 better-sqlite3 (electron-builder install-app-deps)…');
    const result = spawnSync(
      'npx',
      ['--yes', 'electron-builder', 'install-app-deps'],
      { cwd: ROOT, stdio: 'inherit', shell: true },
    );
    if (result.status !== 0) {
      fail('electron-builder install-app-deps 失败');
    }
    return;
  }
  log('正在为系统 Node 重编译 better-sqlite3 (npm rebuild better-sqlite3)…');
  const result = spawnSync('npm', ['rebuild', 'better-sqlite3'], {
    cwd: ROOT,
    stdio: 'inherit',
    shell: true,
  });
  if (result.status !== 0) {
    fail('npm rebuild better-sqlite3 失败');
  }
}

function main() {
  if (!RUNTIME) {
    fail('用法: node scripts/ensure-abi.js <node|electron>');
  }

  const want = targetModuleVersion(RUNTIME);
  const recorded = readRecordedBuildModuleVersion();

  const metadataMismatch =
    recorded != null && recorded !== want;

  if (!metadataMismatch && canLoadInRuntime(RUNTIME)) {
    log(
      `better-sqlite3 可在 ${RUNTIME} 运行 (NODE_MODULE_VERSION ${want}),跳过重编译。`,
    );
    return;
  }

  if (metadataMismatch) {
    log(
      `构建元数据 NODE_MODULE_VERSION ${recorded} 与目标 ${want} (${RUNTIME}) 不一致,强制重编译(不依赖加载探测)。`,
    );
  } else if (!fs.existsSync(SQLITE_NODE)) {
    log(`未找到 better-sqlite3 二进制,目标 NODE_MODULE_VERSION ${want} (${RUNTIME})。`);
  } else {
    log(
      `无法在 ${RUNTIME} 中加载 better-sqlite3(记录 NODE_MODULE_VERSION ${recorded ?? '未知'}),目标 ${want}。`,
    );
  }

  runRebuild(RUNTIME);

  if (!canLoadInRuntime(RUNTIME)) {
    fail(
      `重编译后在 ${RUNTIME} 中仍无法加载 better-sqlite3(目标 NODE_MODULE_VERSION ${want})。请检查本机编译环境。`,
    );
  }

  const after = readRecordedBuildModuleVersion();
  const abiNote =
    after != null && after !== want
      ? `(构建元数据 NODE_MODULE_VERSION ${after},运行时已可加载)`
      : `(NODE_MODULE_VERSION ${want})`;
  log(`已对齐 ${RUNTIME} ${abiNote}。`);
}

main();