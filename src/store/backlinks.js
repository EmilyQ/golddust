'use strict';

const { titleReferencedInMarkdown } = require('../wikilink/core');
const notes = require('./notes');

/**
 * 一次扫描知识库内 Markdown 笔记，找出正文引用 [[title]] 的笔记（排除 excludeId）。
 */
function findBacklinks(dataDir, kb, title, options = {}) {
  const want = String(title || '').trim();
  if (!want) return [];
  const excludeId = options.excludeId ? String(options.excludeId) : null;
  const dir = notes.assertKbExists(dataDir, kb);
  const refs = [];
  for (const filePath of notes.listMdFiles(dir)) {
    let note;
    try {
      note = notes.readNoteFile(filePath);
    } catch {
      continue;
    }
    if (note.type === 'table' || note.type === 'board') continue;
    if (excludeId && note.id === excludeId) continue;
    if (!titleReferencedInMarkdown(note.content || '', want)) continue;
    refs.push({ id: note.id, title: note.title });
  }
  refs.sort((a, b) => a.title.localeCompare(b.title, 'zh'));
  return refs;
}

module.exports = { findBacklinks };