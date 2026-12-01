'use strict';

const path = require('path');
const chokidar = require('chokidar');
const config = require('./config');
const notes = require('./notes');
const search = require('./search');
const tables = require('./tables');
const boards = require('./boards');
const attachments = require('./attachments');
const fileImport = require('./file-import');
const exportMod = require('./export');
const trash = require('./trash');
const history = require('./history');
const backlinks = require('./backlinks');
const templates = require('./templates');

function decodeUploadBuffer(body) {
  if (!body) {
    const err = new Error('missing file payload');
    err.status = 400;
    throw err;
  }
  if (Buffer.isBuffer(body.data)) return body.data;
  const raw = body.data != null ? body.data : body.base64;
  if (!raw) {
    const err = new Error('missing base64 data');
    err.status = 400;
    throw err;
  }
  const str = String(raw);
  const b64 = str.includes(',') ? str.split(',').pop() : str;
  return Buffer.from(b64, 'base64');
}

/**
 * 创建数据层实例：数据目录初始化、笔记 CRUD、FTS 索引、文件监听。
 */
function createStore(options = {}) {
  const dataDir = config.resolveDataDir(options.dataDir);
  config.ensureDataDir(dataDir);

  let watcher = null;

  function isWatchIgnored(filePath, stats) {
    const rel = path.relative(dataDir, filePath);
    if (rel.startsWith('..')) return true;
    if (!rel) return false;
    const top = rel.split(path.sep)[0];
    if (top === '_inbox' || top === '_trash' || top === '_history' || top === '_templates') return true;
    if (top === 'config.json' || top.startsWith('.index.db')) return true;
    if (top.startsWith('kb-') && rel.includes(`${path.sep}_attachments${path.sep}`)) return true;
    if (stats && stats.isDirectory()) return false;
    if (top.startsWith('kb-') && filePath.endsWith('.md')) return false;
    if (stats && stats.isFile()) return true;
    if (path.extname(filePath) && !filePath.endsWith('.md')) return true;
    return false;
  }

  function startWatcher() {
    if (watcher) return;
    // chokidar 4 不支持 glob，直接监听数据目录
    watcher = chokidar.watch(dataDir, {
      ignoreInitial: true,
      awaitWriteFinish: { stabilityThreshold: 150, pollInterval: 50 },
      ignored: isWatchIgnored,
    });
    const onChange = (filePath) => {
      try {
        search.indexFileChange(dataDir, filePath);
      } catch (e) {
        console.warn('[watch] index update failed:', e.message);
      }
    };
    const onUnlink = () => {
      try {
        search.rebuildIndex(dataDir);
      } catch (e) {
        console.warn('[watch] rebuild after unlink failed:', e.message);
      }
    };
    watcher.on('add', onChange);
    watcher.on('change', onChange);
    watcher.on('unlink', onUnlink);
  }

  function stopWatcher() {
    if (watcher) {
      watcher.close().catch(() => {});
      watcher = null;
    }
  }

  // 启动时确保索引可用（缺失/损坏则重建）
  search.ensureIndex(dataDir);
  search.syncFromDisk(dataDir);
  startWatcher();

  return {
    dataDir,

    getConfig() {
      return config.readConfig(dataDir);
    },
    updateConfig(patch) {
      return config.updateConfig(dataDir, patch);
    },

    listKbs: () => notes.listKbs(dataDir),
    createKb(name) {
      return notes.createKb(dataDir, name);
    },
    renameKb(oldName, newName) {
      const kb = notes.renameKb(dataDir, oldName, newName);
      search.rebuildIndex(dataDir);
      return kb;
    },
    deleteKb(name) {
      const r = notes.deleteKb(dataDir, name);
      search.rebuildIndex(dataDir);
      return r;
    },

    getNotesTree(kb) {
      return notes.getNotesTree(dataDir, kb);
    },
    createNote(kb, body) {
      const note = notes.createNote(dataDir, kb, body);
      search.upsertInIndex(dataDir, note);
      return note;
    },
    getNote(id) {
      // 始终从磁盘读，保证手改 .md 后立刻可见
      return notes.getNote(dataDir, id);
    },
    updateNote(id, patch) {
      const note = notes.updateNote(dataDir, id, patch);
      search.upsertInIndex(dataDir, note);
      return note;
    },
    deleteNote(id, options = {}) {
      const r = notes.deleteNote(dataDir, id, options);
      if (r.trashed || r.purged) {
        search.removeFromIndex(dataDir, id);
        if ((r.movedChildren || 0) > 0) search.rebuildIndex(dataDir);
      } else {
        search.rebuildIndex(dataDir);
      }
      return r;
    },

    listTrash: () => trash.listTrash(dataDir),
    restoreTrash(id) {
      const r = trash.restoreFromTrash(dataDir, id);
      const note = notes.getNote(dataDir, id);
      search.upsertInIndex(dataDir, note);
      if ((r.movedChildren || 0) > 0) search.rebuildIndex(dataDir);
      return r;
    },
    purgeTrash(id) {
      const r = trash.purgeTrashed(dataDir, id);
      search.removeFromIndex(dataDir, id);
      return r;
    },

    listNoteHistory(id) {
      return history.listHistory(dataDir, id);
    },
    getNoteHistorySnapshot(id, ts) {
      return history.getHistorySnapshot(dataDir, id, ts);
    },
    restoreNoteHistory(id, ts) {
      const note = history.restoreHistory(dataDir, id, ts, notes);
      search.upsertInIndex(dataDir, note);
      return note;
    },

    search(params) {
      return search.search(dataDir, params);
    },
    findBacklinks(kb, title, options) {
      return backlinks.findBacklinks(dataDir, kb, title, options);
    },
    listTags(kb) {
      return notes.listTags(dataDir, kb);
    },
    rebuildIndex() {
      return search.rebuildIndex(dataDir);
    },

    createTable(kb, body) {
      const result = tables.createTable(dataDir, kb, body || {});
      const note = notes.findNoteById(dataDir, result.meta.id);
      if (note) search.upsertInIndex(dataDir, { ...note, kb });
      return result;
    },
    getTable(id) {
      return tables.getTable(dataDir, id);
    },
    replaceTable(id, body) {
      const result = tables.replaceTable(dataDir, id, body || {});
      const note = notes.findNoteById(dataDir, id);
      if (note) search.upsertInIndex(dataDir, { ...note, kb: note.kb });
      return result;
    },
    addTableRow(id, body) {
      const row = tables.addRow(dataDir, id, body || {});
      const note = notes.findNoteById(dataDir, id);
      if (note) search.upsertInIndex(dataDir, { ...note, kb: note.kb });
      return row;
    },
    updateTableRow(id, rowId, body) {
      const row = tables.updateRow(dataDir, id, rowId, body || {});
      const note = notes.findNoteById(dataDir, id);
      if (note) search.upsertInIndex(dataDir, { ...note, kb: note.kb });
      return row;
    },
    deleteTableRow(id, rowId) {
      const r = tables.deleteRow(dataDir, id, rowId);
      const note = notes.findNoteById(dataDir, id);
      if (note) search.upsertInIndex(dataDir, { ...note, kb: note.kb });
      return r;
    },

    createBoard(kb, body) {
      const result = boards.createBoard(dataDir, kb, body || {});
      const note = notes.findNoteById(dataDir, result.meta.id);
      if (note) search.upsertInIndex(dataDir, { ...note, kb });
      return result;
    },
    getBoard(id) {
      return boards.getBoard(dataDir, id);
    },
    replaceBoard(id, body) {
      const result = boards.replaceBoard(dataDir, id, body || {});
      const note = notes.findNoteById(dataDir, id);
      if (note) search.upsertInIndex(dataDir, { ...note, kb: note.kb });
      return result;
    },

    addAttachment(noteId, body) {
      const buf = decodeUploadBuffer(body);
      const result = attachments.addAttachmentToNote(dataDir, noteId, {
        buffer: buf,
        filename: body && body.filename,
      });
      search.upsertInIndex(dataDir, { ...result.note, kb: result.note.kb });
      return result;
    },
    getAttachmentFile(attachmentId) {
      return attachments.getAttachment(dataDir, attachmentId);
    },
    deleteAttachment(attachmentId) {
      const r = attachments.deleteAttachment(dataDir, attachmentId);
      const note = notes.getNote(dataDir, r.noteId);
      search.upsertInIndex(dataDir, note);
      return r;
    },
    async importFile(body) {
      const kb = body && body.kb;
      if (!kb) {
        const err = new Error('kb 必填');
        err.status = 400;
        throw err;
      }
      let result;
      if (body.path) {
        result = await fileImport.importFile(dataDir, kb, body.path, {
          mode: body.mode,
          parent: body.parent,
          title: body.title,
          insertImage: body.insertImage,
        });
      } else if (body.data != null || body.base64 != null) {
        const buf = decodeUploadBuffer(body);
        result = await fileImport.importBuffer(dataDir, kb, buf, body.filename, {
          mode: body.mode,
          parent: body.parent,
          title: body.title,
          insertImage: body.insertImage,
        });
      } else {
        const err = new Error('path 或 base64 data 必填');
        err.status = 400;
        throw err;
      }
      const note = result.note || result.meta;
      if (note && note.id) {
        const full = notes.getNote(dataDir, note.id);
        search.upsertInIndex(dataDir, full);
      }
      return result;
    },

    exportNote(id, format, options) {
      return exportMod.exportNote(dataDir, id, format, options);
    },
    exportTable(id, format) {
      return exportMod.exportTable(dataDir, id, format);
    },

    listTemplates: () => templates.listTemplates(dataDir),
    saveAsTemplate(body) {
      return templates.saveAsTemplate(dataDir, body || {});
    },
    instantiateTemplate(kb, templateId, body) {
      return templates.instantiateTemplate(dataDir, kb, templateId, body || {});
    },

    close() {
      stopWatcher();
      search.shutdownIndex();
    },
  };
}

module.exports = {
  createStore,
  config,
};
