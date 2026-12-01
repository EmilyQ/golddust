'use strict';

const EditShortcuts = (() => {
  let deps = {};
  let panel = null;
  let findInput = null;
  let replaceInput = null;
  let countEl = null;
  let replaceRow = null;
  let findState = {
    open: false,
    replace: false,
    query: '',
    replaceWith: '',
    matches: [],
    index: -1,
  };
  let tableClip = null;

  function kbMod(ev) {
    return ev.ctrlKey || ev.metaKey;
  }

  function isMacPlatform() {
    return /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');
  }

  function modLabel() {
    return isMacPlatform() ? '⌘' : 'Ctrl';
  }

  function isTableCellFocused() {
    const el = document.activeElement;
    if (!el) return false;
    if (el.classList && el.classList.contains('cell-input')) return true;
    if (
      typeof MdWysiwygTable !== 'undefined' &&
      MdWysiwygTable.isMdTableCellFocused &&
      MdWysiwygTable.isMdTableCellFocused()
    ) {
      return true;
    }
    return !!el.closest('.data-table .cell-input, .data-table textarea.cell-input, .data-table input.cell-input');
  }

  function isDocContext() {
    return deps.noteIsDoc && deps.noteIsDoc();
  }

  function blockDocBlockShortcuts() {
    return isTableCellFocused();
  }

  function markdownHaystack() {
    if (deps.flushMarkdown) return deps.flushMarkdown() || '';
    return (deps.els && deps.els.body && deps.els.body.value) || '';
  }

  function wysiwygTextRange(occurrence) {
    const editor = deps.els && deps.els.mdWysiwyg;
    const q = findState.query;
    if (!editor || !q) return null;
    const plain = editor.innerText || '';
    let from = 0;
    let start = -1;
    for (let i = 0; i <= occurrence; i++) {
      start = plain.indexOf(q, from);
      if (start < 0) return null;
      from = start + q.length;
    }
    return { start, end: start + q.length };
  }

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function buildMatches(text, query) {
    if (!query) return [];
    const re = new RegExp(escapeRegExp(query), 'gi');
    const out = [];
    let m;
    while ((m = re.exec(text)) !== null) {
      out.push({ start: m.index, end: m.index + m[0].length });
      if (m[0].length === 0) {
        re.lastIndex += 1;
      }
    }
    return out;
  }

  function clearMarkHighlights() {
    const root = deps.els && deps.els.mdWysiwyg;
    if (!root) return;
    root.querySelectorAll('mark.kb-find-mark').forEach((mark) => {
      const parent = mark.parentNode;
      if (!parent) return;
      while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
      parent.removeChild(mark);
      parent.normalize();
    });
    if (typeof CSS !== 'undefined' && CSS.highlights) {
      CSS.highlights.delete('kb-doc-find');
      CSS.highlights.delete('kb-doc-find-active');
    }
  }

  function paintFindHighlights() {
    clearMarkHighlights();
    const { query, matches, index } = findState;
    if (!query || !matches.length) {
      if (countEl) countEl.textContent = query ? '0' : '';
      return;
    }
    if (countEl) {
      const pos = index >= 0 ? index + 1 : 0;
      countEl.textContent = pos ? `${pos}/${matches.length}` : `${matches.length}`;
    }
    const wys = deps.wysiwygActive && deps.wysiwygActive();
    const editor = deps.els && deps.els.mdWysiwyg;
    if (wys && editor && typeof document.createTreeWalker === 'function') {
      const plain = editor.innerText || '';
      let pos = 0;
      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && n.parentElement.closest('pre,code')) continue;
        const len = (n.textContent || '').length;
        textNodes.push({ node: n, start: pos, end: pos + len });
        pos += len;
      }
      function sliceToNodes(absStart, absEnd, className) {
        for (const chunk of textNodes) {
          if (chunk.end <= absStart || chunk.start >= absEnd) continue;
          const localStart = Math.max(0, absStart - chunk.start);
          const localEnd = Math.min(chunk.node.textContent.length, absEnd - chunk.start);
          const node = chunk.node;
          if (localEnd <= localStart) continue;
          const mid = node.splitText(localStart);
          const tail = mid.splitText(localEnd - localStart);
          const mark = document.createElement('mark');
          mark.className = className;
          mid.parentNode.insertBefore(mark, mid);
          mark.appendChild(mid);
          void tail;
        }
      }
      matches.forEach((_hit, i) => {
        const occ = wysiwygTextRange(i);
        if (!occ) return;
        sliceToNodes(occ.start, occ.end, 'kb-find-mark' + (i === findState.index ? ' kb-find-current' : ''));
      });
    }
    if (index >= 0) focusFindMatch(index, true);
    else if (matches.length) focusFindMatch(0, false);
  }

  function focusFindMatch(idx, scroll) {
    const { matches, query } = findState;
    if (!query || !matches.length || idx < 0 || idx >= matches.length) return;
    findState.index = idx;
    const hit = matches[idx];
    const wys = deps.wysiwygActive && deps.wysiwygActive();
    const editor = deps.els && deps.els.mdWysiwyg;
    const wysRange = wys ? wysiwygTextRange(idx) : null;
    if (wys && editor && wysRange) {
      const hitDom = wysRange;
      let pos = 0;
      const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, null);
      let startNode = null;
      let startOff = 0;
      let endNode = null;
      let endOff = 0;
      let n;
      while ((n = walker.nextNode())) {
        if (n.parentElement && n.parentElement.closest('pre,code')) continue;
        const len = (n.textContent || '').length;
        const nodeStart = pos;
        const nodeEnd = pos + len;
        if (!startNode && hitDom.start >= nodeStart && hitDom.start <= nodeEnd) {
          startNode = n;
          startOff = hitDom.start - nodeStart;
        }
        if (!endNode && hitDom.end >= nodeStart && hitDom.end <= nodeEnd) {
          endNode = n;
          endOff = hitDom.end - nodeStart;
        }
        pos = nodeEnd;
      }
      if (startNode && endNode) {
        const sel = window.getSelection();
        const range = document.createRange();
        range.setStart(startNode, startOff);
        range.setEnd(endNode, endOff);
        sel.removeAllRanges();
        sel.addRange(range);
        editor.focus();
        const mark = editor.querySelector('mark.kb-find-current');
        if (mark && scroll !== false) {
          mark.scrollIntoView({ block: 'nearest' });
        }
      }
    } else {
      const ta = deps.els.body;
      if (ta) {
        ta.focus();
        ta.setSelectionRange(hit.start, hit.end);
        if (scroll !== false) {
          const lineH = 20;
          const before = ta.value.slice(0, hit.start);
          const line = before.split('\n').length - 1;
          ta.scrollTop = Math.max(0, line * lineH - ta.clientHeight / 2);
        }
      }
    }
    if (countEl) countEl.textContent = `${idx + 1}/${matches.length}`;
  }

  function refreshFindMatches() {
    const text = markdownHaystack();
    findState.matches = buildMatches(text, findState.query);
    if (!findState.matches.length) findState.index = -1;
    else if (findState.index < 0 || findState.index >= findState.matches.length) findState.index = 0;
    paintFindHighlights();
  }

  function ensurePanel() {
    if (panel) return;
    panel = document.createElement('div');
    panel.id = 'doc-find-panel';
    panel.className = 'doc-find-panel';
    panel.hidden = true;
    panel.innerHTML =
      '<div class="doc-find-row">' +
      '<span class="doc-find-label">查找</span>' +
      '<input type="text" id="doc-find-input" class="doc-find-input" autocomplete="off" spellcheck="false" />' +
      '<span id="doc-find-count" class="doc-find-count"></span>' +
      '<button type="button" id="doc-find-close" class="doc-find-close" aria-label="关闭">×</button>' +
      '</div>' +
      '<div id="doc-find-replace-row" class="doc-find-row" hidden>' +
      '<span class="doc-find-label">替换</span>' +
      '<input type="text" id="doc-find-replace-input" class="doc-find-input" autocomplete="off" spellcheck="false" />' +
      '<button type="button" id="doc-find-replace-one" class="btn btn-secondary btn-sm">替换</button>' +
      '<button type="button" id="doc-find-replace-all" class="btn btn-secondary btn-sm">全部</button>' +
      '</div>';
    const host = (deps.els && deps.els.markdownWrap) || (deps.els && deps.els.markdownPanes) || document.body;
    host.appendChild(panel);
    findInput = panel.querySelector('#doc-find-input');
    replaceInput = panel.querySelector('#doc-find-replace-input');
    countEl = panel.querySelector('#doc-find-count');
    replaceRow = panel.querySelector('#doc-find-replace-row');
    panel.querySelector('#doc-find-close').addEventListener('click', () => closeFindPanel());
    findInput.addEventListener('input', () => {
      findState.query = findInput.value;
      refreshFindMatches();
    });
    findInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        if (ev.shiftKey) stepFind(-1);
        else stepFind(1);
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeFindPanel();
      }
    });
    replaceInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        if (ev.shiftKey) stepFind(-1);
        else replaceOne();
      } else if (ev.key === 'Escape') {
        ev.preventDefault();
        closeFindPanel();
      }
    });
    panel.querySelector('#doc-find-replace-one').addEventListener('click', () => replaceOne());
    panel.querySelector('#doc-find-replace-all').addEventListener('click', () => replaceAll());
  }

  function openFindPanel(replace) {
    if (!isDocContext()) return;
    if (deps.flushMarkdown) deps.flushMarkdown();
    ensurePanel();
    findState.open = true;
    findState.replace = !!replace;
    panel.hidden = false;
    replaceRow.hidden = !findState.replace;
    const sel = window.getSelection && window.getSelection().toString();
    if (sel && sel.length < 200) findInput.value = sel;
  findState.query = findInput.value;
    if (findState.replace) {
      replaceInput.focus();
    } else {
      findInput.focus();
      findInput.select();
    }
    refreshFindMatches();
  }

  function closeFindPanel() {
    if (!panel) return;
    panel.hidden = true;
    findState.open = false;
    clearMarkHighlights();
    findState.query = '';
    findState.matches = [];
    findState.index = -1;
    if (findInput) findInput.value = '';
  }

  function isFindOpen() {
    return !!(findState.open && panel && !panel.hidden);
  }

  function stepFind(dir) {
    if (!findState.matches.length) {
      refreshFindMatches();
      if (!findState.matches.length) return;
    }
    let next = findState.index + dir;
    if (next < 0) next = findState.matches.length - 1;
    if (next >= findState.matches.length) next = 0;
    focusFindMatch(next);
  }

  function applyMarkdownReplace(start, end, replacement) {
    const ta = deps.els.body;
    const val = markdownHaystack();
    ta.value = val;
    const next = val.slice(0, start) + replacement + val.slice(end);
    ta.value = next;
    if (deps.wysiwygActive && deps.wysiwygActive() && deps.MdWysiwyg) {
      deps.MdWysiwyg.loadFromMarkdown(next);
    }
    if (deps.onEdit) deps.onEdit();
  }

  function replaceOne() {
    findState.replaceWith = replaceInput ? replaceInput.value : '';
    refreshFindMatches();
    const idx = findState.index >= 0 ? findState.index : 0;
    const hit = findState.matches[idx];
    if (!hit) return;
    applyMarkdownReplace(hit.start, hit.end, findState.replaceWith);
    findState.query = findInput.value;
    refreshFindMatches();
    if (findState.matches.length) focusFindMatch(Math.min(idx, findState.matches.length - 1));
  }

  function replaceAll() {
    findState.replaceWith = replaceInput ? replaceInput.value : '';
    const text = markdownHaystack();
    const q = findState.query;
    if (!q) return;
    const re = new RegExp(escapeRegExp(q), 'gi');
    const next = text.replace(re, findState.replaceWith);
    const ta = deps.els.body;
    ta.value = next;
    if (deps.wysiwygActive && deps.wysiwygActive() && deps.MdWysiwyg) {
      deps.MdWysiwyg.loadFromMarkdown(next);
    }
    if (deps.onEdit) deps.onEdit();
    refreshFindMatches();
  }

  function runDocHeading(level) {
    if (!isDocContext() || blockDocBlockShortcuts()) return false;
    if (deps.wysiwygActive && deps.wysiwygActive() && deps.MdWysiwyg && deps.MdWysiwyg.transformCurrentBlock) {
      if (deps.MdWysiwyg.transformCurrentBlock(level === 0 ? 'body' : 'h' + level)) {
        if (deps.onEdit) deps.onEdit();
        return true;
      }
    }
    if (deps.applyLineFormat) {
      const map = { 0: 'body', 1: 'h1', 2: 'h2', 3: 'h3', 4: 'h4', 5: 'h5', 6: 'h6' };
      const fid = map[level];
      if (fid) {
        const li = deps.getBodyLineIndex ? deps.getBodyLineIndex() : 0;
        deps.applyLineFormat(fid, li);
        return true;
      }
    }
    return false;
  }

  function runDocAlign(which) {
    if (!isDocContext() || blockDocBlockShortcuts()) return false;
    if (deps.wysiwygActive && deps.wysiwygActive() && deps.MdWysiwyg && deps.MdWysiwyg.transformCurrentBlock) {
      if (deps.MdWysiwyg.transformCurrentBlock('align-' + which)) {
        if (deps.onEdit) deps.onEdit();
        return true;
      }
    }
    if (deps.applyLineAlign) {
      deps.applyLineAlign(which);
      return true;
    }
    return false;
  }

  function runDocUnderline() {
    if (!isDocContext() || blockDocBlockShortcuts()) return false;
    if (deps.wysiwygActive && deps.wysiwygActive() && deps.MdWysiwyg && deps.MdWysiwyg.toggleUnderline) {
      const ok = deps.MdWysiwyg.toggleUnderline();
      if (ok && deps.onEdit) deps.onEdit();
      return ok;
    }
    if (deps.wrapInlineHtml && document.activeElement === deps.els.body) {
      return deps.wrapInlineHtml('u');
    }
    return false;
  }

  function copyTableCells() {
    if (!deps.state || !deps.state.table || !deps.tableSelectionBounds) return false;
    if (deps.syncActiveTableCellToState) deps.syncActiveTableCellToState();
    const b = deps.tableSelectionBounds();
    if (!b) return false;
    const lines = [];
    for (let r = b.rMin; r <= b.rMax; r++) {
      const row = b.rows[r];
      const cols = [];
      for (let c = b.cMin; c <= b.cMax; c++) {
        const field = deps.state.table.fields[c];
        let v = row && field ? row.cells[field.id] : '';
        if (row && field && deps.tableCellDomValue) {
          const domV = deps.tableCellDomValue(row.id, field.id);
          if (domV != null) v = domV;
        }
        cols.push(v != null ? String(v) : '');
      }
      lines.push(cols.join('\t'));
    }
    tableClip = { mode: 'tsv', text: lines.join('\n') };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(tableClip.text).catch(() => {});
    }
    return true;
  }

  function pasteTableCells() {
    if (!deps.state || !deps.state.table) return false;
    if (deps.syncActiveTableCellToState) deps.syncActiveTableCellToState();
    const active = document.activeElement;
    const inCell = isTableCellFocused();
    const b = deps.tableSelectionBounds && deps.tableSelectionBounds();
    const finishPaste = (text) => {
      if (!text && text !== '') return false;
      const multiCell = b && (b.rMax > b.rMin || b.cMax > b.cMin);
      if (multiCell) {
        const rows = text.split('\n').map((line) => line.split('\t'));
        const updates = [];
        for (let r = b.rMin; r <= b.rMax; r++) {
          for (let c = b.cMin; c <= b.cMax; c++) {
            const field = deps.state.table.fields[c];
            const row = b.rows[r];
            if (!field || !row || !deps.fillableFieldTypes || !deps.fillableFieldTypes().has(field.type)) continue;
            const rr = r - b.rMin;
            const cc = c - b.cMin;
            let val = text;
            if (rows.length === 1 && (rows[0].length === 1 || rows[0].length === 0)) {
              val = rows[0][0] != null ? rows[0][0] : text;
            } else {
              const line = rows[rr] || rows[rows.length - 1] || [''];
              val = line[cc] != null ? line[cc] : line[line.length - 1] || '';
            }
            row.cells[field.id] = val;
            updates.push({ row, field, value: val });
          }
        }
        if (deps.patchTableCellEditors) deps.patchTableCellEditors(updates);
        else if (deps.renderTableView) deps.renderTableView();
        const byRow = new Map();
        for (const u of updates) {
          if (!byRow.has(u.row.id)) byRow.set(u.row.id, {});
          byRow.get(u.row.id)[u.field.id] = u.row.cells[u.field.id];
        }
        for (const [rowId, cells] of byRow) {
          if (deps.persistRow) void deps.persistRow(rowId, cells);
        }
        return true;
      }
      if (inCell && active && active.classList.contains('cell-input')) {
        const start = active.selectionStart;
        const end = active.selectionEnd;
        const val = active.value || '';
        const next = val.slice(0, start) + text + val.slice(end);
        active.value = next;
        const td = active.closest('td');
        if (td && td.dataset.rowId && td.dataset.fieldId) {
          const row = deps.state.table.rows.find((r) => r.id === td.dataset.rowId);
          if (row) {
            row.cells[td.dataset.fieldId] = next;
            if (deps.persistRow) deps.persistRow(td.dataset.rowId, { [td.dataset.fieldId]: next });
          }
        }
        return true;
      }
      return false;
    };
    if (tableClip && tableClip.mode === 'tsv' && b) {
      return finishPaste(tableClip.text);
    }
    if (tableClip && tableClip.mode === 'single' && b) {
      return finishPaste(tableClip.value);
    }
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then((t) => finishPaste(t)).catch(() => {});
      return true;
    }
    return false;
  }

  async function saveShortcut() {
    if (deps.flushTableEdits) await deps.flushTableEdits();
    if (deps.flushSave) await deps.flushSave();
    if (deps.setStatus) deps.setStatus('saved');
    return true;
  }

  function handleKeyDown(ev) {
    const mod = kbMod(ev);
    const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;

    if (mod && key === 's') {
      if (deps.state && deps.state.note) {
        ev.preventDefault();
        saveShortcut();
        return true;
      }
    }

    if (mod && key === 'f') {
      if (isFindOpen()) return false;
      if (isDocContext()) {
        ev.preventDefault();
        openFindPanel(false);
        return true;
      }
    }

    if (mod && key === 'h') {
      if (isDocContext()) {
        ev.preventDefault();
        openFindPanel(true);
        return true;
      }
    }

    if (mod && key === 'z' && !ev.altKey && deps.wysiwygActive && deps.wysiwygActive()) {
      if (deps.MdWysiwyg && !deps.MdWysiwyg.isSourceMode()) {
        const did = ev.shiftKey ? deps.MdWysiwyg.redo(ev) : deps.MdWysiwyg.undo(ev);
        if (did) {
          ev.preventDefault();
          return true;
        }
      }
    }

    if (isFindOpen() && key === 'Escape') {
      ev.preventDefault();
      closeFindPanel();
      return true;
    }

    if (mod && key === 'c' && deps.state && deps.state.table) {
      const b = deps.tableSelectionBounds && deps.tableSelectionBounds();
      if (b) {
        copyTableCells();
        ev.preventDefault();
        return true;
      }
    }

    if (mod && key === 'v' && deps.state && deps.state.table) {
      const b = deps.tableSelectionBounds && deps.tableSelectionBounds();
      if (b) {
        ev.preventDefault();
        pasteTableCells();
        return true;
      }
    }

    if (
      mod &&
      key === 'v' &&
      ev.shiftKey &&
      isDocContext() &&
      !blockDocBlockShortcuts() &&
      deps.wysiwygActive &&
      deps.wysiwygActive() &&
      deps.MdWysiwyg
    ) {
      if (typeof deps.MdWysiwyg.preparePlainPaste === 'function') {
        deps.MdWysiwyg.preparePlainPaste();
      }
    }

    if (!mod || blockDocBlockShortcuts()) return false;
    if (!isDocContext()) return false;

    if (key === 'u') {
      if (runDocUnderline()) {
        ev.preventDefault();
        return true;
      }
    }
    if (key === 'e') {
      if (runDocAlign('center')) {
        ev.preventDefault();
        return true;
      }
    }
    if (key === 'l') {
      if (runDocAlign('left')) {
        ev.preventDefault();
        return true;
      }
    }
    if (key === 'r') {
      if (runDocAlign('right')) {
        ev.preventDefault();
        return true;
      }
    }
    if (key === 'w') {
      if (runDocHeading(0)) {
        ev.preventDefault();
        return true;
      }
    }
    if (key >= '1' && key <= '6') {
      if (runDocHeading(parseInt(key, 10))) {
        ev.preventDefault();
        return true;
      }
    }

    return false;
  }

  function init(options) {
    deps = options || {};
    ensurePanel();
  }

  return {
    init,
    handleKeyDown,
    closeFindPanel,
    isFindOpen,
    kbMod,
    modLabel,
    isMacPlatform,
    isTableCellFocused,
    openFindPanel,
  };
})();

if (typeof window !== 'undefined') {
  window.EditShortcuts = EditShortcuts;
}