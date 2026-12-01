'use strict';

const INTERNAL_MARKER = '<!-- kb-wysiwyg-paste -->';

const BLOCK_TAGS = new Set([
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'hr',
  'div',
]);

const INLINE_TAGS = new Set([
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'code',
  'a',
  'img',
  'br',
  'font',
  'span',
]);

const DROP_TAGS = new Set([
  'script',
  'style',
  'meta',
  'link',
  'head',
  'title',
  'xml',
  'o:p',
  'w:worddocument',
  'v:shapetype',
  'v:shape',
  'v:imagedata',
  'st1:place',
  'st1:city',
]);

function isInternalPasteHtml(html) {
  return String(html || '').indexOf(INTERNAL_MARKER) >= 0;
}

function markInternalPasteHtml(fragmentHtml) {
  const body = String(fragmentHtml || '');
  if (!body) return INTERNAL_MARKER;
  if (isInternalPasteHtml(body)) return body;
  return INTERNAL_MARKER + body;
}

function extractBodyHtml(html) {
  let s = String(html || '');
  s = s.replace(/<!--\[if[\s\S]*?endif\]-->/gi, '');
  const m = /<body[^>]*>([\s\S]*)<\/body>/i.exec(s);
  if (m) return m[1];
  const f = /<!--StartFragment-->([\s\S]*?)<!--EndFragment-->/i.exec(s);
  if (f) return f[1];
  return s;
}

function stripOfficeComments(html) {
  return String(html || '')
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<!--(?! kb-wysiwyg-paste)[\s\S]*?-->/g, '');
}

function parseStyleMap(style) {
  const map = {};
  String(style || '')
    .split(';')
    .forEach((part) => {
      const idx = part.indexOf(':');
      if (idx <= 0) return;
      const key = part.slice(0, idx).trim().toLowerCase();
      const val = part.slice(idx + 1).trim();
      if (key && val) map[key] = val;
    });
  return map;
}

function filterStyleAttribute(style, opts) {
  const internal = !!(opts && opts.internal);
  const block = !!(opts && opts.block);
  const map = parseStyleMap(style);
  const keep = [];
  if (map.color && !/^windowtext$/i.test(map.color)) {
    keep.push('color:' + map.color);
  }
  if (internal && map['font-size'] && /^\d+(\.\d+)?px$/i.test(map['font-size'])) {
    keep.push('font-size:' + map['font-size']);
  }
  if (block && map['text-align'] && !/^(left|start)$/i.test(map['text-align'])) {
    keep.push('text-align:' + map['text-align']);
  }
  return keep.length ? keep.join(';') : '';
}

function normalizeColorAttr(value) {
  const v = String(value || '').trim();
  if (!v) return '';
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return v;
  if (/^(rgb|rgba|hsl|hsla)\(/i.test(v)) return v;
  if (/^[a-z]+$/i.test(v) && !/^windowtext$/i.test(v)) return v;
  return v;
}

function isAllowedTag(tag) {
  const t = String(tag || '').toLowerCase();
  return BLOCK_TAGS.has(t) || INLINE_TAGS.has(t);
}

function unwrapElement(el) {
  const parent = el.parentNode;
  if (!parent) return;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

function sanitizeDomTree(root, opts) {
  if (!root) return '';
  const walker = (el) => {
    const children = [...el.childNodes];
    for (const node of children) {
      if (node.nodeType === 8) {
        el.removeChild(node);
        continue;
      }
      if (node.nodeType === 1) {
        walker(node);
      }
    }
  };
  walker(root);

  const clean = (el) => {
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    if (DROP_TAGS.has(tag) || tag.includes(':')) {
      unwrapElement(el);
      return;
    }
    if (!isAllowedTag(tag)) {
      if (tag === 'section' || tag === 'article' || tag === 'main' || tag === 'figure') {
        unwrapElement(el);
        return;
      }
      unwrapElement(el);
      return;
    }

    if (tag === 'div') {
      const blocky = [...el.children].some((c) => c.nodeType === 1 && BLOCK_TAGS.has(c.tagName.toLowerCase()));
      if (!blocky && el.parentNode) {
        const p = el.ownerDocument.createElement('p');
        while (el.firstChild) p.appendChild(el.firstChild);
        el.parentNode.replaceChild(p, el);
        clean(p);
        return;
      }
      unwrapElement(el);
      return;
    }

    [...el.attributes].forEach((attr) => {
      const name = attr.name.toLowerCase();
      if (tag === 'a' && (name === 'href' || name === 'title')) return;
      if (tag === 'img' && (name === 'src' || name === 'alt')) return;
      if (tag === 'font' && name === 'color') return;
      if (tag === 'span' && name === 'style') return;
      if ((tag === 'th' || tag === 'td') && (name === 'colspan' || name === 'rowspan')) return;
      el.removeAttribute(attr.name);
    });

    if (tag === 'font') {
      const color = normalizeColorAttr(el.getAttribute('color'));
      if (color) el.setAttribute('color', color);
      else el.removeAttribute('color');
      if (!el.getAttribute('color') && !el.getAttribute('style')) {
        unwrapElement(el);
        return;
      }
    }

    if (tag === 'span') {
      const style = filterStyleAttribute(el.getAttribute('style') || '', opts);
      if (style) el.setAttribute('style', style);
      else el.removeAttribute('style');
      if (!el.attributes.length) {
        unwrapElement(el);
        return;
      }
    }

    const block = BLOCK_TAGS.has(tag);
    if (el.hasAttribute('style')) {
      const style = filterStyleAttribute(el.getAttribute('style') || '', { ...opts, block: true });
      if (style) el.setAttribute('style', style);
      else el.removeAttribute('style');
    }

    if (tag === 'a') {
      const href = el.getAttribute('href') || '';
      if (!href || /^javascript:/i.test(href)) {
        unwrapElement(el);
        return;
      }
    }
  };

  const elements = [];
  const collect = (node) => {
    if (node.nodeType === 1) {
      elements.push(node);
      for (const c of [...node.children]) collect(c);
    }
  };
  collect(root);
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (el.parentNode) clean(el);
  }

  return root.innerHTML;
}

function sanitizePasteHtml(html, options) {
  const opts = options || {};
  const internal = opts.internal != null ? !!opts.internal : isInternalPasteHtml(html);
  const slice = stripOfficeComments(extractBodyHtml(html));
  if (!slice.trim()) return '';

  if (typeof document !== 'undefined') {
    const wrap = document.createElement('div');
    wrap.innerHTML = slice;
    return sanitizeDomTree(wrap, { internal });
  }

  return slice
    .replace(/\s(class|id|lang|xml:lang|dir)="[^"]*"/gi, '')
    .replace(/\sstyle="[^"]*font-family:[^"]*"/gi, '')
    .replace(/\sstyle="[^"]*mso-[^"]*"/gi, '')
    .replace(/<o:p[^>]*>[\s\S]*?<\/o:p>/gi, '');
}

const PasteSanitize = {
  INTERNAL_MARKER,
  isInternalPasteHtml,
  markInternalPasteHtml,
  extractBodyHtml,
  filterStyleAttribute,
  sanitizePasteHtml,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PasteSanitize;
}
if (typeof window !== 'undefined') {
  window.PasteSanitize = PasteSanitize;
}