'use strict';

const fs = require('fs');
const path = require('path');
const { scanAllNotes, kbPath } = require('../store/notes');

function findNoteByTitleInKb(dataDir, kbName, title) {
  const dir = kbPath(dataDir, kbName);
  if (!fs.existsSync(dir)) return null;
  const want = String(title).trim();
  for (const n of scanAllNotes(dataDir)) {
    if (n.kb === kbName && n.title === want) return n;
  }
  return null;
}

function flattenNotesInKb(dataDir, kbName, parentFilter) {
  const all = scanAllNotes(dataDir).filter((n) => n.kb === kbName);
  const filtered =
    parentFilter === undefined || parentFilter === null || parentFilter === ''
      ? all
      : all.filter((n) => (n.parent || null) === String(parentFilter));
  return filtered
    .map((n) => ({
      id: n.id,
      title: n.title,
      parent: n.parent || null,
      tags: n.tags || [],
      updated: n.updated,
    }))
    .sort((a, b) => String(b.updated).localeCompare(String(a.updated)));
}

function ensureKb(store, kbName) {
  const name = String(kbName || '').trim();
  if (!name) {
    const err = new Error('kb is required');
    err.status = 400;
    throw err;
  }
  const existing = store.listKbs().some((k) => k.name === name);
  if (!existing) store.createKb(name);
  return name;
}

function createHandlers(store) {
  const dataDir = store.dataDir;

  return {
    list_kbs() {
      return store.listKbs();
    },

    list_notes(args = {}) {
      const kb = String(args.kb || '').trim();
      if (!kb) {
        const err = new Error('kb is required');
        err.status = 400;
        throw err;
      }
      store.getNotesTree(kb);
      return flattenNotesInKb(dataDir, kb, args.parent);
    },

    get_note(args = {}) {
      const id = args.id != null ? String(args.id).trim() : '';
      if (id) {
        return store.getNote(id);
      }
      const kb = String(args.kb || '').trim();
      const title = String(args.title || '').trim();
      if (!kb || !title) {
        const err = new Error('id or (kb and title) is required');
        err.status = 400;
        throw err;
      }
      const note = findNoteByTitleInKb(dataDir, kb, title);
      if (!note) {
        const err = new Error(`note not found: ${kb} / ${title}`);
        err.status = 404;
        throw err;
      }
      return store.getNote(note.id);
    },

    save_note(args = {}) {
      const kb = ensureKb(store, args.kb);
      const title = String(args.title || '').trim();
      if (!title) {
        const err = new Error('title is required');
        err.status = 400;
        throw err;
      }
      const content = args.content != null ? String(args.content) : '';
      const parent = args.parent != null && String(args.parent).trim() ? String(args.parent) : null;
      const tags = args.tags;

      const existing = findNoteByTitleInKb(dataDir, kb, title);
      if (existing) {
        const patch = { content, title };
        if (parent !== null) patch.parent = parent;
        if (tags !== undefined) patch.tags = tags;
        const updated = store.updateNote(existing.id, patch);
        return {
          id: updated.id,
          kb,
          title: updated.title,
          path: existing.filePath,
          created: false,
        };
      }
      const created = store.createNote(kb, { title, content, parent, tags });
      const onDisk = findNoteByTitleInKb(dataDir, kb, title);
      return {
        id: created.id,
        kb,
        title: created.title,
        path: onDisk && onDisk.filePath,
        created: true,
      };
    },

    delete_note(args = {}) {
      const id = String(args.id || '').trim();
      if (!id) {
        const err = new Error('id is required');
        err.status = 400;
        throw err;
      }
      const purge = !!args.purge;
      return store.deleteNote(id, { purge });
    },

    search(args = {}) {
      const q = String(args.q || '').trim();
      if (!q) {
        const err = new Error('q is required');
        err.status = 400;
        throw err;
      }
      const params = { q };
      if (args.kb) params.kb = String(args.kb);
      if (args.tag) params.tag = String(args.tag);
      return store.search(params);
    },

    get_tags(args = {}) {
      const kb = args.kb != null && String(args.kb).trim() ? String(args.kb).trim() : undefined;
      return store.listTags(kb);
    },
  };
}

const TOOL_DEFINITIONS = [
  {
    name: 'list_kbs',
    description: 'List knowledge bases (name and note count).',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'list_notes',
    description: 'List notes in a knowledge base (id, title, parent, tags, updated). Optional parent filter.',
    inputSchema: {
      type: 'object',
      properties: {
        kb: { type: 'string', description: 'Knowledge base name' },
        parent: { type: 'string', description: 'Optional parent note id' },
      },
      required: ['kb'],
    },
  },
  {
    name: 'get_note',
    description: 'Get a note by id, or by kb + title.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        kb: { type: 'string' },
        title: { type: 'string' },
      },
    },
  },
  {
    name: 'save_note',
    description: 'Create or update a note by title in a knowledge base (creates kb if missing).',
    inputSchema: {
      type: 'object',
      properties: {
        kb: { type: 'string' },
        title: { type: 'string' },
        content: { type: 'string' },
        parent: { type: 'string' },
        tags: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['kb', 'title', 'content'],
    },
  },
  {
    name: 'delete_note',
    description: 'Move note to trash by default; set purge true to delete permanently.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        purge: { type: 'boolean' },
      },
      required: ['id'],
    },
  },
  {
    name: 'search',
    description: 'Full-text search (optional kb and tag filters).',
    inputSchema: {
      type: 'object',
      properties: {
        q: { type: 'string' },
        kb: { type: 'string' },
        tag: { type: 'string' },
      },
      required: ['q'],
    },
  },
  {
    name: 'get_tags',
    description: 'List tags with usage counts (optional kb filter).',
    inputSchema: {
      type: 'object',
      properties: {
        kb: { type: 'string' },
      },
    },
  },
];

module.exports = {
  createHandlers,
  TOOL_DEFINITIONS,
};