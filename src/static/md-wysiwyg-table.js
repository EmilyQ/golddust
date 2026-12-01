'use strict';

const MdWysiwygTable = (() => {
  let editor = null;
  let menuEl = null;
  let menuTable = null;
  let menuCell = null;
  let eventsBound = false;

  function wys() {
    return typeof MdWysiwyg !== 'undefined' ? MdWysiwyg : null;
  }

  function isMdTableCell(el) {
    return !!(el && el.closest && el.closest('table.kb-md-table th, table.kb-md-table td'));
  }

  function isMdTableCellFocused() {
    const el = document.activeElement;
    if (!el) return false;
    if (isMdTableCell(el)) return true;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return false;
    let n = sel.anchorNode;
    if (n && n.nodeType === 3) n = n.parentElement;
    return isMdTableCell(n);
  }

  function tableWrap(table) {
    return table && table.parentElement && table.parentElement.classList.contains('kb-md-table-wrap')
      ? table.parentElement
      : table;
  }

  function cellCoords(table, cell) {
    const tr = cell && cell.parentElement;
    if (!tr || !table.contains(tr)) return null;
    const row = [...table.querySelectorAll('tr')].indexOf(tr);
    const col = [...tr.children].filter((c) => /^(th|td)$/i.test(c.tagName)).indexOf(cell);
    if (row < 0 || col < 0) return null;
    return { row, col };
  }

  function rowCount(table) {
    return table.querySelectorAll('tr').length;
  }

  function colCount(table) {
    const tr = table.querySelector('tr');
    if (!tr) return 0;
    return [...tr.children].filter((c) => /^(th|td)$/i.test(c.tagName)).length;
  }

  function gridCell(table, row, col) {
    const rows = [...table.querySelectorAll('tr')];
    const tr = rows[row];
    if (!tr) return null;
    const cells = [...tr.children].filter((c) => /^(th|td)$/i.test(c.tagName));
    return cells[col] || null;
  }

  function makeCell(tag) {
    const td = document.createElement(tag || 'td');
    td.setAttribute('contenteditable', 'true');
    td.setAttribute('data-md-cell', '1');
    td.innerHTML = '<br>';
    return td;
  }

  function focusCell(table, row, col) {
    const cell = gridCell(table, row, col);
    if (!cell) return;
    cell.focus();
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    range.selectNodeContents(cell);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function beforeStructureChange() {
    const w = wys();
    if (w && typeof w.pushUndoPoint === 'function') w.pushUndoPoint();
  }

  function afterEdit() {
    const w = wys();
    if (w && typeof w.scheduleSync === 'function') w.scheduleSync();
  }

  function insertRow(table, at, templateRow) {
    const rows = [...table.querySelectorAll('tr')];
    const tpl =
      templateRow != null && rows[templateRow]
        ? rows[templateRow]
        : rows[at] || rows[rows.length - 1] || null;
    const tr = document.createElement('tr');
    const n = tpl
      ? [...tpl.children].filter((c) => /^(th|td)$/i.test(c.tagName)).length
      : colCount(table) || 1;
    for (let i = 0; i < n; i++) tr.appendChild(makeCell('td'));
    const parent = (tpl && tpl.parentElement) || table.querySelector('tbody') || table;
    const before = at < rows.length ? rows[at] : null;
    if (before && before.parentElement === parent) parent.insertBefore(tr, before);
    else parent.appendChild(tr);
    return tr;
  }

  function deleteRow(table, at) {
    if (rowCount(table) <= 1) return false;
    const rows = [...table.querySelectorAll('tr')];
    const tr = rows[at];
    if (!tr) return false;
    tr.remove();
    return true;
  }

  function insertCol(table, at) {
    const rows = [...table.querySelectorAll('tr')];
    rows.forEach((tr, ri) => {
      const cells = [...tr.children].filter((c) => /^(th|td)$/i.test(c.tagName));
      const tag = ri === 0 && cells.length && cells[0].tagName === 'TH' ? 'th' : 'td';
      const cell = makeCell(tag);
      const ref = cells[at] || null;
      if (ref) tr.insertBefore(cell, ref);
      else tr.appendChild(cell);
    });
  }

  function deleteCol(table, at) {
    if (colCount(table) <= 1) return false;
    let ok = false;
    table.querySelectorAll('tr').forEach((tr) => {
      const cells = [...tr.children].filter((c) => /^(th|td)$/i.test(c.tagName));
      if (cells[at]) {
        cells[at].remove();
        ok = true;
      }
    });
    return ok;
  }

  function ensureToolbar(wrap, table) {
    if (wrap.querySelector('.kb-md-table-toolbar')) return;
    const bar = document.createElement('div');
    bar.className = 'kb-md-table-toolbar';
    bar.setAttribute('contenteditable', 'false');
    const specs = [
      ['↑行', 'row-above'],
      ['↓行', 'row-below'],
      ['←列', 'col-left'],
      ['→列', 'col-right'],
    ];
    specs.forEach(([label, action]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-secondary btn-sm';
      btn.textContent = label;
      btn.dataset.action = action;
      btn.addEventListener('mousedown', (ev) => ev.preventDefault());
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const cell =
          table.querySelector('th:focus, td:focus') ||
          (document.activeElement && isMdTableCell(document.activeElement)
            ? document.activeElement
            : null) ||
          gridCell(table, 0, 0);
        runMenuAction(table, cell, action);
      });
      bar.appendChild(btn);
    });
    wrap.appendChild(bar);
  }

  function enhanceTable(table) {
    if (!table || table.classList.contains('kb-md-table')) return;
    table.classList.add('kb-md-table');
    table.setAttribute('contenteditable', 'false');
    let wrap = table.parentElement;
    if (!wrap || !wrap.classList.contains('kb-md-table-wrap')) {
      wrap = document.createElement('div');
      wrap.className = 'kb-md-table-wrap';
      wrap.setAttribute('contenteditable', 'false');
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    }
    ensureToolbar(wrap, table);
    table.querySelectorAll('th, td').forEach((cell) => {
      if (!cell.hasAttribute('data-md-cell')) {
        cell.setAttribute('contenteditable', 'true');
        cell.setAttribute('data-md-cell', '1');
      }
    });
  }

  function enhance(host) {
    if (!host) return;
    host.querySelectorAll('table').forEach(enhanceTable);
  }

  function hideMenu() {
    if (menuEl) menuEl.hidden = true;
    menuTable = null;
    menuCell = null;
  }

  function ensureMenu() {
    if (menuEl) return menuEl;
    menuEl = document.createElement('div');
    menuEl.id = 'kb-md-table-menu';
    menuEl.className = 'menu kb-md-table-menu';
    menuEl.hidden = true;
    menuEl.setAttribute('contenteditable', 'false');
    const items = [
      { label: '在上方插行', action: 'row-above' },
      { label: '在下方插行', action: 'row-below' },
      { label: '删除行', action: 'row-del', danger: true },
      { label: '在左侧插列', action: 'col-left' },
      { label: '在右侧插列', action: 'col-right' },
      { label: '删除列', action: 'col-del', danger: true },
    ];
    items.forEach((it) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = it.label;
      if (it.danger) btn.classList.add('danger');
      btn.dataset.action = it.action;
      btn.addEventListener('click', (ev) => {
        ev.preventDefault();
        if (menuTable && menuCell) runMenuAction(menuTable, menuCell, it.action);
        hideMenu();
      });
      menuEl.appendChild(btn);
    });
    document.body.appendChild(menuEl);
    return menuEl;
  }

  function runMenuAction(table, cell, action) {
    const pos = cellCoords(table, cell) || { row: 0, col: 0 };
    beforeStructureChange();
    let focus = { row: pos.row, col: pos.col };
    if (action === 'row-above') {
      insertRow(table, pos.row, pos.row);
      focus = { row: pos.row, col: pos.col };
    } else if (action === 'row-below') {
      insertRow(table, pos.row + 1, pos.row);
      focus = { row: pos.row + 1, col: pos.col };
    } else if (action === 'row-del') {
      if (deleteRow(table, pos.row)) {
        focus.row = Math.min(pos.row, rowCount(table) - 1);
      }
    } else if (action === 'col-left') {
      insertCol(table, pos.col);
    } else if (action === 'col-right') {
      insertCol(table, pos.col + 1);
      focus.col = pos.col + 1;
    } else if (action === 'col-del') {
      if (deleteCol(table, pos.col)) {
        focus.col = Math.min(pos.col, colCount(table) - 1);
      }
    }
    afterEdit();
    focusCell(table, focus.row, focus.col);
  }

  function onContextMenu(ev) {
    const cell = ev.target && ev.target.closest ? ev.target.closest('table.kb-md-table th, table.kb-md-table td') : null;
    if (!cell || !editor || !editor.contains(cell)) return;
    const table = cell.closest('table');
    if (!table) return;
    ev.preventDefault();
    ev.stopPropagation();
    menuTable = table;
    menuCell = cell;
    const menu = ensureMenu();
    menu.hidden = false;
    menu.style.left = ev.clientX + 'px';
    menu.style.top = ev.clientY + 'px';
  }

  function onCellInput(ev) {
    if (!isMdTableCell(ev.target)) return;
    afterEdit();
  }

  function onCellPaste(ev) {
    const cell = ev.target && ev.target.closest ? ev.target.closest('table.kb-md-table th, table.kb-md-table td') : null;
    if (!cell) return;
    ev.preventDefault();
    ev.stopPropagation();
    const w = wys();
    if (w && typeof w.pushUndoPoint === 'function') w.pushUndoPoint();
    const text = (ev.clipboardData && ev.clipboardData.getData('text/plain')) || '';
    if (!text) return;
    try {
      document.execCommand('insertText', false, text.replace(/\r\n?/g, '\n'));
    } catch {
      cell.textContent = (cell.textContent || '') + text;
    }
    afterEdit();
  }

  function onKeyDown(ev) {
    if (!editor) return;
    const cell = ev.target && ev.target.closest ? ev.target.closest('table.kb-md-table th, table.kb-md-table td') : null;
    if (!cell) return;
    const table = cell.closest('table');
    if (!table) return;
    const pos = cellCoords(table, cell);
    if (!pos) return;

    if (ev.key === 'Tab') {
      ev.preventDefault();
      ev.stopPropagation();
      const cols = colCount(table);
      const rows = rowCount(table);
      let nr = pos.row;
      let nc = pos.col;
      if (ev.shiftKey) {
        nc -= 1;
        if (nc < 0) {
          nr -= 1;
          nc = cols - 1;
        }
        if (nr < 0) {
          nr = 0;
          nc = 0;
        }
      } else {
        nc += 1;
        if (nc >= cols) {
          nc = 0;
          nr += 1;
          if (nr >= rows) {
            beforeStructureChange();
            insertRow(table, rows, pos.row);
            afterEdit();
          }
        }
      }
      focusCell(table, nr, nc);
      return;
    }

    if (ev.key === 'Enter' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      if (ev.shiftKey) return;
      ev.preventDefault();
      ev.stopPropagation();
      const nextRow = pos.row + 1;
      if (nextRow >= rowCount(table)) {
        beforeStructureChange();
        insertRow(table, nextRow, pos.row);
        afterEdit();
      }
      focusCell(table, nextRow, pos.col);
    }
  }

  function bindEditor(el) {
    editor = el;
    if (!editor || eventsBound) return;
    eventsBound = true;
    editor.addEventListener('keydown', onKeyDown, true);
    editor.addEventListener('input', onCellInput, true);
    editor.addEventListener('paste', onCellPaste, true);
    editor.addEventListener('contextmenu', onContextMenu, true);
    document.addEventListener('click', (ev) => {
      if (menuEl && !menuEl.hidden && !menuEl.contains(ev.target)) hideMenu();
    });
    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') hideMenu();
    });
  }

  return {
    enhance,
    bindEditor,
    isMdTableCellFocused,
  };
})();

if (typeof window !== 'undefined') {
  window.MdWysiwygTable = MdWysiwygTable;
}