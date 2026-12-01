'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { boardFilename } = require('./util');
const {
  assertKbExists,
  parentMapForKb,
  writeNoteFile,
  findNoteById,
  listMdFiles,
  nowIso,
  normalizeTags,
} = require('./notes');
const history = require('./history');

const DEFAULT_WIDTH = 1600;
const DEFAULT_HEIGHT = 1200;

function extractJsonBlock(content) {
  const text = String(content || '');
  const re = /```json\s*([\s\S]*?)```/i;
  const m = re.exec(text);
  if (!m) return null;
  try {
    return JSON.parse(m[1].trim());
  } catch {
    return null;
  }
}

function serializeBoardBlock(payload) {
  const body = payload && typeof payload === 'object' ? payload : defaultBoardPayload();
  return '```json\n' + JSON.stringify(body, null, 2) + '\n```\n';
}

function defaultBoardPayload() {
  return { width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, shapes: [] };
}

const SHAPE_TYPES = new Set(['pen', 'rect', 'ellipse', 'line', 'arrow', 'text']);

function normalizeShape(shape) {
  const type = SHAPE_TYPES.has(shape && shape.type) ? shape.type : 'rect';
  const out = {
    id: String((shape && shape.id) || crypto.randomUUID()),
    type,
    x: Number(shape && shape.x) || 0,
    y: Number(shape && shape.y) || 0,
    w: Number(shape && shape.w) || 0,
    h: Number(shape && shape.h) || 0,
    color: String((shape && shape.color) || '#1f2329'),
    stroke: Number(shape && shape.stroke) || 2,
  };
  if (type === 'pen') {
    const pts = Array.isArray(shape && shape.points) ? shape.points : [];
    out.points = pts.map((p) => ({
      x: Number(p && p.x) || 0,
      y: Number(p && p.y) || 0,
    }));
  }
  if (type === 'text') {
    out.text = String((shape && shape.text) || '');
    out.fontSize = Number(shape && shape.fontSize) || 16;
    if (!out.w) out.w = 120;
    if (!out.h) out.h = out.fontSize + 8;
  }
  return out;
}

function parseBoardData(note) {
  const raw = extractJsonBlock(note && note.content);
  if (!raw || typeof raw !== 'object') return defaultBoardPayload();
  const width = Number(raw.width) > 0 ? Number(raw.width) : DEFAULT_WIDTH;
  const height = Number(raw.height) > 0 ? Number(raw.height) : DEFAULT_HEIGHT;
  const shapes = Array.isArray(raw.shapes) ? raw.shapes.map(normalizeShape) : [];
  return { width, height, shapes };
}

function boardSearchText(shapes) {
  const parts = [];
  for (const s of shapes || []) {
    if (s && s.type === 'text' && s.text) parts.push(String(s.text));
  }
  return parts.join(' ');
}

function boardSearchTextFromNote(note) {
  if ((note.type || '') !== 'board' && !(note.filePath && note.filePath.endsWith('.board.md'))) {
    return '';
  }
  const { shapes } = parseBoardData(note);
  return boardSearchText(shapes);
}

/** 画笔点采样：相邻点距离小于 minDist 则跳过 */
function samplePenPoint(points, x, y, minDist) {
  const list = Array.isArray(points) ? points.slice() : [];
  const md = minDist > 0 ? minDist : 2;
  if (!list.length) {
    list.push({ x, y });
    return list;
  }
  const last = list[list.length - 1];
  const dx = x - last.x;
  const dy = y - last.y;
  if (dx * dx + dy * dy >= md * md) list.push({ x, y });
  return list;
}

class UndoRedoStack {
  constructor(limit) {
    this.limit = limit > 0 ? limit : 80;
    this.undo = [];
    this.redo = [];
  }
  push(snapshot) {
    this.undo.push(cloneSnapshot(snapshot));
    if (this.undo.length > this.limit) this.undo.shift();
    this.redo = [];
  }
  canUndo() {
    return this.undo.length > 1;
  }
  canRedo() {
    return this.redo.length > 0;
  }
  applyUndo(current) {
    if (!this.canUndo()) return current;
    this.redo.push(cloneSnapshot(current));
    this.undo.pop();
    return cloneSnapshot(this.undo[this.undo.length - 1]);
  }
  applyRedo(current) {
    if (!this.canRedo()) return current;
    const next = this.redo.pop();
    this.undo.push(cloneSnapshot(next));
    return cloneSnapshot(next);
  }
  seed(snapshot) {
    this.undo = [cloneSnapshot(snapshot)];
    this.redo = [];
  }
}

function cloneSnapshot(shapes) {
  return JSON.parse(JSON.stringify(shapes || []));
}

function metaFromNote(note) {
  return {
    id: note.id,
    kb: note.kb,
    title: note.title,
    parent: note.parent,
    tags: note.tags || [],
    type: 'board',
    created: note.created,
    updated: note.updated,
  };
}

function writeBoardFile(dataDir, filePath, note, payload) {
  if (dataDir && filePath && fs.existsSync(filePath)) {
    history.saveSnapshot(dataDir, note.id, filePath);
  }
  const content = serializeBoardBlock(payload);
  const next = {
    ...note,
    type: 'board',
    content,
    updated: nowIso(),
  };
  writeNoteFile(filePath, next);
  return next;
}

function assertBoardNote(dataDir, id) {
  const note = findNoteById(dataDir, id);
  if (!note) {
    const err = new Error(`board not found: ${id}`);
    err.status = 404;
    throw err;
  }
  const ntype =
    note.type || (note.filePath && note.filePath.endsWith('.board.md') ? 'board' : 'note');
  if (ntype !== 'board') {
    const err = new Error('not a board note');
    err.status = 400;
    throw err;
  }
  return note;
}

function createBoard(dataDir, kbName, { title, parent, tags, width, height, shapes } = {}) {
  const dir = assertKbExists(dataDir, kbName);
  const id = crypto.randomUUID();
  const noteTitle = title != null && String(title).trim() ? String(title).trim() : '未命名画板';
  if (parent) {
    const pmap = parentMapForKb(dataDir, kbName);
    if (!pmap.has(parent)) {
      const err = new Error(`parent note not found: ${parent}`);
      err.status = 400;
      throw err;
    }
  }
  const existing = new Set(listMdFiles(dir).map((fp) => path.basename(fp).toLowerCase()));
  const filename = boardFilename(noteTitle, id, existing);
  const filePath = path.join(dir, filename);
  const ts = nowIso();
  let payload = defaultBoardPayload();
  if (width) payload.width = Number(width) || DEFAULT_WIDTH;
  if (height) payload.height = Number(height) || DEFAULT_HEIGHT;
  if (shapes) payload.shapes = shapes.map(normalizeShape);
  const note = {
    id,
    title: noteTitle,
    parent: parent || null,
    tags: normalizeTags(tags),
    type: 'board',
    created: ts,
    updated: ts,
    content: serializeBoardBlock(payload),
    filePath,
    kb: kbName,
  };
  writeNoteFile(filePath, note);
  return {
    meta: metaFromNote(note),
    ...payload,
  };
}

function getBoard(dataDir, id) {
  const note = assertBoardNote(dataDir, id);
  const data = parseBoardData(note);
  return { meta: metaFromNote(note), ...data };
}

function replaceBoard(dataDir, id, { width, height, shapes } = {}) {
  const note = assertBoardNote(dataDir, id);
  const current = parseBoardData(note);
  const payload = {
    width: width !== undefined ? Number(width) || current.width : current.width,
    height: height !== undefined ? Number(height) || current.height : current.height,
    shapes: shapes !== undefined ? (shapes || []).map(normalizeShape) : current.shapes,
  };
  const saved = writeBoardFile(dataDir, note.filePath, note, payload);
  return { meta: metaFromNote({ ...note, ...saved }), ...payload };
}

module.exports = {
  DEFAULT_WIDTH,
  DEFAULT_HEIGHT,
  extractJsonBlock,
  serializeBoardBlock,
  defaultBoardPayload,
  parseBoardData,
  normalizeShape,
  boardSearchText,
  boardSearchTextFromNote,
  samplePenPoint,
  UndoRedoStack,
  cloneSnapshot,
  createBoard,
  getBoard,
  replaceBoard,
};