'use strict';

const fs = require('fs');
const path = require('path');
const mammoth = require('mammoth');
const XLSX = require('xlsx');
const crypto = require('crypto');
const notes = require('./notes');
const tables = require('./tables');
const { storeSourceFile, isImageFilename } = require('./attachments');
const { normalizeAttachments } = require('./util');

const ALLOWED_EXT = new Set(['.docx', '.xlsx', '.pdf', '.png', '.jpg', '.jpeg', '.gif']);

function extOf(filePath) {
  return path.extname(String(filePath || '')).toLowerCase();
}

function baseTitle(filePath) {
  return path.basename(filePath, path.extname(filePath)) || '导入';
}

function readFileBuffer(filePath) {
  const resolved = path.resolve(String(filePath || '').trim());
  if (!resolved || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    const err = new Error('文件不存在或不可读');
    err.status = 400;
    throw err;
  }
  return { buffer: fs.readFileSync(resolved), filename: path.basename(resolved), resolved };
}

function mdTableCell(text) {
  return String(text || '')
    .replace(/\|/g, '\\|')
    .replace(/\r\n/g, ' ')
    .replace(/\n/g, ' ')
    .trim();
}

function htmlTableToMarkdown(tableInner) {
  const rowRe = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  const cellRe = /<t([hd])[^>]*>([\s\S]*?)<\/t\1>/gi;
  const rows = [];
  let rowMatch;
  while ((rowMatch = rowRe.exec(tableInner)) !== null) {
    const cells = [];
    const rowInner = rowMatch[1];
    let cellMatch;
    while ((cellMatch = cellRe.exec(rowInner)) !== null) {
      cells.push(mdTableCell(htmlInlineToMd(cellMatch[2])));
    }
    if (cells.length) rows.push(cells);
  }
  if (!rows.length) return '';
  const colCount = Math.max(...rows.map((r) => r.length));
  for (const row of rows) {
    while (row.length < colCount) row.push('');
  }
  const sep = '| ' + rows[0].map(() => '---').join(' | ') + ' |';
  const lines = rows.map((row) => '| ' + row.join(' | ') + ' |');
  lines.splice(1, 0, sep);
  return '\n\n' + lines.join('\n') + '\n\n';
}

function htmlToMarkdown(html) {
  let s = String(html || '');
  s = s.replace(/\r\n/g, '\n');
  const tableBlocks = [];
  s = s.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_, inner) => {
    const md = htmlTableToMarkdown(inner);
    if (!md) return '\n\n';
    const token = `@@KB_TABLE_${tableBlocks.length}@@`;
    tableBlocks.push(md);
    return token;
  });
  const headers = [];
  const replHeader = (_, level, inner) => {
    const text = htmlInlineToMd(inner).trim();
    headers.push('#'.repeat(level) + ' ' + text);
    return '\n\n' + headers[headers.length - 1] + '\n\n';
  };
  s = s.replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, replHeader);
  s = s.replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, (_, inner) => '\n\n' + htmlInlineToMd(inner).trim() + '\n\n');
  s = s.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_, inner) => '\n- ' + htmlInlineToMd(inner).trim());
  s = s.replace(/<ul[^>]*>/gi, '\n');
  s = s.replace(/<\/ul>/gi, '\n');
  s = s.replace(/<ol[^>]*>/gi, '\n');
  s = s.replace(/<\/ol>/gi, '\n');
  s = s.replace(/<br\s*\/?>/gi, '  \n');
  s = s.replace(/<[^>]+>/g, '');
  s = s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');
  tableBlocks.forEach((md, i) => {
    s = s.replace(`@@KB_TABLE_${i}@@`, md);
  });
  return s.replace(/\n{3,}/g, '\n\n').trim();
}

function htmlInlineToMd(html) {
  let s = String(html || '');
  s = s.replace(/<strong[^>]*>([\s\S]*?)<\/strong>/gi, '**$1**');
  s = s.replace(/<b[^>]*>([\s\S]*?)<\/b>/gi, '**$1**');
  s = s.replace(/<em[^>]*>([\s\S]*?)<\/em>/gi, '*$1*');
  s = s.replace(/<i[^>]*>([\s\S]*?)<\/i>/gi, '*$1*');
  s = s.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, '[$2]($1)');
  s = s.replace(/<[^>]+>/g, '');
  return s.replace(/&nbsp;/g, ' ').trim();
}

async function docxToMarkdown(buffer) {
  const result = await mammoth.convertToHtml({ buffer });
  const md = htmlToMarkdown(result.value);
  return md || '（文档内容为空）';
}

function isDateLike(val) {
  if (val instanceof Date && !Number.isNaN(val.getTime())) return true;
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val.trim())) return true;
  return false;
}

function formatDateVal(d) {
  if (d instanceof Date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  return String(d).slice(0, 10);
}

function inferFieldType(colValues) {
  const vals = colValues.filter((v) => v != null && v !== '');
  if (!vals.length) return 'text';
  if (vals.every((v) => typeof v === 'number' && Number.isFinite(v))) return 'number';
  if (vals.every((v) => isDateLike(v))) return 'date';
  if (
    vals.every((v) => {
      if (typeof v === 'number') return true;
      const n = Number(v);
      return String(v).trim() !== '' && Number.isFinite(n);
    })
  ) {
    return 'number';
  }
  return 'text';
}

function xlsxToTablePayload(buffer) {
  const wb = XLSX.read(buffer, { type: 'buffer', cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return { fields: [], rows: [] };
  const sheet = wb.Sheets[sheetName];
  const rowsRaw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, raw: false });
  if (!rowsRaw.length) return { fields: [], rows: [] };
  const headerRow = rowsRaw[0].map((c, i) => {
    const label = c != null && String(c).trim() ? String(c).trim() : `列${i + 1}`;
    return label;
  });
  const dataRows = rowsRaw.slice(1);
  const columnValues = headerRow.map((_, colIdx) =>
    dataRows.map((r) => (r && r[colIdx] != null ? r[colIdx] : null))
  );
  const fields = headerRow.map((name, i) => {
    const type = inferFieldType(columnValues[i] || []);
    return { id: crypto.randomUUID(), name, type };
  });
  const rows = dataRows
    .filter((r) => r && r.some((c) => c != null && String(c).trim() !== ''))
    .map((r) => {
      const cells = {};
      fields.forEach((f, colIdx) => {
        let val = r[colIdx];
        if (val == null || val === '') return;
        if (f.type === 'number') {
          const n = typeof val === 'number' ? val : Number(val);
          if (Number.isFinite(n)) cells[f.id] = n;
        } else if (f.type === 'date') {
          cells[f.id] = formatDateVal(val);
        } else {
          cells[f.id] = String(val);
        }
      });
      return { id: crypto.randomUUID(), cells };
    });
  return { fields, rows };
}

function attachListMarkdown(entries) {
  if (!entries.length) return '';
  const lines = ['## 附件', ''];
  for (const a of entries) {
    lines.push(`- [${a.name}](/api/attachments/${encodeURIComponent(a.id)})`);
  }
  lines.push('');
  lines.push(
    '> 复杂排版转换可能有损，原件可随时从上方链接下载。',
    ''
  );
  return lines.join('\n');
}

function setNoteAttachments(dataDir, noteId, attachments) {
  const meta = notes.findNoteById(dataDir, noteId);
  if (!meta) return null;
  const fileNote = notes.readNoteFile(meta.filePath);
  const next = {
    ...fileNote,
    attachments: normalizeAttachments(attachments),
    updated: notes.nowIso(),
  };
  notes.writeNoteFile(meta.filePath, next);
  return notes.getNote(dataDir, noteId);
}

async function importBuffer(dataDir, kbName, buffer, filename, options = {}) {
  const ext = extOf(filename || '');
  if (!ALLOWED_EXT.has(ext)) {
    const err = new Error(`不支持的文件类型: ${ext || '(无扩展名)'}`);
    err.status = 400;
    throw err;
  }
  if (!buffer || !buffer.length) {
    const err = new Error('empty file');
    err.status = 400;
    throw err;
  }
  notes.assertKbExists(dataDir, kbName);
  filename = path.basename(filename || 'file');
  const mode = options.mode === 'attach' ? 'attach' : 'convert';
  const parent = options.parent || null;
  const title = options.title ? String(options.title).trim() : baseTitle(filename);

  if (ext === '.docx' && mode !== 'attach') {
    const md = await docxToMarkdown(buffer);
    const att = storeSourceFile(dataDir, kbName, buffer, filename);
    const note = notes.createNote(dataDir, kbName, {
      title,
      parent,
      content: md,
      attachments: [att],
    });
    return { kind: 'note', note, attachment: att };
  }

  if (ext === '.xlsx' && mode !== 'attach') {
    const payload = xlsxToTablePayload(buffer);
    const table = tables.createTable(dataDir, kbName, {
      title,
      parent,
      fields: payload.fields,
      rows: payload.rows,
    });
    const att = storeSourceFile(dataDir, kbName, buffer, filename);
    const full = setNoteAttachments(dataDir, table.meta.id, [att]);
    return { kind: 'table', meta: table.meta, fields: table.fields, rows: table.rows, note: full, attachment: att };
  }

  const att = storeSourceFile(dataDir, kbName, buffer, filename);
  const body = attachListMarkdown([att]);
  const note = notes.createNote(dataDir, kbName, {
    title,
    parent,
    content: body,
    attachments: [att],
  });
  if (isImageFilename(filename) && options.insertImage) {
    const img = `![${att.name}](/api/attachments/${encodeURIComponent(att.id)})\n\n`;
    const updated = notes.updateNote(dataDir, note.id, { content: img + body });
    return { kind: 'note', note: { ...updated, attachments: note.attachments || [att] }, attachment: att };
  }
  return { kind: 'note', note, attachment: att };
}

async function importFile(dataDir, kbName, filePath, options = {}) {
  const { buffer, filename } = readFileBuffer(filePath);
  return importBuffer(dataDir, kbName, buffer, filename, options);
}

module.exports = {
  ALLOWED_EXT,
  importFile,
  importBuffer,
  docxToMarkdown,
  xlsxToTablePayload,
  readFileBuffer,
};