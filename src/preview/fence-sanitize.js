'use strict';

/**
 * Remove standalone ``` / ~~~ fence marker lines from non-code HTML blocks
 * (paragraphs, list items, etc.). Content inside <pre> is untouched.
 */
function stripBareFenceMarkersFromPreviewHtml(html) {
  if (!html) return html;
  if (typeof document !== 'undefined') {
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const blocks = wrap.querySelectorAll('p, li, blockquote, td, th, h1, h2, h3, h4, h5, h6');
    for (const el of blocks) {
      if (el.closest('pre')) continue;
      for (const node of [...el.childNodes]) {
        if (node.nodeType !== 3) continue;
        const next = node.textContent.replace(/(^|\n)\s*(`{3,}|~{3,})\s*(?=\n|$)/g, '$1');
        if (next !== node.textContent) node.textContent = next;
      }
      if (/^\s*(`{3,}|~{3,})\s*$/.test(el.textContent || '')) el.remove();
    }
    return wrap.innerHTML;
  }
  return String(html).replace(
    /<(p|li|h[1-6]|blockquote|td|th)(\s[^>]*)?>([\s\S]*?)<\/\1>/gi,
    (full, tag, attrs, body) => {
      const cleaned = body.replace(/(^|[\n\r])\s*(`{3,}|~{3,})\s*(?=[\n\r]|$)/g, '$1');
      if (cleaned.trim() === '') return '';
      return `<${tag}${attrs || ''}>${cleaned}</${tag}>`;
    }
  );
}

const FenceSanitize = { stripBareFenceMarkersFromPreviewHtml };

if (typeof module !== 'undefined' && module.exports) {
  module.exports = FenceSanitize;
}
if (typeof window !== 'undefined') {
  window.FenceSanitize = FenceSanitize;
}