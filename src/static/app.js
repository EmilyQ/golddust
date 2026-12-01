'use strict';

const SAVE_DELAY = 500;
const SAVE_DELAY_LARGE = 900;

function wysiwygActive() {
  return typeof MdWysiwyg !== 'undefined' && els.mdWysiwyg && !MdWysiwyg.isSourceMode();
}

function mdHtmlRoot() {
  return wysiwygActive() ? els.mdWysiwyg : els.preview;
}

function getNoteMarkdown() {
  return els.body.value || '';
}

function markdownForAuxiliary() {
  if (wysiwygActive() && !MdWysiwyg.isRenderComplete()) return els.body.value || '';
  return flushMarkdownFromEditor();
}

function flushMarkdownFromEditor() {
  if (wysiwygActive()) return MdWysiwyg.flushSync();
  return els.body.value;
}

function editorMarkdownForSave() {
  if (!wysiwygActive() || typeof MdWysiwyg === 'undefined') {
    return els.body.value || '';
  }
  if (!MdWysiwyg.isRenderComplete() || !MdWysiwyg.isSyncComplete()) {
    MdWysiwyg.flushSync();
  }
  return MdWysiwyg.getMarkdown();
}

function noteIsTable(note) {
  return !!(note && note.type === 'table');
}
function noteIsBoard(note) {
  return !!(note && note.type === 'board');
}
function noteBlocksMarkdown(note) {
  return noteIsTable(note) || noteIsBoard(note);
}

const els = {
  kbSelect: document.getElementById('kb-select'),
  kbManageOpen: document.getElementById('kb-manage-open'),
  kbManageDialog: document.getElementById('kb-manage-dialog'),
  kbManageClose: document.getElementById('kb-manage-close'),
  kbManageNew: document.getElementById('kb-manage-new'),
  kbManageRename: document.getElementById('kb-manage-rename'),
  kbManageDelete: document.getElementById('kb-manage-delete'),
  noteNew: document.getElementById('note-new'),
  noteNewMore: document.getElementById('note-new-more'),
  noteTableNew: document.getElementById('note-table-new'),
  noteImport: document.getElementById('note-import'),
  attachmentsPanel: document.getElementById('attachments-panel'),
  attachmentsList: document.getElementById('attachments-list'),
  insertImage: document.getElementById('insert-image'),
  insertMermaid: document.getElementById('insert-mermaid'),
  mdToolbar: document.getElementById('md-toolbar'),
  docMore: document.getElementById('doc-more'),
  rootDrop: document.getElementById('root-drop'),
  tree: document.getElementById('tree'),
  empty: document.getElementById('empty'),
  emptyText: document.getElementById('empty-text'),
  editorBody: document.getElementById('editor-body'),
  title: document.getElementById('title'),
  markdownPanes: document.getElementById('markdown-panes'),
  body: document.getElementById('body'),
  mdWysiwyg: document.getElementById('md-wysiwyg'),
  preview: document.getElementById('preview'),
  previewToc: document.getElementById('preview-toc'),
  openTrash: document.getElementById('open-trash'),
  trashDialog: document.getElementById('trash-dialog'),
  trashDialogClose: document.getElementById('trash-dialog-close'),
  trashList: document.getElementById('trash-list'),
  settingsTrash: document.getElementById('settings-trash'),
  settingsTrashRefresh: document.getElementById('settings-trash-refresh'),
  historyDialog: document.getElementById('history-dialog'),
  historyDialogClose: document.getElementById('history-dialog-close'),
  historyList: document.getElementById('history-list'),
  historyPreviewBody: document.getElementById('history-preview-body'),
  historyRestore: document.getElementById('history-restore'),
  boardEditor: document.getElementById('board-editor'),
  boardMount: document.getElementById('board-mount'),
  tableEditor: document.getElementById('table-editor'),
  tableWrap: document.getElementById('table-wrap'),
  tableViewTabs: document.getElementById('table-view-tabs'),
  tableViewAdd: document.getElementById('table-view-add'),
  tableViewConfig: document.getElementById('table-view-config'),
  tableAddRow: document.getElementById('table-add-row'),
  tableAddCol: document.getElementById('table-add-col'),
  tableFilterField: document.getElementById('table-filter-field'),
  tableFilterOp: document.getElementById('table-filter-op'),
  tableFilterVal: document.getElementById('table-filter-val'),
  tableFilterClear: document.getElementById('table-filter-clear'),
  status: document.getElementById('save-status'),
  search: document.getElementById('search'),
  searchScope: document.getElementById('search-scope'),
  searchWrap: document.getElementById('search-wrap'),
  searchResults: document.getElementById('search-results'),
  searchHitNav: document.getElementById('search-hit-nav'),
  searchHitPrev: document.getElementById('search-hit-prev'),
  searchHitNext: document.getElementById('search-hit-next'),
  searchHitPos: document.getElementById('search-hit-pos'),
  tagChips: document.getElementById('tag-chips'),
  tagInput: document.getElementById('tag-input'),
  tagList: document.getElementById('tag-list'),
  tagClear: document.getElementById('tag-clear'),
  menu: document.getElementById('menu'),
  markdownWrap: document.getElementById('markdown-wrap'),
  markdownGutterTrack: document.getElementById('markdown-gutter-track'),
  lineGutter: document.getElementById('line-gutter'),
  lineDragHandle: document.getElementById('line-drag-handle'),
  lineFormatBtn: document.getElementById('line-format-btn'),
  formatMenu: document.getElementById('format-menu'),
  fontSizeToolbar: document.getElementById('font-size-toolbar'),
  textColorToolbar: document.getElementById('text-color-toolbar'),
  tableBgMenu: document.getElementById('table-bg-menu'),
  tableFillHandle: document.getElementById('table-fill-handle'),
  toast: document.getElementById('toast'),
  dialog: document.getElementById('dialog'),
  dialogForm: document.getElementById('dialog-form'),
  dialogTitle: document.getElementById('dialog-title'),
  dialogMessage: document.getElementById('dialog-message'),
  dialogInput: document.getElementById('dialog-input'),
  dialogSelect: document.getElementById('dialog-select'),
  dialogCancel: document.getElementById('dialog-cancel'),
  dialogOk: document.getElementById('dialog-ok'),
  settingsBtn: document.getElementById('open-settings'),
  settings: document.getElementById('settings'),
  settingsClose: document.getElementById('settings-close'),
  settingsDir: document.getElementById('settings-dir'),
  settingsPickDir: document.getElementById('settings-pick-dir'),
  settingsUseDir: document.getElementById('settings-use-dir'),
  settingsReveal: document.getElementById('settings-reveal'),
  settingsRebuild: document.getElementById('settings-rebuild'),
  settingsExport: document.getElementById('settings-export'),
  settingsZipTarget: document.getElementById('settings-zip-target'),
  settingsPickZip: document.getElementById('settings-pick-zip-target'),
  settingsImportZip: document.getElementById('settings-import-zip'),
  settingsMd: document.getElementById('settings-md'),
  settingsPickMd: document.getElementById('settings-pick-md'),
  settingsImportMd: document.getElementById('settings-import-md'),
  settingsAiStatus: document.getElementById('settings-ai-status'),
  settingsAiBase: document.getElementById('settings-ai-base'),
  settingsAiModel: document.getElementById('settings-ai-model'),
  settingsAiKey: document.getElementById('settings-ai-key'),
  settingsAiSave: document.getElementById('settings-ai-save'),
  settingsAiClearKey: document.getElementById('settings-ai-clear-key'),
  askPanel: document.getElementById('ask-panel'),
  askClose: document.getElementById('ask-close'),
  askClear: document.getElementById('ask-clear'),
  askMessages: document.getElementById('ask-messages'),
  askForm: document.getElementById('ask-form'),
  askInput: document.getElementById('ask-input'),
  askSend: document.getElementById('ask-send'),
  askModelHint: document.getElementById('ask-model-hint'),
  openAskKb: document.getElementById('open-ask-kb'),
  firstRun: document.getElementById('first-run'),
  firstRunForm: document.getElementById('first-run-form'),
  firstRunDefault: document.getElementById('first-run-default'),
  firstRunDir: document.getElementById('first-run-dir'),
  firstRunPick: document.getElementById('first-run-pick'),
};

const state = {
  kbs: [],
  config: { lastKb: null, treeExpanded: {} },
  kb: null,
  tree: [],
  expanded: new Set(),
  selectedId: null,
  note: null,
  dirty: false,
  saveTimer: null,
  saveGen: 0,
  dragId: null,
  tag: null,
  tags: [],
  highlight: '',
  searchHitIndex: 0,
  searchJumpPending: false,
  searchGen: 0,
  composing: false,
  table: null,
  tableSort: null,
  tableFilter: null,
  calendarMonth: null,
  tableViewSaveTimer: null,
  colEditId: null,
  tableSaveGen: 0,
  lineHover: -1,
  formatLine: null,
  mermaidPicker: false,
  diagramEditor: null,
  diagramSuppressOpenUntil: 0,
  mermaidEditor: null,
  mermaidSuppressOpenUntil: 0,
  lastRepeat: null,
  skipRepeatRecord: false,
  fontToolbarPoint: null,
  textColorToolbarPoint: null,
  tableBgPick: null,
  tableCellSel: null,
  fillDrag: null,
  boardEditor: null,
  boardSaveGen: 0,
  boardSnapshot: null,
  askTurns: [],
  askBusy: false,
  askAiConfigured: false,
};

const FONT_SIZE_PRESETS = [
  ['12px', '小'],
  ['14px', '标准'],
  ['17px', '大'],
  ['20px', '特大'],
];

const DOC_TEXT_COLORS = [
  '#1f2329',
  '#f54a45',
  '#ff8800',
  '#25b864',
  '#3370ff',
  '#7f3bf5',
];

function normalizeDocHexColor(raw) {
  if (raw == null || raw === '') return null;
  let s = String(raw).trim();
  if (/^#[0-9a-fA-F]{3}$/.test(s)) {
    s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  }
  if (!/^#[0-9a-fA-F]{6}$/.test(s)) return null;
  return s.toLowerCase();
}

const FIELD_TYPE_ICON = {
  text: 'T',
  number: '#',
  select: '○',
  multiSelect: '□',
  date: 'D',
  checkbox: '✓',
};

const FIELD_TYPE_LABEL = {
  text: '文本',
  number: '数字',
  select: '单选',
  multiSelect: '多选',
  date: '日期',
  checkbox: '勾选',
};

const OPTION_COLORS = ['#25b864', '#3370ff', '#ff8800', '#f54a45', '#7f3bf5', '#14c0ff'];

function api(path, options = {}) {
  const opts = {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json' },
  };
  if (options.body !== undefined) opts.body = JSON.stringify(options.body);
  return fetch('/api' + path, opts).then(async (res) => {
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || res.statusText || '请求失败');
    return data;
  });
}

function isElectronApp() {
  return /\bElectron\//i.test(navigator.userAgent);
}

function safeDownloadName(title, ext) {
  const base = String(title || 'export')
    .replace(/[/\\:*?"<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim() || 'export';
  return base + ext;
}

async function downloadExport(urlPath, filename) {
  const res = await fetch('/api' + urlPath);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || res.statusText || '导出失败');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function downloadExportPost(urlPath, filename, body) {
  const res = await fetch('/api' + urlPath, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || res.statusText || '导出失败');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ''));
    fr.onerror = () => reject(fr.error || new Error('read failed'));
    fr.readAsDataURL(blob);
  });
}

function waitForPendingMermaid(timeoutMs = 8000) {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      const pending = els.preview.querySelectorAll('[data-mermaid-pending]');
      if (!pending.length || Date.now() - start > timeoutMs) {
        resolve();
        return;
      }
      setTimeout(tick, 80);
    };
    tick();
  });
}

async function ensurePreviewReadyForExport() {
  flushMarkdownFromEditor();
  renderPreview({ forExport: true });
  commitDiagramEditor(true);
  renderDiagramInPreview();
  await renderMermaidInPreview();
  await waitForPendingMermaid();
}

async function svgToPngDataUrl(svgEl) {
  const svgStr = new XMLSerializer().serializeToString(svgEl);
  const rect = svgEl.getBoundingClientRect();
  const vb = svgEl.viewBox && svgEl.viewBox.baseVal;
  const w = Math.max(1, Math.round(vb && vb.width ? vb.width : rect.width || 640));
  const h = Math.max(1, Math.round(vb && vb.height ? vb.height : rect.height || 480));
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('svg load'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function collectExportEmbedResources() {
  await ensurePreviewReadyForExport();
  const map = {};
  let mi = 0;
  for (const el of els.preview.querySelectorAll('.mermaid-chart-block')) {
    const key = 'mermaid:' + mi++;
    if (el.classList.contains('mermaid-chart-error')) {
      map[key] = { missing: true, label: '图表渲染失败' };
      continue;
    }
    const svg = el.querySelector('svg');
    if (!svg) {
      map[key] = { missing: true, label: '图表渲染失败' };
      continue;
    }
    try {
      map[key] = { type: 'png', data: await svgToPngDataUrl(svg) };
    } catch {
      map[key] = { missing: true, label: '图表渲染失败' };
    }
  }
  let di = 0;
  for (const el of els.preview.querySelectorAll('.diagram-flow-block')) {
    const key = 'diagram:' + di++;
    if (el.classList.contains('diagram-flow-error')) {
      map[key] = { missing: true, label: '图表渲染失败' };
      continue;
    }
    const svg = el.querySelector('svg');
    if (!svg) {
      map[key] = { missing: true, label: '图表渲染失败' };
      continue;
    }
    try {
      map[key] = { type: 'png', data: await svgToPngDataUrl(svg) };
    } catch {
      map[key] = { missing: true, label: '图表渲染失败' };
    }
  }
  return map;
}

async function buildExportPreviewHtml() {
  await ensurePreviewReadyForExport();
  const clone = els.preview.cloneNode(true);
  clone.querySelectorAll('.mermaid-chart-block, .diagram-flow-block').forEach((el) => {
    el.removeAttribute('data-mermaid-click-bound');
    el.removeAttribute('data-diagram-click-bound');
    el.removeAttribute('title');
  });
  for (const img of [...clone.querySelectorAll('img')]) {
    const src = img.getAttribute('src') || '';
    if (!/\/api\/attachments\//i.test(src)) continue;
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error('missing');
      const dataUrl = await blobToDataUrl(await res.blob());
      img.setAttribute('src', dataUrl);
    } catch {
      const alt = img.getAttribute('alt') || '图片';
      const p = document.createElement('p');
      p.className = 'export-missing-block';
      p.textContent = '图片缺失:' + alt;
      img.replaceWith(p);
    }
  }
  for (const el of clone.querySelectorAll('.mermaid-chart-error, .diagram-flow-error')) {
    const p = document.createElement('p');
    p.className = 'export-missing-block';
    p.textContent = '图表渲染失败';
    el.replaceWith(p);
  }
  return clone.innerHTML;
}

async function printNotePreview() {
  if (!state.note) return;
  const title = state.note.title || '文档';
  const w = window.open('', '_blank');
  if (!w) {
    toast('请允许弹出窗口以打印');
    return;
  }
  const links = [...document.querySelectorAll('link[rel="stylesheet"]')]
    .map((el) => el.href)
    .map((href) => `<link rel="stylesheet" href="${href}"/>`)
    .join('');
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  let bodyHtml = els.preview.innerHTML;
  try {
    bodyHtml = await buildExportPreviewHtml();
  } catch {
    /* 降级为当前预览 HTML */
  }
  w.document.write(`<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"/><title>${safeTitle}</title>${links}
<style>body{margin:20px 24px;font-family:-apple-system,sans-serif;color:#1f2329}.doc-print-title{font-size:14px;color:#646a73;margin:0 0 16px;border-bottom:1px solid #e5e6eb;padding-bottom:8px}.preview{max-height:none;overflow:visible;max-width:760px;margin:0 auto}.preview img{max-width:100%}</style></head>
<body><p class="doc-print-title">${safeTitle}</p><div class="preview">${bodyHtml}</div></body></html>`);
  w.document.close();
  w.onload = () => {
    w.focus();
    w.print();
    w.close();
  };
}

async function exportNotePdf() {
  if (!state.note || noteBlocksMarkdown(state.note)) return;
  if (!isElectronApp()) {
    printNotePreview();
    return;
  }
  toast('导出 PDF…');
  try {
    const previewHtml = await buildExportPreviewHtml();
    const embedResources = await collectExportEmbedResources();
    await downloadExportPost(
      '/notes/' + encodeURIComponent(state.note.id) + '/export?format=pdf',
      safeDownloadName(state.note.title, '.pdf'),
      { previewHtml, embedResources }
    );
  } catch (err) {
    toast(err.message);
  }
}

async function exportNoteWord() {
  if (!state.note || noteBlocksMarkdown(state.note)) return;
  toast('导出 Word…');
  try {
    const embedResources = await collectExportEmbedResources();
    await downloadExportPost(
      '/notes/' + encodeURIComponent(state.note.id) + '/export?format=docx',
      safeDownloadName(state.note.title, '.docx'),
      { embedResources }
    );
  } catch (err) {
    toast(err.message);
  }
}

function exportTableExcel() {
  if (!state.note || state.note.type !== 'table') return;
  downloadExport(
    '/tables/' + encodeURIComponent(state.note.id) + '/export?format=xlsx',
    safeDownloadName(state.note.title, '.xlsx')
  ).catch((err) => toast(err.message));
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => {
    els.toast.hidden = true;
  }, 3200);
}

function setStatus(kind) {
  const map = { saved: '已保存', saving: '保存中', failed: '保存失败' };
  els.status.textContent = map[kind] || kind;
  els.status.classList.toggle('pending', kind === 'saving');
  els.status.classList.toggle('failed', kind === 'failed');
}

async function askConfirm({ title, message, okText, danger }) {
  const r = await ask({ title, message, value: undefined, okText, danger });
  return r === true;
}

function ask({ title, message, value, okText, danger, confirmMatch, select }) {
  return new Promise((resolve) => {
    const usingSelect = Array.isArray(select) && select.length > 0;
    els.dialogTitle.textContent = title;
    els.dialogMessage.hidden = !message;
    els.dialogMessage.textContent = message || '';
    if (usingSelect) {
      els.dialogInput.hidden = true;
      els.dialogSelect.hidden = false;
      els.dialogSelect.innerHTML = '';
      for (const opt of select) {
        const o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        els.dialogSelect.append(o);
      }
      const def = value != null ? String(value) : select[0].value;
      if (select.some((o) => o.value === def)) els.dialogSelect.value = def;
      else els.dialogSelect.value = select[0].value;
    } else {
      els.dialogSelect.hidden = true;
      els.dialogSelect.innerHTML = '';
      els.dialogInput.hidden = value === undefined;
      els.dialogInput.value = value === undefined ? '' : value;
    }
    els.dialogOk.textContent = okText || '确定';
    els.dialogOk.classList.toggle('danger', !!danger);
    const needsMatch = !usingSelect && confirmMatch != null;
    const syncOk = () => {
      if (needsMatch) {
        els.dialogOk.disabled = els.dialogInput.value !== confirmMatch;
      }
    };
    if (needsMatch) {
      els.dialogOk.disabled = true;
      els.dialogInput.oninput = syncOk;
    } else {
      els.dialogOk.disabled = false;
      els.dialogInput.oninput = null;
    }
    els.dialog.hidden = false;
    if (usingSelect && els.dialogSelect) {
      els.dialogSelect.focus();
    } else if (!els.dialogInput.hidden) {
      els.dialogInput.focus();
      if (value !== '') els.dialogInput.select();
    } else {
      els.dialogOk.focus();
    }
    const finish = (result) => {
      els.dialog.hidden = true;
      els.dialogForm.onsubmit = null;
      els.dialogCancel.onclick = null;
      els.dialogInput.oninput = null;
      els.dialogSelect.hidden = true;
      els.dialogSelect.innerHTML = '';
      els.dialogOk.disabled = false;
      resolve(result);
    };
    els.dialogForm.onsubmit = (ev) => {
      ev.preventDefault();
      if (usingSelect) finish(els.dialogSelect.value);
      else if (els.dialogInput.hidden) finish(true);
      else if (needsMatch && els.dialogInput.value !== confirmMatch) return;
      else finish(els.dialogInput.value.trim());
    };
    els.dialogCancel.onclick = () => finish(null);
  });
}

function findNode(nodes, id) {
  for (const node of nodes) {
    if (node.id === id) return node;
    const hit = findNode(node.children || [], id);
    if (hit) return hit;
  }
  return null;
}

function firstSelectableNoteId(nodes) {
  for (const node of nodes || []) {
    if (node.type === 'group') {
      const hit = firstSelectableNoteId(node.children);
      if (hit) return hit;
      continue;
    }
    return node.id;
  }
  return null;
}

function kbHasDocuments() {
  return !!firstSelectableNoteId(state.tree);
}

const TABLE_ROW_MIN_HEIGHT = 36;
const TABLE_COL_MIN_WIDTH = 120;
const TABLE_ACTION_COL_WIDTH = 44;
if (typeof window !== 'undefined') {
  window.__TABLE_COL_MIN_WIDTH = TABLE_COL_MIN_WIDTH;
}

function findTableRowState(rowId) {
  return rowId && state.table ? state.table.rows.find((r) => r.id === rowId) : null;
}

function measureTextareaContentPx(ta) {
  const prev = ta.style.height;
  ta.style.height = 'auto';
  const h = Math.max(TABLE_ROW_MIN_HEIGHT, ta.scrollHeight);
  ta.style.height = prev;
  return h;
}

function effectiveTableRowMinHeight(tr, row) {
  let contentH = TABLE_ROW_MIN_HEIGHT;
  tr.querySelectorAll('textarea.cell-input').forEach((el) => {
    contentH = Math.max(contentH, measureTextareaContentPx(el));
  });
  const manual = row && row.height != null ? Number(row.height) : 0;
  return Math.max(TABLE_ROW_MIN_HEIGHT, contentH, Number.isFinite(manual) ? manual : 0);
}

function tableRowResizeBaseline(tr, rowId) {
  const rowState = findTableRowState(rowId);
  const td = tr.querySelector('td');
  const domH = Math.max(
    TABLE_ROW_MIN_HEIGHT,
    Math.round(td?.getBoundingClientRect().height || tr.getBoundingClientRect().height)
  );
  const manual =
    rowState && rowState.height != null && Number.isFinite(Number(rowState.height))
      ? Math.max(TABLE_ROW_MIN_HEIGHT, Math.round(Number(rowState.height)))
      : null;
  if (manual != null) {
    if (Math.abs(domH - manual) > 2) {
      applyTableRowMinHeight(tr, manual);
      stretchTextareasInRow(tr, manual);
    }
    return manual;
  }
  return domH;
}

function applyTableRowMinHeight(tr, px) {
  if (!tr) return;
  const h = Math.max(TABLE_ROW_MIN_HEIGHT, Math.round(px)) + 'px';
  tr.querySelectorAll('td').forEach((td) => {
    td.style.minHeight = h;
    td.style.height = h;
  });
}

function stretchTextareasInRow(tr, targetPx) {
  if (!tr) return;
  const capped =
    targetPx != null && Number.isFinite(Number(targetPx)) ? Math.round(Number(targetPx)) : null;
  tr.querySelectorAll('textarea.cell-input').forEach((ta) => {
    const td = ta.closest('td');
    if (!td) return;
    if (capped != null) {
      ta.style.height = Math.max(TABLE_ROW_MIN_HEIGHT, capped) + 'px';
      return;
    }
    ta.style.height = 'auto';
    const contentH = Math.max(TABLE_ROW_MIN_HEIGHT, ta.scrollHeight);
    const tdH = td.offsetHeight;
    ta.style.height = Math.max(contentH, tdH) + 'px';
  });
}

function syncTableRowHeight(tr) {
  if (!tr) return;
  const rowId = tr.dataset.rowId;
  const row = findTableRowState(rowId);
  const manual =
    row && row.height != null && Number.isFinite(Number(row.height))
      ? Math.max(TABLE_ROW_MIN_HEIGHT, Math.round(Number(row.height)))
      : null;
  const h = effectiveTableRowMinHeight(tr, row);
  applyTableRowMinHeight(tr, h);
  if (manual != null && h <= manual) {
    stretchTextareasInRow(tr, manual);
  } else {
    stretchTextareasInRow(tr);
  }
}

function syncTextCellHeight(ta) {
  syncTableRowHeight(ta.closest('tr'));
}

function tableRowLayoutWidth(tr) {
  if (!tr) return 0;
  const rect = tr.getBoundingClientRect().width;
  if (rect > 0) return Math.round(rect);
  const table = tr.closest('table');
  if (table) {
    const tw = table.getBoundingClientRect().width;
    if (tw > 0) return Math.round(tw);
    const wrap = table.closest('#table-wrap');
    if (wrap) {
      const ww = wrap.getBoundingClientRect().width;
      if (ww > 0) return Math.round(ww);
    }
  }
  return 0;
}

function syncTableRowResizeHandles(table) {
  if (!table) return;
  table.querySelectorAll('.row-resize-handle').forEach((handle) => {
    const tr = handle.closest('tr');
    const w = tableRowLayoutWidth(tr);
    if (w > 0) handle.style.width = w + 'px';
  });
}

function applyTableColumnWidth(table, colIdx, w) {
  if (!table || colIdx < 0) return;
  const px = Math.max(TABLE_COL_MIN_WIDTH, Math.round(w));
  const colgroup = table.querySelector('colgroup');
  if (colgroup?.children[colIdx]) {
    colgroup.children[colIdx].style.width = px + 'px';
  }
  const apply = (cell) => {
    if (!cell) return;
    cell.style.width = px + 'px';
    cell.style.minWidth = px + 'px';
    cell.style.maxWidth = px + 'px';
    cell.style.boxSizing = 'border-box';
  };
  table.querySelectorAll('tr').forEach((tr) => apply(tr.children[colIdx]));
}

function tableColumnResizeBaseline(th, fieldId, view) {
  const fromConfig = view?.config?.columnWidths?.[fieldId];
  if (fromConfig != null && Number.isFinite(Number(fromConfig))) {
    return Math.max(TABLE_COL_MIN_WIDTH, Math.round(Number(fromConfig)));
  }
  const measured = Math.round(th.getBoundingClientRect().width);
  if (measured > 0) return Math.max(TABLE_COL_MIN_WIDTH, measured);
  return TABLE_COL_MIN_WIDTH;
}

function measureTableColumnWidthsFromDom(table) {
  const ths = table.querySelectorAll('thead th.th-col');
  const out = {};
  if (!state.table?.fields) return out;
  state.table.fields.forEach((field, idx) => {
    const th = ths[idx];
    if (!th) return;
    const w = Math.round(th.getBoundingClientRect().width);
    if (w > 0) out[field.id] = Math.max(TABLE_COL_MIN_WIDTH, w);
  });
  return out;
}

function allTableColumnWidthsAnchored(view) {
  const widths = view?.config?.columnWidths;
  if (!widths || !state.table?.fields) return false;
  return state.table.fields.every(
    (field) => widths[field.id] != null && Number.isFinite(Number(widths[field.id]))
  );
}

function syncTableLayoutWidthFromAnchors(table, view) {
  if (!table) return;
  const v = view || activeTableView();
  if (!allTableColumnWidthsAnchored(v)) return;
  const widths = v.config.columnWidths;
  let sum = 0;
  for (const field of state.table.fields) {
    sum += Math.max(TABLE_COL_MIN_WIDTH, Math.round(Number(widths[field.id])));
  }
  const total = sum + TABLE_ACTION_COL_WIDTH;
  table.style.width = total + 'px';
  table.style.minWidth = total + 'px';
  const colgroup = table.querySelector('colgroup');
  const actionCol = colgroup?.lastElementChild;
  if (actionCol) {
    actionCol.style.width = TABLE_ACTION_COL_WIDTH + 'px';
    actionCol.style.minWidth = TABLE_ACTION_COL_WIDTH + 'px';
  }
}

function anchorTableColumnWidthsFromDom(table, view) {
  if (!table || !state.table?.fields) return;
  const v = view || activeTableView();
  if (!v) return;
  if (!v.config) v.config = {};
  if (!v.config.columnWidths) v.config.columnWidths = {};
  const measured = measureTableColumnWidthsFromDom(table);
  for (const field of state.table.fields) {
    if (measured[field.id] != null) {
      v.config.columnWidths[field.id] = measured[field.id];
    }
  }
  syncTableColumnWidthsFromView(table, v);
  syncTableLayoutWidthFromAnchors(table, v);
}

/** 宽表或列被压低于最小时：全列锚定到合法宽度，表总宽可横向滚动。 */
function ensureTableColumnsMeetMinWidth(table, view) {
  if (!table || !state.table?.fields?.length) return;
  const v = view || activeTableView();
  if (!v) return;
  const ths = table.querySelectorAll('thead th.th-col');
  const minTotal =
    state.table.fields.length * TABLE_COL_MIN_WIDTH + TABLE_ACTION_COL_WIDTH;
  const wrapW = els.tableWrap?.getBoundingClientRect().width || 0;
  let anyBelowMin = false;
  ths.forEach((th) => {
    const w = Math.round(th.getBoundingClientRect().width);
    if (w > 0 && w < TABLE_COL_MIN_WIDTH - 1) anyBelowMin = true;
  });
  if (!anyBelowMin && minTotal <= wrapW + 1) return;

  if (!v.config) v.config = {};
  if (!v.config.columnWidths) v.config.columnWidths = {};
  state.table.fields.forEach((field, idx) => {
    const th = ths[idx];
    const measured = th ? Math.round(th.getBoundingClientRect().width) : 0;
    const fromConfig = v.config.columnWidths[field.id];
    const w = Math.max(
      TABLE_COL_MIN_WIDTH,
      fromConfig != null && Number.isFinite(Number(fromConfig))
        ? Math.round(Number(fromConfig))
        : 0,
      measured > 0 ? measured : 0
    );
    v.config.columnWidths[field.id] = w;
  });
  syncTableColumnWidthsFromView(table, v);
  syncTableLayoutWidthFromAnchors(table, v);
}

function syncTableColumnWidthsFromView(table, view) {
  if (!table || !state.table?.fields) return;
  const v = view || activeTableView();
  const widths = v?.config?.columnWidths;
  if (!widths) return;
  state.table.fields.forEach((field, idx) => {
    const w = widths[field.id];
    if (w != null && Number.isFinite(Number(w))) {
      applyTableColumnWidth(table, idx, Number(w));
    }
  });
  syncTableLayoutWidthFromAnchors(table, v);
}

function syncAllTableTextCellHeights() {
  const table = els.tableWrap && els.tableWrap.querySelector('.data-table');
  if (!table) return;
  const v = activeTableView();
  syncTableColumnWidthsFromView(table, v);
  table.querySelectorAll('tbody tr').forEach((tr) => syncTableRowHeight(tr));
  syncTableRowResizeHandles(table);
  syncTableColumnWidthsFromView(table, v);
}

function attachTableRowResize(tr, row) {
  tr.dataset.rowId = row.id;
  if (row.height != null && Number.isFinite(Number(row.height))) {
    applyTableRowMinHeight(tr, Number(row.height));
  }
  const hostTd = tr.querySelector('td');
  if (!hostTd) return;
  hostTd.classList.add('row-resize-host');
  const handle = document.createElement('div');
  handle.className = 'row-resize-handle';
  handle.title = '拖动调整行高';
  const syncHandleWidth = () => {
    const w = tableRowLayoutWidth(tr);
    if (w > 0) handle.style.width = w + 'px';
  };
  syncHandleWidth();
  handle.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    const pid = ev.pointerId;
    const startY = ev.clientY;
    const rowId = tr.dataset.rowId || row.id;
    const startH = tableRowResizeBaseline(tr, rowId);
    tr.classList.add('row-resizing');
    document.body.style.cursor = 'row-resize';
    document.body.style.userSelect = 'none';
    try {
      handle.setPointerCapture(ev.pointerId);
    } catch {
      /* synthetic events in tests may not support capture */
    }
    let previewH = startH;
    const finish = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      try {
        handle.releasePointerCapture(pid);
      } catch {
        /* ignore */
      }
      tr.classList.remove('row-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      const finalH = Math.max(TABLE_ROW_MIN_HEIGHT, Math.round(previewH));
      const rowState = findTableRowState(rowId);
      if (rowState) rowState.height = finalH;
      row.height = finalH;
      applyTableRowMinHeight(tr, finalH);
      stretchTextareasInRow(tr, finalH);
      persistRowHeight(rowId, finalH);
    };
    const onMove = (e) => {
      if (e.pointerId !== pid) return;
      previewH = Math.max(TABLE_ROW_MIN_HEIGHT, Math.round(startH + (e.clientY - startY)));
      applyTableRowMinHeight(tr, previewH);
      stretchTextareasInRow(tr, previewH);
    };
    const onUp = (e) => {
      if (e.pointerId !== pid) return;
      previewH = Math.max(TABLE_ROW_MIN_HEIGHT, Math.round(startH + (e.clientY - startY)));
      finish();
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  });
  hostTd.append(handle);
  syncHandleWidth();
}

function tableCellValueEditor(td) {
  if (!td) return null;
  return td.querySelector('textarea.cell-input') || td.querySelector('input.cell-input');
}

function tableCellDomValue(rowId, fieldId) {
  const table = els.tableWrap && els.tableWrap.querySelector('.data-table');
  if (!table) return null;
  const td = table.querySelector(
    'tbody td[data-row-id="' + rowId + '"][data-field-id="' + fieldId + '"]'
  );
  if (!td) return null;
  const input = tableCellValueEditor(td);
  if (!input) return null;
  if (input.type === 'checkbox') return input.checked;
  return input.value;
}

function syncActiveTableCellToState() {
  if (!state.table) return;
  const active = document.activeElement;
  if (!active || !active.classList || !active.classList.contains('cell-input')) return;
  const td = active.closest('td');
  if (!td || !td.dataset.rowId || !td.dataset.fieldId) return;
  const row = state.table.rows.find((r) => r.id === td.dataset.rowId);
  if (!row) return;
  row.cells[td.dataset.fieldId] = active.type === 'checkbox' ? active.checked : active.value;
}

function patchTableCellEditors(updates) {
  if (!updates.length) return;
  const visRows = sortedFilteredRows();
  const table = els.tableWrap && els.tableWrap.querySelector('.data-table');
  if (!table) return;
  const trs = table.querySelectorAll('tbody tr');
  for (const u of updates) {
    const rIdx = visRows.findIndex((r) => r.id === u.row.id);
    const fIdx = state.table.fields.findIndex((f) => f.id === u.field.id);
    const td = trs[rIdx] && trs[rIdx].querySelectorAll('td')[fIdx];
    const input = tableCellValueEditor(td);
    if (input) {
      const s = u.value == null ? '' : String(u.value);
      input.value = s;
      if (input.tagName === 'TEXTAREA') syncTextCellHeight(input);
    }
  }
  paintTableSelection();
}

function descendantIds(node) {
  const ids = new Set();
  const walk = (n) => {
    for (const child of n.children || []) {
      ids.add(child.id);
      walk(child);
    }
  };
  walk(node);
  return ids;
}

const ATT_LIST_VIRTUAL_THRESHOLD = 100;
const ATT_LIST_PAGE = 80;
let attListShown = ATT_LIST_PAGE;

function renderAttachments() {
  if (!els.attachmentsPanel || !els.attachmentsList) return;
  const note = state.note;
  const list = (note && note.attachments) || [];
  const show = !!(note && list.length);
  els.attachmentsPanel.hidden = !show;
  els.attachmentsList.innerHTML = '';
  if (!show) {
    attListShown = ATT_LIST_PAGE;
    return;
  }
  const virtual = list.length > ATT_LIST_VIRTUAL_THRESHOLD;
  const slice = virtual ? list.slice(0, attListShown) : list;
  for (const att of slice) {
    const li = document.createElement('li');
    const link = document.createElement('a');
    link.href = '/api/attachments/' + encodeURIComponent(att.id);
    link.download = att.name || '';
    link.textContent = att.name || att.id;
    link.title = '下载原件';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'att-del';
    del.textContent = '删除';
    del.addEventListener('click', () => deleteAttachment(att.id));
    li.append(link, del);
    els.attachmentsList.appendChild(li);
  }
  if (virtual && attListShown < list.length) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'hint';
    btn.textContent = `加载更多（${list.length - attListShown}）`;
    btn.addEventListener('click', () => {
      attListShown = Math.min(list.length, attListShown + ATT_LIST_PAGE);
      renderAttachments();
    });
    li.appendChild(btn);
    els.attachmentsList.appendChild(li);
  }
}

const MERMAID_RENDER_DELAY = 280;
const MERMAID_TYPE_ITEMS = [
  ['flowchart', '流程图'],
  ['sequence', '时序图'],
  ['mindmap', '思维导图'],
  ['gantt', '甘特图'],
  ['state', '状态图'],
];
const MERMAID_SAMPLES = {
  flowchart: `flowchart TD
    A[开始] --> B{判断}
    B -->|是| C[完成]
    B -->|否| D[重试]`,
  sequence: `sequenceDiagram
    participant U as 用户
    participant S as 系统
    U->>S: 请求
    S-->>U: 响应`,
  mindmap: `mindmap
  root((主题))
    分支A
      要点一
    分支B
      要点二`,
  gantt: `gantt
    title 项目计划
    dateFormat YYYY-MM-DD
    section 阶段一
    任务A :a1, 2026-01-01, 7d`,
  state: `stateDiagram-v2
    [*] --> 待处理
    待处理 --> 进行中 : 开始
    进行中 --> 已完成`,
};

let mermaidLibReady = false;
let mermaidRenderTimer = null;
let mermaidRenderGen = 0;
let mermaidRenderNonce = 0;

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function findMermaidBlocksFromSource(src) {
  const lines = String(src || '').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    if (/^```\s*mermaid\s*$/i.test(String(lines[i]).trim())) {
      const start = i;
      i++;
      const body = [];
      while (i < lines.length && !/^```\s*$/.test(String(lines[i]).trim())) {
        body.push(lines[i]);
        i++;
      }
      const end = i < lines.length ? i : lines.length - 1;
      if (i < lines.length) i++;
      out.push({ startLine: start, endLine: end, source: body.join('\n') });
      continue;
    }
    i++;
  }
  return out;
}

function transformMermaidPreviewHtml(html, src) {
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  const metas = findMermaidBlocksFromSource(src);
  const codes = wrap.querySelectorAll('pre > code.language-mermaid');
  codes.forEach((code, idx) => {
    const pre = code.parentElement;
    if (!pre) return;
    const meta = metas[idx] || {};
    const div = document.createElement('div');
    div.className = 'mermaid-chart-block';
    div.dataset.mermaidIdx = String(idx);
    const fromSrc = meta.source != null ? String(meta.source) : '';
    const fromCode = (code.textContent || '').replace(/\n$/, '');
    div.dataset.mermaidSource = fromSrc !== '' ? fromSrc : fromCode;
    div.dataset.mermaidPending = '1';
    if (meta.startLine != null) div.dataset.lineStart = String(meta.startLine);
    if (meta.endLine != null) div.dataset.lineEnd = String(meta.endLine);
    div.title = '点击编辑图表';
    pre.replaceWith(div);
  });
  return wrap.innerHTML;
}

function initMermaidLib() {
  if (mermaidLibReady || typeof mermaid === 'undefined') return;
  mermaidLibReady = true;
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'loose',
    theme: 'neutral',
    fontFamily:
      '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  });
}

function scheduleMermaidRender() {
  if (typeof mermaid === 'undefined') return;
  clearTimeout(mermaidRenderTimer);
  mermaidRenderTimer = setTimeout(() => {
    renderMermaidInPreview().catch(() => {});
  }, MERMAID_RENDER_DELAY);
}

async function renderMermaidInPreview() {
  if (typeof mermaid === 'undefined') return;
  initMermaidLib();
  const blocks = mdHtmlRoot().querySelectorAll('.mermaid-chart-block');
  const gen = ++mermaidRenderGen;
  for (const el of blocks) {
    if (el.classList.contains('mermaid-editing')) continue;
    if (gen !== mermaidRenderGen) return;
    const src = String(el.dataset.mermaidSource || '').trim();
    const idx = el.dataset.mermaidIdx || '0';
    const renderId = 'mm-' + idx + '-' + gen + '-' + ++mermaidRenderNonce;
    el.classList.remove('mermaid-chart-error');
    try {
      const stale = document.getElementById(renderId);
      if (stale) stale.remove();
      const out = await mermaid.render(renderId, src || 'flowchart TD\n  Z[空]');
      if (gen !== mermaidRenderGen) return;
      el.innerHTML = out.svg;
      if (typeof out.bindFunctions === 'function') out.bindFunctions(el);
      el.removeAttribute('data-mermaid-pending');
    } catch (err) {
      if (gen !== mermaidRenderGen) return;
      document.getElementById(renderId)?.remove();
      el.classList.add('mermaid-chart-error');
      el.innerHTML =
        '<p class="mermaid-err-title">无法渲染图表</p>' +
        '<p class="mermaid-err-detail">' + escapeHtml(err.message || String(err)) + '</p>';
      el.removeAttribute('data-mermaid-pending');
    }
  }
}

function replaceMermaidBlockBody(src, blockIndex, newBody) {
  const blocks = findMermaidBlocksFromSource(src);
  const block = blocks[blockIndex];
  if (!block) return src;
  const lines = src.split('\n');
  const inner = String(newBody ?? '').split('\n');
  const next = [...lines.slice(0, block.startLine + 1), ...inner, ...lines.slice(block.endLine)];
  return next.join('\n');
}

function focusMermaidSourceBlock(el) {
  flushMarkdownFromEditor();
  const start = parseInt(el.dataset.lineStart, 10);
  if (Number.isNaN(start)) return;
  focusBodyLine(start, 0);
}

function mermaidChartBlockByIdx(idx, preferred) {
  const root = mdHtmlRoot();
  if (!root) return preferred || null;
  const blocks = root.querySelectorAll('.mermaid-chart-block');
  if (!Number.isFinite(idx) || idx < 0) return preferred || blocks[0] || null;
  const live = blocks[idx];
  if (live && live.isConnected) return live;
  if (preferred && preferred.isConnected) return preferred;
  return live || preferred || null;
}

function restoreMermaidChartBlockEl(el) {
  if (!el) return;
  el.classList.remove('mermaid-editing');
  el.querySelectorAll('.mermaid-editor-host, .diagram-editor-actions').forEach((n) => n.remove());
  el.title = '点击编辑图表';
  delete el.dataset.mermaidClickBound;
  if (!el.classList.contains('mermaid-chart-error')) {
    el.innerHTML = '';
    el.dataset.mermaidPending = '1';
  }
}

function scrubMermaidEditorChromeInRoot() {
  const root = mdHtmlRoot();
  if (!root) return;
  const activeEl = state.mermaidEditor && state.mermaidEditor.el;
  root.querySelectorAll('.mermaid-chart-block').forEach((block) => {
    const chrome = block.querySelector('.mermaid-editor-host, .diagram-editor-actions');
    if (!chrome && !block.classList.contains('mermaid-editing')) return;
    if (activeEl && block === activeEl && block.classList.contains('mermaid-editing')) return;
    restoreMermaidChartBlockEl(block);
  });
}

function wireMermaidEditorAction(btn, save) {
  btn.setAttribute('contenteditable', 'false');
  btn.addEventListener(
    'mousedown',
    (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    },
    true
  );
  btn.addEventListener(
    'click',
    (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      exitMermaidEditorToBody(!!save);
    },
    true
  );
}

function commitMermaidEditor(save) {
  if (!state.mermaidEditor) return;
  const { el, idx, textarea } = state.mermaidEditor;
  const blockEl = mermaidChartBlockByIdx(idx, el);
  let didSave = false;
  if (save && textarea && blockEl) {
    try {
      const newSrc = textarea.value;
      const md = flushMarkdownFromEditor();
      els.body.value = replaceMermaidBlockBody(md, idx, newSrc);
      blockEl.dataset.mermaidSource = newSrc;
      scheduleSave();
      didSave = true;
    } catch (err) {
      toast(err.message || '图表保存失败');
    }
  }
  state.mermaidEditor = null;
  if (blockEl) restoreMermaidChartBlockEl(blockEl);
  scrubMermaidEditorChromeInRoot();
  bindMermaidPreviewClicks();
  scheduleMermaidRender();
  if (didSave) syncMdAfterBodyMutation();
}

function focusAfterMermaidBlock(mermaidIdx, preferredBlock) {
  flushMarkdownFromEditor();
  if (wysiwygActive()) {
    ensureWysiwygTypingTail(els.mdWysiwyg);
    const el = mermaidChartBlockByIdx(mermaidIdx, preferredBlock);
    if (el) {
      if (typeof MdWysiwyg !== 'undefined' && MdWysiwyg.focusTypingAfterWidget) {
        MdWysiwyg.focusTypingAfterWidget(el, true);
      }
      els.mdWysiwyg.focus();
    }
    return;
  }
  const metas = findMermaidBlocksFromSource(els.body.value);
  const meta = metas[mermaidIdx];
  let lines = els.body.value.split('\n');
  let cursorLine =
    meta && meta.endLine != null ? meta.endLine + 1 : Math.max(0, lines.length - 1);
  if (cursorLine >= lines.length) {
    lines.push('');
    els.body.value = lines.join('\n');
    onEdit();
  } else if (lines[cursorLine] && lines[cursorLine].trim() !== '') {
    lines.splice(cursorLine, 0, '');
    els.body.value = lines.join('\n');
    onEdit();
  }
  focusBodyLine(cursorLine, 0);
}

function scheduleFocusAfterMermaidBlock(mermaidIdx, preferredBlock) {
  const run = () => {
    if (wysiwygActive() && typeof MdWysiwyg !== 'undefined' && !MdWysiwyg.isRenderComplete()) {
      requestAnimationFrame(run);
      return;
    }
    focusAfterMermaidBlock(mermaidIdx, preferredBlock);
  };
  requestAnimationFrame(() => requestAnimationFrame(run));
}

function exitMermaidEditorToBody(save) {
  if (!state.mermaidEditor) return;
  const idx = state.mermaidEditor.idx;
  const blockRef = state.mermaidEditor.el;
  commitMermaidEditor(!!save);
  state.mermaidSuppressOpenUntil = performance.now() + 600;
  scheduleFocusAfterMermaidBlock(idx, blockRef);
}

function openMermaidEditor(el) {
  if (!wysiwygActive()) {
    focusMermaidSourceBlock(el);
    return;
  }
  const idx = parseInt(el.dataset.mermaidIdx, 10);
  commitMermaidEditor(false);
  const blockEl = mermaidChartBlockByIdx(idx, el);
  if (!blockEl) return;
  const snapshot = String(blockEl.dataset.mermaidSource || '');
  blockEl.contentEditable = 'false';
  blockEl.classList.add('mermaid-editing');
  blockEl.classList.remove('mermaid-chart-error');
  blockEl.innerHTML = '';
  blockEl.title = '编辑图表源码';

  const host = document.createElement('div');
  host.className = 'mermaid-editor-host';
  host.setAttribute('contenteditable', 'false');
  const ta = document.createElement('textarea');
  ta.className = 'mermaid-source-input';
  ta.value = snapshot;
  ta.setAttribute('spellcheck', 'false');
  ta.rows = 10;
  host.appendChild(ta);
  blockEl.appendChild(host);

  const actions = document.createElement('div');
  actions.className = 'diagram-editor-actions';
  actions.setAttribute('contenteditable', 'false');
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'btn btn-primary btn-sm';
  done.textContent = '完成';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-secondary btn-sm';
  cancel.textContent = '取消';
  actions.append(done, cancel);
  blockEl.appendChild(actions);

  state.mermaidEditor = { el: blockEl, idx, textarea: ta, snapshot };
  wireMermaidEditorAction(done, true);
  wireMermaidEditorAction(cancel, false);
  ta.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      exitMermaidEditorToBody(false);
    }
  });
  requestAnimationFrame(() => {
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  });
}

function bindMermaidPreviewClicks() {
  mdHtmlRoot().querySelectorAll('.mermaid-chart-block').forEach((el) => {
    if (el.dataset.mermaidClickBound) return;
    el.dataset.mermaidClickBound = '1';
    el.addEventListener('click', (ev) => {
      if (ev.target.closest('.diagram-editor-actions') || el.classList.contains('mermaid-editing')) return;
      if (performance.now() < state.mermaidSuppressOpenUntil) {
        ev.preventDefault();
        ev.stopPropagation();
        if (wysiwygActive() && typeof MdWysiwyg !== 'undefined' && MdWysiwyg.focusTypingAfterWidget) {
          MdWysiwyg.focusTypingAfterWidget(el, true);
          els.mdWysiwyg.focus();
        }
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      openMermaidEditor(el);
    });
  });
}

function diagramCore() {
  return typeof DiagramCore !== 'undefined' ? DiagramCore : null;
}

function wikilinkCore() {
  return typeof WikilinkCore !== 'undefined' ? WikilinkCore : null;
}

function flattenNoteNodes(nodes, acc = []) {
  for (const node of nodes || []) {
    if (node.type === 'group') {
      flattenNoteNodes(node.children, acc);
      continue;
    }
    if (node.type === 'table' || node.type === 'board') continue;
    acc.push(node);
    flattenNoteNodes(node.children, acc);
  }
  return acc;
}

function findNotesByTitle(title) {
  const want = String(title || '').trim();
  if (!want) return [];
  return flattenNoteNodes(state.tree).filter((n) => n.title === want);
}

function resolveWikiTitle(title) {
  return { exists: findNotesByTitle(title).length > 0 };
}

function transformWikilinkPreviewHtml(html) {
  const core = wikilinkCore();
  if (!core || !html) return html;
  return core.transformWikilinkHtml(html, resolveWikiTitle);
}

async function openOrCreateByTitle(title) {
  const want = String(title || '').trim();
  if (!want || !state.kb) return;
  const hits = findNotesByTitle(want);
  if (hits.length) {
    if (hits.length > 1) toast('存在多篇同名文档，已打开第一篇');
    await selectNote(hits[0].id);
    return;
  }
  try {
    await flushSave();
    const note = await api('/kbs/' + encodeURIComponent(state.kb) + '/notes', {
      method: 'POST',
      body: { title: want, parent: null, content: '' },
    });
    state.selectedId = note.id;
    state.note = note;
    state.dirty = false;
    await loadTree();
    showEditor(note);
  } catch (err) {
    toast(err.message);
  }
}

function bindWikiLinkClicks() {
  const host = els.markdownWrap || els.markdownPanes;
  if (!host || host.dataset.wikiClickBound) return;
  host.dataset.wikiClickBound = '1';
  host.addEventListener('click', (ev) => {
    const a = ev.target.closest('a.wiki-link[data-link-title]');
    if (!a || !mdHtmlRoot().contains(a)) return;
    ev.preventDefault();
    openOrCreateByTitle(a.dataset.linkTitle);
  });
}

let previewChromeTimer = null;
let lastTocHeadingsKey = '';
let lastTocNoteId = null;
const tocCollapsed = new Set();

function syncMdRightAsideChrome(show) {
  const on = !!show;
  if (els.markdownPanes) els.markdownPanes.classList.toggle('md-right-aside-on', on);
  if (!on) {
    if (els.previewToc) {
      els.previewToc.hidden = true;
      els.previewToc.innerHTML = '';
    }
    lastTocHeadingsKey = '';
  }
}

function schedulePreviewChromeUpdate() {
  clearTimeout(previewChromeTimer);
  previewChromeTimer = setTimeout(() => {
    previewChromeTimer = null;
    refreshMdHeadingNav();
  }, 300);
}

function buildHeadingTree(headings, slugs) {
  const root = { children: [] };
  const stack = [{ level: 0, node: root }];
  headings.forEach((h, i) => {
    const item = { heading: h, slug: slugs[i], children: [] };
    while (stack.length > 1 && stack[stack.length - 1].level >= h.level) stack.pop();
    stack[stack.length - 1].node.children.push(item);
    stack.push({ level: h.level, node: item });
  });
  return root.children;
}

function renderTocTreeNode(node, ul) {
  const hasKids = node.children.length > 0;
  const li = document.createElement('li');
  li.className = 'toc-tree-item toc-l' + node.heading.level;
  const row = document.createElement('div');
  row.className = 'toc-tree-row';
  if (hasKids) {
    const collapsed = tocCollapsed.has(node.slug);
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'toc-tree-toggle';
    toggle.setAttribute('aria-label', collapsed ? '展开' : '折叠');
    toggle.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    toggle.textContent = collapsed ? '▸' : '▾';
    toggle.addEventListener('click', (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (tocCollapsed.has(node.slug)) tocCollapsed.delete(node.slug);
      else tocCollapsed.add(node.slug);
      refreshMdHeadingNav({ force: true });
    });
    row.appendChild(toggle);
  } else {
    const spacer = document.createElement('span');
    spacer.className = 'toc-tree-toggle-spacer';
    spacer.setAttribute('aria-hidden', 'true');
    row.appendChild(spacer);
  }
  const a = document.createElement('a');
  a.href = '#' + node.slug;
  a.textContent = node.heading.text;
  a.addEventListener('click', (ev) => {
    ev.preventDefault();
    const target = mdHtmlRoot().querySelector('#' + CSS.escape(node.slug));
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  row.appendChild(a);
  li.appendChild(row);
  if (hasKids) {
    const childUl = document.createElement('ul');
    childUl.className = 'toc-tree-children';
    if (tocCollapsed.has(node.slug)) childUl.hidden = true;
    node.children.forEach((child) => renderTocTreeNode(child, childUl));
    li.appendChild(childUl);
  }
  ul.appendChild(li);
}

function renderPreviewToc(headings, slugs) {
  if (!els.previewToc) return;
  const tree = buildHeadingTree(headings, slugs);
  const ul = document.createElement('ul');
  ul.className = 'toc-tree-root';
  tree.forEach((node) => renderTocTreeNode(node, ul));
  els.previewToc.innerHTML = '';
  const title = document.createElement('p');
  title.className = 'preview-toc-title';
  title.textContent = '导航';
  els.previewToc.append(title, ul);
  els.previewToc.hidden = false;
}

function refreshMdHeadingNav(options) {
  const force = !!(options && options.force);
  const note = state.note;
  const blockMd = note && noteBlocksMarkdown(note);
  if (!note || blockMd || !state.kb || !wysiwygActive()) {
    syncMdRightAsideChrome(false);
    return;
  }
  const noteId = note.id;
  if (noteId !== lastTocNoteId) {
    tocCollapsed.clear();
    lastTocNoteId = noteId;
  }
  const headings = currentNoteHeadings();
  const key = JSON.stringify(headings);
  if (headings.length < 1) {
    lastTocHeadingsKey = '';
    syncMdRightAsideChrome(false);
    return;
  }
  if (!force && key === lastTocHeadingsKey && els.previewToc && !els.previewToc.hidden) return;
  lastTocHeadingsKey = key;
  syncMdRightAsideChrome(true);
  const slugs = injectPreviewHeadingIds(headings);
  renderPreviewToc(headings, slugs);
}

function transformDiagramPreviewHtml(html, src) {
  const core = diagramCore();
  if (!core) return html;
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  const metas = core.findDiagramBlocksFromSource(src);
  const codes = wrap.querySelectorAll('pre > code.language-diagram');
  codes.forEach((code, idx) => {
    const pre = code.parentElement;
    if (!pre) return;
    const meta = metas[idx] || {};
    const div = document.createElement('div');
    div.className = 'diagram-flow-block';
    div.dataset.diagramIdx = String(idx);
    div.dataset.diagramSource = code.textContent || '';
    if (meta.startLine != null) div.dataset.lineStart = String(meta.startLine);
    if (meta.endLine != null) div.dataset.lineEnd = String(meta.endLine);
    div.title = '点击编辑流程图';
    pre.replaceWith(div);
  });
  return wrap.innerHTML;
}

function renderDiagramInPreview() {
  const core = diagramCore();
  if (!core) return;
  mdHtmlRoot().querySelectorAll('.diagram-flow-block').forEach((el) => {
    if (el.classList.contains('diagram-editing')) return;
    const parsed = core.parseDiagramJson(el.dataset.diagramSource);
    el.classList.remove('diagram-flow-error');
    if (!parsed.ok) {
      el.classList.add('diagram-flow-error');
      el.innerHTML =
        '<p class="diagram-err-title">无法渲染流程图</p>' +
        '<p class="diagram-err-detail">' + escapeHtml(parsed.error || '数据无效') + '</p>';
      el.title = '点击定位到源码';
      return;
    }
    el.innerHTML = core.renderDiagramToSvg(parsed.model);
    el.title = '点击编辑流程图';
  });
}

function focusBodyLine(lineIdx, col = 0) {
  flushMarkdownFromEditor();
  const lines = els.body.value.split('\n');
  if (!lines.length) return;
  lineIdx = Math.max(0, Math.min(lineIdx, lines.length - 1));
  if (wysiwygActive()) {
    ensureWysiwygTypingTail(els.mdWysiwyg);
    const kids = [...els.mdWysiwyg.children];
    let target = kids[lineIdx] || kids[kids.length - 1];
    if (!target) {
      const p = document.createElement('p');
      p.innerHTML = '<br>';
      els.mdWysiwyg.appendChild(p);
      target = p;
    }
    if (typeof MdWysiwyg !== 'undefined') MdWysiwyg.focusCaret(target, col > 0);
    els.mdWysiwyg.focus();
    state.formatLine = null;
    state.lineHover = lineIdx;
    positionLineGutter(lineIdx);
    return;
  }
  let pos = 0;
  for (let i = 0; i < lineIdx; i++) pos += lines[i].length + 1;
  const colSafe = Math.min(Math.max(0, col), (lines[lineIdx] || '').length);
  pos += colSafe;
  els.body.focus();
  els.body.setSelectionRange(pos, pos);
  const { lineHeight } = getLineMetrics(els.body);
  els.body.scrollTop = Math.max(0, lineIdx * lineHeight - els.body.clientHeight / 3);
  state.formatLine = null;
  state.lineHover = lineIdx;
  positionLineGutter(lineIdx);
}

function blurDiagramEditorSurface() {
  const ae = document.activeElement;
  if (ae && typeof ae.blur === 'function') {
    const inHost =
      ae.closest &&
      (ae.closest('.diagram-editor-host') ||
        ae.closest('.x6-graph') ||
        (state.diagramEditor && state.diagramEditor.el && state.diagramEditor.el.contains(ae)));
    if (inHost) ae.blur();
  }
}

function focusAfterDiagramBlock(diagramIdx, preferredBlock) {
  const core = diagramCore();
  if (!core) return;
  flushMarkdownFromEditor();
  if (wysiwygActive()) {
    ensureWysiwygTypingTail(els.mdWysiwyg);
    const el = diagramFlowBlockByIdx(diagramIdx, preferredBlock);
    if (el) {
      if (typeof MdWysiwyg !== 'undefined' && MdWysiwyg.focusTypingAfterWidget) {
        MdWysiwyg.focusTypingAfterWidget(el, true);
      }
      blurDiagramEditorSurface();
      els.mdWysiwyg.focus();
    }
    return;
  }
  const metas = core.findDiagramBlocksFromSource(els.body.value);
  const meta = metas[diagramIdx];
  let lines = els.body.value.split('\n');
  let cursorLine =
    meta && meta.endLine != null ? meta.endLine + 1 : Math.max(0, lines.length - 1);
  if (cursorLine >= lines.length) {
    lines.push('');
    els.body.value = lines.join('\n');
    onEdit();
  } else if (lines[cursorLine] && lines[cursorLine].trim() !== '') {
    lines.splice(cursorLine, 0, '');
    els.body.value = lines.join('\n');
    onEdit();
  }
  focusBodyLine(cursorLine, 0);
}

function focusDiagramSourceBlock(el) {
  const start = parseInt(el.dataset.lineStart, 10);
  if (Number.isNaN(start)) return;
  const lines = els.body.value.split('\n');
  const col = Math.min(0, (lines[start] || '').length);
  focusBodyLine(start, col);
}

function scheduleFocusAfterDiagramBlock(diagramIdx, preferredBlock) {
  const run = () => {
    if (wysiwygActive() && typeof MdWysiwyg !== 'undefined' && !MdWysiwyg.isRenderComplete()) {
      requestAnimationFrame(run);
      return;
    }
    blurDiagramEditorSurface();
    focusAfterDiagramBlock(diagramIdx, preferredBlock);
  };
  requestAnimationFrame(() => requestAnimationFrame(run));
}

function exitDiagramEditorToBody(save) {
  if (!state.diagramEditor) return;
  const idx = state.diagramEditor.idx;
  const blockRef = state.diagramEditor.el;
  commitDiagramEditor(!!save);
  state.diagramSuppressOpenUntil = performance.now() + 600;
  scheduleFocusAfterDiagramBlock(idx, blockRef);
}

function diagramFlowBlockByIdx(idx, preferred) {
  const root = mdHtmlRoot();
  if (!root) return preferred || null;
  const blocks = root.querySelectorAll('.diagram-flow-block');
  if (!Number.isFinite(idx) || idx < 0) return preferred || blocks[0] || null;
  const live = blocks[idx];
  if (live && live.isConnected) return live;
  if (preferred && preferred.isConnected) return preferred;
  return live || preferred || null;
}

function scrubDiagramEditorChromeInRoot() {
  const root = mdHtmlRoot();
  if (!root) return;
  const activeEl = state.diagramEditor && state.diagramEditor.el;
  root.querySelectorAll('.diagram-flow-block').forEach((block) => {
    const chrome = block.querySelector('.diagram-editor-host, .diagram-editor-actions');
    if (!chrome && !block.classList.contains('diagram-editing')) return;
    if (activeEl && block === activeEl && block.classList.contains('diagram-editing')) return;
    restoreDiagramFlowBlockEl(block);
  });
}

function wireDiagramEditorAction(btn, save) {
  btn.setAttribute('contenteditable', 'false');
  btn.addEventListener(
    'mousedown',
    (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
    },
    true
  );
  btn.addEventListener(
    'click',
    (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      exitDiagramEditorToBody(!!save);
    },
    true
  );
}

function restoreDiagramFlowBlockEl(el) {
  if (!el) return;
  el.classList.remove('diagram-editing');
  el.querySelectorAll('.diagram-editor-host, .diagram-editor-actions').forEach((n) => n.remove());
  const core = diagramCore();
  if (!core) return;
  const parsed = core.parseDiagramJson(el.dataset.diagramSource || '');
  el.classList.remove('diagram-flow-error');
  if (!parsed.ok) {
    el.classList.add('diagram-flow-error');
    el.innerHTML =
      '<p class="diagram-err-title">无法渲染流程图</p>' +
      '<p class="diagram-err-detail">' + escapeHtml(parsed.error || '数据无效') + '</p>';
    el.title = '点击定位到源码';
    return;
  }
  el.innerHTML = core.renderDiagramToSvg(parsed.model);
  el.title = '点击编辑流程图';
  delete el.dataset.diagramClickBound;
}

function commitDiagramEditor(save) {
  if (!state.diagramEditor) return;
  const { el, idx, editor } = state.diagramEditor;
  const blockEl = diagramFlowBlockByIdx(idx, el);
  const core = diagramCore();
  let didSave = false;
  if (save && core && editor) {
    try {
      const json = core.serializeDiagram(editor.getModel());
      const md = flushMarkdownFromEditor();
      els.body.value = core.replaceDiagramBlockBody(md, idx, json);
      if (blockEl) blockEl.dataset.diagramSource = json;
      scheduleSave();
      didSave = true;
    } catch (err) {
      toast(err.message || '流程图保存失败');
    }
  }
  if (editor) {
    try {
      editor.dispose();
    } catch (_) {}
  }
  state.diagramEditor = null;
  restoreDiagramFlowBlockEl(blockEl);
  scrubDiagramEditorChromeInRoot();
  bindDiagramPreviewClicks();
  if (didSave) syncMdAfterBodyMutation();
}

function openDiagramEditor(el) {
  const core = diagramCore();
  if (!core || typeof DiagramEditor === 'undefined' || !window.X6) {
    toast('流程图编辑器未加载');
    return;
  }
  const idx = parseInt(el.dataset.diagramIdx, 10);
  const parsed = core.parseDiagramJson(el.dataset.diagramSource);
  if (!parsed.ok) {
    focusDiagramSourceBlock(el);
    return;
  }
  commitDiagramEditor(false);
  const blockEl = diagramFlowBlockByIdx(idx, el);
  if (!blockEl) return;
  blockEl.contentEditable = 'false';
  blockEl.classList.add('diagram-editing');
  blockEl.innerHTML = '';
  const host = document.createElement('div');
  host.className = 'diagram-editor-host';
  blockEl.appendChild(host);

  const actions = document.createElement('div');
  actions.className = 'diagram-editor-actions';
  actions.setAttribute('contenteditable', 'false');
  const done = document.createElement('button');
  done.type = 'button';
  done.className = 'btn btn-primary btn-sm';
  done.textContent = '完成';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-secondary btn-sm';
  cancel.textContent = '取消';
  actions.append(done, cancel);
  blockEl.appendChild(actions);

  state.diagramEditor = { el: blockEl, idx, editor: null };
  wireDiagramEditorAction(done, true);
  wireDiagramEditorAction(cancel, false);

  try {
    const editor = new DiagramEditor(host, parsed.model, {
      onChange() {},
    });
    state.diagramEditor.editor = editor;
  } catch (err) {
    console.error('[diagram] editor init failed', err);
    toast((err && err.message) || '流程图编辑器初始化失败，可点「取消」退出');
  }
}

function bindDiagramPreviewClicks() {
  mdHtmlRoot().querySelectorAll('.diagram-flow-block').forEach((el) => {
    if (el.dataset.diagramClickBound) return;
    el.dataset.diagramClickBound = '1';
    el.addEventListener('click', (ev) => {
      if (el.classList.contains('diagram-flow-error')) {
        focusDiagramSourceBlock(el);
        return;
      }
      if (ev.target.closest('.diagram-editor-actions') || el.classList.contains('diagram-editing')) return;
      if (performance.now() < state.diagramSuppressOpenUntil) {
        ev.preventDefault();
        ev.stopPropagation();
        if (wysiwygActive() && typeof MdWysiwyg !== 'undefined' && MdWysiwyg.focusTypingAfterWidget) {
          MdWysiwyg.focusTypingAfterWidget(el, true);
          els.mdWysiwyg.focus();
        }
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      openDiagramEditor(el);
    });
  });
}

function headingSlug(text, used) {
  let base =
    text
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\w\u4e00-\u9fff-]/g, '') || 'section';
  let slug = base;
  let n = 0;
  while (used.has(slug)) slug = `${base}-${++n}`;
  used.add(slug);
  return slug;
}

function extractHeadings(src) {
  const items = [];
  for (const line of String(src || '').split('\n')) {
    const m = line.match(/^(#{1,6})\s+(.+)$/);
    if (m) items.push({ level: m[1].length, text: m[2].trim() });
  }
  return items;
}

function extractHeadingsFromWysiwyg() {
  if (!wysiwygActive() || !els.mdWysiwyg) return null;
  const items = [];
  els.mdWysiwyg.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((el) => {
    const level = parseInt(el.tagName.slice(1), 10);
    const text = (el.textContent || '').trim();
    if (text) items.push({ level, text });
  });
  return items;
}

function currentNoteHeadings() {
  const fromDom = extractHeadingsFromWysiwyg();
  if (fromDom !== null) return fromDom;
  return extractHeadings(getNoteMarkdown());
}

function injectPreviewHeadingIds(headings) {
  const used = new Set();
  const slugs = headings.map((h) => headingSlug(h.text, used));
  const hs = mdHtmlRoot().querySelectorAll('h1,h2,h3,h4,h5,h6');
  hs.forEach((el, i) => {
    if (slugs[i]) el.id = slugs[i];
  });
  return slugs;
}

function applyLazyLoadToImages(html) {
  if (!html || !html.includes('<img')) return html;
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  wrap.querySelectorAll('img').forEach((img) => {
    if (!img.getAttribute('loading')) img.setAttribute('loading', 'lazy');
    if (!img.getAttribute('decoding')) img.setAttribute('decoding', 'async');
  });
  return wrap.innerHTML;
}

function buildMarkdownHtml(src) {
  try {
    let html = src.trim()
      ? marked.parse(src)
      : '<p class="preview-placeholder"><br></p>';
    if (src.trim()) {
      html = transformMermaidPreviewHtml(html, src);
      html = transformDiagramPreviewHtml(html, src);
      html = transformWikilinkPreviewHtml(html);
      html = applyLazyLoadToImages(html);
      if (typeof FenceSanitize !== 'undefined') {
        html = FenceSanitize.stripBareFenceMarkersFromPreviewHtml(html);
      }
    }
    return html;
  } catch (err) {
    return '<p class="preview-error">' + escapeHtml(err.message) + '</p>';
  }
}

function ensureWysiwygTypingTail(host) {
  if (!host || !wysiwygActive()) return;
  const blockish = (el) =>
    el &&
    (el.classList.contains('diagram-flow-block') ||
      el.classList.contains('mermaid-chart-block') ||
      el.classList.contains('kb-md-table-wrap') ||
      /^H[1-6]$|PRE|HR|TABLE$/i.test(el.tagName));
  host.querySelectorAll('.diagram-flow-block,.mermaid-chart-block').forEach((el) => {
    el.contentEditable = 'false';
  });
  const last = host.lastElementChild;
  if (blockish(last)) {
    const p = document.createElement('p');
    p.innerHTML = '<br>';
    host.appendChild(p);
  }
}

function afterMdSurfaceRender(host) {
  const headings = wysiwygActive()
    ? extractHeadingsFromWysiwyg() || []
    : extractHeadings(markdownForAuxiliary());
  if (headings.length) injectPreviewHeadingIds(headings);
  host.querySelectorAll('img').forEach((img) => {
    if (!img.getAttribute('loading')) img.setAttribute('loading', 'lazy');
    if (!img.getAttribute('decoding')) img.setAttribute('decoding', 'async');
  });
  ensureWysiwygTypingTail(host);
  if (wysiwygActive() && typeof MdWysiwygTable !== 'undefined') MdWysiwygTable.enhance(host);
  bindPreviewTodoChecks();
  bindMermaidPreviewClicks();
  bindDiagramPreviewClicks();
  renderDiagramInPreview();
  scrubDiagramEditorChromeInRoot();
  scrubMermaidEditorChromeInRoot();
  scheduleMermaidRender();
  if (state.highlight) {
    const jump = !!state.searchJumpPending;
    if (jump) state.searchJumpPending = false;
    applySearchHighlightInEditor({ scroll: false });
    if (jump) scheduleSearchJumpScroll();
  } else {
    renderSearchHitNav(0);
  }
}

function renderPreview(options) {
  const forExport = !!(options && options.forExport);
  commitDiagramEditor(true);
  const src = getNoteMarkdown() || els.body.value || '';
  const headings = extractHeadings(src);
  const host = forExport ? els.preview : mdHtmlRoot();
  if (!forExport && !wysiwygActive()) {
    return;
  }
  try {
    const html = buildMarkdownHtml(src);
    host.innerHTML = html;
    if (!forExport) {
      els.body.value = src;
      if (src.trim() && headings.length) {
        injectPreviewHeadingIds(headings);
      }
    }
  } catch (err) {
    host.textContent = err.message;
    return;
  }
  bindWikiLinkClicks();
  afterMdSurfaceRender(host);
  if (!forExport) schedulePreviewChromeUpdate();
}

function rerenderWysiwygFromBody() {
  if (state.mermaidEditor) {
    commitMermaidEditor(true);
    return;
  }
  if (state.diagramEditor) {
    commitDiagramEditor(true);
    return;
  }
  if (wysiwygActive()) {
    MdWysiwyg.loadFromMarkdown(els.body.value || '', { keepUndo: true });
    return;
  }
  renderPreview();
}

function syncMdAfterBodyMutation() {
  rerenderWysiwygFromBody();
}

function findTodoLineIndices(src) {
  const lines = String(src || '').split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^-\s+\[[ xX]\]\s+/.test(lines[i])) out.push(i);
  }
  return out;
}

function toggleTodoLine(lineIdx, checked) {
  if (
    wysiwygActive() &&
    typeof MdWysiwyg !== 'undefined' &&
    MdWysiwyg.notifyBeforeExternalMutation
  ) {
    MdWysiwyg.notifyBeforeExternalMutation();
  }
  const lines = els.body.value.split('\n');
  if (lineIdx < 0 || lineIdx >= lines.length) return false;
  const m = lines[lineIdx].match(/^(-\s+\[)[ xX](\]\s+)(.*)$/);
  if (!m) return false;
  lines[lineIdx] = m[1] + (checked ? 'x' : ' ') + m[2] + m[3];
  els.body.value = lines.join('\n');
  rerenderWysiwygFromBody();
  scheduleSave();
  return true;
}

function bindPreviewTodoChecks() {
  const lineIdx = findTodoLineIndices(markdownForAuxiliary());
  const inputs = mdHtmlRoot().querySelectorAll('li input[type="checkbox"]');
  inputs.forEach((input, i) => {
    if (i >= lineIdx.length) return;
    const idx = lineIdx[i];
    input.removeAttribute('disabled');
    input.classList.add('preview-todo-check');
    input.dataset.lineIdx = String(idx);
    if (!input.dataset.todoBound) {
      input.dataset.todoBound = '1';
      input.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const li = parseInt(input.dataset.lineIdx, 10);
        const next = input.checked;
        if (toggleTodoLine(li, next)) {
          recordRepeatable('待办切换', () => {
            const cur = getBodyLineIndex();
            if (cur < 0) return false;
            const lines = els.body.value.split('\n');
            const mm = lines[cur].match(/^-\s+\[([ xX])\]/);
            if (!mm) return false;
            const want = mm[1].trim().toLowerCase() !== 'x';
            return toggleTodoLine(cur, want);
          });
        }
      });
    }
  });
}

function getBodyLineIndex() {
  flushMarkdownFromEditor();
  if (wysiwygActive()) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !els.mdWysiwyg) {
      return 0;
    }
    const range = sel.getRangeAt(0);
    const pre = document.createRange();
    pre.selectNodeContents(els.mdWysiwyg);
    pre.setEnd(range.startContainer, range.startOffset);
    const box = document.createElement('div');
    box.appendChild(pre.cloneContents());
    const partial =
      typeof MdSerialize !== 'undefined'
        ? MdSerialize.serializeRootToMarkdown(box)
        : box.textContent || '';
    return Math.max(0, partial.split('\n').length - 1);
  }
  const pos = els.body.selectionStart;
  const text = els.body.value.slice(0, pos);
  return text.split('\n').length - 1;
}

function recordRepeatable(label, replay) {
  if (state.skipRepeatRecord) return;
  state.lastRepeat = { label, replay };
}

function runRepeatLastAction() {
  if (!state.lastRepeat || typeof state.lastRepeat.replay !== 'function') return false;
  state.skipRepeatRecord = true;
  let ok = false;
  try {
    ok = !!state.lastRepeat.replay();
  } finally {
    state.skipRepeatRecord = false;
  }
  if (ok) toast('已重复:' + state.lastRepeat.label);
  return ok;
}

function hideFontSizeToolbar() {
  if (!els.fontSizeToolbar) return;
  els.fontSizeToolbar.hidden = true;
  els.fontSizeToolbar.innerHTML = '';
}

function currentFontSizeInSelection(text) {
  const m = text.match(/<span\s+style="font-size:\s*(\d+px)">/i);
  return m ? m[1] : null;
}

function stripFontSizeSpans(text) {
  return text.replace(/<span\s+style="font-size:\s*\d+px"\s*>/gi, '').replace(/<\/span>/gi, '');
}

function applyFontSizeToSelection(sizePx) {
  const ta = els.body;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  if (start === end) return;
  const val = ta.value;
  const selected = val.slice(start, end);
  let replacement;
  if (!sizePx || sizePx === '14px') {
    replacement = stripFontSizeSpans(selected);
  } else {
    const inner = stripFontSizeSpans(selected);
    replacement = '<span style="font-size:' + sizePx + '">' + inner + '</span>';
  }
  ta.value = val.slice(0, start) + replacement + val.slice(end);
  const newEnd = start + replacement.length;
  ta.setSelectionRange(start, newEnd);
  onEdit();
  const label = sizePx && sizePx !== '14px' ? '字号 ' + sizePx : '取消字号';
  recordRepeatable(label, () => {
    if (els.body.selectionStart === els.body.selectionEnd) return false;
    state.skipRepeatRecord = true;
    applyFontSizeToSelection(sizePx);
    state.skipRepeatRecord = false;
    return true;
  });
}

function initFontSizeToolbar() {
  if (!els.fontSizeToolbar || els.fontSizeToolbar.dataset.ready) return;
  els.fontSizeToolbar.dataset.ready = '1';
  for (const [px, label] of FONT_SIZE_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.dataset.size = px;
    btn.addEventListener('mousedown', (ev) => ev.preventDefault());
    btn.addEventListener('click', () => {
      applyFontSizeToSelection(px);
      hideFontSizeToolbar();
    });
    els.fontSizeToolbar.append(btn);
  }
}

function updateFontSizeToolbar() {
  if (!els.fontSizeToolbar || (state.note && noteBlocksMarkdown(state.note))) {
    hideFontSizeToolbar();
    return;
  }
  const ta = els.body;
  if (document.activeElement !== ta || ta.selectionStart === ta.selectionEnd) {
    hideFontSizeToolbar();
    return;
  }
  initFontSizeToolbar();
  const selected = ta.value.slice(ta.selectionStart, ta.selectionEnd);
  const cur = currentFontSizeInSelection(selected);
  for (const btn of els.fontSizeToolbar.querySelectorAll('button')) {
    btn.classList.toggle('active', btn.dataset.size === (cur || '14px'));
  }
  const pt = state.fontToolbarPoint || { x: 0, y: 0 };
  els.fontSizeToolbar.hidden = false;
  els.fontSizeToolbar.style.left =
    Math.min(Math.max(8, pt.x - 80), window.innerWidth - 200) + 'px';
  els.fontSizeToolbar.style.top = Math.max(8, pt.y - 44) + 'px';
}

function hideTextColorToolbar() {
  if (!els.textColorToolbar) return;
  els.textColorToolbar.hidden = true;
}

function stripTextColorMarkup(text) {
  let s = String(text || '');
  s = s.replace(/<font\s+color="[^"]*"\s*>/gi, '').replace(/<\/font>/gi, '');
  s = s.replace(/<span\s+style="[^"]*color:[^"]*"\s*>/gi, '');
  s = s.replace(/<span\s+style="([^"]*)"\s*>/gi, (full, st) => {
    if (!/color\s*:/i.test(st)) return full;
    const kept = st
      .split(';')
      .map((x) => x.trim())
      .filter((x) => x && !/^color\s*:/i.test(x))
      .join(';');
    if (!kept) return '';
    return '<span style="' + kept + '">';
  });
  s = s.replace(/<\/span>/gi, '');
  return s;
}

function applyTextColorToSelection(hex) {
  if (wysiwygActive()) {
    const ok =
      typeof MdWysiwyg !== 'undefined' && MdWysiwyg.applyTextColor
        ? MdWysiwyg.applyTextColor(hex && hex !== '#1f2329' ? hex : null)
        : false;
    if (!ok) toast('请先选中文字');
    else onEdit();
    return ok;
  }
  const ta = els.body;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  if (start === end) return false;
  const val = ta.value;
  const selected = val.slice(start, end);
  const norm = normalizeDocHexColor(hex);
  let replacement;
  if (!norm || norm === '#1f2329') {
    replacement = stripTextColorMarkup(selected);
  } else {
    replacement = '<span style="color:' + norm + '">' + stripTextColorMarkup(selected) + '</span>';
  }
  ta.value = val.slice(0, start) + replacement + val.slice(end);
  const newEnd = start + replacement.length;
  ta.setSelectionRange(start, newEnd);
  onEdit();
  return true;
}

function buildColorPaletteUi(container, onPick) {
  container.innerHTML = '';
  const row = document.createElement('div');
  row.className = 'palette-row';
  for (const c of DOC_TEXT_COLORS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'palette-swatch';
    btn.style.background = c;
    btn.title = c;
    btn.dataset.color = c;
    btn.addEventListener('mousedown', (ev) => ev.preventDefault());
    btn.addEventListener('click', () => onPick(c));
    row.append(btn);
  }
  const clear = document.createElement('button');
  clear.type = 'button';
  clear.className = 'palette-swatch clear';
  clear.title = '默认色';
  clear.addEventListener('mousedown', (ev) => ev.preventDefault());
  clear.addEventListener('click', () => onPick(null));
  row.append(clear);
  const custom = document.createElement('input');
  custom.type = 'color';
  custom.value = '#f54a45';
  custom.title = '自定义颜色';
  custom.addEventListener('input', () => {
    const c = normalizeDocHexColor(custom.value);
    if (c) onPick(c);
  });
  row.append(custom);
  container.append(row);
}

function initTextColorToolbar() {
  if (!els.textColorToolbar || els.textColorToolbar.dataset.ready) return;
  els.textColorToolbar.dataset.ready = '1';
  const lbl = document.createElement('p');
  lbl.className = 'palette-label';
  lbl.textContent = '文字颜色';
  els.textColorToolbar.append(lbl);
  const slot = document.createElement('div');
  slot.className = 'palette-slot';
  els.textColorToolbar.append(slot);
  buildColorPaletteUi(slot, (c) => {
    applyTextColorToSelection(c);
    hideTextColorToolbar();
    recordRepeatable(c ? '文字颜色 ' + c : '文字颜色默认', () => {
      state.skipRepeatRecord = true;
      const ok = applyTextColorToSelection(c);
      state.skipRepeatRecord = false;
      return ok;
    });
  });
}

function textColorSelectionActive() {
  if (state.note && noteBlocksMarkdown(state.note)) return false;
  if (wysiwygActive()) {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return false;
    const node = sel.anchorNode;
    return node && els.mdWysiwyg && els.mdWysiwyg.contains(node);
  }
  const ta = els.body;
  return document.activeElement === ta && ta.selectionStart !== ta.selectionEnd;
}

function updateTextColorToolbar() {
  if (!els.textColorToolbar || !textColorSelectionActive()) {
    hideTextColorToolbar();
    return;
  }
  initTextColorToolbar();
  const pt = state.textColorToolbarPoint || state.fontToolbarPoint || { x: 0, y: 0 };
  els.textColorToolbar.hidden = false;
  els.textColorToolbar.style.left =
    Math.min(Math.max(8, pt.x - 84), window.innerWidth - 200) + 'px';
  els.textColorToolbar.style.top = Math.max(8, pt.y - 52) + 'px';
}

function openTextColorPicker(anchor) {
  closeMenu();
  closeFormatMenu();
  if (!textColorSelectionActive()) {
    toast('请先选中文字');
    return;
  }
  initTextColorToolbar();
  const rect = anchor ? anchor.getBoundingClientRect() : null;
  const pt = rect
    ? { x: rect.left, y: rect.bottom }
    : state.textColorToolbarPoint || { x: window.innerWidth / 2, y: 80 };
  els.textColorToolbar.style.left = Math.min(pt.x, window.innerWidth - 190) + 'px';
  els.textColorToolbar.style.top = pt.y + 4 + 'px';
  els.textColorToolbar.hidden = false;
}

function closeTableBgMenu() {
  if (!els.tableBgMenu) return;
  els.tableBgMenu.hidden = true;
  els.tableBgMenu.innerHTML = '';
  state.tableBgPick = null;
}

function tableCellBgResolved(row, fieldId) {
  if (!row) return null;
  if (row.cellBg && row.cellBg[fieldId]) return row.cellBg[fieldId];
  if (row.bgColor) return row.bgColor;
  return null;
}

async function persistRowStyle(rowId, patch) {
  if (!state.note || state.note.type !== 'table') return;
  const id = state.note.id;
  setStatus('saving');
  try {
    const row = await api(
      '/tables/' + encodeURIComponent(id) + '/rows/' + encodeURIComponent(rowId),
      { method: 'PUT', body: patch }
    );
    if (!state.table) return;
    const idx = state.table.rows.findIndex((r) => r.id === rowId);
    if (idx >= 0) state.table.rows[idx] = row;
    setStatus('saved');
    renderTableView();
  } catch (err) {
    setStatus('failed');
    toast(err.message);
  }
}

function applyTableCellBg(rowId, fieldId, color) {
  const row = state.table && state.table.rows.find((r) => r.id === rowId);
  if (!row) return;
  const cellBg = { ...(row.cellBg || {}) };
  const norm = normalizeDocHexColor(color);
  if (norm) cellBg[fieldId] = norm;
  else delete cellBg[fieldId];
  persistRowStyle(rowId, { cellBg });
}

function applyTableRowBg(rowId, color) {
  const norm = normalizeDocHexColor(color);
  persistRowStyle(rowId, { bgColor: norm || '' });
}

function openTableBgMenu(clientX, clientY, rowId, fieldId) {
  if (!els.tableBgMenu || !state.table) return;
  closeSelectMenus();
  closeTableBgMenu();
  state.tableBgPick = { rowId, fieldId };
  const cellLbl = document.createElement('p');
  cellLbl.className = 'palette-label';
  cellLbl.textContent = '本单元格底色';
  els.tableBgMenu.append(cellLbl);
  const cellWrap = document.createElement('div');
  cellWrap.className = 'palette-row';
  els.tableBgMenu.append(cellWrap);
  buildColorPaletteUi(cellWrap, (c) => {
    applyTableCellBg(rowId, fieldId, c);
    closeTableBgMenu();
  });
  const rowLbl = document.createElement('p');
  rowLbl.className = 'palette-label';
  rowLbl.textContent = '整行底色';
  els.tableBgMenu.append(rowLbl);
  const rowWrap = document.createElement('div');
  const rowInner = document.createElement('div');
  rowInner.className = 'palette-row';
  rowWrap.append(rowInner);
  els.tableBgMenu.append(rowWrap);
  buildColorPaletteUi(rowInner, (c) => {
    applyTableRowBg(rowId, c);
    closeTableBgMenu();
  });
  els.tableBgMenu.style.left = Math.min(clientX, window.innerWidth - 190) + 'px';
  els.tableBgMenu.style.top = clientY + 4 + 'px';
  els.tableBgMenu.hidden = false;
}

function wrapInlineHtml(tag) {
  const ta = els.body;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  if (start === end) return false;
  const open = '<' + tag + '>';
  const close = '</' + tag + '>';
  const val = ta.value;
  const sel = val.slice(start, end);
  let ns = start;
  let ne = end;
  if (val.slice(start - open.length, start) === open && val.slice(end, end + close.length) === close) {
    ta.value = val.slice(0, start - open.length) + sel + val.slice(end + close.length);
    ns = start - open.length;
    ne = ns + sel.length;
  } else {
    ta.value = val.slice(0, start) + open + sel + close + val.slice(end);
    ns = start + open.length;
    ne = ns + sel.length;
  }
  ta.setSelectionRange(ns, ne);
  onEdit();
  return true;
}

const ALIGN_LINE_RE = /^<p\s+style="text-align:\s*(left|center|right)\s*;?\s*">([\s\S]*)<\/p>\s*$/i;

function stripAlignHtml(line) {
  const m = String(line).trim().match(ALIGN_LINE_RE);
  if (m) return m[2];
  return linePlainText(line);
}

function applyLineAlign(align) {
  flushMarkdownFromEditor();
  let lines = els.body.value.split('\n');
  if (!lines.length) lines = [''];
  const lineIdx = Math.max(0, Math.min(getBodyLineIndex(), lines.length - 1));
  const col = selectionOffsetInLine(els.body, lineIdx, lines);
  const plain = stripAlignHtml(lines[lineIdx]);
  if (align === 'left') lines[lineIdx] = plain;
  else lines[lineIdx] = '<p style="text-align:' + align + '">' + plain + '</p>';
  const nextCol = Math.min(col, lines[lineIdx].length);
  commitBodyLines(lines, lineIdx, nextCol);
}

async function flushTableEdits() {
  if (!state.note || !noteIsTable(state.note) || !state.table) return;
  const active = document.activeElement;
  if (active && active.classList && active.classList.contains('cell-input')) {
    const td = active.closest('td');
    if (td && td.dataset.rowId && td.dataset.fieldId) {
      const val = active.type === 'checkbox' ? active.checked : active.value;
      const row = state.table.rows.find((r) => r.id === td.dataset.rowId);
      if (row) {
        row.cells[td.dataset.fieldId] = val;
        await persistRow(td.dataset.rowId, { [td.dataset.fieldId]: val });
      }
    }
  }
}

function wrapInlineMarkdown(marker) {
  const ta = els.body;
  const start = ta.selectionStart;
  const end = ta.selectionEnd;
  if (start === end) return false;
  const val = ta.value;
  const len = marker.length;
  const sel = val.slice(start, end);
  let ns = start;
  let ne = end;
  if (val.slice(start - len, start) === marker && val.slice(end, end + len) === marker) {
    ta.value = val.slice(0, start - len) + sel + val.slice(end + len);
    ns = start - len;
    ne = ns + sel.length;
  } else {
    ta.value = val.slice(0, start) + marker + sel + marker + val.slice(end);
    ne = start + marker.length + sel.length + marker.length;
    ns = start + marker.length;
  }
  ta.setSelectionRange(ns, ne);
  onEdit();
  return true;
}

function fillableFieldTypes() {
  return new Set(['text', 'number', 'date']);
}

function fieldEffectiveAlign(field) {
  const align = field && field.align;
  if (align === 'center' || align === 'right' || align === 'left') return align;
  return field && field.type === 'number' ? 'right' : 'left';
}

function applyTableCellAlign(td, field) {
  td.classList.remove('col-align-left', 'col-align-center', 'col-align-right');
  td.classList.add('col-align-' + fieldEffectiveAlign(field));
}

function fillSeriesNext(working, fieldType) {
  if (!window.fillSeries) return working.length ? working[working.length - 1] : '';
  if (working.length === 1 && window.fillSeries.seedNextInSeries) {
    return window.fillSeries.seedNextInSeries(working[0], fieldType);
  }
  return window.fillSeries.nextInSeries(working, fieldType);
}

function clearTableCellSelection() {
  state.tableCellSel = null;
  els.tableFillHandle.hidden = true;
  document.querySelectorAll('.data-table td.cell-sel').forEach((td) => td.classList.remove('cell-sel'));
}

function tableSelectionBounds() {
  const sel = state.tableCellSel;
  if (!sel || !state.table) return null;
  const rows = sortedFilteredRows();
  const rowOrder = rows.map((r) => r.id);
  const colOrder = state.table.fields.map((f) => f.id);
  const r1 = rowOrder.indexOf(sel.anchor.rowId);
  const r2 = rowOrder.indexOf(sel.focus.rowId);
  const c1 = colOrder.indexOf(sel.anchor.fieldId);
  const c2 = colOrder.indexOf(sel.focus.fieldId);
  if (r1 < 0 || r2 < 0 || c1 < 0 || c2 < 0) return null;
  return {
    rows,
    rowOrder,
    colOrder,
    rMin: Math.min(r1, r2),
    rMax: Math.max(r1, r2),
    cMin: Math.min(c1, c2),
    cMax: Math.max(c1, c2),
  };
}

function positionTableFillHandle() {
  const b = tableSelectionBounds();
  if (!b) {
    els.tableFillHandle.hidden = true;
    return;
  }
  const table = els.tableWrap.querySelector('.data-table');
  if (!table) return;
  const bodyRows = table.querySelectorAll('tbody tr');
  const lastRow = bodyRows[b.rMax];
  if (!lastRow) return;
  const cells = lastRow.querySelectorAll('td');
  const lastTd = cells[b.cMax];
  if (!lastTd) return;
  const rect = lastTd.getBoundingClientRect();
  els.tableFillHandle.style.left = rect.right - 5 + 'px';
  els.tableFillHandle.style.top = rect.bottom - 5 + 'px';
  els.tableFillHandle.hidden = false;
}

function paintTableSelection() {
  document.querySelectorAll('.data-table td.cell-sel').forEach((td) => td.classList.remove('cell-sel'));
  const b = tableSelectionBounds();
  if (!b) return;
  const table = els.tableWrap.querySelector('.data-table');
  if (!table) return;
  const bodyRows = table.querySelectorAll('tbody tr');
  for (let r = b.rMin; r <= b.rMax; r++) {
    const tr = bodyRows[r];
    if (!tr) continue;
    const tds = tr.querySelectorAll('td');
    for (let c = b.cMin; c <= b.cMax; c++) {
      const td = tds[c];
      if (td) td.classList.add('cell-sel');
    }
  }
  positionTableFillHandle();
}

function onTableCellPick(td, rowId, fieldId, ev) {
  if (!fillableFieldTypes().has(td.dataset.fieldType)) return;
  if (ev.shiftKey && state.tableCellSel) {
    state.tableCellSel.focus = { rowId, fieldId };
  } else {
    state.tableCellSel = { anchor: { rowId, fieldId }, focus: { rowId, fieldId } };
  }
  paintTableSelection();
}

function cellCoordsFromTarget(target) {
  const td = target.closest('td');
  if (!td || !td.dataset.rowId) return null;
  return { td, rowId: td.dataset.rowId, fieldId: td.dataset.fieldId, type: td.dataset.fieldType };
}

function applyFillExtension(endRow, endCol) {
  const b = tableSelectionBounds();
  if (!b || !state.table || !window.fillSeries) return;
  if (endRow >= b.rMin && endRow <= b.rMax && endCol >= b.cMin && endCol <= b.cMax) return;

  const updates = [];
  const rows = b.rows;

  if (endRow > b.rMax) {
    const count = endRow - b.rMax;
    for (let c = b.cMin; c <= b.cMax; c++) {
      const field = state.table.fields[c];
      if (!field || !fillableFieldTypes().has(field.type)) continue;
      const working = [];
      for (let r = b.rMin; r <= b.rMax; r++) working.push(rows[r].cells[field.id]);
      for (let i = 0; i < count; i++) {
        const row = rows[b.rMax + 1 + i];
        if (!row) break;
        const next = fillSeriesNext(working, field.type);
        working.push(next);
        updates.push({ row, field, value: coerceFillValue(next, field.type) });
      }
    }
  } else if (endRow < b.rMin) {
    const count = b.rMin - endRow;
    for (let c = b.cMin; c <= b.cMax; c++) {
      const field = state.table.fields[c];
      if (!field || !fillableFieldTypes().has(field.type)) continue;
      const working = [];
      for (let r = b.rMin; r <= b.rMax; r++) working.push(rows[r].cells[field.id]);
      for (let i = 0; i < count; i++) {
        const row = rows[b.rMin - 1 - i];
        if (!row) break;
        const prev = window.fillSeries.prevInSeries(working, field.type);
        working.unshift(prev);
        updates.push({ row, field, value: coerceFillValue(prev, field.type) });
      }
    }
  } else if (endCol > b.cMax) {
    const count = endCol - b.cMax;
    for (let r = b.rMin; r <= b.rMax; r++) {
      const row = rows[r];
      const working = [];
      for (let c = b.cMin; c <= b.cMax; c++) {
        const field = state.table.fields[c];
        working.push(row.cells[field.id]);
      }
      for (let i = 0; i < count; i++) {
        const colIdx = b.cMax + 1 + i;
        const field = state.table.fields[colIdx];
        if (!field || !fillableFieldTypes().has(field.type)) break;
        const next = fillSeriesNext(working, field.type);
        working.push(next);
        updates.push({ row, field, value: coerceFillValue(next, field.type) });
      }
    }
  } else if (endCol < b.cMin) {
    const count = b.cMin - endCol;
    for (let r = b.rMin; r <= b.rMax; r++) {
      const row = rows[r];
      const working = [];
      for (let c = b.cMin; c <= b.cMax; c++) {
        const field = state.table.fields[c];
        working.push(row.cells[field.id]);
      }
      for (let i = 0; i < count; i++) {
        const colIdx = b.cMin - 1 - i;
        const field = state.table.fields[colIdx];
        if (!field || !fillableFieldTypes().has(field.type)) break;
        const prev = window.fillSeries.prevInSeries(working, field.type);
        working.unshift(prev);
        updates.push({ row, field, value: coerceFillValue(prev, field.type) });
      }
    }
  }

  if (!updates.length) return;

  for (const u of updates) {
    u.row.cells[u.field.id] = u.value;
  }
  const visRows = sortedFilteredRows();
  const table = els.tableWrap.querySelector('.data-table');
  if (table) {
    const trs = table.querySelectorAll('tbody tr');
    for (const u of updates) {
      const rIdx = visRows.findIndex((r) => r.id === u.row.id);
      const fIdx = state.table.fields.findIndex((f) => f.id === u.field.id);
      const td = trs[rIdx] && trs[rIdx].querySelectorAll('td')[fIdx];
      const input = tableCellValueEditor(td);
      if (input) {
        input.value = u.value == null ? '' : String(u.value);
        if (input.tagName === 'TEXTAREA') syncTextCellHeight(input);
      }
    }
  }
  paintTableSelection();
  const byRow = new Map();
  for (const u of updates) {
    if (!byRow.has(u.row.id)) byRow.set(u.row.id, {});
    byRow.get(u.row.id)[u.field.id] = u.row.cells[u.field.id];
  }
  for (const [rowId, cells] of byRow) {
    persistRow(rowId, cells);
  }
}

function coerceFillValue(val, fieldType) {
  if (fieldType === 'number') {
    if (val == null || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : val;
  }
  if (fieldType === 'date') return val == null || val === '' ? null : String(val);
  return val == null ? '' : String(val);
}

function beginFillDrag(ev) {
  const b = tableSelectionBounds();
  if (!b) return;
  ev.preventDefault();
  state.fillDrag = { endRow: null, endCol: null };
  const move = (e) => {
    if (!state.fillDrag) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    const info = cellCoordsFromTarget(hit);
    if (!info) return;
    const rows = b.rows;
    state.fillDrag.endRow = rows.findIndex((r) => r.id === info.rowId);
    state.fillDrag.endCol = state.table.fields.findIndex((f) => f.id === info.fieldId);
  };
  const up = () => {
    if (state.fillDrag && state.fillDrag.endRow != null && state.fillDrag.endCol != null) {
      applyFillExtension(state.fillDrag.endRow, state.fillDrag.endCol);
    }
    state.fillDrag = null;
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
  };
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
}

function escapeReg(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function clearSearchHighlights(root) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('mark.kb-search-mark').forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  });
}

function applySearchHighlights(root, query, currentIndex) {
  const q = String(query || '').trim();
  clearSearchHighlights(root);
  if (!q || !root) return 0;
  const re = new RegExp(escapeReg(q), 'gi');
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (n.parentElement && n.parentElement.closest('pre,code')) continue;
    nodes.push(n);
  }
  let matchIndex = 0;
  let total = 0;
  for (const node of nodes) {
    re.lastIndex = 0;
    if (!re.test(node.nodeValue)) continue;
    re.lastIndex = 0;
    const frag = document.createDocumentFragment();
    let last = 0;
    let match;
    while ((match = re.exec(node.nodeValue))) {
      frag.append(node.nodeValue.slice(last, match.index));
      const mark = document.createElement('mark');
      mark.className =
        'kb-search-mark' + (matchIndex === currentIndex ? ' kb-search-current' : '');
      mark.textContent = match[0];
      frag.append(mark);
      last = match.index + match[0].length;
      matchIndex++;
      total++;
      if (match.index === re.lastIndex) re.lastIndex += 1;
    }
    frag.append(node.nodeValue.slice(last));
    node.parentNode.replaceChild(frag, node);
  }
  return total;
}

function mdEditorScrollParent(mark) {
  if (wysiwygActive() && els.mdWysiwyg) {
    if (!mark || els.mdWysiwyg.contains(mark)) return els.mdWysiwyg;
  }
  let p = mark && mark.parentElement;
  while (p) {
    const st = getComputedStyle(p);
    if (/auto|scroll|overlay/.test(st.overflowY) && p.scrollHeight > p.clientHeight + 1) return p;
    if (p === els.markdownWrap || p === document.body) break;
    p = p.parentElement;
  }
  if (wysiwygActive() && els.mdWysiwyg) return els.mdWysiwyg;
  if (els.body && !els.body.classList.contains('md-source-hidden')) return els.body;
  return els.markdownWrap;
}

function markInScrollerView(mark, scroller) {
  if (!mark || !scroller) return false;
  const rootRect = scroller.getBoundingClientRect();
  const elRect = mark.getBoundingClientRect();
  return elRect.top < rootRect.bottom - 2 && elRect.bottom > rootRect.top + 2;
}

function scrollMarkdownToMark(mark, options) {
  if (!mark || !mark.isConnected) return;
  const bias = options && options.bias != null ? options.bias : 0.35;
  const scroller = mdEditorScrollParent(mark);
  if (!scroller) return;
  const rootRect = scroller.getBoundingClientRect();
  const elRect = mark.getBoundingClientRect();
  const rel = elRect.top - rootRect.top + scroller.scrollTop;
  scroller.scrollTop = Math.max(0, rel - scroller.clientHeight * bias);
}

function scheduleSearchJumpScroll() {
  let tries = 0;
  const attempt = () => {
    tries += 1;
    if (tries > 16) return;
    if (
      MdWysiwyg &&
      typeof MdWysiwyg.isRenderComplete === 'function' &&
      !MdWysiwyg.isRenderComplete()
    ) {
      requestAnimationFrame(attempt);
      return;
    }
    const count = applySearchHighlightInEditor({ scroll: false });
    if (!count) return;
    const host = wysiwygActive() ? els.mdWysiwyg : null;
    const mark =
      (host && host.querySelector('mark.kb-search-current')) ||
      (host && host.querySelector('mark.kb-search-mark'));
    if (!mark) {
      requestAnimationFrame(attempt);
      return;
    }
    scrollMarkdownToMark(mark);
    const scroller = mdEditorScrollParent(mark);
    if (!markInScrollerView(mark, scroller) && tries < 16) {
      requestAnimationFrame(attempt);
    }
  };
  requestAnimationFrame(attempt);
}

function collectSearchMatchesInPlain(text, query) {
  const q = String(query || '').trim();
  if (!q) return [];
  const re = new RegExp(escapeReg(q), 'gi');
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    out.push({ start: m.index, end: m.index + m[0].length });
    if (m[0].length === 0) re.lastIndex += 1;
  }
  return out;
}

function scrollTextareaToMatch(ta, start, end) {
  if (!ta) return;
  ta.focus();
  ta.setSelectionRange(start, end);
  const lineH = 20;
  const before = ta.value.slice(0, start);
  const line = before.split('\n').length - 1;
  ta.scrollTop = Math.max(0, line * lineH - ta.clientHeight / 2);
}

function renderSearchHitNav(matchCount) {
  const nav = els.searchHitNav;
  if (!nav) return;
  const q = String(state.highlight || '').trim();
  const show =
    !!q &&
    matchCount > 1 &&
    state.note &&
    !noteBlocksMarkdown(state.note) &&
    !(typeof EditShortcuts !== 'undefined' && EditShortcuts.isFindOpen && EditShortcuts.isFindOpen());
  nav.hidden = !show;
  if (!show) return;
  const idx = Math.min(Math.max(state.searchHitIndex, 0), matchCount - 1);
  if (els.searchHitPos) els.searchHitPos.textContent = `${idx + 1}/${matchCount}`;
  if (els.searchHitPrev) els.searchHitPrev.disabled = false;
  if (els.searchHitNext) els.searchHitNext.disabled = false;
}

function applySearchHighlightInEditor(options) {
  const scroll = !!(options && options.scroll);
  const q = String(state.highlight || '').trim();
  if (!q || !state.note || noteBlocksMarkdown(state.note)) {
    renderSearchHitNav(0);
    return 0;
  }
  if (MdWysiwyg && MdWysiwyg.isSourceMode && MdWysiwyg.isSourceMode()) {
    const matches = collectSearchMatchesInPlain(els.body ? els.body.value : '', q);
    const count = matches.length;
    let idx = state.searchHitIndex;
    if (count && (idx < 0 || idx >= count)) idx = 0;
    state.searchHitIndex = count ? idx : 0;
    renderSearchHitNav(count);
    if (scroll && count && matches[idx]) {
      const hit = matches[idx];
      scrollTextareaToMatch(els.body, hit.start, hit.end);
    }
    return count;
  }
  const host = wysiwygActive() ? els.mdWysiwyg : null;
  if (!host) {
    renderSearchHitNav(0);
    return 0;
  }
  let idx = state.searchHitIndex;
  const count = applySearchHighlights(host, q, idx);
  if (count && (idx < 0 || idx >= count)) {
    idx = 0;
    state.searchHitIndex = 0;
    applySearchHighlights(host, q, idx);
  }
  renderSearchHitNav(count);
  if (scroll && count) {
    const mark =
      host.querySelector('mark.kb-search-current') || host.querySelector('mark.kb-search-mark');
    scrollMarkdownToMark(mark);
  }
  return count;
}

function stepSearchHit(delta) {
  const q = String(state.highlight || '').trim();
  if (!q || !state.note || noteBlocksMarkdown(state.note)) return;
  if (MdWysiwyg && MdWysiwyg.isSourceMode && MdWysiwyg.isSourceMode()) {
    const matches = collectSearchMatchesInPlain(els.body ? els.body.value : '', q);
    if (matches.length < 2) return;
    let next = state.searchHitIndex + delta;
    if (next < 0) next = matches.length - 1;
    if (next >= matches.length) next = 0;
    state.searchHitIndex = next;
    const hit = matches[next];
    scrollTextareaToMatch(els.body, hit.start, hit.end);
    renderSearchHitNav(matches.length);
    return;
  }
  const host = wysiwygActive() ? els.mdWysiwyg : null;
  if (!host) return;
  const marks = host.querySelectorAll('mark.kb-search-mark');
  if (marks.length < 2) return;
  let next = state.searchHitIndex + delta;
  if (next < 0) next = marks.length - 1;
  if (next >= marks.length) next = 0;
  state.searchHitIndex = next;
  applySearchHighlights(host, q, next);
  const cur = host.querySelector('mark.kb-search-current');
  scrollMarkdownToMark(cur);
  renderSearchHitNav(marks.length);
}

function highlightText(root, query) {
  applySearchHighlights(root, query, state.searchHitIndex || 0);
}

function destroyBoardEditor() {
  if (state.boardEditor) {
    state.boardEditor.destroy();
    state.boardEditor = null;
  }
  state.boardSnapshot = null;
}

function showEditor(note) {
  const hasKb = !!state.kb;
  const show = !!note;
  const isTable = noteIsTable(note);
  const isBoard = noteIsBoard(note);
  els.empty.hidden = show;
  els.editorBody.hidden = !show;
  els.noteNew.disabled = !hasKb;
  if (els.noteNewMore) els.noteNewMore.disabled = !hasKb;
  els.noteTableNew.disabled = !hasKb;
  if (els.docMore) els.docMore.disabled = !note;
  if (!hasKb) {
    els.emptyText.textContent = '先新建一个知识库，再写文档。';
    return;
  }
  if (!show) {
    destroyBoardEditor();
    els.emptyText.textContent = kbHasDocuments()
      ? '选择左侧文档开始阅读。'
      : '这个知识库还没有文档。点左上角「新建文档」开始。';
    state.table = null;
    els.markdownPanes.hidden = false;
    els.tableEditor.hidden = true;
    els.boardEditor.hidden = true;
    return;
  }
  els.title.value = note.title || '';
  els.title.classList.toggle(
    'hit',
    !!(state.highlight && (note.title || '').toLowerCase().includes(state.highlight.toLowerCase()))
  );
  renderTagChips();
  const blockMd = isTable || isBoard;
  els.markdownPanes.hidden = blockMd;
  els.tableEditor.hidden = !isTable;
  els.boardEditor.hidden = !isBoard;
  if (blockMd) {
    closeFormatMenu();
    hideLineGutter();
  }
  if (els.mdToolbar) els.mdToolbar.hidden = blockMd;
  attListShown = ATT_LIST_PAGE;
  renderAttachments();
  if (isTable) {
    destroyBoardEditor();
    els.body.value = '';
    renderTableView();
  } else if (isBoard) {
    state.table = null;
    els.body.value = '';
    loadBoardData().catch((err) => toast(err.message));
  } else {
    destroyBoardEditor();
    state.table = null;
    const noteMd =
      typeof MdSerialize !== 'undefined'
        ? MdSerialize.canonicalMarkdown(note.content || '')
        : note.content || '';
    els.body.value = noteMd;
    if (typeof MdWysiwyg !== 'undefined' && els.mdWysiwyg) {
      MdWysiwyg.loadFromMarkdown(noteMd);
    }
    refreshMdHeadingNav();
  }
  if (blockMd) syncMdRightAsideChrome(false);
  setStatus('saved');
}

const IMPORT_ACCEPT = /\.(docx|xlsx|pdf|png|jpe?g|gif)$/i;
const IMAGE_ACCEPT = /\.(png|jpe?g|gif)$/i;

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const out = String(reader.result || '');
      const idx = out.indexOf(',');
      resolve(idx >= 0 ? out.slice(idx + 1) : out);
    };
    reader.onerror = () => reject(reader.error || new Error('read failed'));
    reader.readAsDataURL(file);
  });
}

async function importFiles(fileList, options = {}) {
  if (!state.kb) {
    toast('请先选择知识库');
    return;
  }
  const files = [...(fileList || [])].filter((f) => IMPORT_ACCEPT.test(f.name));
  if (!files.length) {
    toast('不支持的文件类型');
    return;
  }
  await flushSave();
  for (const file of files) {
    try {
      const data = await fileToBase64(file);
      const body = {
        filename: file.name,
        data,
        parent: options.parent,
        mode: options.mode,
        insertImage: options.insertImage,
      };
      const result = await api('/kbs/' + encodeURIComponent(state.kb) + '/import/file', {
        method: 'POST',
        body,
      });
      const note = result.note || result.meta;
      if (note && note.id) await loadTree();
      if (note && note.id) {
        state.selectedId = note.id;
        await selectNote(note.id);
      }
      toast('已导入：' + (note && note.title ? note.title : file.name));
    } catch (err) {
      toast(err.message);
    }
  }
}

async function deleteAttachment(attachmentId) {
  if (!state.note) return;
  const ok = await ask({
    title: '删除附件',
    message:
      '将从附件列表移除并永久删除磁盘上的原件。正文里的图片链接只改文字不会动磁盘文件；若仍显示图片请自行删掉对应 Markdown。',
    okText: '删除原件',
    danger: true,
  });
  if (!ok) return;
  try {
    await api('/attachments/' + encodeURIComponent(attachmentId), { method: 'DELETE' });
    const note = await api('/notes/' + encodeURIComponent(state.note.id));
    state.note = note;
    renderAttachments();
    syncMdAfterBodyMutation();
    toast('附件已删除');
  } catch (err) {
    toast(err.message);
  }
}

async function uploadAttachmentToNote(file, { insertMarkdown } = {}) {
  if (!state.note) {
    toast('请先打开一篇文档');
    return;
  }
  if (!IMPORT_ACCEPT.test(file.name)) {
    toast('不支持的文件类型');
    return;
  }
  const data = await fileToBase64(file);
  const res = await api('/notes/' + encodeURIComponent(state.note.id) + '/attachments', {
    method: 'POST',
    body: { filename: file.name, data },
  });
  state.note.attachments = res.attachments || [];
  renderAttachments();
  if (insertMarkdown && IMAGE_ACCEPT.test(file.name) && res.attachment) {
    const att = res.attachment;
    const snippet = `![${att.name}](/api/attachments/${encodeURIComponent(att.id)})\n`;
    const pos = els.body.selectionStart;
    const before = els.body.value.slice(0, pos);
    const after = els.body.value.slice(els.body.selectionEnd);
    flushMarkdownFromEditor();
    const pos2 = wysiwygActive() ? els.body.value.length : pos;
    const before2 = els.body.value.slice(0, pos2);
    const after2 = els.body.value.slice(pos2);
    const nextVal = before2 + snippet + after2;
    if (wysiwygActive() && typeof MdWysiwyg !== 'undefined') {
      MdWysiwyg.notifyBeforeExternalMutation();
      els.body.value = nextVal;
      MdWysiwyg.loadFromMarkdown(nextVal, { keepUndo: true });
      MdWysiwyg.flushSync();
    } else {
      els.body.value = nextVal;
      syncMdAfterBodyMutation();
    }
    scheduleSave();
  }
}

function renderKbSelect() {
  const select = els.kbSelect;
  select.innerHTML = '';
  if (!state.kbs.length) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '暂无知识库';
    select.appendChild(opt);
    select.disabled = true;
    return;
  }
  select.disabled = false;
  for (const kb of state.kbs) {
    const opt = document.createElement('option');
    opt.value = kb.name;
    opt.textContent = kb.name;
    select.appendChild(opt);
  }
  select.value = state.kb || state.kbs[0].name;
}

function flattenTagged(nodes, tag, acc = []) {
  for (const node of nodes) {
    if ((node.tags || []).includes(tag)) acc.push(node);
    if (node.children && node.children.length) flattenTagged(node.children, tag, acc);
  }
  return acc;
}

function renderTree() {
  closeMenu();
  els.tree.innerHTML = '';
  if (!state.kb) {
    els.tree.innerHTML = '<div class="tree-empty">还没有知识库。</div>';
    return;
  }
  if (state.tag) {
    const banner = document.createElement('div');
    banner.className = 'tree-empty tag-filter-hint';
    banner.textContent = '标签：' + state.tag;
    els.tree.appendChild(banner);
    const nodes = flattenTagged(state.tree, state.tag);
    if (!nodes.length) {
      const empty = document.createElement('div');
      empty.className = 'tree-empty';
      empty.textContent = '没有带这个标签的文档。';
      els.tree.appendChild(empty);
      return;
    }
    const box = document.createElement('div');
    for (const node of nodes) box.appendChild(renderNode({ ...node, children: [] }));
    els.tree.appendChild(box);
    return;
  }
  if (!state.tree.length) {
    els.tree.innerHTML = '<div class="tree-empty">没有文档。</div>';
    return;
  }
  els.tree.appendChild(renderNodes(state.tree));
}

function renderNodes(nodes) {
  const box = document.createElement('div');
  for (const node of nodes) box.appendChild(renderNode(node));
  return box;
}

function renderNode(node) {
  const wrap = document.createElement('div');
  wrap.className = 'node';
  wrap.style.paddingLeft = '0';

  const isGroup = node.type === 'group';
  const row = document.createElement('div');
  row.className =
    'node-row' +
    (isGroup ? ' group-row' : '') +
    (!isGroup && node.id === state.selectedId ? ' selected' : '');
  row.dataset.id = node.id;
  row.draggable = !isGroup;
  row.setAttribute('role', 'treeitem');

  const twisty = document.createElement('button');
  twisty.type = 'button';
  const open = state.expanded.has(node.id);
  const hasKids = !!(node.children && node.children.length);
  twisty.className = 'twisty' + (hasKids ? '' : ' hidden') + (open ? ' open' : '');
  twisty.setAttribute('aria-label', open ? '收起' : '展开');
  twisty.setAttribute('aria-expanded', hasKids ? String(open) : undefined);
  twisty.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (state.expanded.has(node.id)) state.expanded.delete(node.id);
    else state.expanded.add(node.id);
    persistExpanded();
    renderTree();
  });

  const title = document.createElement('div');
  title.className = 'node-title';
  title.textContent = node.title || '未命名';

  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'more';
  more.textContent = '…';
  if (!isGroup) {
    more.addEventListener('click', (ev) => {
      ev.stopPropagation();
      openMenu(node, more);
    });
  }

  const icon = document.createElement('span');
  if (node.type === 'table') {
    icon.className = 'node-icon-table';
    icon.title = '多维表格';
    icon.textContent = '▦';
  } else if (node.type === 'board') {
    icon.className = 'node-icon-board';
    icon.title = '画板';
    icon.textContent = '✎';
  } else if (isGroup) {
    icon.className = 'node-icon-slot';
    icon.textContent = '📌';
    icon.title = '置顶';
  } else {
    icon.className = 'node-icon-slot';
    icon.setAttribute('aria-hidden', 'true');
  }
  row.append(twisty, icon, title, more);
  if (!isGroup) row.addEventListener('click', () => selectNote(node.id));
  row.addEventListener('dragstart', (ev) => {
    if (isGroup) {
      ev.preventDefault();
      return;
    }
    state.dragId = node.id;
    ev.dataTransfer.effectAllowed = 'move';
    ev.dataTransfer.setData('text/plain', node.id);
  });
  row.addEventListener('dragend', () => {
    state.dragId = null;
    clearDropStyles();
  });
  row.addEventListener('dragover', (ev) => {
    if (!state.dragId || state.dragId === node.id) return;
    ev.preventDefault();
    row.classList.add('drop-target');
  });
  row.addEventListener('dragleave', () => row.classList.remove('drop-target'));
  row.addEventListener('drop', (ev) => {
    ev.preventDefault();
    row.classList.remove('drop-target');
    moveNote(state.dragId || ev.dataTransfer.getData('text/plain'), node.id);
  });

  wrap.appendChild(row);
  if (node.children && node.children.length) {
    const kids = renderNodes(node.children);
    kids.classList.add('children');
    if (!open) kids.classList.add('collapsed');
    wrap.appendChild(kids);
  }
  return wrap;
}

function clearDropStyles() {
  document.querySelectorAll('.drop-target, .root-drop.active').forEach((el) => {
    el.classList.remove('drop-target', 'active');
  });
}

const FORMAT_MENU_ITEMS = [
  ['h1', '标题1'],
  ['h2', '标题2'],
  ['h3', '标题3'],
  ['h4', '标题4'],
  ['h5', '标题5'],
  ['h6', '标题6'],
  ['body', '正文'],
  ['quote', '引用'],
  ['code', '代码块'],
  ['ul', '无序列表'],
  ['ol', '有序列表'],
  ['todo', '待办'],
  ['hr', '分割线'],
];

function getLineMetrics(ta) {
  const style = getComputedStyle(ta);
  const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.75;
  const paddingTop = parseFloat(style.paddingTop) || 0;
  return { lineHeight, paddingTop };
}

function lineIndexFromPointer(ta, clientY) {
  const { lineHeight, paddingTop } = getLineMetrics(ta);
  const rect = ta.getBoundingClientRect();
  const y = clientY - rect.top - paddingTop + ta.scrollTop;
  if (y < 0) return 0;
  const lines = ta.value.split('\n');
  const max = Math.max(0, lines.length - 1);
  return Math.min(Math.floor(y / lineHeight), max);
}

function gutterTopForLine(ta, lineIndex) {
  const { lineHeight, paddingTop } = getLineMetrics(ta);
  return paddingTop + lineIndex * lineHeight - ta.scrollTop;
}

function positionLineGutter(lineIndex) {
  const ta = els.body;
  const top = gutterTopForLine(ta, lineIndex);
  els.lineGutter.style.top = top + 'px';
  els.lineGutter.hidden = false;
}

function linePlainText(line) {
  const s = String(line);
  let m = s.match(/^(#{1,6})\s+(.*)$/);
  if (m) return m[2];
  m = s.match(/^>\s?(.*)$/);
  if (m) return m[1];
  m = s.match(/^-\s+\[[ xX]\]\s+(.*)$/);
  if (m) return m[1];
  m = s.match(/^[-*+]\s+(.*)$/);
  if (m) return m[1];
  m = s.match(/^\d+\.\s+(.*)$/);
  if (m) return m[1];
  if (/^-{3,}\s*$/.test(s.trim())) return '';
  return s;
}

function findFenceRange(lines, lineIdx) {
  const fenceIdx = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^```/.test(String(lines[i]).trim())) fenceIdx.push(i);
  }
  for (let k = 0; k + 1 < fenceIdx.length; k += 2) {
    const start = fenceIdx[k];
    const end = fenceIdx[k + 1];
    if (lineIdx >= start && lineIdx <= end) return { start, end };
  }
  if (fenceIdx.length % 2 === 1) {
    const start = fenceIdx[fenceIdx.length - 1];
    if (lineIdx >= start) return { start, end: lines.length - 1, open: true };
  }
  return null;
}

function selectionOffsetInLine(ta, lineIdx, lines) {
  let start = 0;
  for (let i = 0; i < lineIdx; i++) start += lines[i].length + 1;
  const end = start + lines[lineIdx].length;
  const sel = ta.selectionStart;
  if (sel >= start && sel <= end) return sel - start;
  const plain = linePlainText(lines[lineIdx]);
  return Math.min(plain.length, lines[lineIdx].length);
}

function commitBodyLines(lines, lineIdx, colInLine) {
  const newVal = lines.join('\n');
  if (wysiwygActive() && typeof MdWysiwyg !== 'undefined' && MdWysiwyg.notifyBeforeExternalMutation) {
    MdWysiwyg.notifyBeforeExternalMutation();
  }
  els.body.value = newVal;
  if (wysiwygActive()) {
    syncMdAfterBodyMutation();
    onEdit();
    return;
  }
  let pos = 0;
  for (let i = 0; i < lineIdx; i++) pos += lines[i].length + 1;
  pos += Math.min(colInLine, lines[lineIdx].length);
  els.body.setSelectionRange(pos, pos);
  els.body.focus();
  onEdit();
}

function unwrapFenceBlock(lines, range) {
  if (range.open) {
    const inner = lines.slice(range.start + 1);
    lines.splice(range.start, lines.length - range.start, ...inner);
    return range.start;
  }
  const inner = lines.slice(range.start + 1, range.end);
  lines.splice(range.start, range.end - range.start + 1, ...inner);
  return range.start;
}

function recordLineFormatRepeat(formatId) {
  const item = FORMAT_MENU_ITEMS.find((x) => x[0] === formatId);
  const label = item ? item[1] : formatId;
  recordRepeatable('行格式:' + label, () => {
    const li = getBodyLineIndex();
    if (li < 0) return false;
    state.skipRepeatRecord = true;
    applyLineFormat(formatId, li);
    state.skipRepeatRecord = false;
    return true;
  });
}

function applyLineFormat(formatId, lineIdx) {
  flushMarkdownFromEditor();
  let lines = els.body.value.split('\n');
  if (!lines.length) lines = [''];
  lineIdx = Math.max(0, Math.min(lineIdx, lines.length - 1));
  const col = selectionOffsetInLine(els.body, lineIdx, lines);
  const fence = findFenceRange(lines, lineIdx);
  const markRepeat = () => {
    if (!state.skipRepeatRecord) recordLineFormatRepeat(formatId);
  };

  if (fence) {
    if (formatId === 'code' || formatId === 'body') {
      const base = unwrapFenceBlock(lines, fence);
      if (!lines.length) lines = [''];
      lineIdx = Math.min(base, lines.length - 1);
      if (formatId === 'body') {
        const plain = linePlainText(lines[lineIdx]);
        lines[lineIdx] = plain;
        commitBodyLines(lines, lineIdx, Math.min(col, plain.length));
        markRepeat();
        return;
      }
      commitBodyLines(lines, lineIdx, Math.min(col, lines[lineIdx].length));
      markRepeat();
      return;
    }
    const base = unwrapFenceBlock(lines, fence);
    if (!lines.length) lines = [''];
    lineIdx = Math.min(base + Math.max(0, lineIdx - fence.start - 1), lines.length - 1);
  }

  const plain = linePlainText(lines[lineIdx]);

  switch (formatId) {
    case 'body':
      lines[lineIdx] = plain;
      break;
    case 'h1':
      lines[lineIdx] = '# ' + plain;
      break;
    case 'h2':
      lines[lineIdx] = '## ' + plain;
      break;
    case 'h3':
      lines[lineIdx] = '### ' + plain;
      break;
    case 'h4':
      lines[lineIdx] = '#### ' + plain;
      break;
    case 'h5':
      lines[lineIdx] = '##### ' + plain;
      break;
    case 'h6':
      lines[lineIdx] = '###### ' + plain;
      break;
    case 'quote':
      lines[lineIdx] = '> ' + plain;
      break;
    case 'ul':
      lines[lineIdx] = '- ' + plain;
      break;
    case 'ol':
      lines[lineIdx] = '1. ' + plain;
      break;
    case 'todo':
      lines[lineIdx] = '- [ ] ' + plain;
      break;
    case 'hr':
      lines[lineIdx] = '---';
      break;
    case 'code': {
      const insert = [];
      if (lineIdx > 0 && lines[lineIdx - 1].trim() !== '') insert.push('');
      insert.push('```', plain, '```');
      if (lineIdx < lines.length - 1 && lines[lineIdx + 1].trim() !== '') insert.push('');
      lines.splice(lineIdx, 1, ...insert);
      const contentLine = lineIdx + (insert[0] === '' ? 2 : 1);
      const content = lines[contentLine] || '';
      commitBodyLines(lines, contentLine, Math.min(col, content.length));
      markRepeat();
      return;
    }
    default:
      break;
  }

  const nextCol = Math.min(col, lines[lineIdx].length);
  commitBodyLines(lines, lineIdx, nextCol);
  markRepeat();
}

function closeFormatMenu() {
  els.formatMenu.hidden = true;
  els.formatMenu.innerHTML = '';
  els.lineFormatBtn.classList.remove('active');
  state.formatLine = null;
  state.mermaidPicker = false;
}

function positionFormatMenuNear(anchor, menuW) {
  const rect = anchor.getBoundingClientRect();
  els.formatMenu.style.left = Math.min(rect.left, window.innerWidth - menuW - 8) + 'px';
  els.formatMenu.style.top = rect.bottom + 4 + 'px';
}

function insertDiagramBlock(lineIdx) {
  const core = diagramCore();
  if (!core) {
    toast('流程图模块未加载');
    return;
  }
  flushMarkdownFromEditor();
  const json = core.serializeDiagram(core.emptyDiagram());
  let lines = els.body.value.split('\n');
  if (!lines.length) lines = [''];
  lineIdx = Math.max(0, Math.min(lineIdx, lines.length - 1));
  const col = selectionOffsetInLine(els.body, lineIdx, lines);
  const insert = [];
  if (lineIdx > 0 && lines[lineIdx - 1].trim() !== '') insert.push('');
  insert.push('```diagram', json, '```', '');
  lines.splice(lineIdx, 1, ...insert);
  const cursorLine = lineIdx + insert.length - 1;
  commitBodyLines(lines, cursorLine, 0);
  const metas = core.findDiagramBlocksFromSource(els.body.value);
  if (wysiwygActive() && metas.length) focusAfterDiagramBlock(metas.length - 1);
  recordRepeatable('插入流程图', () => {
    const li = getBodyLineIndex();
    if (li < 0) return false;
    state.skipRepeatRecord = true;
    insertDiagramBlock(li);
    state.skipRepeatRecord = false;
    return true;
  });
}

function mermaidBlockInsertLine(lines, lineIdx) {
  if (!lines.length) return 0;
  lineIdx = Math.max(0, Math.min(lineIdx, lines.length - 1));
  const fence = findFenceRange(lines, lineIdx);
  if (!fence) return lineIdx;
  const after = fence.end + 1;
  return after >= lines.length ? lines.length : after;
}

function insertMermaidBlock(type, lineIdx) {
  const sample = MERMAID_SAMPLES[type] || MERMAID_SAMPLES.flowchart;
  flushMarkdownFromEditor();
  let lines = els.body.value.split('\n');
  if (!lines.length) lines = [''];
  lineIdx = Math.max(0, Math.min(lineIdx, lines.length - 1));
  let insertLine = mermaidBlockInsertLine(lines, lineIdx);
  if (insertLine >= lines.length) {
    lines.push('');
    insertLine = lines.length - 1;
  }
  const sampleLines = String(sample || '').split('\n');
  const insert = [];
  if (insertLine > 0 && lines[insertLine - 1].trim() !== '') insert.push('');
  insert.push('```mermaid', ...sampleLines, '```');
  if (insertLine < lines.length - 1 && lines[insertLine + 1].trim() !== '') insert.push('');
  lines.splice(insertLine, 1, ...insert);
  const metas = findMermaidBlocksFromSource(lines.join('\n'));
  const mermaidIdx = metas.length - 1;
  let cursorLine =
    mermaidIdx >= 0 && metas[mermaidIdx].endLine != null
      ? metas[mermaidIdx].endLine + 1
      : insertLine + insert.length - 1;
  if (cursorLine >= lines.length) lines.push('');
  else if (lines[cursorLine].trim() !== '') {
    lines.splice(cursorLine, 0, '');
  }
  commitBodyLines(lines, cursorLine, 0);
  if (wysiwygActive() && mermaidIdx >= 0) scheduleFocusAfterMermaidBlock(mermaidIdx);
  const typeLabel = (MERMAID_TYPE_ITEMS.find((x) => x[0] === type) || [])[1] || type;
  recordRepeatable('插入图表:' + typeLabel, () => {
    const li = getBodyLineIndex();
    if (li < 0) return false;
    state.skipRepeatRecord = true;
    insertMermaidBlock(type, li);
    state.skipRepeatRecord = false;
    return true;
  });
}

function openMermaidTypeMenu(anchor, lineIdx) {
  closeMenu();
  state.formatLine = lineIdx;
  state.mermaidPicker = true;
  positionLineGutter(lineIdx);
  els.formatMenu.innerHTML = '';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'mermaid-type-back';
  back.textContent = '← 返回';
  back.addEventListener('click', () => openFormatMenu(anchor, lineIdx));
  els.formatMenu.appendChild(back);
  for (const [id, label] of MERMAID_TYPE_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.addEventListener('click', () => {
      insertMermaidBlock(id, state.formatLine);
      closeFormatMenu();
    });
    els.formatMenu.appendChild(btn);
  }
  els.formatMenu.hidden = false;
  els.lineFormatBtn.classList.add('active');
  positionFormatMenuNear(anchor, 148);
}

function openFormatMenu(anchor, lineIdx) {
  closeMenu();
  closeFormatMenu();
  state.formatLine = lineIdx;
  positionLineGutter(lineIdx);
  for (const [id, label] of FORMAT_MENU_ITEMS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    btn.addEventListener('click', () => {
      applyLineFormat(id, state.formatLine);
      closeFormatMenu();
    });
    els.formatMenu.appendChild(btn);
  }
  const textColorBtn = document.createElement('button');
  textColorBtn.type = 'button';
  textColorBtn.textContent = '文字颜色';
  textColorBtn.addEventListener('click', () => {
    openTextColorPicker(anchor);
  });
  els.formatMenu.appendChild(textColorBtn);
  const chartBtn = document.createElement('button');
  chartBtn.type = 'button';
  chartBtn.textContent = '插入图表';
  chartBtn.addEventListener('click', () => {
    openMermaidTypeMenu(anchor, state.formatLine);
  });
  els.formatMenu.appendChild(chartBtn);
  const flowBtn = document.createElement('button');
  flowBtn.type = 'button';
  flowBtn.textContent = '插入流程图';
  flowBtn.addEventListener('click', () => {
    insertDiagramBlock(state.formatLine);
    closeFormatMenu();
  });
  els.formatMenu.appendChild(flowBtn);
  els.formatMenu.hidden = false;
  els.lineFormatBtn.classList.add('active');
  positionFormatMenuNear(anchor, 160);
}

function hideLineGutter() {
  if (state.formatLine !== null) return;
  state.lineHover = -1;
  els.lineGutter.hidden = true;
}

function onMarkdownWrapLeave(ev) {
  if (state.formatLine !== null) return;
  const wrap = els.markdownWrap;
  if (!wrap) return;
  const next = ev.relatedTarget;
  if (next && wrap.contains(next)) return;
  hideLineGutter();
}

function onMarkdownPointer(ev) {
  if (state.note && noteBlocksMarkdown(state.note)) return;
  if (wysiwygActive()) {
    const block = ev.target.closest(
      '#md-wysiwyg > h1,#md-wysiwyg > h2,#md-wysiwyg > h3,#md-wysiwyg > h4,#md-wysiwyg > h5,#md-wysiwyg > h6,#md-wysiwyg > p,#md-wysiwyg > ul,#md-wysiwyg > ol,#md-wysiwyg > blockquote,#md-wysiwyg > pre,#md-wysiwyg > hr,#md-wysiwyg > table,#md-wysiwyg > div'
    );
    const lineIdx = block ? [...els.mdWysiwyg.children].indexOf(block) : 0;
    state.lineHover = Math.max(0, lineIdx);
    if (state.formatLine !== null) state.formatLine = state.lineHover;
    const rect = block ? block.getBoundingClientRect() : els.mdWysiwyg.getBoundingClientRect();
    const wrapRect = els.markdownWrap.getBoundingClientRect();
    els.lineGutter.style.top = rect.top - wrapRect.top + els.mdWysiwyg.scrollTop + 'px';
    els.lineGutter.hidden = false;
    return;
  }
  const lineIdx = lineIndexFromPointer(els.body, ev.clientY);
  if (lineIdx === state.lineHover && !els.lineGutter.hidden) {
    positionLineGutter(lineIdx);
    return;
  }
  state.lineHover = lineIdx;
  if (state.formatLine !== null) state.formatLine = lineIdx;
  positionLineGutter(lineIdx);
}

function closeMenu() {
  els.menu.hidden = true;
  els.menu.innerHTML = '';
}

function openDocMenu(anchor) {
  if (!state.note || !state.selectedId) return;
  const node = findNode(state.tree, state.selectedId) || state.note;
  closeFormatMenu();
  closeMenu();
  const isTable = noteIsTable(state.note);
  const isBoard = noteIsBoard(state.note);
  const items = [
    ['新建文档', () => createNote(state.selectedId)],
    ['新建多维表格', () => createTable(state.selectedId)],
    ['新建画板', () => createBoard(state.selectedId)],
    ...(isTable
      ? [['导出 Excel', () => exportTableExcel()]]
      : isBoard
        ? []
        : [
            [
              '源码模式',
              () => {
                if (typeof MdWysiwyg === 'undefined') return;
                MdWysiwyg.setSourceMode(!MdWysiwyg.isSourceMode());
              },
              '',
              typeof MdWysiwyg !== 'undefined' && MdWysiwyg.isSourceMode() ? '返回所见即所得' : '源码模式',
            ],
            ['导出 PDF', () => exportNotePdf()],
            ['导出 Word', () => exportNoteWord()],
            ['历史版本', () => openHistoryDialog()],
          ]),
    ...(!isBoard ? [['存为模板', () => saveAsTemplate()]] : []),
    [
      '置顶',
      () => togglePin(node),
      '',
      node.pinned || state.note.pinned ? '取消置顶' : '置顶',
    ],
    ['重命名', () => renameNote(node)],
    ['删除', () => deleteNote(node), 'danger'],
  ];
  for (const item of items) {
    const label = item[3] || item[0];
    const fn = item[1];
    const cls = item[2];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    if (cls) btn.className = cls;
    btn.addEventListener('click', () => {
      closeMenu();
      fn();
    });
    els.menu.appendChild(btn);
  }
  const rect = anchor.getBoundingClientRect();
  els.menu.hidden = false;
  els.menu.style.left = Math.min(rect.left, window.innerWidth - 160) + 'px';
  els.menu.style.top = rect.bottom + 4 + 'px';
}

function openMenu(node, anchor) {
  closeFormatMenu();
  closeMenu();
  const items = [
    ['新建文档', () => createNote(node.id)],
    ['新建多维表格', () => createTable(node.id)],
    ['新建画板', () => createBoard(node.id)],
    node.type === 'table' || node.type === 'board' ? null : ['历史版本', () => openHistoryDialog(node)],
    ['置顶', () => togglePin(node), '', node.pinned ? '取消置顶' : '置顶'],
    ['重命名', () => renameNote(node)],
    ['删除', () => deleteNote(node), 'danger'],
  ].filter(Boolean);
  for (const item of items) {
    const label = item[3] || item[0];
    const fn = item[1];
    const cls = item[2];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = label;
    if (cls) btn.className = cls;
    btn.addEventListener('click', () => {
      closeMenu();
      fn();
    });
    els.menu.appendChild(btn);
  }
  const rect = anchor.getBoundingClientRect();
  els.menu.hidden = false;
  els.menu.style.left = Math.min(rect.left, window.innerWidth - 160) + 'px';
  els.menu.style.top = rect.bottom + 4 + 'px';
}

function persistExpanded() {
  if (!state.kb) return;
  const treeExpanded = { ...(state.config.treeExpanded || {}) };
  treeExpanded[state.kb] = [...state.expanded];
  state.config.treeExpanded = treeExpanded;
  clearTimeout(persistExpanded._t);
  persistExpanded._t = setTimeout(() => {
    api('/config', { method: 'PATCH', body: { treeExpanded } }).catch((err) => toast(err.message));
  }, 200);
}

async function loadKbs(prefer) {
  state.kbs = await api('/kbs');
  const names = state.kbs.map((kb) => kb.name);
  let next = prefer || state.kb || state.config.lastKb;
  if (!names.includes(next)) next = names[0] || null;
  state.kb = next;
  renderKbSelect();
  if (state.kb && state.kb !== state.config.lastKb) {
    state.config.lastKb = state.kb;
    await api('/config', { method: 'PATCH', body: { lastKb: state.kb } });
  }
  await loadTree();
}

async function loadTree(options) {
  state.expanded = new Set((state.config.treeExpanded && state.config.treeExpanded[state.kb]) || []);
  if (!state.kb) {
    state.tree = [];
    state.selectedId = null;
    state.note = null;
    renderTree();
    showEditor(null);
    await loadTags();
    return;
  }
  state.tree = await api('/kbs/' + encodeURIComponent(state.kb) + '/notes');
  if (state.tree.some((n) => n.id === '__pinned__')) state.expanded.add('__pinned__');
  if (state.selectedId && !findNode(state.tree, state.selectedId)) state.selectedId = null;
  renderTree();
  if (state.selectedId) {
    if (!state.note || state.note.id !== state.selectedId)
      await selectNote(state.selectedId, options);
    else showEditor(state.note);
  } else {
    const autoId = firstSelectableNoteId(state.tree);
    if (autoId) await selectNote(autoId);
    else {
      state.note = null;
      showEditor(null);
    }
  }
  await loadTags();
}

async function selectNote(id, options) {
  const searchJump = !!(options && options.searchJump);
  if (!searchJump) state.searchJumpPending = false;
  commitDiagramEditor(true);
  if (state.note && state.note.id !== id) await flushSave();
  if (state.note && noteIsBoard(state.note)) destroyBoardEditor();
  const note = await api('/notes/' + encodeURIComponent(id));
  state.selectedId = note.id;
  state.note = note;
  state.table = null;
  state.colEditId = null;
  state.dirty = false;
  showEditor(note);
  renderTree();
}

function noteSaveDelay() {
  if (!state.note || noteBlocksMarkdown(state.note)) return SAVE_DELAY;
  // Use textarea only — flushSync() would re-enter via onMarkdownChange → scheduleSave.
  const len = els.body ? (els.body.value || '').length : 0;
  return len >= 50000 ? SAVE_DELAY_LARGE : SAVE_DELAY;
}

function canonicalStoredNoteContent(content) {
  return typeof MdSerialize !== 'undefined'
    ? MdSerialize.canonicalMarkdown(content || '')
    : String(content || '');
}

function scheduleSave() {
  if (!state.note) return;
  state.dirty = true;
  setStatus('saving');
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    state.saveTimer = null;
    saveNow();
  }, noteSaveDelay());
}

async function flushSave() {
  if (state.saveTimer) {
    clearTimeout(state.saveTimer);
    state.saveTimer = null;
  }
  if (loadBoardData._t) {
    clearTimeout(loadBoardData._t);
    loadBoardData._t = null;
  }
  if (state.note && noteIsBoard(state.note) && state.dirty) {
    await persistBoard();
  }
  if (state.dirty) await saveNow();
}

async function saveNow() {
  if (!state.note) return;
  const id = state.note.id;
  const title = els.title.value.trim();
  const isTable = noteIsTable(state.note);
  const isBoard = noteIsBoard(state.note);
  const content = isTable ? state.note.content : editorMarkdownForSave();
  if (!title) {
    setStatus('failed');
    toast('标题不能为空');
    return;
  }
  const contentUnchanged =
    isTable ||
    isBoard ||
    canonicalStoredNoteContent(content) === canonicalStoredNoteContent(state.note.content);
  if (title === state.note.title && contentUnchanged && !isBoard) {
    state.dirty = false;
    setStatus('saved');
    return;
  }
  if (isBoard && title === state.note.title && !state.dirty) {
    state.dirty = false;
    setStatus('saved');
    return;
  }
  const gen = ++state.saveGen;
  setStatus('saving');
  try {
    const patch = { title };
    if (!noteBlocksMarkdown(state.note)) {
      patch.content = editorMarkdownForSave();
    }
    const note = await api('/notes/' + encodeURIComponent(id), {
      method: 'PUT',
      body: patch,
    });
    if (gen !== state.saveGen || !state.note || state.note.id !== id) return;
    const typedMore =
      els.title.value.trim() !== note.title ||
      (!noteBlocksMarkdown(state.note) &&
        canonicalStoredNoteContent(editorMarkdownForSave()) !==
          canonicalStoredNoteContent(note.content));
    state.note = { ...state.note, ...note };
    const node = findNode(state.tree, id);
    if (node && node.title !== note.title) {
      node.title = note.title;
      renderTree();
    }
    if (typedMore) {
      state.dirty = true;
      scheduleSave();
      return;
    }
    state.dirty = false;
    setStatus('saved');
  } catch (err) {
    setStatus('failed');
    toast(err.message);
  }
}

async function createKb() {
  const name = await ask({ title: '新建知识库', value: '', okText: '创建' });
  if (!name) return;
  try {
    await flushSave();
    await api('/kbs', { method: 'POST', body: { name } });
    state.kb = name;
    state.tag = null;
    state.config.lastKb = name;
    state.selectedId = null;
    state.note = null;
    await loadKbs(name);
  } catch (err) {
    toast(err.message);
  }
}

async function renameKb() {
  if (!state.kb) return;
  const name = await ask({ title: '重命名知识库', value: state.kb, okText: '重命名' });
  if (!name || name === state.kb) return;
  try {
    await flushSave();
    const old = state.kb;
    await api('/kbs/' + encodeURIComponent(old), { method: 'PATCH', body: { name } });
    const treeExpanded = { ...(state.config.treeExpanded || {}) };
    if (treeExpanded[old]) {
      treeExpanded[name] = treeExpanded[old];
      delete treeExpanded[old];
      state.config.treeExpanded = treeExpanded;
      await api('/config', { method: 'PATCH', body: { treeExpanded, lastKb: name } });
    }
    state.kb = name;
    await loadKbs(name);
  } catch (err) {
    toast(err.message);
  }
}

async function deleteKb() {
  if (!state.kb) return;
  const kbName = state.kb;
  const yes = await ask({
    title: '删除知识库',
    message:
      '将永久删除「' +
      kbName +
      '」及其全部文档文件，此操作不能撤销。请在下方输入完整库名以确认删除。',
    value: '',
    okText: '删除',
    danger: true,
    confirmMatch: kbName,
  });
  if (!yes) return;
  try {
    state.dirty = false;
    clearTimeout(state.saveTimer);
    await api('/kbs/' + encodeURIComponent(state.kb), { method: 'DELETE' });
    state.selectedId = null;
    state.note = null;
    state.kb = null;
    state.tag = null;
    await loadKbs();
  } catch (err) {
    toast(err.message);
  }
}

function cellDisplayValue(field, val) {
  if (val == null || val === '') return '';
  if (field.type === 'checkbox') return val ? '是' : '否';
  if (field.type === 'select') {
    const opt = (field.options || []).find((o) => o.id === val);
    return opt ? opt.name : String(val);
  }
  if (field.type === 'multiSelect' && Array.isArray(val)) {
    const byId = new Map((field.options || []).map((o) => [o.id, o.name]));
    return val.map((id) => byId.get(id) || id).join(' ');
  }
  return String(val);
}

function rowMatchesFilter(row, filter, fields) {
  if (!filter || !filter.fieldId) return true;
  const field = fields.find((f) => f.id === filter.fieldId);
  if (!field) return true;
  const raw = row.cells[filter.fieldId];
  const text = cellDisplayValue(field, raw).toLowerCase();
  const q = String(filter.value || '').trim().toLowerCase();
  if (!q) return true;
  if (filter.op === 'eq') return text === q;
  return text.includes(q);
}

function sortedFilteredRows() {
  if (!state.table) return [];
  let rows = state.table.rows.slice();
  const fields = state.table.fields;
  if (state.tableFilter) {
    rows = rows.filter((r) => rowMatchesFilter(r, state.tableFilter, fields));
  }
  if (state.tableSort && state.tableSort.fieldId) {
    const field = fields.find((f) => f.id === state.tableSort.fieldId);
    const dir = state.tableSort.dir === 'desc' ? -1 : 1;
  rows.sort((a, b) => {
      const av = cellDisplayValue(field, a.cells[state.tableSort.fieldId]);
      const bv = cellDisplayValue(field, b.cells[state.tableSort.fieldId]);
      if (field && field.type === 'number') {
        const an = parseFloat(av) || 0;
        const bn = parseFloat(bv) || 0;
        return (an - bn) * dir;
      }
      return av.localeCompare(bv, 'zh') * dir;
    });
  }
  return rows;
}

const TABLE_VIEW_TYPES = ['grid', 'kanban', 'calendar'];
const TABLE_VIEW_TYPE_LABEL = { grid: '表格', kanban: '看板', calendar: '日历' };

function tableViewTypeSelectOptions() {
  return TABLE_VIEW_TYPES.map((t) => ({ value: t, label: TABLE_VIEW_TYPE_LABEL[t] }));
}

function activeTableView() {
  if (!state.table || !state.table.views) return null;
  const id = state.table.activeViewId;
  return state.table.views.find((v) => v.id === id) || state.table.views[0] || null;
}

function flushActiveViewConfig() {
  const view = activeTableView();
  if (!view) return;
  if (!view.config) view.config = {};
  if (state.tableSort && state.tableSort.fieldId) view.config.sort = { ...state.tableSort };
  else delete view.config.sort;
  if (state.tableFilter && state.tableFilter.fieldId) view.config.filter = { ...state.tableFilter };
  else delete view.config.filter;
}

function syncTableViewStateFromConfig() {
  const view = activeTableView();
  state.tableSort = view?.config?.sort ? { ...view.config.sort } : null;
  state.tableFilter = view?.config?.filter ? { ...view.config.filter } : null;
  syncTableFilterUiFromState();
  state.calendarMonth = view?.config?.calendarMonth || null;
}

function schedulePersistTableViews(opts) {
  if (!state.note || state.note.type !== 'table' || !state.table) return;
  flushActiveViewConfig();
  clearTimeout(schedulePersistTableViews._t);
  const persistOpts = opts && typeof opts === 'object' ? { ...opts } : {};
  schedulePersistTableViews._pendingOpts = persistOpts;
  schedulePersistTableViews._t = setTimeout(() => {
    schedulePersistTableViews._t = null;
    const runOpts = schedulePersistTableViews._pendingOpts || {};
    schedulePersistTableViews._pendingOpts = null;
    persistTable(
      {
        fields: state.table.fields,
        rows: state.table.rows,
        views: state.table.views,
        activeViewId: state.table.activeViewId,
      },
      runOpts
    ).catch((err) => toast(err.message));
  }, 350);
}

function tableTitleField() {
  return (state.table?.fields || []).find((f) => f.type === 'text') || state.table?.fields?.[0];
}

function tableRowTitle(row) {
  const f = tableTitleField();
  if (!f) return '未命名';
  const v = row.cells[f.id];
  const s = v != null ? String(v).trim() : '';
  return s || '未命名';
}

function groupableFields() {
  return (state.table?.fields || []).filter((f) =>
    ['select', 'multiSelect', 'checkbox'].includes(f.type)
  );
}

function dateFields() {
  return (state.table?.fields || []).filter((f) => f.type === 'date');
}

function ensureKanbanGroupField(view) {
  if (!view.config) view.config = {};
  if (view.config.groupByFieldId) return view.config.groupByFieldId;
  const pick = groupableFields()[0];
  if (pick) view.config.groupByFieldId = pick.id;
  return view.config.groupByFieldId;
}

function ensureCalendarDateField(view) {
  if (!view.config) view.config = {};
  if (view.config.dateFieldId) return view.config.dateFieldId;
  const pick = dateFields()[0];
  if (pick) view.config.dateFieldId = pick.id;
  return view.config.dateFieldId;
}

function kanbanColumnKey(field, val) {
  if (field.type === 'checkbox') {
    if (val === true) return '__true__';
    if (val === false) return '__false__';
    return '__none__';
  }
  if (field.type === 'multiSelect') {
    if (Array.isArray(val) && val.length) return val[0];
    return '__none__';
  }
  if (val == null || val === '') return '__none__';
  return String(val);
}

function setKanbanCellValue(field, columnKey) {
  if (field.type === 'checkbox') {
    if (columnKey === '__true__') return true;
    if (columnKey === '__false__') return false;
    return null;
  }
  if (field.type === 'multiSelect') {
    if (columnKey === '__none__') return [];
    return [columnKey];
  }
  if (columnKey === '__none__') return null;
  return columnKey;
}

function calendarMonthCursor(view) {
  if (state.calendarMonth && /^\d{4}-\d{2}$/.test(state.calendarMonth)) {
    const [y, m] = state.calendarMonth.split('-').map(Number);
    return new Date(y, m - 1, 1);
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

function formatCalendarMonthKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return y + '-' + m;
}

async function switchTableView(viewId) {
  if (!state.table || state.table.activeViewId === viewId) return;
  flushActiveViewConfig();
  state.table.activeViewId = viewId;
  syncTableViewStateFromConfig();
  renderTableView();
  await persistTable({
    fields: state.table.fields,
    rows: state.table.rows,
    views: state.table.views,
    activeViewId: state.table.activeViewId,
  });
  renderTableView();
}

async function addTableView() {
  if (!state.table) return;
  const picked = await ask({
    title: '新建视图',
    message: '选择视图类型',
    select: tableViewTypeSelectOptions(),
    value: 'grid',
    okText: '创建',
  });
  if (picked == null || !TABLE_VIEW_TYPES.includes(picked)) return;
  flushActiveViewConfig();
  const view = {
    id: crypto.randomUUID(),
    name: TABLE_VIEW_TYPE_LABEL[picked] || '视图',
    type: picked,
    config: {},
  };
  if (picked === 'kanban') ensureKanbanGroupField(view);
  if (picked === 'calendar') ensureCalendarDateField(view);
  state.table.views.push(view);
  state.table.activeViewId = view.id;
  syncTableViewStateFromConfig();
  renderTableView();
  await persistTable({
    fields: state.table.fields,
    rows: state.table.rows,
    views: state.table.views,
    activeViewId: view.id,
  });
  renderTableView();
}

function renderTableViewTabs() {
  if (!els.tableViewTabs) return;
  els.tableViewTabs.innerHTML = '';
  if (!state.table) return;
  for (const view of state.table.views) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'table-view-tab' + (view.id === state.table.activeViewId ? ' active' : '');
    btn.setAttribute('role', 'tab');
    const name = document.createElement('span');
    name.textContent = view.name;
    const ty = document.createElement('span');
    ty.className = 'view-type';
    ty.textContent = TABLE_VIEW_TYPE_LABEL[view.type] || view.type;
    btn.append(name, ty);
    btn.addEventListener('click', () => switchTableView(view.id));
    btn.addEventListener('dblclick', async (ev) => {
      ev.stopPropagation();
      const nv = await ask({
        title: '重命名视图',
        message: '新名称',
        value: view.name,
        okText: '保存',
      });
      if (nv == null || !String(nv).trim()) return;
      flushActiveViewConfig();
      view.name = String(nv).trim() || view.name;
      schedulePersistTableViews();
      renderTableViewTabs();
    });
    btn.addEventListener('contextmenu', async (ev) => {
      ev.preventDefault();
      if ((state.table.views || []).length <= 1) {
        toast('至少保留一个视图');
        return;
      }
      const yes = await ask({
        title: '删除视图',
        message: '删除「' + view.name + '」？',
        okText: '删除',
        danger: true,
      });
      if (!yes) return;
      flushActiveViewConfig();
      state.table.views = state.table.views.filter((v) => v.id !== view.id);
      if (state.table.activeViewId === view.id) {
        state.table.activeViewId = state.table.views[0].id;
        syncTableViewStateFromConfig();
      }
      await persistTable({
        fields: state.table.fields,
        rows: state.table.rows,
        views: state.table.views,
        activeViewId: state.table.activeViewId,
      });
      renderTableView();
    });
    els.tableViewTabs.append(btn);
  }
}

function renderTableViewConfigBar() {
  const bar = els.tableViewConfig;
  if (!bar) return;
  bar.innerHTML = '';
  const view = activeTableView();
  if (!view || view.type === 'grid') {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;
  if (view.type === 'kanban') {
    const gid = ensureKanbanGroupField(view);
    const label = document.createElement('label');
    label.textContent = '分组字段';
    const sel = document.createElement('select');
    for (const f of groupableFields()) {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = f.name;
      if (f.id === gid) opt.selected = true;
      sel.append(opt);
    }
    sel.addEventListener('change', () => {
      view.config.groupByFieldId = sel.value;
      schedulePersistTableViews();
      renderTableView();
    });
    label.append(sel);
    bar.append(label);
  } else if (view.type === 'calendar') {
    const did = ensureCalendarDateField(view);
    const label = document.createElement('label');
    label.textContent = '日期字段';
    const sel = document.createElement('select');
    for (const f of dateFields()) {
      const opt = document.createElement('option');
      opt.value = f.id;
      opt.textContent = f.name;
      if (f.id === did) opt.selected = true;
      sel.append(opt);
    }
    sel.addEventListener('change', () => {
      view.config.dateFieldId = sel.value;
      schedulePersistTableViews();
      renderTableView();
    });
    label.append(sel);
    bar.append(label);
  }
}

function attachColumnResize(th, field, view) {
  const handle = document.createElement('div');
  handle.className = 'col-resize-handle';
  handle.title = '拖曳调整列宽';
  handle.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    ev.stopPropagation();
    const pid = ev.pointerId;
    const table = th.closest('table');
    if (!table) return;
    const colIdx = [...th.parentElement.children].indexOf(th);
    if (colIdx < 0) return;
    const cfgView = activeTableView() || view;
    anchorTableColumnWidthsFromDom(table, cfgView);
    const startX = ev.clientX;
    const startW = tableColumnResizeBaseline(th, field.id, cfgView);
    th.classList.add('col-resizing');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    try {
      handle.setPointerCapture(ev.pointerId);
    } catch {
      /* synthetic events in tests may not support capture */
    }
    let previewW = startW;
    const applyPreview = (w) => {
      previewW = Math.max(TABLE_COL_MIN_WIDTH, Math.round(w));
      applyTableColumnWidth(table, colIdx, previewW);
      if (cfgView) {
        if (!cfgView.config) cfgView.config = {};
        if (!cfgView.config.columnWidths) cfgView.config.columnWidths = {};
        cfgView.config.columnWidths[field.id] = previewW;
      }
      syncTableLayoutWidthFromAnchors(table, cfgView);
    };
    const finish = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      try {
        handle.releasePointerCapture(pid);
      } catch {
        /* ignore */
      }
      th.classList.remove('col-resizing');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      const finalW = previewW;
      if (cfgView) {
        if (!cfgView.config) cfgView.config = {};
        if (!cfgView.config.columnWidths) cfgView.config.columnWidths = {};
        cfgView.config.columnWidths[field.id] = finalW;
      }
      applyTableColumnWidth(table, colIdx, finalW);
      syncTableColumnWidthsFromView(table, cfgView);
      syncTableLayoutWidthFromAnchors(table, cfgView);
      requestAnimationFrame(() => {
        applyTableColumnWidth(table, colIdx, finalW);
        syncTableColumnWidthsFromView(table, cfgView);
        syncTableLayoutWidthFromAnchors(table, cfgView);
      });
      schedulePersistTableViews({ suppressRender: true });
    };
    const onMove = (e) => {
      if (e.pointerId !== pid) return;
      applyPreview(startW + (e.clientX - startX));
    };
    const onUp = (e) => {
      if (e.pointerId !== pid) return;
      applyPreview(startW + (e.clientX - startX));
      finish();
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  });
  th.append(handle);
}

function renderKanbanView() {
  const view = activeTableView();
  if (!view) return;
  const fieldId = ensureKanbanGroupField(view);
  const field = state.table.fields.find((f) => f.id === fieldId);
  if (!field) {
    const msg = document.createElement('p');
    msg.className = 'hint';
    msg.textContent = '请先添加 select / multiSelect / checkbox 字段，或在上方选择分组字段。';
    els.tableWrap.append(msg);
    return;
  }
  const columns = [];
  if (field.type === 'checkbox') {
    columns.push({ key: '__true__', label: '是', color: '#25b864' });
    columns.push({ key: '__false__', label: '否', color: '#f54a45' });
  } else if (field.type === 'select' || field.type === 'multiSelect') {
    for (const opt of field.options || []) {
      columns.push({ key: opt.id, label: opt.name, color: opt.color });
    }
  }
  columns.push({ key: '__none__', label: '未分类', color: '#888' });

  const buckets = new Map(columns.map((c) => [c.key, []]));
  for (const row of sortedFilteredRows()) {
    const key = kanbanColumnKey(field, row.cells[field.id]);
    if (!buckets.has(key)) buckets.get('__none__').push(row);
    else buckets.get(key).push(row);
  }

  const board = document.createElement('div');
  board.className = 'kanban-board';
  for (const col of columns) {
    const colEl = document.createElement('div');
    colEl.className = 'kanban-col';
    const head = document.createElement('div');
    head.className = 'kanban-col-head';
    const dot = document.createElement('span');
    dot.className = 'select-dot';
    dot.style.background = col.color || '#888';
    const title = document.createElement('span');
    title.textContent = col.label;
    const count = document.createElement('span');
    count.className = 'kanban-col-count';
    const rows = buckets.get(col.key) || [];
    count.textContent = String(rows.length);
    head.append(dot, title, count);
    const body = document.createElement('div');
    body.className = 'kanban-col-body';
    body.dataset.columnKey = col.key;

    body.addEventListener('dragover', (ev) => {
      ev.preventDefault();
      body.classList.add('drag-over');
    });
    body.addEventListener('dragleave', () => body.classList.remove('drag-over'));
    body.addEventListener('drop', async (ev) => {
      ev.preventDefault();
      body.classList.remove('drag-over');
      const rowId = ev.dataTransfer.getData('text/plain');
      if (!rowId) return;
      const nextVal = setKanbanCellValue(field, col.key);
      await persistRow(rowId, { [field.id]: nextVal });
      renderTableView();
    });

    for (const row of rows) {
      const card = document.createElement('div');
      card.className = 'kanban-card';
      card.draggable = true;
      card.dataset.rowId = row.id;
      const t = document.createElement('div');
      t.className = 'kanban-card-title';
      t.textContent = tableRowTitle(row);
      card.append(t);
      const meta = document.createElement('div');
      meta.className = 'kanban-card-meta';
      meta.textContent = field.name;
      card.append(meta);
      card.addEventListener('dragstart', (ev) => {
        ev.dataTransfer.setData('text/plain', row.id);
        ev.dataTransfer.effectAllowed = 'move';
      });
      body.append(card);
    }
    colEl.append(head, body);
    board.append(colEl);
  }
  els.tableWrap.append(board);
}

function renderCalendarView() {
  const view = activeTableView();
  if (!view) return;
  const fieldId = ensureCalendarDateField(view);
  const field = fieldId ? state.table.fields.find((f) => f.id === fieldId) : null;
  const cursor = calendarMonthCursor(view);
  const wrap = document.createElement('div');
  wrap.className = 'calendar-view';

  const nav = document.createElement('div');
  nav.className = 'calendar-nav';
  const prev = document.createElement('button');
  prev.type = 'button';
  prev.className = 'btn btn-secondary btn-sm';
  prev.textContent = '‹ 上月';
  const title = document.createElement('span');
  title.textContent = cursor.getFullYear() + ' 年 ' + (cursor.getMonth() + 1) + ' 月';
  const next = document.createElement('button');
  next.type = 'button';
  next.className = 'btn btn-secondary btn-sm';
  next.textContent = '下月 ›';
  const storeMonth = () => {
    state.calendarMonth = formatCalendarMonthKey(cursor);
    if (!view.config) view.config = {};
    view.config.calendarMonth = state.calendarMonth;
    schedulePersistTableViews();
  };
  prev.addEventListener('click', () => {
    cursor.setMonth(cursor.getMonth() - 1);
    storeMonth();
    renderTableView();
  });
  next.addEventListener('click', () => {
    cursor.setMonth(cursor.getMonth() + 1);
    storeMonth();
    renderTableView();
  });
  nav.append(prev, title, next);
  wrap.append(nav);

  const byDay = new Map();
  for (const row of sortedFilteredRows()) {
    if (!field) continue;
    const raw = row.cells[field.id];
    if (!raw) continue;
    const dayKey = String(raw).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) continue;
    if (!byDay.has(dayKey)) byDay.set(dayKey, []);
    byDay.get(dayKey).push(row);
  }

  const grid = document.createElement('div');
  grid.className = 'calendar-grid';
  for (const d of ['一', '二', '三', '四', '五', '六', '日']) {
    const h = document.createElement('div');
    h.className = 'calendar-dow';
    h.textContent = d;
    grid.append(h);
  }

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const start = new Date(year, month, 1);
  let pad = start.getDay();
  pad = pad === 0 ? 6 : pad - 1;
  const gridStart = new Date(year, month, 1 - pad);
  for (let i = 0; i < 42; i++) {
    const day = new Date(gridStart);
    day.setDate(gridStart.getDate() + i);
    const cell = document.createElement('div');
    cell.className = 'calendar-day';
    if (day.getMonth() !== month) cell.classList.add('other-month');
    const num = document.createElement('div');
    num.className = 'calendar-day-num';
    num.textContent = String(day.getDate());
    cell.append(num);
    const key =
      day.getFullYear() +
      '-' +
      String(day.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(day.getDate()).padStart(2, '0');
    const rows = byDay.get(key) || [];
    const show = rows.slice(0, 3);
    for (const row of show) {
      const item = document.createElement('div');
      item.className = 'calendar-day-item';
      item.textContent = tableRowTitle(row);
      item.title = tableRowTitle(row);
      item.addEventListener('click', () => focusTableRowInGrid(row.id));
      cell.append(item);
    }
    if (rows.length > 3) {
      const more = document.createElement('div');
      more.className = 'calendar-day-more';
      more.textContent = '+' + (rows.length - 3);
      cell.append(more);
    }
    grid.append(cell);
  }
  wrap.append(grid);
  els.tableWrap.append(wrap);
}

async function focusTableRowInGrid(rowId) {
  const gridView = (state.table.views || []).find((v) => v.type === 'grid');
  if (gridView && state.table.activeViewId !== gridView.id) {
    await switchTableView(gridView.id);
  } else {
    renderTableView();
  }
  requestAnimationFrame(() => {
    const tr = els.tableWrap.querySelector('tbody tr[data-row-id="' + rowId + '"]');
    if (tr) {
      tr.scrollIntoView({ block: 'center', behavior: 'smooth' });
      tr.classList.add('row-flash');
      setTimeout(() => tr.classList.remove('row-flash'), 1200);
    }
  });
}

function closeSelectMenus() {
  document.querySelectorAll('.select-menu').forEach((el) => el.remove());
}

function openSelectMenu(anchor, field, value, multi, onPick) {
  closeSelectMenus();
  const menu = document.createElement('div');
  menu.className = 'select-menu';
  const rect = anchor.getBoundingClientRect();
  menu.style.left = Math.min(rect.left, window.innerWidth - 200) + 'px';
  menu.style.top = rect.bottom + 4 + 'px';
  const selected = multi ? new Set(Array.isArray(value) ? value : []) : null;
  for (const opt of field.options || []) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'select-opt';
    const active = multi ? selected.has(opt.id) : value === opt.id;
    if (active) btn.classList.add('active');
    const dot = document.createElement('span');
    dot.className = 'select-dot';
    dot.style.background = opt.color || '#25b864';
    btn.append(dot, opt.name);
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      if (multi) {
        const next = new Set(selected);
        if (next.has(opt.id)) next.delete(opt.id);
        else next.add(opt.id);
        onPick([...next]);
      } else {
        onPick(opt.id);
        closeSelectMenus();
      }
    });
    menu.append(btn);
  }
  if (multi) {
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'btn btn-primary btn-sm';
    done.style.marginTop = '6px';
    done.style.width = '100%';
    done.textContent = '完成';
    done.addEventListener('click', () => closeSelectMenus());
    menu.append(done);
  }
  document.body.append(menu);
  const off = (ev) => {
    if (menu.contains(ev.target) || anchor.contains(ev.target)) return;
    closeSelectMenus();
    document.removeEventListener('click', off, true);
  };
  setTimeout(() => document.addEventListener('click', off, true), 0);
}

async function persistTable(patch, opts = {}) {
  if (!state.note || state.note.type !== 'table') return;
  const id = state.note.id;
  const suppressRender = !!opts.suppressRender;
  const gen = ++state.tableSaveGen;
  setStatus('saving');
  try {
    const data = await api('/tables/' + encodeURIComponent(id), {
      method: 'PUT',
      body: patch,
    });
    if (gen !== state.tableSaveGen || !state.note || state.note.id !== id) return;
    let views = data.views;
    if (Array.isArray(patch.views)) {
      const ids = new Set((views || []).map((v) => v.id));
      const merged = Array.isArray(views) ? views.slice() : [];
      for (const v of patch.views) {
        if (v && v.id && !ids.has(v.id)) {
          merged.push(v);
          ids.add(v.id);
        }
      }
      views = merged;
    }
    let activeViewId = data.activeViewId;
    if (!views.some((v) => v.id === activeViewId)) {
      activeViewId = views[0] ? views[0].id : null;
    }
    if (
      patch.activeViewId &&
      views.some((v) => v.id === patch.activeViewId)
    ) {
      activeViewId = patch.activeViewId;
    }
    state.table = {
      fields: data.fields,
      rows: data.rows,
      views,
      activeViewId,
    };
    syncTableViewStateFromConfig();
    if (data.meta) state.note = { ...state.note, ...data.meta };
    if (suppressRender) {
      requestAnimationFrame(() => {
        const live = els.tableWrap && els.tableWrap.querySelector('.data-table');
        const v = activeTableView();
        if (live) {
          syncTableColumnWidthsFromView(live, v);
          syncTableLayoutWidthFromAnchors(live, v);
        }
      });
    } else {
      renderTableView();
    }
    setStatus('saved');
  } catch (err) {
    setStatus('failed');
    toast(err.message);
  }
}

async function persistRow(rowId, cells) {
  if (!state.note || state.note.type !== 'table') return;
  const id = state.note.id;
  setStatus('saving');
  try {
    const row = await api(
      '/tables/' + encodeURIComponent(id) + '/rows/' + encodeURIComponent(rowId),
      { method: 'PUT', body: { cells } }
    );
    if (!state.table) return;
    const idx = state.table.rows.findIndex((r) => r.id === rowId);
    if (idx >= 0) state.table.rows[idx] = row;
    setStatus('saved');
  } catch (err) {
    setStatus('failed');
    toast(err.message);
  }
}

async function persistRowHeight(rowId, height) {
  if (!state.note || state.note.type !== 'table') return;
  const id = state.note.id;
  setStatus('saving');
  try {
    const row = await api(
      '/tables/' + encodeURIComponent(id) + '/rows/' + encodeURIComponent(rowId),
      { method: 'PUT', body: { height } }
    );
    if (!state.table) return;
    const idx = state.table.rows.findIndex((r) => r.id === rowId);
    if (idx >= 0) state.table.rows[idx] = row;
    setStatus('saved');
  } catch (err) {
    setStatus('failed');
    toast(err.message);
  }
}

async function loadTableData() {
  if (!state.note || state.note.type !== 'table') return;
  const data = await api('/tables/' + encodeURIComponent(state.note.id));
  state.table = {
    fields: data.fields,
    rows: data.rows,
    views: data.views,
    activeViewId: data.activeViewId,
  };
  syncTableViewStateFromConfig();
  if (data.meta) state.note = { ...state.note, ...data.meta, type: 'table' };
  renderFilterFieldOptions();
  renderTableView();
}

function renderFilterFieldOptions() {
  const sel = els.tableFilterField;
  if (!sel) return;
  sel.innerHTML = '';
  const empty = document.createElement('option');
  empty.value = '';
  empty.textContent = '字段';
  sel.append(empty);
  for (const f of (state.table && state.table.fields) || []) {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = f.name;
    sel.append(opt);
  }
  syncTableFilterUiFromState();
}

function syncTableFilterUiFromState() {
  const tf = state.tableFilter;
  if (els.tableFilterField) {
    els.tableFilterField.value = tf?.fieldId || '';
  }
  if (els.tableFilterOp) {
    els.tableFilterOp.value = tf?.op || 'contains';
  }
  if (els.tableFilterVal) {
    els.tableFilterVal.value = tf?.value || '';
  }
}

function renderSelectCell(td, field, row) {
  const wrap = document.createElement('div');
  wrap.className = 'cell-select-wrap';
  const val = row.cells[field.id];
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'cell-select-btn';
  const multi = field.type === 'multiSelect';
  const renderPill = (opt) => {
    const pill = document.createElement('span');
    pill.className = 'select-pill';
    pill.style.background = (opt.color || '#25b864') + '22';
    const dot = document.createElement('span');
    dot.className = 'select-dot';
    dot.style.background = opt.color || '#25b864';
    pill.append(dot, opt.name);
    return pill;
  };
  if (multi && Array.isArray(val) && val.length) {
    const byId = new Map((field.options || []).map((o) => [o.id, o]));
    for (const oid of val) {
      const opt = byId.get(oid);
      if (opt) btn.append(renderPill(opt));
    }
  } else if (!multi && val) {
    const opt = (field.options || []).find((o) => o.id === val);
    if (opt) btn.append(renderPill(opt));
    else btn.textContent = '选择…';
  } else {
    btn.textContent = '选择…';
  }
  btn.addEventListener('click', (ev) => {
    ev.stopPropagation();
    openSelectMenu(btn, field, val, multi, (next) => {
      row.cells[field.id] = next;
      persistRow(row.id, { [field.id]: next });
      renderTableView();
    });
  });
  wrap.append(btn);
  td.append(wrap);
}

function renderTableView() {
  renderTableViewTabs();
  renderTableViewConfigBar();
  closeSelectMenus();
  els.tableWrap.innerHTML = '';
  els.tableWrap.className = 'table-wrap';
  if (!state.table) {
    loadTableData().catch((err) => toast(err.message));
    return;
  }
  const view = activeTableView();
  if (view?.type === 'kanban') {
    renderKanbanView();
    return;
  }
  if (view?.type === 'calendar') {
    renderCalendarView();
    return;
  }
  els.tableWrap.classList.add('grid-freeze-col');
  const gridView = view || { config: {} };
  const table = document.createElement('table');
  table.className = 'data-table freeze-first-col';
  const colgroup = document.createElement('colgroup');
  for (const field of state.table.fields) {
    const col = document.createElement('col');
    const colW0 = gridView.config?.columnWidths?.[field.id];
    if (colW0) col.style.width = colW0 + 'px';
    colgroup.append(col);
  }
  const actionCol = document.createElement('col');
  actionCol.style.width = TABLE_ACTION_COL_WIDTH + 'px';
  actionCol.style.minWidth = TABLE_ACTION_COL_WIDTH + 'px';
  colgroup.append(actionCol);
  table.append(colgroup);
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  let colIdx = 0;
  for (const field of state.table.fields) {
    const th = document.createElement('th');
    th.classList.add('th-col');
    if (colIdx === 0) th.classList.add('col-frozen');
    const colW = gridView.config?.columnWidths?.[field.id];
    if (colW) {
      th.style.width = colW + 'px';
      th.style.minWidth = colW + 'px';
      th.style.maxWidth = colW + 'px';
    }
    attachColumnResize(th, field, gridView);
    const inner = document.createElement('div');
    inner.className = 'th-inner';
    const icon = document.createElement('span');
    icon.className = 'field-type-icon';
    icon.title = FIELD_TYPE_LABEL[field.type] || field.type;
    icon.textContent = FIELD_TYPE_ICON[field.type] || '?';
    const name = document.createElement('span');
    name.className = 'th-name';
    name.textContent = field.name;
    const sortBtn = document.createElement('button');
    sortBtn.type = 'button';
    sortBtn.className = 'th-sort';
    sortBtn.textContent = '↕';
    sortBtn.title = '排序';
    if (state.tableSort && state.tableSort.fieldId === field.id) {
      sortBtn.classList.add('active');
      sortBtn.textContent = state.tableSort.dir === 'desc' ? '↓' : '↑';
    }
    sortBtn.addEventListener('click', () => {
      if (!state.tableSort || state.tableSort.fieldId !== field.id) {
        state.tableSort = { fieldId: field.id, dir: 'asc' };
      } else if (state.tableSort.dir === 'asc') {
        state.tableSort.dir = 'desc';
      } else {
        state.tableSort = null;
      }
      schedulePersistTableViews();
      renderTableView();
    });
    const gear = document.createElement('button');
    gear.type = 'button';
    gear.className = 'th-gear';
    gear.textContent = '⚙';
    gear.title = '列设置';
    gear.addEventListener('click', () => openColSettings(field));
    inner.append(icon, name, sortBtn, gear);
    th.append(inner);
    applyTableCellAlign(th, field);
    headRow.append(th);
    colIdx += 1;
  }
  const actTh = document.createElement('th');
  actTh.className = 'row-actions';
  headRow.append(actTh);
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement('tbody');
  for (const row of sortedFilteredRows()) {
    const tr = document.createElement('tr');
    tr.dataset.rowId = row.id;
    let bodyColIdx = 0;
    for (const field of state.table.fields) {
      const td = document.createElement('td');
      if (bodyColIdx === 0) td.classList.add('col-frozen');
      const colW = gridView.config?.columnWidths?.[field.id];
      if (colW) {
        td.style.width = colW + 'px';
        td.style.minWidth = colW + 'px';
        td.style.maxWidth = colW + 'px';
      }
      const val = row.cells[field.id];
      if (field.type === 'checkbox') {
        const box = document.createElement('label');
        box.className = 'cell-check';
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.checked = !!val;
        input.addEventListener('change', () => {
          row.cells[field.id] = input.checked;
          persistRow(row.id, { [field.id]: input.checked });
        });
        box.append(input);
        td.append(box);
      } else if (field.type === 'select' || field.type === 'multiSelect') {
        renderSelectCell(td, field, row);
      } else if (field.type === 'date') {
        const input = document.createElement('input');
        input.type = 'date';
        input.className = 'cell-input';
        input.value = val ? String(val) : '';
        input.addEventListener('change', () => {
          row.cells[field.id] = input.value || null;
          persistRow(row.id, { [field.id]: input.value || null });
        });
        td.append(input);
      } else if (field.type === 'number') {
        const input = document.createElement('input');
        input.type = 'text';
        input.inputMode = 'decimal';
        input.className = 'cell-input num';
        input.value = val != null && val !== '' ? String(val) : '';
        input.addEventListener('change', () => {
          const num = input.value.trim() === '' ? null : Number(input.value);
          row.cells[field.id] = Number.isFinite(num) ? num : input.value;
          persistRow(row.id, { [field.id]: row.cells[field.id] });
        });
        td.append(input);
      } else {
        const input = document.createElement('textarea');
        input.className = 'cell-input';
        input.rows = 1;
        input.value = val != null ? String(val) : '';
        const onTextCellInput = () => {
          row.cells[field.id] = input.value;
          syncTextCellHeight(input);
        };
        input.addEventListener('input', onTextCellInput);
        input.addEventListener('change', () => {
          row.cells[field.id] = input.value;
          persistRow(row.id, { [field.id]: input.value });
        });
        td.append(input);
      }
      td.dataset.rowId = row.id;
      td.dataset.fieldId = field.id;
      td.dataset.fieldType = field.type;
      const cellBg = tableCellBgResolved(row, field.id);
      if (cellBg) td.style.backgroundColor = cellBg;
      td.addEventListener('contextmenu', (ev) => {
        ev.preventDefault();
        openTableBgMenu(ev.clientX, ev.clientY, row.id, field.id);
      });
      if (fillableFieldTypes().has(field.type)) {
        td.addEventListener('mousedown', (ev) => {
          if (ev.button !== 0) return;
          onTableCellPick(td, row.id, field.id, ev);
        });
      }
      applyTableCellAlign(td, field);
      tr.append(td);
      bodyColIdx += 1;
    }
    const act = document.createElement('td');
    act.className = 'row-actions';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'row-del';
    del.title = '删行';
    del.textContent = '×';
    del.addEventListener('click', () => deleteTableRow(row.id));
    act.append(del);
    tr.append(act);
    attachTableRowResize(tr, row);
    tbody.append(tr);
  }
  table.append(tbody);
  els.tableWrap.append(table);
  const renderView = gridView;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      ensureTableColumnsMeetMinWidth(table, renderView);
      syncAllTableTextCellHeights();
      if (allTableColumnWidthsAnchored(renderView)) {
        syncTableLayoutWidthFromAnchors(table, renderView);
      }
    });
  });
  paintTableSelection();

  if (state.colEditId) {
    const field = state.table.fields.find((f) => f.id === state.colEditId);
    if (field) appendColSettingsPanel(field);
  }
}

async function deleteTableRow(rowId) {
  if (!state.note) return;
  try {
    await api(
      '/tables/' + encodeURIComponent(state.note.id) + '/rows/' + encodeURIComponent(rowId),
      { method: 'DELETE' }
    );
    if (state.table) state.table.rows = state.table.rows.filter((r) => r.id !== rowId);
    renderTableView();
  } catch (err) {
    toast(err.message);
  }
}

async function addTableRow() {
  if (!state.note) return;
  try {
    setStatus('saving');
    const row = await api('/tables/' + encodeURIComponent(state.note.id) + '/rows', {
      method: 'POST',
      body: { cells: {} },
    });
    if (state.table) state.table.rows.push(row);
    renderTableView();
    setStatus('saved');
    recordRepeatable('加行', () => {
      addTableRow();
      return true;
    });
  } catch (err) {
    setStatus('failed');
    toast(err.message);
  }
}

async function addTableColumn() {
  if (!state.table) return;
  const field = {
    id: crypto.randomUUID(),
    name: '新列',
    type: 'text',
  };
  await persistTable({
    fields: state.table.fields.concat(field),
    rows: state.table.rows,
  });
  renderFilterFieldOptions();
  recordRepeatable('加列', () => {
    addTableColumn();
    return true;
  });
}

function openColSettings(field) {
  state.colEditId = field.id;
  renderTableView();
}

function appendColSettingsPanel(field) {
  const panel = document.createElement('div');
  panel.className = 'col-dialog-panel';
  const title = document.createElement('strong');
  title.textContent = '列设置：' + field.name;
  panel.append(title);

  const nameLabel = document.createElement('label');
  nameLabel.textContent = '列名';
  const nameInput = document.createElement('input');
  nameInput.value = field.name;
  panel.append(nameLabel, nameInput);

  const typeLabel = document.createElement('label');
  typeLabel.textContent = '类型';
  const typeSel = document.createElement('select');
  for (const t of ['text', 'number', 'select', 'multiSelect', 'date', 'checkbox']) {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = FIELD_TYPE_LABEL[t];
    if (field.type === t) opt.selected = true;
    typeSel.append(opt);
  }
  panel.append(typeLabel, typeSel);

  const alignLabel = document.createElement('label');
  alignLabel.textContent = '对齐';
  const alignSel = document.createElement('select');
  const alignItems = [
    ['left', '居左'],
    ['center', '居中'],
    ['right', '居右'],
  ];
  for (const [val, label] of alignItems) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    if (fieldEffectiveAlign(field) === val) opt.selected = true;
    alignSel.append(opt);
  }
  alignSel.addEventListener('change', () => {
    field.align = alignSel.value;
  });
  panel.append(alignLabel, alignSel);

  const optBox = document.createElement('div');
  optBox.hidden = field.type !== 'select' && field.type !== 'multiSelect';

  function renderOpts() {
    optBox.innerHTML = '';
    const lbl = document.createElement('label');
    lbl.textContent = '选项（名称 + 颜色）';
    optBox.append(lbl);
    const opts = field.options || [];
    for (let i = 0; i < opts.length; i++) {
      const o = opts[i];
      const row = document.createElement('div');
      row.className = 'opt-row';
      const name = document.createElement('input');
      name.type = 'text';
      name.value = o.name;
      name.addEventListener('input', () => {
        o.name = name.value;
      });
      const color = document.createElement('input');
      color.type = 'color';
      color.value = o.color || OPTION_COLORS[i % OPTION_COLORS.length];
      color.addEventListener('input', () => {
        o.color = color.value;
      });
      row.append(name, color);
      optBox.append(row);
    }
    const addOpt = document.createElement('button');
    addOpt.type = 'button';
    addOpt.className = 'btn btn-secondary btn-sm';
    addOpt.textContent = '添加选项';
    addOpt.addEventListener('click', () => {
      if (!field.options) field.options = [];
      field.options.push({
        id: crypto.randomUUID(),
        name: '选项',
        color: OPTION_COLORS[field.options.length % OPTION_COLORS.length],
      });
      renderOpts();
    });
    optBox.append(addOpt);
  }
  renderOpts();
  typeSel.addEventListener('change', () => {
    field.type = typeSel.value;
    field.align = field.type === 'number' ? 'right' : 'left';
    alignSel.value = field.align;
    if ((field.type === 'select' || field.type === 'multiSelect') && !(field.options || []).length) {
      field.options = [
        { id: crypto.randomUUID(), name: '选项一', color: OPTION_COLORS[0] },
        { id: crypto.randomUUID(), name: '选项二', color: OPTION_COLORS[1] },
      ];
    }
    optBox.hidden = field.type !== 'select' && field.type !== 'multiSelect';
    renderOpts();
  });
  panel.append(optBox);

  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  actions.style.marginTop = '10px';
  const save = document.createElement('button');
  save.type = 'button';
  save.className = 'btn btn-primary btn-sm';
  save.textContent = '保存列';
  save.addEventListener('click', () => {
    field.name = nameInput.value.trim() || field.name;
    state.colEditId = null;
    persistTable({ fields: state.table.fields, rows: state.table.rows }).then(() =>
      renderFilterFieldOptions()
    );
  });
  const delCol = document.createElement('button');
  delCol.type = 'button';
  delCol.className = 'btn btn-secondary btn-sm btn-text-danger';
  delCol.textContent = '删列';
  delCol.addEventListener('click', async () => {
    const yes = await ask({
      title: '删除列',
      message: '删除「' + field.name + '」及其全部单元格数据。',
      okText: '删除',
      danger: true,
    });
    if (!yes) return;
    const fields = state.table.fields.filter((f) => f.id !== field.id);
    const rows = state.table.rows.map((r) => {
      const cells = { ...r.cells };
      delete cells[field.id];
      return { id: r.id, cells };
    });
    state.colEditId = null;
    await persistTable({ fields, rows });
    renderFilterFieldOptions();
  });
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'btn btn-secondary btn-sm';
  cancel.textContent = '关闭';
  cancel.addEventListener('click', () => {
    state.colEditId = null;
    loadTableData().catch((err) => toast(err.message));
  });
  actions.append(save, delCol, cancel);
  panel.append(actions);
  els.tableWrap.append(panel);
}

function boardPayloadEqual(a, b) {
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

async function loadBoardData() {
  if (!state.note || !noteIsBoard(state.note)) return;
  const data = await api('/boards/' + encodeURIComponent(state.note.id));
  if (data.meta) state.note = { ...state.note, ...data.meta, type: 'board' };
  destroyBoardEditor();
  const payload = { width: data.width, height: data.height, shapes: data.shapes || [] };
  state.boardSnapshot = payload;
  state.boardEditor = new BoardEditor(els.boardMount, {
    width: payload.width,
    height: payload.height,
    shapes: payload.shapes,
    onChange: () => {
      state.dirty = true;
      setStatus('saving');
      clearTimeout(loadBoardData._t);
      loadBoardData._t = setTimeout(() => {
        loadBoardData._t = null;
        persistBoard().catch((err) => toast(err.message));
      }, SAVE_DELAY);
    },
    askConfirm,
  });
}

async function persistBoard() {
  if (!state.note || !noteIsBoard(state.note) || !state.boardEditor) return;
  const id = state.note.id;
  const payload = state.boardEditor.getPayload();
  if (state.boardSnapshot && boardPayloadEqual(state.boardSnapshot, payload)) {
    state.dirty = false;
    setStatus('saved');
    return;
  }
  const gen = ++state.boardSaveGen;
  setStatus('saving');
  try {
    const data = await api('/boards/' + encodeURIComponent(id), {
      method: 'PUT',
      body: payload,
    });
    if (gen !== state.boardSaveGen || !state.note || state.note.id !== id) return;
    state.boardSnapshot = { width: data.width, height: data.height, shapes: data.shapes || [] };
    if (data.meta) state.note = { ...state.note, ...data.meta, type: 'board' };
    state.dirty = false;
    setStatus('saved');
  } catch (err) {
    setStatus('failed');
    toast(err.message);
  }
}

function positionMenuNear(anchor, width) {
  const rect = anchor.getBoundingClientRect();
  els.menu.hidden = false;
  els.menu.style.left = Math.min(rect.left, window.innerWidth - (width || 160)) + 'px';
  els.menu.style.top = rect.bottom + 4 + 'px';
}

function openNewMenu(anchor) {
  if (!state.kb) {
    toast('请先选择知识库');
    return;
  }
  closeFormatMenu();
  closeMenu();
  const parent = state.selectedId || null;
  const items = [
    ['空白文档', () => createNote(parent)],
    ['空白表格', () => createTable(parent)],
    ['从模板新建…', () => openTemplatePicker(parent)],
  ];
  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = item[0];
    btn.addEventListener('click', () => {
      closeMenu();
      item[1]();
    });
    els.menu.appendChild(btn);
  }
  positionMenuNear(anchor, 200);
}

async function openTemplatePicker(parent) {
  if (!state.kb) return;
  try {
    const list = await api('/templates');
    if (!list.length) {
      toast('暂无模板');
      return;
    }
    closeFormatMenu();
    closeMenu();
    for (const tpl of list) {
      const label = tpl.builtin ? tpl.name : tpl.name + '（自定义）';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = label;
      btn.addEventListener('click', () => {
        closeMenu();
        createFromTemplate(tpl.id, parent);
      });
      els.menu.appendChild(btn);
    }
    positionMenuNear(els.noteNewMore || els.noteNew, 220);
  } catch (err) {
    toast(err.message);
  }
}

async function createFromTemplate(templateId, parent) {
  if (!state.kb) return;
  try {
    await flushSave();
    const result = await api('/kbs/' + encodeURIComponent(state.kb) + '/from-template', {
      method: 'POST',
      body: { templateId, parent: parent || null },
    });
    const meta = result.meta;
    if (parent) {
      state.expanded.add(parent);
      persistExpanded();
    }
    state.selectedId = meta.id;
    state.dirty = false;
    if (result.kind === 'table') {
      state.note = { ...meta, type: 'table', kb: state.kb, tags: meta.tags || [] };
      state.table = null;
    } else {
      state.note = { ...meta, kb: state.kb, type: meta.type || 'note' };
    }
    await loadTree();
    showEditor(state.note);
    els.title.focus();
    els.title.select();
  } catch (err) {
    toast(err.message);
  }
}

async function saveAsTemplate() {
  if (!state.note || noteIsBoard(state.note)) return;
  const defaultName = state.note.title || (noteIsTable(state.note) ? '我的表格模板' : '我的笔记模板');
  const name = await ask({ title: '存为模板', value: defaultName, okText: '保存' });
  if (!name || !name.trim()) return;
  try {
    if (state.dirty) await flushSave();
    await api('/templates', { method: 'POST', body: { name: name.trim(), fromId: state.note.id } });
    toast('已存为模板：' + name.trim());
  } catch (err) {
    toast(err.message);
  }
}

async function createBoard(parent) {
  if (!state.kb) return;
  try {
    await flushSave();
    const meta = await api('/kbs/' + encodeURIComponent(state.kb) + '/boards', {
      method: 'POST',
      body: { title: '未命名画板', parent: parent || null },
    });
    if (parent) {
      state.expanded.add(parent);
      persistExpanded();
    }
    state.selectedId = meta.id;
    state.note = { ...meta, type: 'board', kb: state.kb, tags: meta.tags || [] };
    state.dirty = false;
    await loadTree();
    showEditor(state.note);
    els.title.focus();
    els.title.select();
  } catch (err) {
    toast(err.message);
  }
}

async function createTable(parent) {
  if (!state.kb) return;
  try {
    await flushSave();
    const meta = await api('/kbs/' + encodeURIComponent(state.kb) + '/tables', {
      method: 'POST',
      body: { title: '未命名表格', parent: parent || null },
    });
    if (parent) {
      state.expanded.add(parent);
      persistExpanded();
    }
    state.selectedId = meta.id;
    state.note = { ...meta, type: 'table', kb: state.kb, tags: meta.tags || [] };
    state.table = null;
    state.dirty = false;
    await loadTree();
    showEditor(state.note);
    els.title.focus();
    els.title.select();
  } catch (err) {
    toast(err.message);
  }
}

async function createNote(parent) {
  if (!state.kb) return;
  try {
    await flushSave();
    const note = await api('/kbs/' + encodeURIComponent(state.kb) + '/notes', {
      method: 'POST',
      body: { title: '未命名', parent: parent || null, content: '' },
    });
    if (parent) {
      state.expanded.add(parent);
      persistExpanded();
    }
    state.selectedId = note.id;
    state.note = note;
    state.dirty = false;
    await loadTree();
    showEditor(note);
    els.title.focus();
    els.title.select();
  } catch (err) {
    toast(err.message);
  }
}

async function renameNote(node) {
  const title = await ask({ title: '重命名文档', value: node.title, okText: '重命名' });
  if (!title || title === node.title) return;
  try {
    if (state.note && state.note.id === node.id) await flushSave();
    const note = await api('/notes/' + encodeURIComponent(node.id), {
      method: 'PUT',
      body: { title },
    });
    if (state.note && state.note.id === node.id) {
      state.note = note;
      els.title.value = note.title;
    }
    await loadTree();
  } catch (err) {
    toast(err.message);
  }
}

async function togglePin(node) {
  if (!node || node.type === 'group') return;
  try {
    const pinned = !node.pinned;
    await api('/notes/' + encodeURIComponent(node.id), { method: 'PUT', body: { pinned } });
    if (state.note && state.note.id === node.id) state.note.pinned = pinned;
    await loadTree();
    toast(pinned ? '已置顶' : '已取消置顶');
  } catch (err) {
    toast(err.message);
  }
}

const historyUi = { id: null, ts: null };

async function openHistoryDialog(node) {
  const id = (node && node.id) || (state.note && state.note.id);
  if (!id) return;
  historyUi.id = id;
  historyUi.ts = null;
  els.historyRestore.disabled = true;
  els.historyPreviewBody.hidden = true;
  els.historyPreviewBody.innerHTML = '';
  els.historyList.innerHTML = '<p class="hint">加载中…</p>';
  els.historyDialog.hidden = false;
  try {
  const list = await api('/notes/' + encodeURIComponent(id) + '/history');
    renderHistoryList(list);
  } catch (err) {
    els.historyList.innerHTML = '<p class="hint">' + err.message + '</p>';
  }
}

function renderHistoryList(list) {
  els.historyList.innerHTML = '';
  if (!list.length) {
    els.historyList.innerHTML = '<p class="hint">还没有历史版本。每次保存正文时会自动留档（最多 50 份）。</p>';
    return;
  }
  for (const item of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'history-item' + (historyUi.ts === item.ts ? ' selected' : '');
    btn.innerHTML =
      '<div class="history-item-time">' +
      (item.savedAt || item.ts) +
      '</div><div>' +
      (item.summary || '（无摘要）') +
      '</div>';
    btn.addEventListener('click', () => selectHistoryItem(item.ts));
    els.historyList.appendChild(btn);
  }
}

async function selectHistoryItem(ts) {
  if (!historyUi.id) return;
  historyUi.ts = ts;
  els.historyRestore.disabled = false;
  try {
    const snap = await api(
      '/notes/' + encodeURIComponent(historyUi.id) + '/history/' + encodeURIComponent(ts)
    );
    const html = marked.parse(snap.content || '');
    els.historyPreviewBody.innerHTML = html;
    els.historyPreviewBody.hidden = false;
    const list = await api('/notes/' + encodeURIComponent(historyUi.id) + '/history');
    renderHistoryList(list);
  } catch (err) {
    toast(err.message);
  }
}

async function restoreHistoryVersion() {
  if (!historyUi.id || !historyUi.ts) return;
  const yes = await ask({
    title: '恢复历史版本',
    message: '用选中的版本覆盖当前文档内容？',
    okText: '恢复',
  });
  if (!yes) return;
  try {
    const note = await api(
      '/notes/' + encodeURIComponent(historyUi.id) + '/history/' + encodeURIComponent(historyUi.ts) + '/restore',
      { method: 'POST' }
    );
    els.historyDialog.hidden = true;
    if (state.note && state.note.id === historyUi.id) {
      state.note = note;
      showEditor(note);
    }
    await loadTree();
    toast('已恢复历史版本');
  } catch (err) {
    toast(err.message);
  }
}

function formatTrashPath(item) {
  const kb = item.kb ? item.kb + ' / ' : '';
  const rel = item.originalPath ? item.originalPath.replace(/^kb-[^/]+\//, '') : '';
  return kb + (rel || item.title);
}

function renderTrashInto(container, items) {
  container.innerHTML = '';
  if (!items.length) {
    container.innerHTML = '<p class="hint">回收站为空。</p>';
    return;
  }
  for (const item of items) {
    const row = document.createElement('div');
    row.className = 'trash-item';
    const meta = document.createElement('div');
    meta.className = 'trash-item-meta';
    meta.innerHTML =
      '<div class="trash-item-title">' +
      (item.title || '未命名') +
      '</div><div class="trash-item-sub">原位置：' +
      formatTrashPath(item) +
      ' · 删除于 ' +
      (item.trashedAt || '') +
      '</div>';
    const restoreBtn = document.createElement('button');
    restoreBtn.type = 'button';
    restoreBtn.className = 'btn btn-secondary btn-sm';
    restoreBtn.textContent = '恢复';
    restoreBtn.addEventListener('click', () => restoreTrashItem(item.id));
    const purgeBtn = document.createElement('button');
    purgeBtn.type = 'button';
    purgeBtn.className = 'btn btn-secondary btn-sm btn-text-danger';
    purgeBtn.textContent = '彻底删除';
    purgeBtn.addEventListener('click', () => purgeTrashItem(item.id));
    row.append(meta, restoreBtn, purgeBtn);
    container.appendChild(row);
  }
}

async function loadTrashLists() {
  const items = await api('/trash');
  renderTrashInto(els.trashList, items);
  renderTrashInto(els.settingsTrash, items);
}

async function openTrashDialog() {
  els.trashDialog.hidden = false;
  try {
    await loadTrashLists();
  } catch (err) {
    toast(err.message);
  }
}

async function restoreTrashItem(id) {
  try {
    await api('/trash/' + encodeURIComponent(id) + '/restore', { method: 'POST' });
    await loadTrashLists();
    await loadKbs(state.kb);
    toast('已恢复');
  } catch (err) {
    toast(err.message);
  }
}

async function purgeTrashItem(id) {
  const yes = await ask({
    title: '彻底删除',
    message: '文件将从磁盘删除，无法恢复。',
    okText: '删除',
    danger: true,
  });
  if (!yes) return;
  try {
    await api('/trash/' + encodeURIComponent(id), { method: 'DELETE' });
    await loadTrashLists();
    toast('已彻底删除');
  } catch (err) {
    toast(err.message);
  }
}

async function deleteNote(node) {
  const yes = await ask({
    title: '删除文档',
    message: '将「' + node.title + '」移入回收站。它的子文档会上移到上一层。',
    okText: '删除',
    danger: true,
  });
  if (!yes) return;
  try {
    if (state.note && state.note.id === node.id) {
      state.dirty = false;
      clearTimeout(state.saveTimer);
    }
    await api('/notes/' + encodeURIComponent(node.id), { method: 'DELETE' });
    if (state.selectedId === node.id) {
      state.selectedId = node.parent || null;
      state.note = null;
    }
    await loadTree();
    if (state.selectedId) await selectNote(state.selectedId);
  } catch (err) {
    toast(err.message);
  }
}

async function moveNote(id, parent) {
  if (!id || id === parent) return;
  const node = findNode(state.tree, id);
  if (!node) return;
  const nextParent = parent || null;
  if ((node.parent || null) === nextParent) return;
  if (nextParent) {
    const blocked = descendantIds(node);
    blocked.add(node.id);
    if (blocked.has(nextParent)) {
      toast('不能把文档移到自己或自己的子文档下');
      return;
    }
  }
  try {
    await flushSave();
    await api('/notes/' + encodeURIComponent(id), {
      method: 'PUT',
      body: { parent: nextParent },
    });
    if (nextParent) {
      state.expanded.add(nextParent);
      persistExpanded();
    }
    if (state.note && state.note.id === id) state.note.parent = nextParent;
    await loadTree();
  } catch (err) {
    toast(err.message);
  }
}

function refreshKbManageDialog() {
  if (!els.kbManageDialog) return;
  const hasKb = !!state.kb;
  if (els.kbManageRename) els.kbManageRename.disabled = !hasKb;
  if (els.kbManageDelete) els.kbManageDelete.disabled = !hasKb;
}

function openKbManageDialog() {
  if (!els.kbManageDialog) return;
  refreshKbManageDialog();
  els.kbManageDialog.hidden = false;
}

function closeKbManageDialog() {
  if (els.kbManageDialog) els.kbManageDialog.hidden = true;
}

if (els.kbManageOpen) {
  els.kbManageOpen.addEventListener('click', openKbManageDialog);
}
if (els.kbManageClose) {
  els.kbManageClose.addEventListener('click', closeKbManageDialog);
}
if (els.kbManageNew) {
  els.kbManageNew.addEventListener('click', () => {
    closeKbManageDialog();
    createKb().catch((err) => toast(err.message));
  });
}
if (els.kbManageRename) {
  els.kbManageRename.addEventListener('click', () => {
    closeKbManageDialog();
    renameKb().catch((err) => toast(err.message));
  });
}
if (els.kbManageDelete) {
  els.kbManageDelete.addEventListener('click', () => {
    closeKbManageDialog();
    deleteKb().catch((err) => toast(err.message));
  });
}
els.noteNew.addEventListener('click', () => createNote(null));
if (els.noteNewMore) {
  els.noteNewMore.addEventListener('click', (ev) => {
    ev.stopPropagation();
    openNewMenu(els.noteNewMore);
  });
}

if (els.noteImport) {
  els.noteImport.addEventListener('change', () => {
    const files = els.noteImport.files;
    els.noteImport.value = '';
    if (!files || !files.length) return;
    importFiles(files).catch((err) => toast(err.message));
  });
}

if (els.insertImage) {
  els.insertImage.addEventListener('change', () => {
    const file = els.insertImage.files && els.insertImage.files[0];
    els.insertImage.value = '';
    if (!file) return;
    uploadAttachmentToNote(file, { insertMarkdown: true }).catch((err) => toast(err.message));
  });
}

function onFileDragOver(ev) {
  if (![...ev.dataTransfer.types].includes('Files')) return;
  ev.preventDefault();
  ev.dataTransfer.dropEffect = 'copy';
}

function bindEditorFileDrop(zone) {
  if (!zone) return;
  zone.addEventListener('dragover', (ev) => {
    onFileDragOver(ev);
    zone.classList.add('drop-active');
  });
  zone.addEventListener('dragleave', (ev) => {
    const next = ev.relatedTarget;
    if (next && zone.contains(next)) return;
    zone.classList.remove('drop-active');
  });
  zone.addEventListener('drop', (ev) => {
    zone.classList.remove('drop-active');
    const files = [...(ev.dataTransfer.files || [])];
    if (!files.length) return;
    ev.preventDefault();
    ev.stopPropagation();
    const images = files.filter((f) => IMAGE_ACCEPT.test(f.name));
    const others = files.filter((f) => !IMAGE_ACCEPT.test(f.name));
    if (
      images.length &&
      state.note &&
      state.note.type !== 'table' &&
      others.length === 0 &&
      files.length === images.length
    ) {
      Promise.all(images.map((f) => uploadAttachmentToNote(f, { insertMarkdown: true }))).catch((err) =>
        toast(err.message)
      );
      return;
    }
    importFiles(files).catch((err) => toast(err.message));
  });
}

bindEditorFileDrop(els.markdownWrap);
bindEditorFileDrop(els.editorBody);
bindEditorFileDrop(document.querySelector('.sidebar'));
els.noteTableNew.addEventListener('click', () => createTable(null));
if (els.docMore) {
  els.docMore.addEventListener('click', (ev) => {
    ev.stopPropagation();
    openDocMenu(els.docMore);
  });
}
els.kbSelect.addEventListener('change', async () => {
  const name = els.kbSelect.value;
  if (!name || name === state.kb) return;
  try {
    await flushSave();
    state.kb = name;
    state.tag = null;
    state.selectedId = null;
    state.note = null;
    state.config.lastKb = name;
    await api('/config', { method: 'PATCH', body: { lastKb: name } });
    await loadTree();
    runSearch();
  } catch (err) {
    toast(err.message);
  }
});

function renderTagChips() {
  els.tagChips.innerHTML = '';
  const tags = (state.note && state.note.tags) || [];
  for (const tag of tags) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.append(tag);
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.setAttribute('aria-label', '移除标签 ' + tag);
    remove.addEventListener('click', () => changeTags(tags.filter((item) => item !== tag)));
    chip.append(remove);
    els.tagChips.append(chip);
  }
}

async function changeTags(tags) {
  if (!state.note) return;
  try {
    await flushSave();
    const note = await api('/notes/' + encodeURIComponent(state.note.id), {
      method: 'PUT',
      body: { tags },
    });
    state.note = { ...state.note, ...note, tags: note.tags || [] };
    const node = findNode(state.tree, note.id);
    if (node) node.tags = state.note.tags;
    renderTagChips();
    await loadTags();
    renderTree();
    if (els.search.value.trim()) runSearch();
  } catch (err) {
    toast(err.message);
  }
}

async function loadTags() {
  if (!state.kb) {
    state.tags = [];
    renderTagList();
    return;
  }
  state.tags = await api('/tags?kb=' + encodeURIComponent(state.kb));
  if (state.tag && !state.tags.some((item) => item.tag === state.tag)) state.tag = null;
  renderTagList();
}

function renderTagList() {
  els.tagList.innerHTML = '';
  els.tagClear.hidden = !state.tag;
  if (!state.tags.length) {
    const empty = document.createElement('div');
    empty.className = 'tag-empty';
    empty.textContent = state.kb ? '还没有标签。' : '';
    els.tagList.append(empty);
    return;
  }
  for (const item of state.tags) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tag-chip' + (item.tag === state.tag ? ' active' : '');
    const name = document.createElement('span');
    name.textContent = item.tag;
    const count = document.createElement('span');
    count.textContent = String(item.count);
    btn.append(name, count);
    btn.addEventListener('click', () => setTagFilter(item.tag === state.tag ? null : item.tag));
    els.tagList.append(btn);
  }
}

function setTagFilter(tag) {
  state.tag = tag;
  renderTagList();
  renderTree();
  runSearch();
}

function hideSearch() {
  els.searchResults.hidden = true;
  els.searchResults.innerHTML = '';
}

function runSearch() {
  const q = els.search.value.trim();
  state.highlight = q;
  if (state.note) {
    els.title.classList.toggle(
      'hit',
      !!(q && (state.note.title || '').toLowerCase().includes(q.toLowerCase()))
    );
    state.searchHitIndex = 0;
    if (wysiwygActive()) {
      applySearchHighlightInEditor({ scroll: true });
    } else {
      renderPreview();
    }
  }
  if (!q) {
    state.searchHitIndex = 0;
    renderSearchHitNav(0);
    hideSearch();
    return;
  }
  if (state.composing) return;
  const gen = ++state.searchGen;
  const params = new URLSearchParams();
  params.set('q', q);
  if (els.searchScope.value === 'kb' && state.kb) params.set('kb', state.kb);
  if (state.tag) params.set('tag', state.tag);
  api('/search?' + params.toString())
    .then((rows) => {
      if (gen !== state.searchGen) return;
      renderSearchResults(rows, q);
    })
    .catch((err) => {
      if (gen !== state.searchGen) return;
      toast(err.message);
    });
}

function renderSearchResults(rows, query) {
  els.searchResults.innerHTML = '';
  els.searchResults.hidden = false;
  if (!rows.length) {
    const empty = document.createElement('div');
    empty.className = 'search-empty';
    empty.textContent = '没有结果';
    els.searchResults.append(empty);
    return;
  }
  for (const hit of rows) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'search-hit';
    const title = document.createElement('strong');
    appendHighlighted(title, hit.title || '未命名', query);
    const meta = document.createElement('span');
    meta.className = 'meta';
    meta.textContent = hit.kb || '';
    const snippet = document.createElement('span');
    snippet.className = 'snippet';
    appendHighlighted(snippet, hit.snippet || '', query);
    btn.append(title, meta, snippet);
    btn.addEventListener('click', () => openSearchHit(hit));
    els.searchResults.append(btn);
  }
}

function appendHighlighted(parent, text, query) {
  const q = String(query || '').trim();
  if (!q) {
    parent.append(text);
    return;
  }
  const re = new RegExp(escapeReg(q), 'gi');
  let last = 0;
  let match;
  while ((match = re.exec(text))) {
    parent.append(text.slice(last, match.index));
    const mark = document.createElement('mark');
    mark.textContent = match[0];
    parent.append(mark);
    last = match.index + match[0].length;
    if (match.index === re.lastIndex) re.lastIndex += 1;
  }
  parent.append(text.slice(last));
}

async function openSearchHit(hit) {
  const q = els.search.value.trim();
  state.highlight = q;
  state.searchHitIndex = 0;
  state.searchJumpPending = !!q;
  hideSearch();
  try {
    if (hit.kb && hit.kb !== state.kb) {
      await flushSave();
      state.kb = hit.kb;
      state.tag = null;
      state.selectedId = hit.id;
      state.note = null;
      if (els.kbSelect.value !== hit.kb) els.kbSelect.value = hit.kb;
      state.config.lastKb = hit.kb;
      await api('/config', { method: 'PATCH', body: { lastKb: hit.kb } });
      await loadTree({ searchJump: true });
    } else {
      await selectNote(hit.id, { searchJump: true });
    }
    if (state.searchJumpPending) {
      const deadline = Date.now() + 8000;
      while (Date.now() < deadline && state.searchJumpPending) {
        if (
          !MdWysiwyg ||
          typeof MdWysiwyg.isRenderComplete !== 'function' ||
          MdWysiwyg.isRenderComplete()
        ) {
          break;
        }
        await new Promise((r) => requestAnimationFrame(r));
      }
      if (state.searchJumpPending) {
        state.searchJumpPending = false;
        scheduleSearchJumpScroll();
      }
    }
  } catch (err) {
    toast(err.message);
  }
}

function onEdit() {
  if (state.note && noteBlocksMarkdown(state.note)) {
    scheduleSave();
    return;
  }
  if (wysiwygActive()) {
    schedulePreviewChromeUpdate();
  } else if (!MdWysiwyg || !MdWysiwyg.isSourceMode()) {
    renderPreview();
  }
  scheduleSave();
}
els.title.addEventListener('input', onEdit);
els.tableAddRow.addEventListener('click', () => addTableRow());
els.tableAddCol.addEventListener('click', () => addTableColumn());
function applyTableFilter() {
  syncActiveTableCellToState();
  let fieldId = els.tableFilterField ? els.tableFilterField.value : '';
  const op = els.tableFilterOp ? els.tableFilterOp.value : 'contains';
  let value = els.tableFilterVal ? els.tableFilterVal.value : '';
  const trimmed = String(value).trim();
  if (!fieldId && trimmed && state.table && state.table.fields.length) {
    const pick =
      state.table.fields.find((f) => f.type === 'text') || state.table.fields[0];
    if (pick) {
      fieldId = pick.id;
      if (els.tableFilterField) els.tableFilterField.value = fieldId;
    }
  }
  if (!fieldId || !trimmed) {
    state.tableFilter = null;
  } else {
    state.tableFilter = { fieldId, op, value: trimmed };
  }
  syncTableFilterUiFromState();
  schedulePersistTableViews();
  renderTableView();
}
els.tableFilterField.addEventListener('change', applyTableFilter);
els.tableFilterOp.addEventListener('change', applyTableFilter);
els.tableFilterVal.addEventListener('input', applyTableFilter);
els.tableFilterVal.addEventListener('change', applyTableFilter);
els.tableFilterClear.addEventListener('click', () => {
  if (els.tableFilterField) els.tableFilterField.value = '';
  if (els.tableFilterVal) els.tableFilterVal.value = '';
  if (els.tableFilterOp) els.tableFilterOp.value = 'contains';
  state.tableFilter = null;
  syncTableFilterUiFromState();
  schedulePersistTableViews();
  renderTableView();
});
if (els.tableViewAdd) els.tableViewAdd.addEventListener('click', () => addTableView());
els.body.addEventListener('input', onEdit);
function bindMarkdownEditSurface(el) {
  if (!el) return;
  el.addEventListener('mouseup', (ev) => {
    state.fontToolbarPoint = { x: ev.clientX, y: ev.clientY };
    state.textColorToolbarPoint = { x: ev.clientX, y: ev.clientY };
    updateFontSizeToolbar();
    updateTextColorToolbar();
  });
  el.addEventListener('keyup', () => {
    updateFontSizeToolbar();
    updateTextColorToolbar();
  });
  el.addEventListener('mousemove', onMarkdownPointer);
}
bindMarkdownEditSurface(els.body);
bindMarkdownEditSurface(els.mdWysiwyg);
if (els.tableFillHandle) {
  els.tableFillHandle.addEventListener('mousedown', beginFillDrag);
}
els.markdownWrap.addEventListener('mouseleave', onMarkdownWrapLeave);
els.body.addEventListener('scroll', () => {
  const idx = state.formatLine !== null ? state.formatLine : state.lineHover;
  if (idx >= 0) positionLineGutter(idx);
});
els.lineDragHandle.addEventListener('mousedown', (ev) => {
  ev.preventDefault();
  els.lineDragHandle.classList.add('pressed');
});
els.lineDragHandle.addEventListener('mouseup', () => {
  els.lineDragHandle.classList.remove('pressed');
});
els.lineDragHandle.addEventListener('mouseleave', () => {
  els.lineDragHandle.classList.remove('pressed');
});
if (els.insertMermaid) {
  els.insertMermaid.addEventListener('click', (ev) => {
    if (!state.note || noteBlocksMarkdown(state.note)) return;
    const lineIdx = getBodyLineIndex();
    if (lineIdx < 0) return;
    openMermaidTypeMenu(ev.currentTarget, lineIdx);
  });
}
els.lineFormatBtn.addEventListener('mousedown', (ev) => ev.preventDefault());
els.lineFormatBtn.addEventListener('click', (ev) => {
  ev.stopPropagation();
  const lineIdx = state.formatLine !== null ? state.formatLine : state.lineHover;
  if (lineIdx < 0) return;
  if (!els.formatMenu.hidden) {
    closeFormatMenu();
    return;
  }
  openFormatMenu(ev.currentTarget, lineIdx);
});
els.tagInput.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Enter') return;
  ev.preventDefault();
  const tag = els.tagInput.value.trim();
  if (!tag || !state.note) return;
  const tags = state.note.tags || [];
  if (tags.includes(tag)) {
    els.tagInput.value = '';
    return;
  }
  els.tagInput.value = '';
  changeTags(tags.concat(tag));
});
els.tagClear.addEventListener('click', () => setTagFilter(null));
els.search.addEventListener('compositionstart', () => {
  state.composing = true;
});
els.search.addEventListener('compositionend', () => {
  state.composing = false;
  runSearch();
});
els.search.addEventListener('input', () => {
  if (!state.composing) runSearch();
});
els.search.addEventListener('focus', () => {
  if (els.search.value.trim()) runSearch();
});
els.searchScope.addEventListener('change', runSearch);
if (els.searchHitPrev) {
  els.searchHitPrev.addEventListener('click', () => stepSearchHit(-1));
}
if (els.searchHitNext) {
  els.searchHitNext.addEventListener('click', () => stepSearchHit(1));
}

els.rootDrop.addEventListener('dragover', (ev) => {
  if (!state.dragId) return;
  ev.preventDefault();
  els.rootDrop.classList.add('active');
});
els.rootDrop.addEventListener('dragleave', () => els.rootDrop.classList.remove('active'));
els.rootDrop.addEventListener('drop', (ev) => {
  ev.preventDefault();
  els.rootDrop.classList.remove('active');
  moveNote(state.dragId || ev.dataTransfer.getData('text/plain'), null);
});

document.addEventListener('click', (ev) => {
  if (
    state.mermaidEditor &&
    state.mermaidEditor.el &&
    !state.mermaidEditor.el.contains(ev.target)
  ) {
    exitMermaidEditorToBody(true);
  }
  if (
    state.diagramEditor &&
    state.diagramEditor.el &&
    !state.diagramEditor.el.contains(ev.target)
  ) {
    exitDiagramEditorToBody(true);
  }
  if (
    !els.formatMenu.hidden &&
    !els.formatMenu.contains(ev.target) &&
    !els.lineFormatBtn.contains(ev.target) &&
    !els.lineGutter.contains(ev.target) &&
    !(els.insertMermaid && els.insertMermaid.contains(ev.target))
  ) {
    closeFormatMenu();
  }
  if (
    els.fontSizeToolbar &&
    !els.fontSizeToolbar.hidden &&
    !els.fontSizeToolbar.contains(ev.target)
  ) {
    hideFontSizeToolbar();
  }
  if (
    els.textColorToolbar &&
    !els.textColorToolbar.hidden &&
    !els.textColorToolbar.contains(ev.target)
  ) {
    hideTextColorToolbar();
  }
  if (
    els.tableBgMenu &&
    !els.tableBgMenu.hidden &&
    !els.tableBgMenu.contains(ev.target)
  ) {
    closeTableBgMenu();
  }
  if (!els.menu.hidden && !els.menu.contains(ev.target)) closeMenu();
  if (!els.searchResults.hidden && !els.searchWrap.contains(ev.target)) hideSearch();
  if (
    state.tableCellSel &&
    !ev.target.closest('.data-table') &&
    !ev.target.closest('#table-fill-handle')
  ) {
    clearTableCellSelection();
  }
});
document.addEventListener('keydown', (ev) => {
  if (typeof EditShortcuts !== 'undefined' && EditShortcuts.handleKeyDown(ev)) {
    ev.preventDefault();
    return;
  }
  const mod = ev.ctrlKey || ev.metaKey;
  if (mod && ev.key.toLowerCase() === 'y') {
    if (runRepeatLastAction()) {
      ev.preventDefault();
      return;
    }
    if (
      wysiwygActive() &&
      typeof MdWysiwyg !== 'undefined' &&
      !MdWysiwyg.isSourceMode() &&
      MdWysiwyg.redo(ev)
    ) {
      ev.preventDefault();
      return;
    }
  }
  if (ev.key === 'F4') {
    if (runRepeatLastAction()) {
      ev.preventDefault();
      return;
    }
  }
  if (mod && ev.key.toLowerCase() === 'b' && document.activeElement === els.body) {
    if (wrapInlineMarkdown('**')) {
      recordRepeatable('加粗', () => {
        state.skipRepeatRecord = true;
        const ok = wrapInlineMarkdown('**');
        state.skipRepeatRecord = false;
        return ok;
      });
      ev.preventDefault();
    }
    return;
  }
  if (mod && ev.key.toLowerCase() === 'i' && document.activeElement === els.body) {
    if (wrapInlineMarkdown('*')) {
      recordRepeatable('斜体', () => {
        state.skipRepeatRecord = true;
        const ok = wrapInlineMarkdown('*');
        state.skipRepeatRecord = false;
        return ok;
      });
      ev.preventDefault();
    }
    return;
  }
  if (ev.key === 'Escape') {
    if (typeof EditShortcuts !== 'undefined' && EditShortcuts.isFindOpen()) {
      EditShortcuts.closeFindPanel();
      ev.preventDefault();
      return;
    }
    if (state.mermaidEditor) {
      exitMermaidEditorToBody(false);
      ev.preventDefault();
      return;
    }
    if (state.diagramEditor) {
      exitDiagramEditorToBody(true);
      ev.preventDefault();
      return;
    }
    if (state.fillDrag) state.fillDrag = null;
    closeFormatMenu();
    hideFontSizeToolbar();
    clearTableCellSelection();
    closeMenu();
    if (!els.dialog.hidden) els.dialogCancel.click();
    else if (els.askPanel && !els.askPanel.hidden) closeAskPanel();
    else if (!els.settings.hidden) els.settings.hidden = true;
    else if (!els.searchResults.hidden) hideSearch();
  }
});
window.addEventListener('beforeunload', () => {
  if (!state.dirty || !state.note) return;
  const title = els.title.value.trim();
  if (!title) return;
  const payload = noteBlocksMarkdown(state.note)
    ? { title }
    : { title, content: editorMarkdownForSave() };
  fetch('/api/notes/' + encodeURIComponent(state.note.id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  });
});

async function pickFolder(prompt) {
  const data = await api('/dialog/folder', { method: 'POST', body: { prompt } });
  return data.path;
}

function renderAiSettingsStatus(info) {
  if (!els.settingsAiStatus) return;
  state.askAiConfigured = !!(info && info.configured);
  if (info && info.configured) {
    const hint = info.keyHint ? `，Key ${info.keyHint}` : '';
    els.settingsAiStatus.textContent = `已配置：${info.model} @ ${info.baseURL}${hint}`;
  } else {
    els.settingsAiStatus.textContent = '尚未配置。保存后可在顶栏「问我的库」中提问。';
  }
}

async function loadAiSettings() {
  const info = await api('/settings/ai');
  if (els.settingsAiBase) els.settingsAiBase.value = info.baseURL || '';
  if (els.settingsAiModel) els.settingsAiModel.value = info.model || '';
  if (els.settingsAiKey) els.settingsAiKey.value = '';
  renderAiSettingsStatus(info);
  return info;
}

async function saveAiSettings(clearKey) {
  const payload = {
    baseURL: els.settingsAiBase ? els.settingsAiBase.value : '',
    model: els.settingsAiModel ? els.settingsAiModel.value : '',
  };
  if (clearKey) {
    payload.clearKey = true;
  } else if (els.settingsAiKey && els.settingsAiKey.value.trim()) {
    payload.apiKey = els.settingsAiKey.value.trim();
  }
  const info = await api('/settings/ai', { method: 'PUT', body: payload });
  if (els.settingsAiKey) els.settingsAiKey.value = '';
  renderAiSettingsStatus(info);
  toast(clearKey ? '已清除 API Key' : 'AI 配置已保存');
  updateAskModelHint();
}

function updateAskModelHint() {
  if (!els.askModelHint) return;
  const scope = state.kb ? `当前库「${state.kb}」` : '全部知识库';
  if (state.askAiConfigured) {
    els.askModelHint.textContent = `${scope} · 已配置大模型`;
  } else {
    els.askModelHint.textContent = `${scope} · 未配置大模型（问答需先在设置中填写）`;
  }
}

function renderAskMessages() {
  if (!els.askMessages) return;
  els.askMessages.innerHTML = '';
  if (!state.askTurns.length) {
    const empty = document.createElement('div');
    empty.className = 'ask-bubble system';
    empty.textContent = '针对知识库提问，AI 会依据检索到的笔记作答并列出来源。';
    els.askMessages.append(empty);
    return;
  }
  for (const turn of state.askTurns) {
    const bubble = document.createElement('div');
    bubble.className = 'ask-bubble ' + (turn.role === 'user' ? 'user' : turn.error ? 'error' : 'assistant');
    if (turn.role === 'assistant' && window.marked && !turn.error) {
      bubble.innerHTML = marked.parse(turn.content || '');
    } else {
      bubble.textContent = turn.content || '';
    }
    if (turn.role === 'assistant' && turn.sources && turn.sources.length) {
      const src = document.createElement('div');
      src.className = 'ask-sources';
      src.innerHTML = '<div class="ask-sources-title">来源笔记</div>';
      for (const s of turn.sources) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ask-source-link';
        btn.dataset.id = s.id;
        btn.dataset.kb = s.kb || '';
        btn.textContent = (s.kb ? s.kb + ' / ' : '') + (s.title || '未命名');
        btn.addEventListener('click', () => {
          openAskSource({ id: s.id, kb: s.kb, title: s.title }).catch((err) => toast(err.message));
        });
        src.append(btn);
      }
      bubble.append(src);
    }
    els.askMessages.append(bubble);
  }
  els.askMessages.scrollTop = els.askMessages.scrollHeight;
}

async function openAskSource(hit) {
  hideSearch();
  if (hit.kb && hit.kb !== state.kb) {
    await flushSave();
    state.kb = hit.kb;
    state.tag = null;
    state.selectedId = hit.id;
    state.note = null;
    if (els.kbSelect.value !== hit.kb) els.kbSelect.value = hit.kb;
    state.config.lastKb = hit.kb;
    await api('/config', { method: 'PATCH', body: { lastKb: hit.kb } });
    await loadTree();
  } else {
    await selectNote(hit.id);
  }
  if (els.askPanel) els.askPanel.hidden = true;
}

function closeAskPanel() {
  if (els.askPanel) els.askPanel.hidden = true;
}

async function openAskPanel() {
  try {
    const info = await api('/settings/ai');
    renderAiSettingsStatus(info);
    updateAskModelHint();
    if (!info.configured) {
      toast('请先在「设置 → AI 设置」中配置 baseURL、API Key 与模型名');
    }
    if (els.askPanel) els.askPanel.hidden = false;
    renderAskMessages();
    if (els.askInput) els.askInput.focus();
  } catch (err) {
    toast(err.message);
  }
}

function clearAskChat() {
  state.askTurns = [];
  renderAskMessages();
}

async function submitAsk() {
  if (state.askBusy || !els.askInput) return;
  const question = els.askInput.value.trim();
  if (!question) return;
  if (!state.askAiConfigured) {
    toast('请先在「设置 → AI 设置」中配置大模型');
    return;
  }
  state.askBusy = true;
  if (els.askSend) els.askSend.disabled = true;
  state.askTurns.push({ role: 'user', content: question });
  els.askInput.value = '';
  renderAskMessages();
  const history = state.askTurns
    .filter((t) => !t.error && (t.role === 'user' || t.role === 'assistant'))
    .slice(0, -1)
    .map((t) => ({ role: t.role, content: t.content }));
  try {
    const body = { question, history };
    if (state.kb) body.kb = state.kb;
    const data = await api('/ai/ask', { method: 'POST', body });
    state.askTurns.push({ role: 'assistant', content: data.answer, sources: data.sources || [] });
  } catch (err) {
    state.askTurns.push({ role: 'assistant', error: true, content: err.message || '问答失败' });
  } finally {
    state.askBusy = false;
    if (els.askSend) els.askSend.disabled = false;
    renderAskMessages();
  }
}

async function openSettings() {
  const info = await api('/settings');
  els.settingsDir.value = info.dataDir;
  if (!els.settingsZipTarget.value.trim()) els.settingsZipTarget.value = info.dataDir;
  els.settings.hidden = false;
  loadTrashLists().catch(() => {});
  loadAiSettings().catch(() => {});
}

async function useDataDir(dir) {
  const path = String(dir || '').trim();
  if (!path) {
    toast('请填写数据目录');
    return;
  }
  await flushSave();
  await api('/settings/data-dir', { method: 'POST', body: { path } });
  location.reload();
}

async function loadApp() {
  const [kbs, config] = await Promise.all([api('/kbs'), api('/config')]);
  loadAiSettings().catch(() => {});
  state.kbs = kbs;
  state.config = config;
  const names = kbs.map((kb) => kb.name);
  state.kb = names.includes(config.lastKb) ? config.lastKb : names[0] || null;
  renderKbSelect();
  if (state.kb && state.kb !== config.lastKb) {
    state.config.lastKb = state.kb;
    await api('/config', { method: 'PATCH', body: { lastKb: state.kb } });
  }
  await loadTree();
  bindWikiLinkClicks();
}

els.settingsBtn.addEventListener('click', () => {
  openSettings().catch((err) => toast(err.message));
});
if (els.openAskKb) {
  els.openAskKb.addEventListener('click', () => {
    openAskPanel().catch((err) => toast(err.message));
  });
}
if (els.askClose) {
  els.askClose.addEventListener('click', () => closeAskPanel());
}
if (els.askClear) {
  els.askClear.addEventListener('click', () => clearAskChat());
}
if (els.askForm) {
  els.askForm.addEventListener('submit', (ev) => {
    ev.preventDefault();
    submitAsk().catch((err) => toast(err.message));
  });
}
if (els.askInput) {
  els.askInput.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      submitAsk().catch((err) => toast(err.message));
    }
  });
}
if (els.settingsAiSave) {
  els.settingsAiSave.addEventListener('click', () => {
    saveAiSettings(false).catch((err) => toast(err.message));
  });
}
if (els.settingsAiClearKey) {
  els.settingsAiClearKey.addEventListener('click', () => {
    saveAiSettings(true).catch((err) => toast(err.message));
  });
}
if (els.openTrash) {
  els.openTrash.addEventListener('click', () => {
    openTrashDialog().catch((err) => toast(err.message));
  });
}
if (els.trashDialogClose) {
  els.trashDialogClose.addEventListener('click', () => {
    els.trashDialog.hidden = true;
  });
}
if (els.settingsTrashRefresh) {
  els.settingsTrashRefresh.addEventListener('click', () => {
    loadTrashLists().catch((err) => toast(err.message));
  });
}
if (els.historyDialogClose) {
  els.historyDialogClose.addEventListener('click', () => {
    els.historyDialog.hidden = true;
  });
}
if (els.historyRestore) {
  els.historyRestore.addEventListener('click', () => {
    restoreHistoryVersion().catch((err) => toast(err.message));
  });
}
els.settingsClose.addEventListener('click', () => {
  els.settings.hidden = true;
});
els.settingsPickDir.addEventListener('click', () => {
  pickFolder('选择数据目录')
    .then((dir) => {
      if (dir) els.settingsDir.value = dir;
    })
    .catch((err) => toast(err.message));
});
els.settingsUseDir.addEventListener('click', () => {
  useDataDir(els.settingsDir.value).catch((err) => toast(err.message));
});
els.settingsReveal.addEventListener('click', () => {
  api('/settings/open', { method: 'POST', body: {} }).catch((err) => toast(err.message));
});
els.settingsRebuild.addEventListener('click', () => {
  api('/index/rebuild', { method: 'POST', body: {} })
    .then((result) => toast('索引已重建，' + result.noteCount + ' 篇文档'))
    .catch((err) => toast(err.message));
});
els.settingsExport.addEventListener('click', async () => {
  try {
    const res = await fetch('/api/backup');
    const data = await res.clone().json().catch(() => null);
    if (!res.ok) throw new Error((data && data.error) || '导出失败');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '知识库备份.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } catch (err) {
    toast(err.message);
  }
});
els.settingsPickZip.addEventListener('click', () => {
  pickFolder('选择解包目录')
    .then((dir) => {
      if (dir) els.settingsZipTarget.value = dir;
    })
    .catch((err) => toast(err.message));
});
els.settingsImportZip.addEventListener('change', async () => {
  const file = els.settingsImportZip.files && els.settingsImportZip.files[0];
  els.settingsImportZip.value = '';
  if (!file) return;
  const target = els.settingsZipTarget.value.trim();
  const ok = await ask({
    title: '导入备份',
    message: '将解包到「' + (target || '当前数据目录') + '」，并替换该目录里已有的知识库。',
    okText: '导入',
    danger: true,
  });
  if (!ok) return;
  try {
    await flushSave();
    const q = target ? '?target=' + encodeURIComponent(target) : '';
    const res = await fetch('/api/backup' + q, {
      method: 'POST',
      headers: { 'Content-Type': 'application/zip' },
      body: await file.arrayBuffer(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || '导入失败');
    location.reload();
  } catch (err) {
    toast(err.message);
  }
});
els.settingsPickMd.addEventListener('click', () => {
  pickFolder('选择要导入的 Markdown 文件夹')
    .then((dir) => {
      if (dir) els.settingsMd.value = dir;
    })
    .catch((err) => toast(err.message));
});
els.settingsImportMd.addEventListener('click', async () => {
  const folder = els.settingsMd.value.trim();
  if (!folder) {
    toast('请填写要导入的文件夹');
    return;
  }
  try {
    const result = await api('/import/markdown', { method: 'POST', body: { path: folder } });
    await api('/config', { method: 'PATCH', body: { lastKb: result.name } });
    toast('已导入「' + result.name + '」，' + result.noteCount + ' 篇');
    location.reload();
  } catch (err) {
    toast(err.message);
  }
});

els.firstRunPick.addEventListener('click', () => {
  pickFolder('选择数据目录')
    .then((dir) => {
      if (dir) els.firstRunDir.value = dir;
    })
    .catch((err) => toast(err.message));
});
els.firstRunForm.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const dir = els.firstRunDir.value.trim();
  if (!dir) {
    toast('请填写数据目录');
    return;
  }
  api('/settings/data-dir', { method: 'POST', body: { path: dir } })
    .then(() => {
      els.firstRun.hidden = true;
      return loadApp();
    })
    .catch((err) => toast(err.message));
});

if (typeof EditShortcuts !== 'undefined') {
  EditShortcuts.init({
    els,
    state,
    flushMarkdown: flushMarkdownFromEditor,
    wysiwygActive,
    MdWysiwyg: typeof MdWysiwyg !== 'undefined' ? MdWysiwyg : null,
    onEdit,
    flushSave,
    setStatus,
    getBodyLineIndex,
    applyLineFormat,
    applyLineAlign,
    wrapInlineHtml,
    tableSelectionBounds,
    fillableFieldTypes,
    persistRow,
    renderTableView,
    patchTableCellEditors,
    tableCellDomValue,
    syncActiveTableCellToState,
    flushTableEdits,
    noteIsDoc: () => !!(state.note && !noteBlocksMarkdown(state.note)),
  });
}

if (typeof MdWysiwygTable !== 'undefined' && els.mdWysiwyg) {
  MdWysiwygTable.bindEditor(els.mdWysiwyg);
}

if (typeof MdWysiwyg !== 'undefined' && els.mdWysiwyg && els.body) {
  MdWysiwyg.init({
    editor: els.mdWysiwyg,
    textarea: els.body,
    buildHtml: buildMarkdownHtml,
    afterRender: (host) => {
      afterMdSurfaceRender(host);
      schedulePreviewChromeUpdate();
    },
    onProgrammaticRender: () => {
      schedulePreviewChromeUpdate();
    },
    onMarkdownChange: () => {
      scheduleSave();
      schedulePreviewChromeUpdate();
    },
    onStructureChange: () => {
      refreshMdHeadingNav({ force: true });
    },
    onInput: () => {
      bindPreviewTodoChecks();
      scheduleMermaidRender();
      schedulePreviewChromeUpdate();
    },
    onEditorScroll: () => {
      const idx = state.formatLine !== null ? state.formatLine : state.lineHover;
      if (idx >= 0 && !wysiwygActive()) positionLineGutter(idx);
    },
    onSourceMode: (on) => {
      if (els.markdownWrap) els.markdownWrap.classList.toggle('md-source-mode', on);
      if (!on) syncMdAfterBodyMutation();
    },
  });
}

async function boot() {
  try {
    const settings = await api('/settings');
    if (settings.needsChoice) {
      els.firstRunDefault.textContent = settings.defaultDataDir;
      els.firstRunDir.value = settings.dataDir;
      els.firstRun.hidden = false;
      return;
    }
    await loadApp();
  } catch (err) {
    toast(err.message);
  }
}

boot();
