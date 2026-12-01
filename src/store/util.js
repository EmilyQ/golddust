'use strict';

const os = require('os');
const path = require('path');

/** 把 ~/... 展开成绝对路径 */
function expandHome(input) {
  let p = String(input || '').trim();
  if (p === '~') p = os.homedir();
  else if (p.startsWith('~/')) p = path.join(os.homedir(), p.slice(2));
  if (!p) return '';
  return path.resolve(p);
}

/** 标题安全化：保留中文，替换 /\:*?"<>| */
function sanitizeTitle(title) {
  const s = String(title ?? '')
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return s || 'untitled';
}

function noteFilename(title, id, existingNames, type) {
  const base = sanitizeTitle(title);
  let ext = '.md';
  if (type === 'table') ext = '.table.md';
  else if (type === 'board') ext = '.board.md';
  const name = `${base}${ext}`;
  if (!existingNames.has(name.toLowerCase())) return name;
  const short = String(id).slice(0, 4);
  return `${base}-${short}${ext}`;
}

function tableFilename(title, id, existingNames) {
  return noteFilename(title, id, existingNames, 'table');
}

function boardFilename(title, id, existingNames) {
  return noteFilename(title, id, existingNames, 'board');
}

function kbDirName(name) {
  return `kb-${name}`;
}

function parseKbName(dirName) {
  if (!dirName.startsWith('kb-')) return null;
  return dirName.slice(3);
}

function isKbDir(name) {
  return name.startsWith('kb-') && name.length > 3;
}

function resolveUnder(root, ...parts) {
  const resolved = path.resolve(root, ...parts);
  if (!resolved.startsWith(path.resolve(root))) {
    throw new Error('path escapes data directory');
  }
  return resolved;
}

/**
 * 检测把 noteId 的 parent 设为 newParentId 是否会形成环。
 * parentMap: id -> parentId (null/undefined = 根)
 */
function wouldCreateCycle(noteId, newParentId, parentMap) {
  if (!newParentId) return false;
  if (newParentId === noteId) return true;
  let cur = newParentId;
  const seen = new Set();
  while (cur) {
    if (cur === noteId) return true;
    if (seen.has(cur)) return true;
    seen.add(cur);
    cur = parentMap.get(cur) || null;
  }
  return false;
}

function normalizeAttachments(raw) {
  if (!raw || !Array.isArray(raw)) return [];
  return raw
    .map((a) => {
      if (!a || typeof a !== 'object') return null;
      const id = a.id != null ? String(a.id) : '';
      const name = a.name != null ? String(a.name) : '';
      const rel = a.path != null ? String(a.path) : '';
      if (!id || !name || !rel) return null;
      return { id, name, path: rel.replace(/\\/g, '/') };
    })
    .filter(Boolean);
}

function buildTree(notes) {
  const byId = new Map();
  for (const n of notes) {
    byId.set(n.id, {
      id: n.id,
      title: n.title,
      parent: n.parent || null,
      tags: n.tags || [],
      type: n.type || 'note',
      updated: n.updated,
      pinned: !!n.pinned,
      children: [],
    });
  }
  const roots = [];
  for (const node of byId.values()) {
    if (node.parent && byId.has(node.parent)) {
      byId.get(node.parent).children.push(node);
    } else {
      if (node.parent && !byId.has(node.parent)) {
        node.parent = null;
      }
      roots.push(node);
    }
  }
  const sortRec = (list) => {
    list.sort((a, b) => a.title.localeCompare(b.title, 'zh'));
    for (const c of list) sortRec(c.children);
  };
  sortRec(roots);
  return roots;
}

module.exports = {
  expandHome,
  sanitizeTitle,
  noteFilename,
  tableFilename,
  boardFilename,
  kbDirName,
  parseKbName,
  isKbDir,
  resolveUnder,
  wouldCreateCycle,
  buildTree,
  normalizeAttachments,
};
