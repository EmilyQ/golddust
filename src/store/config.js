'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { readPrefs } = require('./prefs');

const DEFAULT_PORT = 3210;
const APP_VERSION = 1;

function defaultDataDir() {
  return path.join(os.homedir(), 'Documents', 'kb-data');
}

function resolveDataDir(override) {
  if (override) return path.resolve(override);
  if (process.env.KB_DATA_DIR) return path.resolve(process.env.KB_DATA_DIR);
  const saved = readPrefs().dataDir;
  if (saved) return path.resolve(saved);
  return defaultDataDir();
}

function defaultConfig() {
  return {
    port: DEFAULT_PORT,
    lastKb: null,
    appVersion: APP_VERSION,
    treeExpanded: {},
  };
}

function configPath(dataDir) {
  return path.join(dataDir, 'config.json');
}

function ensureDataDir(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  const inbox = path.join(dataDir, '_inbox');
  fs.mkdirSync(inbox, { recursive: true });

  const cfgFile = configPath(dataDir);
  if (!fs.existsSync(cfgFile)) {
    writeConfig(dataDir, defaultConfig());
  }
  return readConfig(dataDir);
}

function readConfig(dataDir) {
  const cfgFile = configPath(dataDir);
  try {
    const raw = fs.readFileSync(cfgFile, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...defaultConfig(), ...parsed };
  } catch {
    const cfg = defaultConfig();
    writeConfig(dataDir, cfg);
    return cfg;
  }
}

function writeConfig(dataDir, cfg) {
  const cfgFile = configPath(dataDir);
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(cfgFile, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
}

function updateConfig(dataDir, patch) {
  const cfg = { ...readConfig(dataDir), ...patch };
  writeConfig(dataDir, cfg);
  return cfg;
}

module.exports = {
  DEFAULT_PORT,
  APP_VERSION,
  defaultDataDir,
  resolveDataDir,
  ensureDataDir,
  readConfig,
  writeConfig,
  updateConfig,
  configPath,
};
