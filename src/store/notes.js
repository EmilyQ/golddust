'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const matter = require('gray-matter');
const {
  sanitizeTitle,
  noteFilename,
  tableFilename,
  boardFilename,
  kbDirName,
  parseKbName,
  isKbDir,
  wouldCreateCycle,
  buildTree,
  normalizeAttachments,
} = require('./util');
const history = require('./history');
const { canonicalMarkdown } = require('../markdown/serialize');

function storeNoteContent(raw) {
  return canonicalMarkdown(raw != null ? String(raw) : '');
}

/** O(1): gray-matter stringify newline() adds one trailing LF when body has no EOF newline. */
function readNoteContentFromDisk(raw) {
  const s = raw != null ? String(raw) : '';
  return s.endsWith('\n') ? s.slice(0, -1) : s;
}

function nowIso() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
  );
}

function listKbDirs(dataDir) {
  if (!fs.existsSync(dataDir)) return [];
  return fs
    .readdirSync(dataDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && isKbDir(d.name))
    .map((d) => ({ name: parseKbName(d.name), dir: path.join(dataDir, d.name) }))
    .filter((k) => k.name);
}

function kbPath(dataDir, kbName) {
  return path.join(dataDir, kbDirName(kbName));
}

function assertKbExists(dataDir, kbName) {
  const dir = kbPath(dataDir, kbName);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
    const err = new Error(`knowledge base not found: ${kbName}`);
    err.status = 404;
    throw err;
  }
  return dir;
}

function listMdFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) => path.join(dir, f.name));
}

function normalizeTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.map(String).map((t) => t.trim()).filter(Boolean);
  if (typeof tags === 'string') {
    return tags
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
}

function readNoteFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = matter(raw);
  const data = parsed.data || {};
  const id = data.id || crypto.randomUUID();
  const title =
    data.title != null && String(data.title).trim()
      ? String(data.title)
      : path.basename(filePath, '.md');
  const isTableFile = filePath.endsWith('.table.md');
  const isBoardFile = filePath.endsWith('.board.md');
  const type = data.type
    ? String(data.type)
    : isTableFile
      ? 'table'
      : isBoardFile
        ? 'board'
        : 'note';
  return {
    id: String(id),
    title,
    parent: data.parent ? String(data.parent) : null,
    tags: normalizeTags(data.tags),
    type,
    created: data.created ? String(data.created) : nowIso(),
    updated: data.updated ? String(data.updated) : nowIso(),
    content: readNoteContentFromDisk(parsed.content || ''),
    attachments: normalizeAttachments(data.attachments),
    pinned: !!data.pinned,
    filePath,
  };
}

function serializeNote(note) {
  const fm = {
    id: note.id,
    title: note.title,
    parent: note.parent || '',
    tags: note.tags || [],
    created: note.created,
    updated: note.updated,
  };
  if (note.type === 'table' || (note.filePath && note.filePath.endsWith('.table.md'))) {
    fm.type = 'table';
  } else if (note.type === 'board' || (note.filePath && note.filePath.endsWith('.board.md'))) {
    fm.type = 'board';
  }
  const att = normalizeAttachments(note.attachments);
  if (att.length) fm.attachments = att;
  if (note.pinned) fm.pinned = true;
  return matter.stringify(note.content || '', fm);
}

function writeNoteFile(filePath, note) {
  const payload = serializeNote(note);
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, payload, 'utf8');
    fs.renameSync(tmp, filePath);
  } catch (e) {
    try {
      if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
    } catch {
      /* ignore */
    }
    throw e;
  }
}

function listNoteFiles(dataDir) {
  const out = [];
  for (const kb of listKbDirs(dataDir)) {
    for (const filePath of listMdFiles(kb.dir)) out.push({ kb: kb.name, filePath });
  }
  return out;
}

function scanAllNotes(dataDir) {
  const result = [];
  for (const kb of listKbDirs(dataDir)) {
    for (const filePath of listMdFiles(kb.dir)) {
      try {
        const note = readNoteFile(filePath);
        result.push({ ...note, kb: kb.name });
      } catch (e) {
        console.warn(`[store] skip unreadable note: ${filePath}`, e.message);
      }
    }
  }
  return result;
}

function findNoteById(dataDir, id) {
  for (const n of scanAllNotes(dataDir)) {
    if (n.id === id) return n;
  }
  return null;
}

function parentMapForKb(dataDir, kbName) {
  const map = new Map();
  const dir = kbPath(dataDir, kbName);
  if (!fs.existsSync(dir)) return map;
  for (const filePath of listMdFiles(dir)) {
    try {
      const note = readNoteFile(filePath);
      map.set(note.id, note.parent || null);
    } catch {
      /* skip */
    }
  }
  return map;
}

function listKbs(dataDir) {
  return listKbDirs(dataDir).map((kb) => {
    const count = listMdFiles(kb.dir).length;
    return { name: kb.name, noteCount: count };
  });
}

function createKb(dataDir, name) {
  const trimmed = String(name || '').trim();
  if (!trimmed) {
    const err = new Error('name is required');
    err.status = 400;
    throw err;
  }
  if (/[/\\:*?"<>|]/.test(trimmed)) {
    const err = new Error('invalid knowledge base name');
    err.status = 400;
    throw err;
  }
  const dir = kbPath(dataDir, trimmed);
  if (fs.existsSync(dir)) {
    const err = new Error(`knowledge base already exists: ${trimmed}`);
    err.status = 409;
    throw err;
  }
  fs.mkdirSync(dir, { recursive: true });
  return { name: trimmed, noteCount: 0 };
}

function renameKb(dataDir, oldName, newName) {
  assertKbExists(dataDir, oldName);
  const trimmed = String(newName || '').trim();
  if (!trimmed) {
    const err = new Error('name is required');
    err.status = 400;
    throw err;
  }
  if (/[/\\:*?"<>|]/.test(trimmed)) {
    const err = new Error('invalid knowledge base name');
    err.status = 400;
    throw err;
  }
  if (trimmed === oldName) return { name: trimmed, noteCount: listMdFiles(kbPath(dataDir, trimmed)).length };
  const dest = kbPath(dataDir, trimmed);
  if (fs.existsSync(dest)) {
    const err = new Error(`knowledge base already exists: ${trimmed}`);
    err.status = 409;
    throw err;
  }
  fs.renameSync(kbPath(dataDir, oldName), dest);
  return { name: trimmed, noteCount: listMdFiles(dest).length };
}

function deleteKb(dataDir, name) {
  const dir = assertKbExists(dataDir, name);
  fs.rmSync(dir, { recursive: true, force: true });
  return { ok: true };
}

function hasPinnedAncestor(noteId, byId) {
  let cur = byId.get(noteId)?.parent;
  while (cur) {
    const p = byId.get(cur);
    if (!p) break;
    if (p.pinned) return true;
    cur = p.parent;
  }
  return false;
}

function getNotesTree(dataDir, kbName) {
  const dir = assertKbExists(dataDir, kbName);
  const notes = [];
  for (const fp of listMdFiles(dir)) {
    try {
      const n = readNoteFile(fp);
      notes.push({
        id: n.id,
        title: n.title,
        parent: n.parent,
        tags: n.tags,
        type: n.type || 'note',
        updated: n.updated,
        pinned: !!n.pinned,
      });
    } catch (e) {
      console.warn(`[store] skip unreadable note: ${fp}`, e.message);
    }
  }
  const byId = new Map(notes.map((n) => [n.id, n]));
  const pinnedBranch = notes.filter((n) => n.pinned || hasPinnedAncestor(n.id, byId));
  const pinnedIds = new Set(pinnedBranch.map((n) => n.id));
  const mainNotes = notes.filter((n) => !pinnedIds.has(n.id));
  const main = buildTree(mainNotes);
  if (!pinnedBranch.length) return main;
  const pinnedTree = buildTree(pinnedBranch);
  const group = {
    id: '__pinned__',
    title: '置顶',
    parent: null,
    tags: [],
    type: 'group',
    updated: '',
    pinned: false,
    children: pinnedTree,
  };
  return [group, ...main];
}

function createNote(
  dataDir,
  kbName,
  { title, parent, tags, content, attachments, id: givenId, created, updated } = {}
) {
  const dir = assertKbExists(dataDir, kbName);
  const id = givenId ? String(givenId) : crypto.randomUUID();
  const noteTitle = title != null && String(title).trim() ? String(title).trim() : '无笔记';
  if (parent) {
    const pmap = parentMapForKb(dataDir, kbName);
    if (!pmap.has(parent)) {
      const err = new Error(`parent note not found: ${parent}`);
      err.status = 400;
      throw err;
    }
  }
  const existing = new Set(
    listMdFiles(dir).map((fp) => path.basename(fp).toLowerCase())
  );
  const filename = noteFilename(noteTitle, id, existing);
  const filePath = path.join(dir, filename);
  const ts = nowIso();
  const note = {
    id,
    title: noteTitle,
    parent: parent || null,
    tags: normalizeTags(tags),
    type: 'note',
    created: created || ts,
    updated: updated || ts,
    content: storeNoteContent(content),
    attachments: normalizeAttachments(attachments),
    filePath,
    kb: kbName,
  };
  writeNoteFile(filePath, note);
  return {
    id: note.id,
    kb: kbName,
    title: note.title,
    parent: note.parent,
    tags: note.tags,
    type: note.type,
    created: note.created,
    updated: note.updated,
    content: note.content,
    attachments: note.attachments,
  };
}

function getNote(dataDir, id) {
  const note = findNoteById(dataDir, id);
  if (!note) {
    const err = new Error(`note not found: ${id}`);
    err.status = 404;
    throw err;
  }
  return {
    id: note.id,
    kb: note.kb,
    title: note.title,
    parent: note.parent,
    tags: note.tags,
    type: note.type || 'note',
    created: note.created,
    updated: note.updated,
    content: note.content,
    attachments: note.attachments || [],
    pinned: !!note.pinned,
  };
}

function updateNote(dataDir, id, patch = {}) {
  const existing = findNoteById(dataDir, id);
  if (!existing) {
    const err = new Error(`note not found: ${id}`);
    err.status = 404;
    throw err;
  }

  const next = {
    id: existing.id,
    title: existing.title,
    parent: existing.parent,
    tags: existing.tags,
    type: existing.type || 'note',
    created: existing.created,
    updated: existing.updated,
    content: existing.content,
    filePath: existing.filePath,
    kb: existing.kb,
    attachments: normalizeAttachments(existing.attachments),
    pinned: !!existing.pinned,
  };

  if (patch.title !== undefined) {
    const t = String(patch.title).trim();
    if (!t) {
      const err = new Error('title cannot be empty');
      err.status = 400;
      throw err;
    }
    next.title = t;
  }
  if (patch.content !== undefined) next.content = storeNoteContent(patch.content);
  if (patch.tags !== undefined) next.tags = normalizeTags(patch.tags);
  if (patch.attachments !== undefined) next.attachments = normalizeAttachments(patch.attachments);
  if (patch.pinned !== undefined) next.pinned = !!patch.pinned;

  if (patch.parent !== undefined) {
    const newParent = patch.parent ? String(patch.parent) : null;
    if (newParent) {
      const pmap = parentMapForKb(dataDir, existing.kb);
      if (!pmap.has(newParent)) {
        const err = new Error(`parent note not found: ${newParent}`);
        err.status = 400;
        throw err;
      }
      if (wouldCreateCycle(id, newParent, pmap)) {
        const err = new Error('circular parent reference');
        err.status = 400;
        throw err;
      }
    }
    next.parent = newParent;
  }

  next.updated = nowIso();

  const dir = path.dirname(existing.filePath);
  const others = new Set(
    listMdFiles(dir)
      .filter((fp) => fp !== existing.filePath)
      .map((fp) => path.basename(fp).toLowerCase())
  );
  const newFilename = noteFilename(next.title, next.id, others, next.type);
  const newPath = path.join(dir, newFilename);

  const snap =
    patch.content !== undefined ||
    patch.title !== undefined ||
    patch.tags !== undefined ||
    patch.attachments !== undefined;
  if (snap && fs.existsSync(existing.filePath)) {
    history.saveSnapshot(dataDir, id, existing.filePath);
  }
  writeNoteFile(newPath, next);
  if (newPath !== existing.filePath && fs.existsSync(existing.filePath)) {
    fs.unlinkSync(existing.filePath);
  }

  return {
    id: next.id,
    kb: next.kb,
    title: next.title,
    parent: next.parent,
    tags: next.tags,
    type: next.type || 'note',
    created: next.created,
    updated: next.updated,
    content: next.content,
    attachments: next.attachments || [],
    pinned: !!next.pinned,
  };
}

function deleteNote(dataDir, id, options = {}) {
  const trash = require('./trash');
  if (options.purge) return trash.purgeNoteHard(dataDir, id);
  return trash.moveNoteToTrash(dataDir, id);
}

function listTags(dataDir, kbFilter) {
  const counts = new Map();
  for (const n of scanAllNotes(dataDir)) {
    if (kbFilter && n.kb !== kbFilter) continue;
    for (const tag of n.tags || []) {
      counts.set(tag, (counts.get(tag) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh'));
}

module.exports = {
  listKbs,
  createKb,
  renameKb,
  deleteKb,
  getNotesTree,
  createNote,
  getNote,
  updateNote,
  deleteNote,
  listTags,
  listNoteFiles,
  scanAllNotes,
  findNoteById,
  readNoteFile,
  writeNoteFile,
  kbPath,
  assertKbExists,
  sanitizeTitle,
  tableFilename,
  boardFilename,
  parentMapForKb,
  normalizeTags,
  nowIso,
  listMdFiles,
  storeNoteContent,
};
