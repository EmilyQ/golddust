'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  tableFilename,
  assertKbExists,
  parentMapForKb,
  writeNoteFile,
  findNoteById,
  listMdFiles,
  nowIso,
  normalizeTags,
} = require('./notes');
const history = require('./history');

const FIELD_TYPES = new Set(['text', 'number', 'select', 'multiSelect', 'date', 'checkbox']);
const FIELD_ALIGNS = new Set(['left', 'center', 'right']);
const VIEW_TYPES = new Set(['grid', 'kanban', 'calendar']);

function defaultGridView() {
  return {
    id: crypto.randomUUID(),
    name: '表格',
    type: 'grid',
    config: {},
  };
}

function normalizeViewConfig(config) {
  const c = config && typeof config === 'object' ? { ...config } : {};
  if (c.sort && typeof c.sort === 'object' && c.sort.fieldId) {
    c.sort = { fieldId: String(c.sort.fieldId), dir: c.sort.dir === 'desc' ? 'desc' : 'asc' };
  } else {
    delete c.sort;
  }
  if (c.filter && typeof c.filter === 'object' && c.filter.fieldId) {
    c.filter = {
      fieldId: String(c.filter.fieldId),
      op: c.filter.op === 'eq' ? 'eq' : 'contains',
      value: c.filter.value != null ? String(c.filter.value) : '',
    };
  } else {
    delete c.filter;
  }
  if (c.groupByFieldId) c.groupByFieldId = String(c.groupByFieldId);
  else delete c.groupByFieldId;
  if (c.dateFieldId) c.dateFieldId = String(c.dateFieldId);
  else delete c.dateFieldId;
  if (c.columnWidths && typeof c.columnWidths === 'object' && !Array.isArray(c.columnWidths)) {
    const widths = {};
    for (const [k, v] of Object.entries(c.columnWidths)) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 60) widths[String(k)] = Math.round(n);
    }
    c.columnWidths = Object.keys(widths).length ? widths : undefined;
    if (!c.columnWidths) delete c.columnWidths;
  } else {
    delete c.columnWidths;
  }
  if (c.calendarMonth && /^\d{4}-\d{2}$/.test(String(c.calendarMonth))) {
    c.calendarMonth = String(c.calendarMonth);
  } else {
    delete c.calendarMonth;
  }
  return c;
}

function normalizeView(view) {
  const type = VIEW_TYPES.has(view.type) ? view.type : 'grid';
  return {
    id: String(view.id || crypto.randomUUID()),
    name: String(view.name != null ? view.name : type === 'grid' ? '表格' : type === 'kanban' ? '看板' : '日历').trim() || '视图',
    type,
    config: normalizeViewConfig(view.config),
  };
}

function normalizeViews(views) {
  const list = Array.isArray(views) ? views.map(normalizeView) : [];
  if (!list.length) return [defaultGridView()];
  const hasGrid = list.some((v) => v.type === 'grid');
  if (!hasGrid) list.unshift(defaultGridView());
  return list;
}

function resolveActiveViewId(views, activeViewId) {
  const ids = new Set(views.map((v) => v.id));
  if (activeViewId && ids.has(activeViewId)) return activeViewId;
  return views[0].id;
}

const OPTION_COLORS = ['#25b864', '#3370ff', '#ff8800', '#f54a45', '#7f3bf5', '#14c0ff'];

function defaultOption(name, color) {
  return {
    id: crypto.randomUUID(),
    name: name || '选项',
    color: color || OPTION_COLORS[0],
  };
}

function defaultTablePayload() {
  const f1 = { id: crypto.randomUUID(), name: '名称', type: 'text' };
  const f2 = { id: crypto.randomUUID(), name: '状态', type: 'select', options: [defaultOption('待办', '#3370ff'), defaultOption('完成', '#25b864')] };
  const views = [defaultGridView()];
  return {
    fields: [f1, f2],
    rows: [],
    views,
    activeViewId: views[0].id,
  };
}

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

function normalizeTablePayload(raw) {
  const fields = Array.isArray(raw.fields) ? raw.fields.map(normalizeField) : [];
  const fids = fields.map((f) => f.id);
  const rows = Array.isArray(raw.rows) ? raw.rows.map((r) => normalizeRow(r, fids)) : [];
  const views = normalizeViews(raw.views);
  const activeViewId = resolveActiveViewId(views, raw.activeViewId);
  return { fields, rows, views, activeViewId };
}

function serializeTablePayload(payload) {
  const p = normalizeTablePayload(payload || {});
  const out = {
    fields: p.fields,
    rows: p.rows,
    views: p.views,
    activeViewId: p.activeViewId,
  };
  return '```json\n' + JSON.stringify(out, null, 2) + '\n```\n';
}

function serializeJsonBlock(fields, rows, extras) {
  const base = extras && typeof extras === 'object' ? extras : {};
  return serializeTablePayload({ fields, rows, ...base });
}

function parseTableData(note) {
  const raw = extractJsonBlock(note.content);
  if (!raw || typeof raw !== 'object') {
    return normalizeTablePayload({ fields: [], rows: [] });
  }
  return normalizeTablePayload(raw);
}

function defaultFieldAlign(type, align) {
  if (align && FIELD_ALIGNS.has(align)) return align;
  return type === 'number' ? 'right' : 'left';
}

function normalizeField(field) {
  const type = FIELD_TYPES.has(field.type) ? field.type : 'text';
  const out = {
    id: String(field.id || crypto.randomUUID()),
    name: String(field.name != null ? field.name : '列').trim() || '列',
    type,
    align: defaultFieldAlign(type, field.align),
  };
  if (type === 'select' || type === 'multiSelect') {
    const opts = Array.isArray(field.options) ? field.options : [];
    out.options = opts.map((o, i) => ({
      id: String(o.id || crypto.randomUUID()),
      name: String(o.name != null ? o.name : '选项').trim() || '选项',
      color: String(o.color || OPTION_COLORS[i % OPTION_COLORS.length]),
    }));
    if (!out.options.length) out.options = [defaultOption('选项', OPTION_COLORS[0])];
  }
  return out;
}

function normalizeHexColor(raw) {
  if (raw == null || raw === '') return null;
  let s = String(raw).trim();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    s =
      '#' +
      s[1] +
      s[1] +
      s[2] +
      s[2] +
      s[3] +
      s[3];
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(s)) return null;
  return s.toLowerCase();
}

function normalizeCellBgMap(raw, fieldIds) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out = {};
  const fidSet = new Set(fieldIds);
  for (const [k, v] of Object.entries(raw)) {
    if (!fidSet.has(k)) continue;
    const c = normalizeHexColor(v);
    if (c) out[k] = c;
  }
  return Object.keys(out).length ? out : undefined;
}

function normalizeRow(row, fieldIds) {
  const cells = row.cells && typeof row.cells === 'object' ? row.cells : {};
  const out = { id: String(row.id || crypto.randomUUID()), cells: {} };
  for (const fid of fieldIds) {
    if (cells[fid] === undefined) continue;
    out.cells[fid] = cells[fid];
  }
  if (row.height != null && Number.isFinite(Number(row.height))) {
    out.height = Math.max(36, Math.round(Number(row.height)));
  }
  const bg = normalizeHexColor(row.bgColor);
  if (bg) out.bgColor = bg;
  const cellBg = normalizeCellBgMap(row.cellBg, fieldIds);
  if (cellBg) out.cellBg = cellBg;
  return out;
}

function metaFromNote(note) {
  return {
    id: note.id,
    kb: note.kb,
    title: note.title,
    parent: note.parent,
    tags: note.tags || [],
    type: 'table',
    created: note.created,
    updated: note.updated,
  };
}

function writeTableFile(dataDir, filePath, note, patch) {
  if (dataDir && filePath && fs.existsSync(filePath)) {
    history.saveSnapshot(dataDir, note.id, filePath);
  }
  const current = parseTableData(note);
  const merged = {
    fields: patch.fields !== undefined ? patch.fields : current.fields,
    rows: patch.rows !== undefined ? patch.rows : current.rows,
    views: patch.views !== undefined ? patch.views : current.views,
    activeViewId: patch.activeViewId !== undefined ? patch.activeViewId : current.activeViewId,
  };
  const normalized = normalizeTablePayload(merged);
  const content = serializeTablePayload(normalized);
  const next = {
    ...note,
    type: 'table',
    content,
    updated: nowIso(),
  };
  writeNoteFile(filePath, next);
  return { ...next, tablePayload: normalized };
}

function assertTableNote(dataDir, id) {
  const note = findNoteById(dataDir, id);
  if (!note) {
    const err = new Error(`table not found: ${id}`);
    err.status = 404;
    throw err;
  }
  const ntype = note.type || (note.filePath && note.filePath.endsWith('.table.md') ? 'table' : 'note');
  if (ntype !== 'table') {
    const err = new Error('not a table note');
    err.status = 400;
    throw err;
  }
  return note;
}

function createTable(dataDir, kbName, { title, parent, tags, fields, rows } = {}) {
  const dir = assertKbExists(dataDir, kbName);
  const id = crypto.randomUUID();
  const noteTitle = title != null && String(title).trim() ? String(title).trim() : '未命名表格';
  if (parent) {
    const pmap = parentMapForKb(dataDir, kbName);
    if (!pmap.has(parent)) {
      const err = new Error(`parent note not found: ${parent}`);
      err.status = 400;
      throw err;
    }
  }
  const existing = new Set(listMdFiles(dir).map((fp) => path.basename(fp).toLowerCase()));
  const filename = tableFilename(noteTitle, id, existing);
  const filePath = path.join(dir, filename);
  const ts = nowIso();
  let payload = defaultTablePayload();
  if (fields) {
    payload.fields = fields.map(normalizeField);
    const fids = payload.fields.map((f) => f.id);
    payload.rows = (rows || []).map((r) => normalizeRow(r, fids));
  } else if (rows) {
    const fids = payload.fields.map((f) => f.id);
    payload.rows = rows.map((r) => normalizeRow(r, fids));
  }
  payload = normalizeTablePayload(payload);
  const note = {
    id,
    title: noteTitle,
    parent: parent || null,
    tags: normalizeTags(tags),
    type: 'table',
    created: ts,
    updated: ts,
    content: serializeTablePayload(payload),
    filePath,
    kb: kbName,
  };
  writeNoteFile(filePath, note);
  return {
    meta: metaFromNote(note),
    fields: payload.fields,
    rows: payload.rows,
    views: payload.views,
    activeViewId: payload.activeViewId,
  };
}

function getTable(dataDir, id) {
  const note = assertTableNote(dataDir, id);
  const payload = parseTableData(note);
  return { meta: metaFromNote(note), ...payload };
}

function replaceTable(dataDir, id, body = {}) {
  const note = assertTableNote(dataDir, id);
  const current = parseTableData(note);
  let nextFields = current.fields;
  let nextRows = current.rows;
  let nextViews = current.views;
  let nextActive = current.activeViewId;
  const { fields, rows, views, activeViewId } = body;
  if (fields !== undefined) {
    nextFields = fields.map(normalizeField);
    const fids = new Set(nextFields.map((f) => f.id));
    nextRows = nextRows.map((r) => {
      const cells = { ...(r.cells || {}) };
      for (const k of Object.keys(cells)) {
        if (!fids.has(k)) delete cells[k];
      }
      const out = { id: r.id, cells };
      if (r.height != null) out.height = r.height;
      return out;
    });
  }
  if (rows !== undefined) {
    const fids = nextFields.map((f) => f.id);
    nextRows = rows.map((r) => normalizeRow(r, fids));
  }
  if (views !== undefined) nextViews = normalizeViews(views);
  if (activeViewId !== undefined) nextActive = activeViewId;
  const normalized = normalizeTablePayload({
    fields: nextFields,
    rows: nextRows,
    views: nextViews,
    activeViewId: nextActive,
  });
  const saved = writeTableFile(dataDir, note.filePath, note, normalized);
  const metaNote = { ...note, ...saved };
  delete metaNote.tablePayload;
  return { meta: metaFromNote(metaNote), ...normalized };
}

function addRow(dataDir, id, { cells } = {}) {
  const note = assertTableNote(dataDir, id);
  const { fields, rows } = parseTableData(note);
  const fids = fields.map((f) => f.id);
  const row = normalizeRow({ id: crypto.randomUUID(), cells: cells || {} }, fids);
  const nextRows = rows.concat(row);
  writeTableFile(dataDir, note.filePath, note, { fields, rows: nextRows });
  return row;
}

function updateRow(dataDir, id, rowId, { cells, height, bgColor, cellBg } = {}) {
  const note = assertTableNote(dataDir, id);
  const { fields, rows } = parseTableData(note);
  const idx = rows.findIndex((r) => r.id === rowId);
  if (idx < 0) {
    const err = new Error(`row not found: ${rowId}`);
    err.status = 404;
    throw err;
  }
  const fids = fields.map((f) => f.id);
  const prev = rows[idx];
  const merged =
    cells !== undefined ? { ...prev.cells, ...(cells || {}) } : { ...prev.cells };
  const next = { id: rowId, cells: merged };
  if (height !== undefined) {
    if (height != null && Number.isFinite(Number(height))) {
      next.height = Math.max(36, Math.round(Number(height)));
    }
  } else if (prev.height != null) {
    next.height = prev.height;
  }
  if (bgColor !== undefined) {
    const c = normalizeHexColor(bgColor);
    if (c) next.bgColor = c;
  } else if (prev.bgColor) {
    next.bgColor = prev.bgColor;
  }
  if (cellBg !== undefined) {
    const base = { ...(prev.cellBg || {}) };
    for (const [k, v] of Object.entries(cellBg || {})) {
      if (!fids.includes(k)) continue;
      if (v == null || v === '') delete base[k];
      else {
        const c = normalizeHexColor(v);
        if (c) base[k] = c;
        else delete base[k];
      }
    }
    if (Object.keys(base).length) next.cellBg = base;
  } else if (prev.cellBg) {
    next.cellBg = { ...prev.cellBg };
  }
  rows[idx] = normalizeRow(next, fids);
  writeTableFile(dataDir, note.filePath, note, { fields, rows });
  return rows[idx];
}

function deleteRow(dataDir, id, rowId) {
  const note = assertTableNote(dataDir, id);
  const { fields, rows } = parseTableData(note);
  const next = rows.filter((r) => r.id !== rowId);
  if (next.length === rows.length) {
    const err = new Error(`row not found: ${rowId}`);
    err.status = 404;
    throw err;
  }
  writeTableFile(dataDir, note.filePath, note, { fields, rows: next });
  return { ok: true };
}

/** 将表格单元格内容展平为可搜索文本 */
function tableSearchText(fields, rows) {
  const fieldById = new Map((fields || []).map((f) => [f.id, f]));
  const parts = [];
  for (const row of rows || []) {
    for (const [fid, val] of Object.entries(row.cells || {})) {
      const field = fieldById.get(fid);
      if (val == null || val === '') continue;
      if (field && (field.type === 'select' || field.type === 'multiSelect')) {
        const opts = field.options || [];
        const byId = new Map(opts.map((o) => [o.id, o.name]));
        if (field.type === 'select' && typeof val === 'string') {
          parts.push(byId.get(val) || val);
        } else if (Array.isArray(val)) {
          for (const oid of val) parts.push(byId.get(oid) || oid);
        }
      } else if (typeof val === 'boolean') {
        parts.push(val ? '是' : '否');
      } else {
        parts.push(String(val));
      }
    }
  }
  return parts.join(' ');
}

function tableSearchTextFromNote(note) {
  if ((note.type || '') !== 'table' && !(note.filePath && note.filePath.endsWith('.table.md'))) {
    return '';
  }
  const { fields, rows } = parseTableData(note);
  return tableSearchText(fields, rows);
}

module.exports = {
  FIELD_TYPES,
  VIEW_TYPES,
  OPTION_COLORS,
  defaultTablePayload,
  normalizeTablePayload,
  parseTableData,
  serializeJsonBlock,
  serializeTablePayload,
  createTable,
  getTable,
  replaceTable,
  addRow,
  updateRow,
  deleteRow,
  tableSearchText,
  tableSearchTextFromNote,
};