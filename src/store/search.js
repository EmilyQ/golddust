'use strict';

const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { scanAllNotes, readNoteFile, listNoteFiles } = require('./notes');
const { tableSearchTextFromNote } = require('./tables');
const { boardSearchTextFromNote } = require('./boards');
const { findDiagramBlocksFromSource, diagramSearchText } = require('../diagram/core');

const DB_NAME = '.index.db';
/** dataDir -> Map<filePath, "mtime:size:id">，用来发现磁盘上手改 */
const fileState = new Map();

function dbPath(dataDir) {
  return path.join(dataDir, DB_NAME);
}

function openDb(dataDir) {
  const file = dbPath(dataDir);
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
    CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
      title,
      body,
      tags,
      id UNINDEXED,
      kb UNINDEXED,
      tokenize = 'unicode61'
    );
  `);
  return db;
}

function closeQuietly(db) {
  try {
    if (db) db.close();
  } catch {
    /* ignore */
  }
}

function clearFts(db) {
  db.exec(`DELETE FROM notes_fts`);
}

/** 中日韩字符间插入空格，便于 unicode61 按字索引与匹配 */
function ftsText(s) {
  return String(s || '')
    .replace(/([\u3400-\u9fff\uF900-\uFAFF])/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

function fileStamp(filePath, id) {
  const st = fs.statSync(filePath);
  return `${st.mtimeMs}:${st.size}:${id}`;
}

function rememberNote(dataDir, note) {
  if (!note || !note.filePath) return;
  let state = fileState.get(dataDir);
  if (!state) {
    state = new Map();
    fileState.set(dataDir, state);
  }
  try {
    state.set(note.filePath, fileStamp(note.filePath, note.id));
  } catch {
    state.delete(note.filePath);
  }
}

function rememberNotes(dataDir, notes) {
  const state = new Map();
  for (const n of notes) {
    if (!n.filePath) continue;
    try {
      state.set(n.filePath, fileStamp(n.filePath, n.id));
    } catch {
      /* skip */
    }
  }
  fileState.set(dataDir, state);
}

function diagramTextFromContent(content) {
  const blocks = findDiagramBlocksFromSource(content || '');
  const parts = blocks.map((b) => diagramSearchText(b.source)).filter(Boolean);
  return parts.join(' ');
}

function indexBodyForNote(note) {
  const extra = tableSearchTextFromNote(note);
  const boardExtra = boardSearchTextFromNote(note);
  const diagramExtra = diagramTextFromContent(note.content || '');
  const body = [note.content || '', extra, boardExtra, diagramExtra].filter(Boolean).join(' ');
  return ftsText(body);
}

function insertNote(db, note) {
  db.prepare(
    `INSERT INTO notes_fts (title, body, tags, id, kb) VALUES (?, ?, ?, ?, ?)`
  ).run(
    ftsText(note.title || ''),
    indexBodyForNote(note),
    ftsText((note.tags || []).join(' ')),
    note.id,
    note.kb
  );
}

function attachIndexDb(dataDir, db) {
  rebuildIndex._db = db;
  rebuildIndex._dbDataDir = path.resolve(dataDir);
}

function detachIndexDb() {
  closeQuietly(rebuildIndex._db);
  rebuildIndex._db = null;
  rebuildIndex._dbDataDir = null;
}

function rebuildIndex(dataDir) {
  const file = dbPath(dataDir);
  // 损坏时整库重建：先删再开
  detachIndexDb();
  try {
    if (fs.existsSync(file)) fs.unlinkSync(file);
    // 清掉 WAL/SHM
    for (const suffix of ['-wal', '-shm']) {
      const p = file + suffix;
      if (fs.existsSync(p)) fs.unlinkSync(p);
    }
  } catch {
    /* continue and try open */
  }

  let db;
  try {
    db = openDb(dataDir);
    const notes = scanAllNotes(dataDir);
    const insertMany = db.transaction((list) => {
      clearFts(db);
      for (const n of list) insertNote(db, n);
    });
    insertMany(notes);
    db.prepare(
      `INSERT OR REPLACE INTO meta (key, value) VALUES ('builtAt', ?)`
    ).run(new Date().toISOString());
    attachIndexDb(dataDir, db);
    rememberNotes(dataDir, notes);
    return { ok: true, noteCount: notes.length };
  } catch (e) {
    closeQuietly(db);
    // 再试一次：删除损坏文件
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file);
    } catch {
      /* ignore */
    }
    throw e;
  }
}

function ensureIndex(dataDir) {
  const resolved = path.resolve(dataDir);
  if (rebuildIndex._db && rebuildIndex._dbDataDir !== resolved) {
    detachIndexDb();
  }
  const file = dbPath(dataDir);
  if (!fs.existsSync(file)) {
    return rebuildIndex(dataDir);
  }
  try {
    const db = openDb(dataDir);
    // 探测 FTS 是否可用
    db.prepare(`SELECT count(*) AS c FROM notes_fts`).get();
    attachIndexDb(dataDir, db);
    return { ok: true, rebuilt: false };
  } catch (e) {
    console.warn('[index] corrupt, rebuilding:', e.message);
    detachIndexDb();
    try {
      fs.unlinkSync(file);
    } catch {
      /* ignore */
    }
    return { ...rebuildIndex(dataDir), rebuilt: true };
  }
}

function getDb(dataDir) {
  const resolved = path.resolve(dataDir);
  if (rebuildIndex._db) {
    if (rebuildIndex._dbDataDir !== resolved) {
      detachIndexDb();
    } else {
      try {
        rebuildIndex._db.prepare(`SELECT 1`).get();
        return rebuildIndex._db;
      } catch {
        detachIndexDb();
      }
    }
  }
  ensureIndex(dataDir);
  return rebuildIndex._db;
}

function removeFromIndex(dataDir, id) {
  const db = getDb(dataDir);
  db.prepare(`DELETE FROM notes_fts WHERE id = ?`).run(id);
}

function upsertInIndex(dataDir, note) {
  const db = getDb(dataDir);
  const tx = db.transaction((n) => {
    db.prepare(`DELETE FROM notes_fts WHERE id = ?`).run(n.id);
    insertNote(db, n);
  });
  tx(note);
  rememberNote(dataDir, note);
}

/**
 * 把磁盘上比索引新的笔记写进 FTS，并删掉磁盘上已不存在的条目。
 * 搜索前调用，这样手改 .md 后不必等文件监听。
 */
function syncFromDisk(dataDir) {
  const db = getDb(dataDir);
  const files = listNoteFiles(dataDir);
  let state = fileState.get(dataDir);
  if (!state) {
    state = new Map();
    fileState.set(dataDir, state);
  }
  const seenPaths = new Set();
  const seenIds = new Set();
  for (const file of files) {
    seenPaths.add(file.filePath);
    let st;
    try {
      st = fs.statSync(file.filePath);
    } catch {
      continue;
    }
    const prev = state.get(file.filePath) || '';
    const prefix = `${st.mtimeMs}:${st.size}:`;
    if (prev.startsWith(prefix)) {
      seenIds.add(prev.slice(prefix.length));
      continue;
    }
    let note;
    try {
      note = readNoteFile(file.filePath);
    } catch {
      continue;
    }
    seenIds.add(note.id);
    const tx = db.transaction((n) => {
      db.prepare(`DELETE FROM notes_fts WHERE id = ?`).run(n.id);
      insertNote(db, { ...n, kb: file.kb });
    });
    tx(note);
    state.set(file.filePath, `${prefix}${note.id}`);
  }
  const removedIds = [];
  for (const [p, stamp] of [...state.entries()]) {
    if (seenPaths.has(p)) continue;
    const id = stamp.split(':').slice(2).join(':');
    if (id) removedIds.push(id);
    state.delete(p);
  }
  const indexed = db.prepare(`SELECT id FROM notes_fts`).all();
  for (const row of indexed) {
    if (!seenIds.has(row.id)) removedIds.push(row.id);
  }
  if (removedIds.length) {
    const del = db.prepare(`DELETE FROM notes_fts WHERE id = ?`);
    const tx = db.transaction((ids) => {
      for (const id of ids) del.run(id);
    });
    tx([...new Set(removedIds)]);
  }
}

function indexFileChange(dataDir, filePath) {
  if (!filePath.endsWith('.md')) return;
  const base = path.basename(path.dirname(filePath));
  if (!base.startsWith('kb-')) return;
  const kb = base.slice(3);
  try {
    if (!fs.existsSync(filePath)) {
      // 文件删除：无法从内容拿 id，全量里靠 id 删不了；扫描后重建该条较难，触发局部：按路径无法，做轻量全量
      // 用「删掉所有同 kb 再插入」代价大；这里扫描找缺失更简单——对 M1 直接 rebuild 该库代价可接受
      // 实际：先尝试不处理删除 id；调用方 deleteNote 会 removeFromIndex
      return;
    }
    const note = readNoteFile(filePath);
    upsertInIndex(dataDir, { ...note, kb });
  } catch (e) {
    console.warn('[index] file change failed:', filePath, e.message);
  }
}

function findIndexedNote(dataDir, id) {
  const state = fileState.get(dataDir);
  if (state) {
    for (const [filePath, stamp] of state) {
      if (!stamp.endsWith(':' + id)) continue;
      try {
        const kb = path.basename(path.dirname(filePath)).slice(3);
        return { ...readNoteFile(filePath), kb };
      } catch {
        break;
      }
    }
  }
  return scanAllNotes(dataDir).find((n) => n.id === id) || null;
}

function snippetAround(text, query) {
  if (!text) return '';
  const q = String(query || '').trim();
  let idx = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (idx < 0 && q) {
    const token = q.split(/\s+/)[0];
    if (token) idx = text.toLowerCase().indexOf(token.toLowerCase());
  }
  if (idx < 0) return text.slice(0, 80);
  const start = Math.max(0, idx - 18);
  const slice = text.slice(start, start + 80);
  return (start > 0 ? '…' : '') + slice;
}

/**
 * FTS5 搜索。标题列权重高于正文（bm25 列权重）。
 * q 为空时返回 []。
 */
function search(dataDir, { q, kb, tag } = {}) {
  const query = String(q || '').trim();
  if (!query && !tag) return [];

  syncFromDisk(dataDir);
  const db = getDb(dataDir);
  const results = [];

  if (query) {
    // 转义 FTS5 特殊字符，用前缀匹配提升体验体验体验
    // 按空白分词；CJK 再拆成单字，与索引侧 ftsText 一致
    const rawTokens = query
      .split(/\s+/)
      .map((t) => t.replace(/["*]/g, ''))
      .filter(Boolean);
    const tokens = [];
    for (const t of rawTokens) {
      const chars = t.match(/[\u3400-\u9fff\uF900-\uFAFF]|[A-Za-z0-9_]+/g);
      if (chars) tokens.push(...chars);
      else if (t) tokens.push(t);
    }
    if (tokens.length === 0 && !tag) return [];

    let matchExpr = null;
    if (tokens.length) {
      matchExpr = tokens.map((t) => `"${t}"*`).join(' AND ');
    }

    // bm25: 列顺序 title, body, tags — 标题权重 10，正文 1，标签 5
    // FTS5 bm25 越小（更负）越相关，取负作 score
    let sql = `
      SELECT id, kb, bm25(notes_fts, 10.0, 1.0, 5.0) AS rank
      FROM notes_fts
    `;
    const where = [];
    const params = [];
    if (matchExpr) {
      where.push(`notes_fts MATCH ?`);
      params.push(matchExpr);
    }
    if (kb) {
      where.push(`kb = ?`);
      params.push(kb);
    }
    if (where.length) sql += ` WHERE ` + where.join(' AND ');
    sql += ` ORDER BY rank ASC LIMIT 100`;

    let rows = [];
    try {
      rows = matchExpr ? db.prepare(sql).all(...params) : [];
    } catch (e) {
      // MATCH 语法失败时退回简单查询
      console.warn('[search] match failed, fallback:', e.message);
      rows = [];
    }

    for (const r of rows) {
      const n = findIndexedNote(dataDir, r.id);
      let content = ((n && n.content) || '').replace(/\s+/g, ' ').trim();
      if (n && (n.type === 'table' || (n.filePath && n.filePath.endsWith('.table.md')))) {
        const extra = tableSearchTextFromNote(n);
        if (extra) content = extra;
      } else if (n && (n.type === 'board' || (n.filePath && n.filePath.endsWith('.board.md')))) {
        const extra = boardSearchTextFromNote(n);
        if (extra) content = extra;
      }
      results.push({
        id: r.id,
        kb: r.kb,
        title: (n && n.title) || '',
        snippet: snippetAround(content, query),
        score: -r.rank,
      });
    }
  }

  // 仅 tag 过滤，或 tag + 关键词组合：从文件系统补标签过滤
  if (tag) {
    const all = scanAllNotes(dataDir).filter((n) => {
      if (kb && n.kb !== kb) return false;
      return (n.tags || []).includes(tag);
    });
    if (!query) {
      return all.map((n) => ({
        id: n.id,
        kb: n.kb,
        title: n.title,
        snippet: (n.content || '').slice(0, 80),
        score: 1,
      }));
    }
    const allowed = new Set(all.map((n) => n.id));
    return results.filter((r) => allowed.has(r.id));
  }

  return results;
}

function shutdownIndex() {
  detachIndexDb();
  fileState.clear();
}

module.exports = {
  dbPath,
  ensureIndex,
  rebuildIndex,
  search,
  upsertInIndex,
  removeFromIndex,
  indexFileChange,
  syncFromDisk,
  shutdownIndex,
};
