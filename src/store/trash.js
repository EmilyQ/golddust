'use strict';

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const notes = require('./notes');
const { resolveUnder, noteFilename } = require('./util');

function trashDir(dataDir) {
  return resolveUnder(dataDir, '_trash');
}

function relToData(dataDir, abs) {
  return path.relative(dataDir, abs).split(path.sep).join('/');
}

function trashDestName(originalBase, id, existing) {
  let name = originalBase;
  if (existing.has(name.toLowerCase())) {
    const ext = path.extname(name);
    const stem = path.basename(name, ext);
    name = `${stem}-${String(id).slice(0, 8)}${ext}`;
  }
  return name;
}

function listTrashFiles(dataDir) {
  const dir = trashDir(dataDir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((f) => f.isFile() && f.name.endsWith('.md'))
    .map((f) => path.join(dir, f.name));
}

function readTrashEntry(filePath, dataDir) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const parsed = matter(raw);
  const data = parsed.data || {};
  const note = notes.readNoteFile(filePath);
  const trashedAt = data.trashedAt ? String(data.trashedAt) : '';
  const trashKb = data.trashKb ? String(data.trashKb) : '';
  const trashPath = data.trashPath ? String(data.trashPath) : '';
  return {
    id: note.id,
    title: note.title,
    type: note.type || 'note',
    trashedAt: trashedAt || (data.updated ? String(data.updated) : ''),
    kb: trashKb,
    originalPath: trashPath,
    filePath,
  };
}

function findTrashedById(dataDir, id) {
  for (const fp of listTrashFiles(dataDir)) {
    try {
      const e = readTrashEntry(fp, dataDir);
      if (e.id === id) return e;
    } catch {
      /* skip */
    }
  }
  return null;
}

function listTrash(dataDir) {
  const items = [];
  for (const fp of listTrashFiles(dataDir)) {
    try {
      items.push(readTrashEntry(fp, dataDir));
    } catch (e) {
      console.warn('[trash] skip:', fp, e.message);
    }
  }
  return items.sort(
    (a, b) => (b.trashedAt || '').localeCompare(a.trashedAt || '') || a.title.localeCompare(b.title, 'zh')
  );
}

function moveNoteToTrash(dataDir, id) {
  const existing = notes.findNoteById(dataDir, id);
  if (!existing) {
    const err = new Error(`note not found: ${id}`);
    err.status = 404;
    throw err;
  }

  const dir = notes.kbPath(dataDir, existing.kb);
  let movedChildren = 0;
  for (const fp of notes.listMdFiles(dir)) {
    try {
      const n = notes.readNoteFile(fp);
      if (n.parent === id) {
        n.parent = existing.parent || null;
        n.updated = notes.nowIso();
        notes.writeNoteFile(fp, n);
        movedChildren += 1;
      }
    } catch {
      /* skip */
    }
  }

  const tdir = trashDir(dataDir);
  fs.mkdirSync(tdir, { recursive: true });
  const existingNames = new Set(
    fs.existsSync(tdir)
      ? fs.readdirSync(tdir).map((n) => n.toLowerCase())
      : []
  );
  const base = path.basename(existing.filePath);
  const destName = trashDestName(base, existing.id, existingNames);
  const destPath = path.join(tdir, destName);

  const raw = fs.readFileSync(existing.filePath, 'utf8');
  const parsed = matter(raw);
  const fm = parsed.data || {};
  const ts = notes.nowIso();
  fm.trashedAt = ts;
  fm.trashKb = existing.kb;
  fm.trashPath = relToData(dataDir, existing.filePath);
  fm.updated = ts;
  const trashed = matter.stringify(parsed.content || '', fm);
  fs.writeFileSync(destPath, trashed, 'utf8');
  fs.unlinkSync(existing.filePath);

  return {
    ok: true,
    trashed: true,
    movedChildren,
    trashedAt: ts,
    id: existing.id,
  };
}

function purgeTrashed(dataDir, id) {
  const entry = findTrashedById(dataDir, id);
  if (!entry) {
    const err = new Error(`trash item not found: ${id}`);
    err.status = 404;
    throw err;
  }
  fs.unlinkSync(entry.filePath);
  return { ok: true, purged: true, id };
}

function purgeNoteHard(dataDir, id) {
  const existing = notes.findNoteById(dataDir, id);
  if (!existing) {
    const trashed = findTrashedById(dataDir, id);
    if (trashed) return purgeTrashed(dataDir, id);
    const err = new Error(`note not found: ${id}`);
    err.status = 404;
    throw err;
  }
  const dir = notes.kbPath(dataDir, existing.kb);
  let movedChildren = 0;
  for (const fp of notes.listMdFiles(dir)) {
    try {
      const n = notes.readNoteFile(fp);
      if (n.parent === id) {
        n.parent = existing.parent || null;
        n.updated = notes.nowIso();
        notes.writeNoteFile(fp, n);
        movedChildren += 1;
      }
    } catch {
      /* skip */
    }
  }
  fs.unlinkSync(existing.filePath);
  return { ok: true, purged: true, movedChildren };
}

function restoreFromTrash(dataDir, id) {
  const entry = findTrashedById(dataDir, id);
  if (!entry) {
    const err = new Error(`trash item not found: ${id}`);
    err.status = 404;
    throw err;
  }
  const kb = entry.kb;
  if (!kb) {
    const err = new Error('missing original knowledge base');
    err.status = 400;
    throw err;
  }
  const kbFolder = notes.kbPath(dataDir, kb);
  if (!fs.existsSync(kbFolder)) {
    fs.mkdirSync(kbFolder, { recursive: true });
  }

  let targetRel = entry.originalPath;
  let targetAbs;
  if (targetRel) {
    targetAbs = resolveUnder(dataDir, ...targetRel.split('/'));
  } else {
    const raw = fs.readFileSync(entry.filePath, 'utf8');
    const parsed = matter(raw);
    const title = parsed.data.title != null ? String(parsed.data.title) : '无标题';
    const noteId = parsed.data.id ? String(parsed.data.id) : id;
    const existing = new Set(notes.listMdFiles(kbFolder).map((fp) => path.basename(fp).toLowerCase()));
    const type = parsed.data.type
      ? String(parsed.data.type)
      : entry.filePath.endsWith('.table.md')
        ? 'table'
        : entry.filePath.endsWith('.board.md')
          ? 'board'
          : 'note';
    const fname = noteFilename(title, noteId, existing, type);
    targetAbs = path.join(kbFolder, fname);
  }

  if (fs.existsSync(targetAbs)) {
    const stem = path.basename(targetAbs, '.md');
    const ext = targetAbs.endsWith('.table.md')
      ? '.table.md'
      : targetAbs.endsWith('.board.md')
        ? '.board.md'
        : '.md';
    const alt = path.join(kbFolder, `${stem}-restored${ext}`);
    targetAbs = alt;
  }

  const raw = fs.readFileSync(entry.filePath, 'utf8');
  const parsed = matter(raw);
  const fm = { ...(parsed.data || {}) };
  delete fm.trashedAt;
  delete fm.trashKb;
  delete fm.trashPath;
  fm.updated = notes.nowIso();
  const restored = matter.stringify(parsed.content || '', fm);
  fs.mkdirSync(path.dirname(targetAbs), { recursive: true });
  fs.writeFileSync(targetAbs, restored, 'utf8');
  fs.unlinkSync(entry.filePath);

  const note = notes.readNoteFile(targetAbs);
  return {
    ok: true,
    restored: true,
    id: note.id,
    kb,
    title: note.title,
    parent: note.parent,
    type: note.type || 'note',
  };
}

module.exports = {
  listTrash,
  moveNoteToTrash,
  restoreFromTrash,
  purgeTrashed,
  purgeNoteHard,
  findTrashedById,
  trashDir,
};