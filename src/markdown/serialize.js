'use strict';

/**
 * DOM → Markdown (browser or minimal parent chain). Preserves unknown HTML verbatim.
 */

const MAX_SERIALIZE_DEPTH = 128;

function serializeDepthOk(ctx) {
  const d = (ctx._depth = (ctx._depth || 0) + 1);
  return d <= MAX_SERIALIZE_DEPTH;
}

function serializeDepthPop(ctx) {
  if (ctx && ctx._depth > 0) ctx._depth -= 1;
}

function escapeMdText(s) {
  return String(s).replace(/\\/g, '\\\\');
}

function inlineChildrenToMd(node, ctx) {
  let out = '';
  for (const child of node.childNodes) {
    out += nodeToMd(child, ctx, { inline: true });
  }
  return out;
}

function nodeToMd(node, ctx, opts) {
  const inline = !!(opts && opts.inline);
  if (node.nodeType === 3) {
    return escapeMdText(node.textContent || '');
  }
  if (node.nodeType !== 1) return '';
  const el = node;
  const tag = el.tagName ? el.tagName.toLowerCase() : '';
  if (inline) {
    const knownInline = new Set(['strong', 'b', 'em', 'i', 'del', 's', 'code', 'a', 'br', 'span', 'img', 'u']);
    if (!knownInline.has(tag) && tag !== 'input' && typeof el.outerHTML === 'string') {
      return el.outerHTML;
    }
  }
  if (el.classList && el.classList.contains('mermaid-chart-block')) {
    const src = String(el.dataset.mermaidSource || '').replace(/\n$/, '');
    const lang = 'mermaid';
    return '```' + lang + '\n' + src + '\n```\n\n';
  }
  if (el.classList && el.classList.contains('diagram-flow-block')) {
    const src = el.dataset.diagramSource || '';
    return '```diagram\n' + src + '\n```\n\n';
  }
  if (tag === 'br') return inline ? '' : '\n';
  if (tag === 'strong' || tag === 'b') return '**' + inlineChildrenToMd(el, ctx) + '**';
  if (tag === 'em' || tag === 'i') return '*' + inlineChildrenToMd(el, ctx) + '*';
  if (tag === 'del' || tag === 's') return '~~' + inlineChildrenToMd(el, ctx) + '~~';
  if (tag === 'u') return '<u>' + inlineChildrenToMd(el, ctx) + '</u>';
  if (tag === 'code' && el.parentElement && el.parentElement.tagName.toLowerCase() !== 'pre') {
    const t = el.textContent || '';
    const tick = t.includes('`') ? '``' : '`';
    return tick + t + tick;
  }
  if (tag === 'a') {
    const href = el.getAttribute('href') || '';
    const t = el.getAttribute('data-link-title');
    if (el.classList && el.classList.contains('wiki-link') && t) {
      return '[[' + t + ']]';
    }
    const text = inlineChildrenToMd(el, ctx) || href;
    return '[' + text + '](' + href + ')';
  }
  if (tag === 'img') {
    const alt = el.getAttribute('alt') || '';
    const src = el.getAttribute('src') || '';
    return '![' + alt + '](' + src + ')';
  }
  if (tag === 'font') {
    const color = el.getAttribute('color');
    const inner = inlineChildrenToMd(el, ctx);
    if (color) return '<font color="' + color + '">' + inner + '</font>';
    return inner;
  }
  if (tag === 'span') {
    const style = el.getAttribute('style') || '';
    const fsM = /font-size:\s*(\d+px)/i.exec(style);
    const colorM = /(?:^|;)\s*color:\s*([^;]+)/i.exec(style);
    const inner = inlineChildrenToMd(el, ctx);
    if (fsM || colorM) {
      const parts = [];
      if (fsM) parts.push('font-size:' + fsM[1].trim());
      if (colorM) parts.push('color:' + colorM[1].trim());
      return '<span style="' + parts.join(';') + '">' + inner + '</span>';
    }
    return inner;
  }
  if (tag === 'input' && el.type === 'checkbox') {
    return el.checked ? '[x]' : '[ ]';
  }
  const knownBlock =
    /^(p|h[1-6]|blockquote|pre|ul|ol|li|hr|table|thead|tbody|tr|th|td|div)$/.test(tag) ||
    (el.classList && el.classList.contains('md-raw-html'));
  if (!knownBlock && !inline) {
    if (typeof el.outerHTML === 'string') return el.outerHTML + '\n\n';
  }
  if (tag === 'h1') return '# ' + inlineChildrenToMd(el, ctx).trim() + '\n\n';
  if (tag === 'h2') return '## ' + inlineChildrenToMd(el, ctx).trim() + '\n\n';
  if (tag === 'h3') return '### ' + inlineChildrenToMd(el, ctx).trim() + '\n\n';
  if (tag === 'h4') return '#### ' + inlineChildrenToMd(el, ctx).trim() + '\n\n';
  if (tag === 'h5') return '##### ' + inlineChildrenToMd(el, ctx).trim() + '\n\n';
  if (tag === 'h6') return '###### ' + inlineChildrenToMd(el, ctx).trim() + '\n\n';
  if (tag === 'p') {
    const align = el.style && el.style.textAlign;
    let t = inlineChildrenToMd(el, ctx).trimEnd();
    if (t && /^#{1,6}(?:\s|$)/.test(t)) {
      t = t.replace(/^#/, '\\#');
    }
    if (align && align !== 'left' && align !== 'start') {
      return '<p style="text-align:' + align + '">' + (t || '') + '</p>\n\n';
    }
    return (t ? t : '') + '\n\n';
  }
  if (tag === 'blockquote') {
    const inner = blockChildrenToMd(el, ctx)
      .trimEnd()
      .split('\n')
      .map((l) => (l ? '> ' + l : '>'))
      .join('\n');
    return inner + '\n\n';
  }
  if (tag === 'hr') return '---\n\n';
  if (tag === 'pre') {
    const code = el.querySelector('code');
    const langClass = code && code.className ? String(code.className).match(/language-(\S+)/) : null;
    const lang = langClass ? langClass[1] : '';
    const text = code ? code.textContent || '' : el.textContent || '';
    return '```' + (lang ? lang : '') + '\n' + text.replace(/\n$/, '') + '\n```\n\n';
  }
  if (tag === 'ul' || tag === 'ol') {
    return listToMd(el, ctx, tag === 'ol') + '\n';
  }
  if (tag === 'table') {
    return tableToMd(el, ctx) + '\n\n';
  }
  if (tag === 'div' && el.classList.contains('kb-md-table-wrap')) {
    const tbl = el.querySelector(':scope > table');
    return tbl ? tableToMd(tbl, ctx) + '\n\n' : '';
  }
  if (tag === 'div' && el.classList.contains('md-raw-html')) {
    return (el.innerHTML || '') + '\n\n';
  }
  return inlineChildrenToMd(el, ctx);
}

function listToMd(listEl, ctx, ordered) {
  const items = [...listEl.children].filter((c) => c.tagName && c.tagName.toLowerCase() === 'li');
  const lines = [];
  items.forEach((li, idx) => {
    const check = li.querySelector(':scope > input[type="checkbox"]');
    let prefix;
    if (check) {
      prefix = '- [' + (check.checked ? 'x' : ' ') + '] ';
    } else if (ordered) {
      prefix = (idx + 1) + '. ';
    } else {
      prefix = '- ';
    }
    let body = '';
    for (const child of li.childNodes) {
      if (child.nodeType === 1 && child.tagName.toLowerCase() === 'input') continue;
      if (child.nodeType === 1 && /^(ul|ol)$/i.test(child.tagName)) continue;
      body += nodeToMd(child, ctx, { inline: true });
    }
    body = body.trim();
    const nested = [...li.children].filter((c) => c.tagName && /^(ul|ol)$/i.test(c.tagName));
    lines.push(prefix + body);
    for (const n of nested) {
      const sub = listToMd(n, ctx, n.tagName.toLowerCase() === 'ol');
      for (const sl of sub.trimEnd().split('\n')) lines.push('  ' + sl);
    }
  });
  return lines.join('\n');
}

function tableToMd(table, ctx) {
  const rows = [...table.querySelectorAll('tr')];
  if (!rows.length) return '';
  const mdRows = rows.map((tr) => {
    const cells = [...tr.children].filter((c) => /^(th|td)$/i.test(c.tagName));
    return (
      '| ' +
      cells.map((c) => inlineChildrenToMd(c, ctx).replace(/\|/g, '\\|').trim()).join(' | ') +
      ' |'
    );
  });
  if (mdRows.length > 1) {
    const sep =
      '| ' +
      mdRows[0]
        .slice(2, -2)
        .split('|')
        .map(() => '---')
        .join(' | ') +
      ' |';
    mdRows.splice(1, 0, sep);
  }
  return mdRows.join('\n');
}

function blockChildrenToMd(parent, ctx) {
  if (!serializeDepthOk(ctx)) return '';
  let out = '';
  try {
    if (ctx._vis) {
      if (ctx._vis.has(parent)) return '';
      ctx._vis.add(parent);
    } else {
      ctx._vis = new WeakSet([parent]);
    }
    for (const child of parent.childNodes) {
      out += nodeToMd(child, ctx, { inline: false });
    }
  } finally {
    serializeDepthPop(ctx);
  }
  return out;
}

function parseFenceLineForSplit(line, inFence) {
  const m = /^(`{3,}|~{3,})(.*)$/.exec(String(line || ''));
  if (!m) return null;
  const marker = m[1];
  const tail = m[2];
  const ch = marker[0];
  const len = marker.length;
  if (!inFence) {
    return { kind: 'open', ch, len };
  }
  if (ch === inFence.ch && len >= inFence.len && /^\s*$/.test(tail)) {
    return { kind: 'close' };
  }
  return null;
}

/**
 * Fence-aware block split for chunked WYSIWYG render/sync.
 * Blank lines inside ``` / ~~~ fences are not block boundaries.
 */
function splitMarkdownBlocks(md) {
  const src = String(md || '');
  if (!src.trim()) return [];
  const n = src.length;
  let inFence = null;
  let start = 0;
  let pos = 0;
  const blocks = [];

  const readLine = (p) => {
    let end = src.indexOf('\n', p);
    if (end === -1) {
      return { line: src.slice(p), next: n };
    }
    return { line: src.slice(p, end), next: end + 1 };
  };

  while (pos < n) {
    const { line, next } = readLine(pos);
    const fence = parseFenceLineForSplit(line, inFence);

    if (inFence) {
      if (fence && fence.kind === 'close') {
        inFence = null;
        pos = next;
        const slice = src.slice(start, pos).replace(/\n+$/, '');
        if (slice.trim()) blocks.push(slice);
        start = pos;
        continue;
      }
      pos = next;
      continue;
    }

    if (fence && fence.kind === 'open') {
      inFence = { ch: fence.ch, len: fence.len };
      pos = next;
      continue;
    }

    if (line.trim() === '' && pos > start) {
      const slice = src.slice(start, pos).replace(/\n+$/, '');
      if (slice.trim()) blocks.push(slice);
      let p = pos;
      while (p < n) {
        const { line: l, next: nx } = readLine(p);
        if (l.trim() !== '') {
          start = p;
          pos = nx;
          break;
        }
        p = nx;
        if (p >= n) {
          start = n;
          pos = n;
          break;
        }
      }
      if (p >= n && pos >= n) break;
      continue;
    }

    pos = next;
  }

  if (start < n) {
    const tail = src.slice(start).replace(/\n+$/, '');
    if (tail.trim()) blocks.push(tail);
  }

  return blocks;
}

/** Collapse 3+ newlines outside fences only; trim trailing whitespace at EOF. */
function canonicalMarkdown(md) {
  const src = String(md || '');
  if (!src) return '';
  const lines = src.split('\n');
  let inFence = null;
  const out = [];
  let outsideRun = [];

  const flushOutsideRun = () => {
    if (!outsideRun.length) return;
    const collapsed = outsideRun.join('\n').replace(/\n{3,}/g, '\n\n');
    for (const ln of collapsed.split('\n')) out.push(ln);
    outsideRun = [];
  };

  for (const line of lines) {
    const fence = parseFenceLineForSplit(line, inFence);
    if (inFence) {
      flushOutsideRun();
      out.push(line);
      if (fence && fence.kind === 'close') inFence = null;
    } else if (fence && fence.kind === 'open') {
      flushOutsideRun();
      inFence = { ch: fence.ch, len: fence.len };
      out.push(line);
    } else {
      outsideRun.push(line);
    }
  }
  flushOutsideRun();
  return out.join('\n').replace(/\s+$/, '');
}

function normalizeBlockMd(md) {
  return canonicalMarkdown(md);
}

function serializeRootToMarkdown(root) {
  if (!root) return '';
  const ctx = {};
  return normalizeBlockMd(blockChildrenToMd(root, ctx));
}

function serializeElementToMarkdown(el) {
  if (!el) return '';
  const ctx = {};
  return normalizeBlockMd(nodeToMd(el, ctx, { inline: false }));
}

const MdSerialize = {
  serializeRootToMarkdown,
  serializeElementToMarkdown,
  nodeToMd,
  canonicalMarkdown,
  splitMarkdownBlocks,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = MdSerialize;
}
if (typeof window !== 'undefined') {
  window.MdSerialize = MdSerialize;
}