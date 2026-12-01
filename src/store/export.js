'use strict';

/**
 * 笔记 / 多维表格导出。
 * Word：选用 docx 库（手写 OOXML 难以维护标题/列表/表格/行内样式映射，SPEC 允许 docx 依赖）。
 * Excel:复用 M8 xlsx。PDF 由 tools/export-note-pdf.js(Electron printToPDF)生成。
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFile } = require('child_process');
const { marked } = require('marked');
const XLSX = require('xlsx');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  ShadingType,
  BorderStyle,
  LevelFormat,
} = require('docx');
const notes = require('./notes');
const tables = require('./tables');
const attachments = require('./attachments');
const { sanitizeTitle } = require('./util');

/** 与预览区 .export-shell / .preview img 上限一致 */
const EXPORT_MAX_IMG_WIDTH = 720;

const API_ATTACH_RE = /\/api\/attachments\/([^?#"'\s]+)/i;

const STATIC_DIR = path.join(__dirname, '../static');
const PDF_SCRIPT = path.join(__dirname, '../../tools/export-note-pdf.js');

const HEADING_BY_DEPTH = {
  1: HeadingLevel.HEADING_1,
  2: HeadingLevel.HEADING_2,
  3: HeadingLevel.HEADING_3,
  4: HeadingLevel.HEADING_4,
  5: HeadingLevel.HEADING_5,
  6: HeadingLevel.HEADING_6,
};

function createDocxContext(dataDir, embedResources) {
  return {
    dataDir,
    embedResources: embedResources && typeof embedResources === 'object' ? embedResources : {},
    chartCounters: { mermaid: 0, diagram: 0 },
  };
}

function parseAttachmentIdFromHref(href) {
  const h = String(href || '');
  const m = h.match(API_ATTACH_RE);
  return m ? decodeURIComponent(m[1]) : null;
}

function decodeResourcePayload(raw) {
  if (raw == null) return null;
  if (Buffer.isBuffer(raw)) return { buffer: raw, type: imageTypeFromBuffer(raw) };
  if (raw instanceof Uint8Array) return { buffer: Buffer.from(raw), type: imageTypeFromBuffer(raw) };
  if (typeof raw === 'object' && !Buffer.isBuffer(raw)) {
    if (raw.missing || raw.error) {
      return { missing: true, label: String(raw.label || raw.error || '资源缺失') };
    }
    const piece = raw.data != null ? raw.data : raw;
    const typeHint = raw.type || raw.format;
    const inner = decodeResourcePayload(piece);
    if (inner && typeHint && !inner.missing) inner.type = normalizeRasterType(typeHint) || inner.type;
    return inner;
  }
  const s = String(raw).trim();
  if (!s) return null;
  const dataUri = s.match(/^data:([^;,]+)?;base64,(.+)$/is);
  if (dataUri) {
    const buf = Buffer.from(dataUri[2], 'base64');
    const mime = (dataUri[1] || '').toLowerCase();
    let type = mime.includes('svg') ? 'svg' : imageTypeFromBuffer(buf);
    if (mime.includes('jpeg') || mime.includes('jpg')) type = 'jpg';
    if (mime.includes('png')) type = 'png';
    if (mime.includes('gif')) type = 'gif';
    return { buffer: buf, type };
  }
  if (/^[A-Za-z0-9+/=\s]+$/.test(s) && s.length > 32) {
    const buf = Buffer.from(s.replace(/\s/g, ''), 'base64');
    return { buffer: buf, type: imageTypeFromBuffer(buf) };
  }
  return null;
}

function resolveEmbedResource(map, key) {
  if (!map || key == null) return null;
  return decodeResourcePayload(map[key]);
}

function normalizeRasterType(t) {
  const x = String(t || '').toLowerCase();
  if (x === 'jpeg' || x === 'jpg') return 'jpg';
  if (x === 'png' || x === 'gif' || x === 'bmp') return x;
  if (x === 'svg') return 'svg';
  return null;
}

function imageTypeFromBuffer(buf) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf || []);
  if (b.length < 12) return 'png';
  if (b[0] === 0x89 && b[1] === 0x50) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b[0] === 0x47 && b[1] === 0x49) return 'gif';
  if (b[0] === 0x42 && b[1] === 0x4d) return 'bmp';
  const head = b.slice(0, 256).toString('utf8').trim();
  if (head.startsWith('<svg') || head.includes('<svg')) return 'svg';
  return 'png';
}

function imageTypeFromName(name) {
  const ext = path.extname(String(name || '')).toLowerCase();
  if (ext === '.jpeg' || ext === '.jpg') return 'jpg';
  if (ext === '.png') return 'png';
  if (ext === '.gif') return 'gif';
  if (ext === '.bmp') return 'bmp';
  if (ext === '.svg') return 'svg';
  return null;
}

function readPngSize(buf) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readGifSize(buf) {
  if (buf.length < 10 || buf.slice(0, 3).toString() !== 'GIF') return null;
  return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
}

function readJpegSize(buf) {
  let i = 2;
  while (i + 9 < buf.length) {
    if (buf[i] !== 0xff) {
      i++;
      continue;
    }
    const marker = buf[i + 1];
    if (marker === 0xc0 || marker === 0xc2 || marker === 0xc1) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    const len = buf.readUInt16BE(i + 2);
    if (len < 2) break;
    i += 2 + len;
  }
  return null;
}

function readImageSize(buf, typeHint) {
  const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf || []);
  const t = typeHint || imageTypeFromBuffer(b);
  if (t === 'png') return readPngSize(b);
  if (t === 'gif') return readGifSize(b);
  if (t === 'jpg') return readJpegSize(b);
  if (t === 'svg') {
    const m = b.toString('utf8').match(/\bviewBox=["']([^"']+)["']/i);
    if (m) {
      const p = m[1].trim().split(/\s+/).map(Number);
      if (p.length === 4 && p.every((n) => Number.isFinite(n))) {
        return { width: Math.max(1, Math.round(p[2])), height: Math.max(1, Math.round(p[3])) };
      }
    }
    const mw = b.toString('utf8').match(/\bwidth=["'](\d+)/i);
    const mh = b.toString('utf8').match(/\bheight=["'](\d+)/i);
    if (mw && mh) return { width: parseInt(mw[1], 10), height: parseInt(mh[1], 10) };
  }
  return { width: EXPORT_MAX_IMG_WIDTH, height: Math.round(EXPORT_MAX_IMG_WIDTH * 0.6) };
}

function scaleToMaxWidth(size, maxW) {
  const max = Number(maxW) || EXPORT_MAX_IMG_WIDTH;
  let w = Math.max(1, Math.round(size?.width || max));
  let h = Math.max(1, Math.round(size?.height || max));
  if (w <= max) return { width: w, height: h };
  const ratio = max / w;
  return { width: max, height: Math.max(1, Math.round(h * ratio)) };
}

function missingResourceParagraph(label) {
  const text = String(label || '资源缺失');
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: 'F5F6F7' },
    border: {
      top: { style: BorderStyle.DASHED, size: 4, color: 'C9CDD4' },
      bottom: { style: BorderStyle.DASHED, size: 4, color: 'C9CDD4' },
      left: { style: BorderStyle.DASHED, size: 4, color: 'C9CDD4' },
      right: { style: BorderStyle.DASHED, size: 4, color: 'C9CDD4' },
    },
    children: [new TextRun({ text, color: '646A73', italics: true })],
  });
}

function buildImageRun(buf, typeHint, altText) {
  const raster = normalizeRasterType(typeHint) || imageTypeFromBuffer(buf);
  const dim = scaleToMaxWidth(readImageSize(buf, raster), EXPORT_MAX_IMG_WIDTH);
  if (raster === 'svg') {
    let fallback = buf;
    if (!Buffer.isBuffer(fallback)) fallback = Buffer.from(fallback);
    return new ImageRun({
      type: 'svg',
      data: fallback,
      fallback: { type: 'png', data: fallback.length > 4 ? fallback : Buffer.from([0x89, 0x50, 0x4e, 0x47]) },
      transformation: { width: dim.width, height: dim.height },
      altText: altText ? { description: String(altText) } : undefined,
    });
  }
  const docType = raster === 'jpg' ? 'jpg' : raster === 'gif' ? 'gif' : 'png';
  return new ImageRun({
    type: docType,
    data: buf,
    transformation: { width: dim.width, height: dim.height },
    altText: altText ? { description: String(altText) } : undefined,
  });
}

function imageParagraphFromBytes(buf, typeHint, altText) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [buildImageRun(buf, typeHint, altText)],
  });
}

function chartBlocksFromToken(token, ctx) {
  const lang = String(token.lang || '').toLowerCase();
  if (lang !== 'mermaid' && lang !== 'diagram') return null;
  const idx = ctx.chartCounters[lang]++;
  const key = `${lang}:${idx}`;
  const hit = resolveEmbedResource(ctx.embedResources, key);
  if (hit && hit.buffer) {
    return [imageParagraphFromBytes(hit.buffer, hit.type, lang === 'mermaid' ? 'Mermaid 图表' : '流程图')];
  }
  if (hit && hit.missing) return [missingResourceParagraph(hit.label)];
  const label = lang === 'mermaid' ? '图表未渲染:mermaid' : '图表未渲染:流程图';
  return [missingResourceParagraph(label)];
}

function findEocd(buf) {
  const min = Math.max(0, buf.length - (22 + 65535));
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  return -1;
}

/** 不解压到磁盘，仅列举 zip 内文件名（用于 docx/xlsx 校验） */
function listZipEntryNames(buffer) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || []);
  const eocd = findEocd(buf);
  if (eocd < 0) return [];
  const count = buf.readUInt16LE(eocd + 10);
  let ptr = buf.readUInt32LE(eocd + 16);
  const names = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) break;
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const name = buf.slice(ptr + 46, ptr + 46 + nameLen).toString('utf8');
    names.push(name);
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  return names;
}

function assertZipHas(buffer, requiredParts) {
  const names = listZipEntryNames(buffer);
  for (const part of requiredParts) {
    const ok = names.some((n) => {
      if (part.endsWith('/')) return n.startsWith(part) || n.includes(part);
      return n === part || n.endsWith('/' + part);
    });
    if (!ok) {
      const err = new Error(`导出 zip 缺少 ${part}`);
      err.status = 500;
      throw err;
    }
  }
}

function assertNoteExportable(note) {
  const ntype =
    note.type ||
    (note.filePath && note.filePath.endsWith('.table.md')
      ? 'table'
      : note.filePath && note.filePath.endsWith('.board.md')
        ? 'board'
        : 'note');
  if (ntype === 'table') {
    const err = new Error('表格笔记请用 Excel 导出');
    err.status = 400;
    throw err;
  }
  if (ntype === 'board') {
    const err = new Error('画板笔记暂不支持 PDF/Word 导出');
    err.status = 400;
    throw err;
  }
  return note;
}

function pxToDocxHalfPoints(px) {
  const n = Number(px);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return Math.round(n * 1.5);
}

function decodeEntities(text) {
  return String(text || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"');
}

function stripTags(html) {
  return decodeEntities(String(html || '').replace(/<[^>]+>/g, ''));
}

function cssColorToDocxHex(color) {
  const s = String(color || '').trim();
  if (!s) return undefined;
  let hex = s;
  const rgb = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
  if (rgb) {
    const h = (n) => Number(n).toString(16).padStart(2, '0');
    hex = h(rgb[1]) + h(rgb[2]) + h(rgb[3]);
    return hex.toUpperCase();
  }
  if (hex.startsWith('#')) hex = hex.slice(1);
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  if (!/^[0-9a-fA-F]{6}$/.test(hex)) return undefined;
  return hex.toUpperCase();
}

function parseSpanStyle(style) {
  const st = String(style || '');
  const fsM = /font-size:\s*(\d+)px/i.exec(st);
  const colorM = /(?:^|;)\s*color:\s*([^;]+)/i.exec(st);
  return {
    size: fsM ? pxToDocxHalfPoints(fsM[1]) : undefined,
    color: colorM ? cssColorToDocxHex(colorM[1]) : undefined,
  };
}

function runsFromStyledHtml(html, base = {}) {
  const src = String(html || '');
  if (/<font\s+color=/i.test(src)) {
    const runs = [];
    const fontRe = /<font\s+color="([^"]*)"\s*>([\s\S]*?)<\/font>/gi;
    let last = 0;
    let m;
    while ((m = fontRe.exec(src))) {
      const before = src.slice(last, m.index);
      if (before) runs.push(...runsFromStyledHtml(before, base));
      const docxColor = cssColorToDocxHex(m[1]);
      runs.push(
        ...runsFromStyledHtml(m[2], docxColor ? { ...base, color: docxColor } : base)
      );
      last = m.index + m[0].length;
    }
    const tail = src.slice(last);
    if (tail) runs.push(...runsFromStyledHtml(tail, base));
    if (runs.length) return runs;
  }
  const runs = [];
  const spanRe = /<span\s+style="([^"]*)"\s*>([\s\S]*?)<\/span>/gi;
  let last = 0;
  let m;
  while ((m = spanRe.exec(src))) {
    const before = src.slice(last, m.index);
    if (before) runs.push(...runsFromPlain(stripTags(before), base));
    const parsed = parseSpanStyle(m[1]);
    const nextBase = { ...base };
    if (parsed.size) nextBase.size = parsed.size;
    if (parsed.color) nextBase.color = parsed.color;
    const inner = m[2];
    if (/<span\s+style=/i.test(inner) || /<font\s+color=/i.test(inner)) {
      runs.push(...runsFromStyledHtml(inner, nextBase));
    } else {
      runs.push(
        new TextRun({
          ...nextBase,
          text: stripTags(inner),
        })
      );
    }
    last = m.index + m[0].length;
  }
  const tail = src.slice(last);
  if (tail) runs.push(...runsFromPlain(stripTags(tail), base));
  if (!runs.length && src.trim()) runs.push(new TextRun({ ...base, text: stripTags(src) }));
  return runs;
}

function runsFromPlain(text, base = {}) {
  const t = String(text || '');
  if (!t) return [];
  return [new TextRun({ ...base, text: t })];
}

function attachmentImageRuns(token, ctx, base = {}) {
  const id = parseAttachmentIdFromHref(token.href);
  const alt = token.text || '';
  if (!id || !ctx?.dataDir) {
    return runsFromPlain(`图片缺失:${alt || '图片'}`, { ...base, color: '646A73', italics: true });
  }
  try {
    const hit = attachments.getAttachment(ctx.dataDir, id);
    if (!attachments.isImageFilename(hit.name)) {
      return runsFromPlain(`图片缺失:${alt || hit.name}`, { ...base, color: '646A73', italics: true });
    }
    const buf = fs.readFileSync(hit.filePath);
    const type = imageTypeFromName(hit.name) || imageTypeFromBuffer(buf);
    const dim = scaleToMaxWidth(readImageSize(buf, type), EXPORT_MAX_IMG_WIDTH);
    const docType = type === 'jpg' ? 'jpg' : type === 'gif' ? 'gif' : type === 'svg' ? 'svg' : 'png';
    if (docType === 'svg') {
      return [
        new ImageRun({
          type: 'svg',
          data: buf,
          fallback: { type: 'png', data: buf },
          transformation: { width: dim.width, height: dim.height },
          altText: { description: alt || hit.name },
        }),
      ];
    }
    return [
      new ImageRun({
        type: docType,
        data: buf,
        transformation: { width: dim.width, height: dim.height },
        altText: { description: alt || hit.name },
      }),
    ];
  } catch {
    return runsFromPlain(`图片缺失:${alt || id}`, { ...base, color: '646A73', italics: true });
  }
}

function inlineTokenToRuns(token, base = {}, ctx = null) {
  if (!token) return [];
  switch (token.type) {
    case 'image':
      return ctx ? attachmentImageRuns(token, ctx, base) : runsFromPlain(`图片缺失:${token.text || '图片'}`, base);
    case 'text':
      return runsFromPlain(token.text, base);
    case 'strong': {
      const inner = (token.tokens || []).flatMap((t) => inlineTokenToRuns(t, { ...base, bold: true }, ctx));
      return inner.length ? inner : runsFromPlain(token.text, { ...base, bold: true });
    }
    case 'em': {
      const inner = (token.tokens || []).flatMap((t) => inlineTokenToRuns(t, { ...base, italics: true }, ctx));
      return inner.length ? inner : runsFromPlain(token.text, { ...base, italics: true });
    }
    case 'del': {
      const inner = (token.tokens || []).flatMap((t) => inlineTokenToRuns(t, { ...base, strike: true }, ctx));
      return inner.length ? inner : runsFromPlain(token.text, { ...base, strike: true });
    }
    case 'codespan':
      return [
        new TextRun({
          ...base,
          text: token.text,
          font: 'Consolas',
          shading: { type: ShadingType.CLEAR, fill: 'EFF0F1' },
        }),
      ];
    case 'link': {
      const inner = (token.tokens || []).flatMap((t) => inlineTokenToRuns(t, { ...base, color: '3370FF' }, ctx));
      return inner.length ? inner : runsFromPlain(token.text, { ...base, color: '3370FF' });
    }
    case 'br':
      return [new TextRun({ break: 1 })];
    case 'html':
      if (/<span\s+style="/i.test(token.text) || /<font\s+color=/i.test(token.text)) {
        return runsFromStyledHtml(token.text, base);
      }
      if (/<code[\s>]/i.test(token.text)) {
        return [
          new TextRun({
            ...base,
            text: stripTags(token.text),
            font: 'Consolas',
            shading: { type: ShadingType.CLEAR, fill: 'EFF0F1' },
          }),
        ];
      }
      return runsFromPlain(stripTags(token.text), base);
    default:
      if (token.tokens) return token.tokens.flatMap((t) => inlineTokenToRuns(t, base, ctx));
      if (token.text) return runsFromPlain(token.text, base);
      return [];
  }
}

function paragraphFromInline(tokens, options = {}, ctx = null) {
  const runs = (tokens || []).flatMap((t) => inlineTokenToRuns(t, {}, ctx));
  if (!runs.length) runs.push(new TextRun(''));
  return new Paragraph({ ...options, children: runs });
}

function paragraphFromRawText(text, options = {}) {
  const t = String(text || '');
  if (/<span\s+style="/i.test(t) || /<font\s+color=/i.test(t)) {
    return new Paragraph({ ...options, children: runsFromStyledHtml(t) });
  }
  return new Paragraph({ ...options, children: runsFromPlain(t) });
}

function listItemToParagraphs(item, listType, index, level) {
  const prefix =
    listType === 'ordered' ? `${index + 1}. ` : item.task ? (item.checked ? '☑ ' : '☐ ') : '• ';
  const runs = [new TextRun(prefix)];
  if (item.tokens && item.tokens.length) {
    for (const t of item.tokens) {
      if (t.type === 'text' && t.tokens) runs.push(...inlineTokenToRuns(t));
      else if (t.type === 'paragraph' && t.tokens) runs.push(...t.tokens.flatMap((x) => inlineTokenToRuns(x)));
      else runs.push(...inlineTokenToRuns(t));
    }
  } else if (item.text) {
    const lexer = marked.lexer(item.text);
    const inline = lexer[0] && lexer[0].tokens ? lexer[0].tokens : [];
    runs.push(...inline.flatMap((x) => inlineTokenToRuns(x)));
  }
  const paras = [new Paragraph({ children: runs, indent: { left: 360 * (level + 1) } })];
  if (item.items && item.items.length) {
    for (let i = 0; i < item.items.length; i++) {
      paras.push(...listItemToParagraphs(item.items[i], listType, i, level + 1));
    }
  }
  return paras;
}

function tokenToBlocks(token, ctx = null) {
  if (!token) return [];
  switch (token.type) {
    case 'heading': {
      const depth = Math.min(6, Math.max(1, token.depth || 1));
      const runs = (token.tokens || []).flatMap((t) => inlineTokenToRuns(t, {}, ctx));
      if (!runs.length) runs.push(new TextRun(token.text || ''));
      return [new Paragraph({ heading: HEADING_BY_DEPTH[depth], children: runs })];
    }
    case 'paragraph':
      if (token.tokens && token.tokens.length) {
        const onlyImage =
          token.tokens.length === 1 && token.tokens[0].type === 'image' && ctx;
        if (onlyImage) {
          const runs = inlineTokenToRuns(token.tokens[0], {}, ctx);
          if (runs[0] instanceof ImageRun) {
            return [new Paragraph({ alignment: AlignmentType.CENTER, children: runs })];
          }
        }
        return [paragraphFromInline(token.tokens, {}, ctx)];
      }
      return [paragraphFromRawText(token.text)];
    case 'blockquote': {
      const paras = [];
      for (const inner of token.tokens || []) {
        if (inner.type === 'paragraph') {
          const runs = (inner.tokens || []).flatMap((x) => inlineTokenToRuns(x, {}, ctx));
          paras.push(
            new Paragraph({
              border: { left: { style: BorderStyle.SINGLE, size: 12, color: 'D0D3D6', space: 8 } },
              indent: { left: 360 },
              children: runs.length ? runs : [new TextRun(inner.text || '')],
            })
          );
        } else {
          paras.push(...tokenToBlocks(inner, ctx));
        }
      }
      return paras.length ? paras : [new Paragraph({ children: [new TextRun(stripTags(token.text))] })];
    }
    case 'code': {
      if (ctx) {
        const chart = chartBlocksFromToken(token, ctx);
        if (chart) return chart;
      }
      return [
        new Paragraph({
          shading: { type: ShadingType.CLEAR, fill: 'F5F6F7' },
          children: [
            new TextRun({
              text: token.text || '',
              font: 'Consolas',
            }),
          ],
        }),
      ];
    }
    case 'hr':
      return [
        new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'E5E6EB', space: 1 } },
          children: [new TextRun('')],
        }),
      ];
    case 'list': {
      const listType = token.ordered ? 'ordered' : 'unordered';
      const out = [];
      (token.items || []).forEach((item, idx) => {
        out.push(...listItemToParagraphs(item, listType, idx, 0));
      });
      return out;
    }
    case 'table': {
      const headerCells = (token.header || []).map((cell) =>
        new TableCell({
          children: [
            paragraphFromInline(cell.tokens || marked.Lexer.lexInline(String(cell.text || '')), {}, ctx),
          ],
          shading: { type: ShadingType.CLEAR, fill: 'F2F3F5' },
        })
      );
      const rows = [
        new TableRow({ children: headerCells }),
        ...(token.rows || []).map((row) =>
          new TableRow({
            children: row.map((cell) =>
              new TableCell({
                children: [
                  paragraphFromInline(cell.tokens || marked.Lexer.lexInline(String(cell.text || '')), {}, ctx),
                ],
              })
            ),
          })
        ),
      ];
      return [new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows })];
    }
    case 'html':
      if (token.block) return [paragraphFromRawText(stripTags(token.text))];
      return [paragraphFromRawText(token.text)];
    case 'space':
      return [];
    default:
      if (token.text) return [paragraphFromRawText(token.text)];
      return [];
  }
}

function markdownToDocxChildren(markdown, ctx) {
  const tokens = marked.lexer(String(markdown || ''));
  return tokens.flatMap((t) => tokenToBlocks(t, ctx));
}

function attachmentDataUri(dataDir, attachmentId) {
  const hit = attachments.getAttachment(dataDir, attachmentId);
  const buf = fs.readFileSync(hit.filePath);
  const mime = hit.mime || 'application/octet-stream';
  return `data:${mime};base64,${buf.toString('base64')}`;
}

function replaceChartPlaceholdersInHtml(html, embedResources) {
  let out = String(html || '');
  const counters = { mermaid: 0, diagram: 0 };
  out = out.replace(/<pre><code class="language-mermaid">[\s\S]*?<\/code><\/pre>/gi, () => {
    const key = `mermaid:${counters.mermaid++}`;
    const hit = resolveEmbedResource(embedResources, key);
    if (hit && hit.buffer) {
      const type = normalizeRasterType(hit.type) || imageTypeFromBuffer(hit.buffer);
      const b64 = hit.buffer.toString('base64');
      const mime = type === 'svg' ? 'image/svg+xml' : type === 'jpg' ? 'image/jpeg' : `image/${type}`;
      return `<p class="export-chart-img"><img alt="Mermaid" src="data:${mime};base64,${b64}"/></p>`;
    }
  const label = hit && hit.missing ? hit.label : '图表未渲染:mermaid';
    return `<p class="export-missing-block">${escapeHtmlAttr(label)}</p>`;
  });
  out = out.replace(/<pre><code class="language-diagram">[\s\S]*?<\/code><\/pre>/gi, () => {
    const key = `diagram:${counters.diagram++}`;
    const hit = resolveEmbedResource(embedResources, key);
    if (hit && hit.buffer) {
      const type = normalizeRasterType(hit.type) || imageTypeFromBuffer(hit.buffer);
      const b64 = hit.buffer.toString('base64');
      const mime = type === 'svg' ? 'image/svg+xml' : type === 'jpg' ? 'image/jpeg' : `image/${type}`;
      return `<p class="export-chart-img"><img alt="流程图" src="data:${mime};base64,${b64}"/></p>`;
    }
    const label = hit && hit.missing ? hit.label : '图表未渲染:流程图';
    return `<p class="export-missing-block">${escapeHtmlAttr(label)}</p>`;
  });
  return out;
}

function escapeHtmlAttr(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inlineAttachmentImagesInHtml(html, dataDir) {
  return String(html || '').replace(
    /(<img\b[^>]*\bsrc=)(["'])(\/api\/attachments\/[^?"']+)\2/gi,
    (full, pre, q, srcPath) => {
      const id = parseAttachmentIdFromHref(srcPath);
      if (!id) return full;
      try {
        const dataUri = attachmentDataUri(dataDir, id);
        return `${pre}${q}${dataUri}${q}`;
      } catch {
        const altM = full.match(/\balt=(["'])([^"']*)\1/i);
        const name = altM ? altM[2] : id;
        return `<p class="export-missing-block">图片缺失:${escapeHtmlAttr(name)}</p>`;
      }
    }
  );
}

function sanitizeExportPreviewHtml(bodyHtml, dataDir, embedResources) {
  let body = String(bodyHtml || '');
  if (API_ATTACH_RE.test(body)) body = inlineAttachmentImagesInHtml(body, dataDir);
  if (/<pre><code class="language-mermaid"/i.test(body) || /<pre><code class="language-diagram"/i.test(body)) {
    body = replaceChartPlaceholdersInHtml(body, embedResources);
  }
  body = body.replace(/\bhref=(["'])\/api\/attachments\/[^"']+\1/gi, 'href="#"');
  if (body.includes('/api/attachments/')) {
    body = body.replace(API_ATTACH_RE, '图片缺失');
  }
  return body;
}

function markdownToExportBodyHtml(markdown, dataDir, embedResources) {
  let html = marked.parse(String(markdown || ''));
  html = inlineAttachmentImagesInHtml(html, dataDir);
  html = replaceChartPlaceholdersInHtml(html, embedResources);
  return html;
}

async function noteToDocxBuffer(note, options = {}) {
  const ctx = createDocxContext(options.dataDir, options.embedResources);
  const children = markdownToDocxChildren(note.content || '', ctx);
  if (!children.length) children.push(new Paragraph({ children: [new TextRun('')] }));
  const doc = new Document({
    numbering: {
      config: [
        {
          reference: 'default-numbering',
          levels: [
            {
              level: 0,
              format: LevelFormat.DECIMAL,
              text: '%1.',
              alignment: AlignmentType.LEFT,
            },
          ],
        },
      ],
    },
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });
  const buf = await Packer.toBuffer(doc);
  assertZipHas(buf, ['word/document.xml', '[Content_Types].xml']);
  const docXml = buf.toString('latin1');
  if (docXml.includes('/api/attachments/')) {
    const err = new Error('docx 不得包含附件 API 路径');
    err.status = 500;
    throw err;
  }
  return buf;
}

function optionLabel(field, id) {
  if (!field.options) return id == null ? '' : String(id);
  const hit = field.options.find((o) => o.id === id);
  return hit ? hit.name : id == null ? '' : String(id);
}

function cellExportValue(field, raw) {
  if (raw === undefined || raw === null || raw === '') return '';
  switch (field.type) {
    case 'number': {
      const n = Number(raw);
      return Number.isFinite(n) ? n : '';
    }
    case 'date':
      return String(raw);
    case 'checkbox':
      return raw === true || raw === 'true' || raw === 1;
    case 'select':
      return optionLabel(field, raw);
    case 'multiSelect': {
      const ids = Array.isArray(raw) ? raw : [];
      return ids.map((id) => optionLabel(field, id)).filter(Boolean).join(', ');
    }
    default:
      return String(raw);
  }
}

function xlsxFillRgb(hex) {
  const h = String(hex || '').replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return ('FF' + h).toUpperCase();
}

function tableCellBgColor(row, fieldId) {
  if (row.cellBg && row.cellBg[fieldId]) return row.cellBg[fieldId];
  if (row.bgColor) return row.bgColor;
  return null;
}

function tableToXlsxBuffer(tableData) {
  const { meta, fields, rows } = tableData;
  const header = fields.map((f) => f.name);
  const body = rows.map((row) => fields.map((f) => cellExportValue(f, row.cells[f.id])));
  const aoa = [header, ...body];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
  for (let r = 1; r <= range.e.r; r++) {
    const row = rows[r - 1];
    fields.forEach((field, c) => {
      const addr = XLSX.utils.encode_cell({ r, c });
      let cell = ws[addr];
      const bg = row ? tableCellBgColor(row, field.id) : null;
      const fill = bg ? xlsxFillRgb(bg) : null;
      if (fill) {
        if (!cell) {
          ws[addr] = { t: 's', v: '' };
          cell = ws[addr];
        }
        cell.s = {
          ...(cell.s || {}),
          fill: { patternType: 'solid', fgColor: { rgb: fill } },
        };
      }
      if (!cell || cell.v === '' || cell.v === undefined) return;
      if (field.type === 'number' && typeof cell.v === 'number') {
        cell.t = 'n';
        cell.z = '0.00';
      } else if (field.type === 'date') {
        const d = new Date(cell.v);
        if (!Number.isNaN(d.getTime())) {
          cell.t = 'd';
          cell.v = d;
          cell.z = 'yyyy-mm-dd';
        }
      } else if (field.type === 'checkbox' && typeof cell.v === 'boolean') {
        cell.t = 'b';
      }
    });
  }
  fields.forEach((field, c) => {
    if (field.type !== 'number') return;
    for (let r = 1; r <= range.e.r; r++) {
      const addr = XLSX.utils.encode_cell({ r, c });
      const cell = ws[addr];
      if (cell && cell.t === 'n') cell.s = { alignment: { horizontal: 'right' } };
    }
  });
  const wb = XLSX.utils.book_new();
  const sheetName = sanitizeTitle(meta.title || '表格').slice(0, 31) || 'Sheet1';
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  assertZipHas(buf, ['xl/workbook.xml', 'xl/worksheets/']);
  return buf;
}

function buildPreviewHtml(title, bodyHtml) {
  const cssPath = path.join(STATIC_DIR, 'style.css');
  const cssHref = pathToFileURL(cssPath).href;
  const safeTitle = String(title || '文档')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;');
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<title>${safeTitle}</title>
<link rel="stylesheet" href="${cssHref}"/>
<style>
  html, body { height: auto; margin: 0; background: #fff; }
  .export-shell { max-width: 760px; margin: 0 auto; padding: 20px 24px 32px; }
  .export-doc-title { font-size: 13px; color: #8f959e; margin: 0 0 12px; border-bottom: 1px solid #e5e6eb; padding-bottom: 8px; }
  .preview { overflow: visible; max-height: none; height: auto; padding: 0; }
  .preview img, .export-chart-img img { max-width: 100%; height: auto; }
  .export-missing-block { background: #f5f6f7; border: 1px dashed #c9cdd4; padding: 12px 16px; color: #646a73; font-size: 13px; border-radius: 6px; margin: 8px 0; }
</style>
</head>
<body>
<div class="export-shell">
  <p class="export-doc-title">${safeTitle}</p>
  <div class="preview">${bodyHtml || '<p class="preview-placeholder">（空文档）</p>'}</div>
</div>
</body>
</html>`;
}

function resolveElectronBin() {
  if (process.versions.electron) return process.execPath;
  try {
    const p = require('electron');
    if (typeof p === 'string' && p) return p;
  } catch {
    /* node-only server */
  }
  const mac = path.join(
    __dirname,
    '../../node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'
  );
  if (fs.existsSync(mac)) return mac;
  const err = new Error('PDF 导出需要 Electron 环境');
  err.status = 501;
  throw err;
}

function renderNotePdfBuffer(note, options = {}) {
  const dataDir = options.dataDir;
  const embedResources = options.embedResources;
  let htmlBody;
  if (options.previewHtml != null && String(options.previewHtml).trim()) {
    htmlBody = sanitizeExportPreviewHtml(options.previewHtml, dataDir, embedResources);
  } else if (dataDir) {
    htmlBody = markdownToExportBodyHtml(note.content || '', dataDir, embedResources);
  } else {
    htmlBody = marked.parse(String(note.content || ''));
  }
  const html = buildPreviewHtml(note.title, htmlBody);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-export-'));
  const htmlPath = path.join(tmpDir, 'note.html');
  const pdfPath = path.join(tmpDir, 'out.pdf');
  fs.writeFileSync(htmlPath, html, 'utf8');
  const electron = resolveElectronBin();
  return new Promise((resolve, reject) => {
    const title = sanitizeTitle(note.title || '文档');
    execFile(
      electron,
      [PDF_SCRIPT, htmlPath, pdfPath, title],
      { timeout: 30000, env: { ...process.env, ELECTRON_RUN_AS_NODE: undefined } },
      (err, _stdout, stderr) => {
        const cleanup = () => {
          try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
          } catch {
            /* ignore */
          }
        };
        if (err) {
          cleanup();
          const msg = (stderr || err.message || '').trim() || 'PDF 导出失败';
          const e = new Error(msg);
          e.status = err.killed || err.signal ? 504 : 500;
          reject(e);
          return;
        }
        try {
          const buf = fs.readFileSync(pdfPath);
          cleanup();
          if (!buf.length) {
            const e = new Error('PDF 为空');
            e.status = 500;
            reject(e);
            return;
          }
          if (buf.slice(0, 4).toString() !== '%PDF') {
            const e = new Error('PDF 格式无效');
            e.status = 500;
            reject(e);
            return;
          }
          resolve(buf);
        } catch (e) {
          cleanup();
          reject(e);
        }
      }
    );
  });
}

function exportFilename(title, ext) {
  return `${sanitizeTitle(title)}${ext}`;
}

function exportNote(dataDir, id, format, options = {}) {
  const note = assertNoteExportable(notes.getNote(dataDir, id));
  const fmt = String(format || '').toLowerCase();
  const exportOpts = {
    dataDir,
    embedResources: options.embedResources,
    previewHtml: options.previewHtml,
  };
  if (fmt === 'docx') {
    return noteToDocxBuffer(note, exportOpts).then((buffer) => ({
      buffer,
      filename: exportFilename(note.title, '.docx'),
      contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    }));
  }
  if (fmt === 'pdf') {
    return renderNotePdfBuffer(note, exportOpts).then((buffer) => ({
      buffer,
      filename: exportFilename(note.title, '.pdf'),
      contentType: 'application/pdf',
    }));
  }
  const err = new Error('format 须为 pdf 或 docx');
  err.status = 400;
  throw err;
}

function exportTable(dataDir, id, format) {
  const fmt = String(format || '').toLowerCase();
  if (fmt !== 'xlsx') {
    const err = new Error('format 须为 xlsx');
    err.status = 400;
    throw err;
  }
  const table = tables.getTable(dataDir, id);
  const buffer = tableToXlsxBuffer(table);
  return {
    buffer,
    filename: exportFilename(table.meta.title, '.xlsx'),
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  };
}

module.exports = {
  listZipEntryNames,
  assertZipHas,
  buildPreviewHtml,
  noteToDocxBuffer,
  tableToXlsxBuffer,
  renderNotePdfBuffer,
  exportNote,
  exportTable,
  exportFilename,
  parseAttachmentIdFromHref,
  decodeResourcePayload,
  resolveEmbedResource,
  replaceChartPlaceholdersInHtml,
  inlineAttachmentImagesInHtml,
  EXPORT_MAX_IMG_WIDTH,
};