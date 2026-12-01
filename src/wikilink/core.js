'use strict';

const WIKILINK_RE = /\[\[([^\]]+)\]\]/g;

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Mask fenced + inline code before scanning plain markdown for [[links]] */
function maskCodeRegions(md) {
  const placeholders = [];
  let text = String(md || '');
  text = text.replace(/```[\s\S]*?```/g, (m) => {
    const i = placeholders.length;
    placeholders.push(m);
    return `\x00F${i}\x00`;
  });
  text = text.replace(/`[^`\n]+`/g, (m) => {
    const i = placeholders.length;
    placeholders.push(m);
    return `\x00I${i}\x00`;
  });
  return { text, placeholders };
}

function findWikilinkTitlesInMarkdown(md) {
  const { text } = maskCodeRegions(md);
  const titles = [];
  const re = new RegExp(WIKILINK_RE.source, 'g');
  let m;
  while ((m = re.exec(text))) {
    const t = String(m[1] || '').trim();
    if (t) titles.push(t);
  }
  return titles;
}

function titleReferencedInMarkdown(md, title) {
  const want = String(title || '').trim();
  if (!want) return false;
  return findWikilinkTitlesInMarkdown(md).some((t) => t === want);
}

/**
 * Replace [[title]] in HTML text nodes; skip pre/code descendants.
 * resolveTitle(title) -> { exists: boolean }
 */
function transformWikilinkHtml(html, resolveTitle) {
  const resolve = typeof resolveTitle === 'function' ? resolveTitle : () => ({ exists: false });
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  const walker = document.createTreeWalker(wrap, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const p = node.parentElement;
      if (!p) return NodeFilter.FILTER_REJECT;
      if (p.closest('pre, code')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  for (const node of textNodes) {
    const raw = node.nodeValue || '';
    if (!raw.includes('[[')) continue;
    const re = new RegExp(WIKILINK_RE.source, 'g');
    const frag = document.createDocumentFragment();
    let last = 0;
    let m;
    while ((m = re.exec(raw))) {
      const title = String(m[1] || '').trim();
      if (!title) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(raw.slice(last, m.index)));
      const a = document.createElement('a');
      a.href = '#';
      a.className = 'wiki-link';
      a.dataset.linkTitle = title;
      a.textContent = title;
      const st = resolve(title);
      if (!st || !st.exists) a.classList.add('wiki-link-pending');
      frag.appendChild(a);
      last = m.index + m[0].length;
    }
    if (last === 0) continue;
    if (last < raw.length) frag.appendChild(document.createTextNode(raw.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
  return wrap.innerHTML;
}

const WikilinkCore = {
  WIKILINK_RE,
  escapeHtml,
  maskCodeRegions,
  findWikilinkTitlesInMarkdown,
  titleReferencedInMarkdown,
  transformWikilinkHtml,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = WikilinkCore;
}
if (typeof window !== 'undefined') {
  window.WikilinkCore = WikilinkCore;
}