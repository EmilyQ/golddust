'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');

function prefsFile() {
  if (process.env.KB_PREFS_PATH) return path.resolve(process.env.KB_PREFS_PATH);
  return path.join(os.homedir(), '.kb-system', 'prefs.json');
}

function readPrefs() {
  try {
    return JSON.parse(fs.readFileSync(prefsFile(), 'utf8'));
  } catch {
    return {};
  }
}

function writePrefs(patch) {
  const file = prefsFile();
  const next = { ...readPrefs(), ...patch };
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(next, null, 2) + '\n', 'utf8');
  return next;
}

module.exports = { prefsFile, readPrefs, writePrefs };
