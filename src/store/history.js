'use strict';

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { resolveUnder } = require('./util');

const MAX_SNAPSHOTS = 50;
/** 连续保存间隔内合并为同一历史档，避免每停顿一版 */
const MERGE_WINDOW_MS = 30000;

function historyRoot(dataDir) {
  return resolveUnder(dataDir, '_history');
}

function noteHistoryDir(dataDir, noteId) {
  return resolveUnder(historyRoot(dataDir), String(noteId));
}

function snapshotFilename(ts) {
  return `${ts}.md`;
}

function tsFromFilename(name) {
  return name.endsWith('.md') ? name.slice(0, -3) : name;
}

function firstLineSummary(content) {
  const body = String(content || '').trim();
  if (!body) return '';
  const line = body.split('\n').find((l) => l.trim()) || '';
  return line.replace(/^#+\s*/, '').trim().slice(0, 120);
}

function latestSnapshotFile(dir) {
  if (!fs.existsSync(dir)) return null;
  const files = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) => {
      const full = path.join(dir, f.name);
      return { name: f.name, mtimeMs: fs.statSync(full).mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs);
  return files[0] || null;
}

/** 保存前对磁盘上的笔记文件拍快照 */
function saveSnapshot(dataDir, noteId, filePath) {
  if (!filePath || !fs.existsSync(filePath)) return;
  const dir = noteHistoryDir(dataDir, noteId);
  fs.mkdirSync(dir, { recursive: true });
  const latest = latestSnapshotFile(dir);
  if (latest && Date.now() - latest.mtimeMs < MERGE_WINDOW_MS) {
    fs.copyFileSync(filePath, path.join(dir, latest.name));
    const touched = path.join(dir, latest.name);
    const now = new Date();
    try {
      fs.utimesSync(touched, now, now);
    } catch {
      /* ignore */
    }
    return;
  }
  const ts = new Date().toISOString().replace(/[:.]/g, '-');
  const dest = path.join(dir, snapshotFilename(ts));
  fs.copyFileSync(filePath, dest);
  pruneOldSnapshots(dir);
}

function pruneOldSnapshots(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) => ({ name: f.name, mtime: fs.statSync(path.join(dir, f.name)).mtimeMs }))
    .sort((a, b) => a.mtime - b.mtime);
  while (files.length > MAX_SNAPSHOTS) {
    const old = files.shift();
    try {
      fs.unlinkSync(path.join(dir, old.name));
    } catch {
      /* ignore */
    }
  }
}

function listHistory(dataDir, noteId) {
  const dir = noteHistoryDir(dataDir, noteId);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) => {
      const ts = tsFromFilename(f.name);
      const full = path.join(dir, f.name);
      let summary = '';
      try {
        const raw = fs.readFileSync(full, 'utf8');
        const parsed = matter(raw);
        summary = firstLineSummary(parsed.content);
      } catch {
        /* ignore */
      }
      const st = fs.statSync(full);
      return {
        ts,
        savedAt: st.mtime.toISOString(),
        summary,
      };
    })
    .sort((a, b) => b.ts.localeCompare(a.ts));
}

function getHistorySnapshot(dataDir, noteId, ts) {
  const safe = String(ts || '').replace(/[/\\]/g, '');
  if (!safe) {
    const err = new Error('invalid history timestamp');
    err.status = 400;
    throw err;
  }
  const file = path.join(noteHistoryDir(dataDir, noteId), snapshotFilename(safe));
  if (!fs.existsSync(file)) {
    const err = new Error('history snapshot not found');
    err.status = 404;
    throw err;
  }
  const raw = fs.readFileSync(file, 'utf8');
  const parsed = matter(raw);
  return {
    ts: safe,
    title: parsed.data.title != null ? String(parsed.data.title) : '',
    content: parsed.content || '',
    savedAt: fs.statSync(file).mtime.toISOString(),
  };
}

function restoreHistory(dataDir, noteId, ts, notesMod) {
  const snap = getHistorySnapshot(dataDir, noteId, ts);
  const patch = { title: snap.title, content: snap.content };
  return notesMod.updateNote(dataDir, noteId, patch);
}

module.exports = {
  saveSnapshot,
  listHistory,
  getHistorySnapshot,
  restoreHistory,
  noteHistoryDir,
  MAX_SNAPSHOTS,
};