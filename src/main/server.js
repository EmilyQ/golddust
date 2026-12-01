'use strict';

const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const express = require('express');
const { createStore, config } = require('../store');
const { writePrefs, readPrefs } = require('../store/prefs');
const { publicAiSettings, writeAiSettings } = require('../store/ai-config');
const { askLibrary, buildMessages, pickSources } = require('../store/ai-rag');
const { zipDirectory, unzip } = require('../store/zip');
const { importMarkdownFolder } = require('../store/import');
const { expandHome, sanitizeTitle } = require('../store/util');

function syncKbDataDirEnv(resolved) {
  if (process.env.KB_DATA_DIR) {
    process.env.KB_DATA_DIR = resolved;
  }
}

function switchDataDir(box, dir) {
  const resolved = path.resolve(expandHome(dir));
  if (!resolved) {
    const err = new Error('请指定数据目录');
    err.status = 400;
    throw err;
  }
  if (fs.existsSync(resolved) && !fs.statSync(resolved).isDirectory()) {
    const err = new Error('路径不是文件夹');
    err.status = 400;
    throw err;
  }
  const prev = path.resolve(box.store.dataDir);
  try {
    box.store.close();
  } catch {
    /* 导入前可能已经关掉 */
  }
  try {
    box.store = createStore({ dataDir: resolved });
    if (box.port) box.store.updateConfig({ port: box.port });
    writePrefs({ dataDir: resolved, chosen: true });
    syncKbDataDirEnv(resolved);
  } catch (err) {
    try {
      box.store.close();
    } catch {
      /* 新目录没打开成功 */
    }
    box.store = createStore({ dataDir: prev });
    syncKbDataDirEnv(prev);
    throw err;
  }
  return box.store;
}

function clearDataPayload(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    if (
      name === 'config.json' ||
      name === '_inbox' ||
      name === '.index.db' ||
      name.startsWith('.index.db') ||
      name.startsWith('kb-')
    ) {
      fs.rmSync(path.join(dir, name), { recursive: true, force: true });
    }
  }
}

function restoreZip(box, buffer, targetDir) {
  if (!buffer || !buffer.length) {
    const err = new Error('空的备份文件');
    err.status = 400;
    throw err;
  }
  const prev = path.resolve(box.store.dataDir);
  const target = path.resolve(expandHome(targetDir || prev));
  if (fs.existsSync(target) && !fs.statSync(target).isDirectory()) {
    const err = new Error('目标不是文件夹');
    err.status = 400;
    throw err;
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kb-zip-'));
  try {
    unzip(buffer, tmp);
    const names = fs.readdirSync(tmp);
    const ok = names.includes('config.json') || names.some((n) => n.startsWith('kb-'));
    if (!ok) {
      const err = new Error('压缩包里没有知识库数据');
      err.status = 400;
      throw err;
    }
    fs.mkdirSync(target, { recursive: true });
    try {
      box.store.close();
    } catch {
      /* may already be closed */
    }
    try {
      clearDataPayload(target);
      fs.cpSync(tmp, target, { recursive: true });
    } catch (err) {
      box.store = createStore({ dataDir: prev });
      syncKbDataDirEnv(prev);
      throw err;
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return switchDataDir(box, target);
}

function chooseFolder(promptText) {
  const prompt = String(promptText || '选择文件夹').replace(/["\\\n\r]/g, '');
  const script = `POSIX path of (choose folder with prompt "${prompt}")`;
  return new Promise((resolve, reject) => {
    execFile('osascript', ['-e', script], { timeout: 120000 }, (err, stdout, stderr) => {
      if (err) {
        const msg = `${stderr || ''} ${err.message || ''}`;
        if (msg.includes('User canceled') || msg.includes('-128')) {
          const e = new Error('已取消');
          e.status = 400;
          reject(e);
          return;
        }
        reject(err);
        return;
      }
      resolve(String(stdout || '').trim().replace(/\/$/, ''));
    });
  });
}

function needsChoice() {
  if (process.env.KB_DATA_DIR) return false;
  return readPrefs().chosen !== true;
}

/** Node 把 URL 路径按 latin1 解码；直传 UTF-8 中文 query 时需转回 UTF-8 */
function fixRequestUrl(req) {
  if (!req.url) return;
  req.url = Buffer.from(req.url, 'latin1').toString('utf8');
  delete req._parsedUrl;
  delete req._parsedOriginalUrl;
}

function createApp(box) {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  // 静态资源（M2 起使用；M1 可空目录）
  const staticDir = path.join(__dirname, '../static');
  const diagramCorePath = path.join(__dirname, '../diagram/core.js');
  app.get('/diagram-core.js', (_req, res) => {
    res.type('application/javascript');
    res.sendFile(diagramCorePath);
  });
  const wikilinkCorePath = path.join(__dirname, '../wikilink/core.js');
  app.get('/wikilink-core.js', (_req, res) => {
    res.type('application/javascript');
    res.sendFile(wikilinkCorePath);
  });
  const fenceSanitizePath = path.join(__dirname, '../preview/fence-sanitize.js');
  app.get('/fence-sanitize.js', (_req, res) => {
    res.type('application/javascript');
    res.sendFile(fenceSanitizePath);
  });
  const pasteSanitizePath = path.join(__dirname, '../preview/paste-sanitize.js');
  app.get('/paste-sanitize.js', (_req, res) => {
    res.type('application/javascript');
    res.sendFile(pasteSanitizePath);
  });
  const mdSerializePath = path.join(__dirname, '../markdown/serialize.js');
  app.get('/md-serialize.js', (_req, res) => {
    res.type('application/javascript');
    res.sendFile(mdSerializePath);
  });
  app.use(express.static(staticDir));

  function sendError(res, err) {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'internal error';
    if (status >= 500) console.error('[api]', err);
    res.status(status).json({ error: message });
  }

  function sendExportFile(res, { buffer, filename, contentType }) {
    const base = sanitizeTitle(path.basename(filename, path.extname(filename)));
    const ext = path.extname(filename) || '';
    const utfName = encodeURIComponent(base + ext);
    const asciiName = (base + ext).replace(/[^\x20-\x7e]/g, '_') || 'export' + ext;
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${asciiName}"; filename*=UTF-8''${utfName}`
    );
    res.send(buffer);
  }

  app.get('/api/config', (_req, res) => {
    const cfg = box.store.getConfig();
    res.json({
      port: cfg.port,
      lastKb: cfg.lastKb,
      appVersion: cfg.appVersion,
      treeExpanded: cfg.treeExpanded || {},
    });
  });

  app.patch('/api/config', (req, res) => {
    try {
      const body = req.body || {};
      const patch = {};
      if ('lastKb' in body) patch.lastKb = body.lastKb ? String(body.lastKb) : null;
      if ('treeExpanded' in body) {
        if (
          !body.treeExpanded ||
          typeof body.treeExpanded !== 'object' ||
          Array.isArray(body.treeExpanded)
        ) {
          const err = new Error('treeExpanded must be an object');
          err.status = 400;
          throw err;
        }
        patch.treeExpanded = body.treeExpanded;
      }
      res.json(box.store.updateConfig(patch));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/health', (_req, res) => {
    const cfg = box.store.getConfig();
    res.json({
      ok: true,
      dataDir: box.store.dataDir,
      port: cfg.port,
    });
  });

  app.get('/api/kbs', (_req, res) => {
    try {
      res.json(box.store.listKbs());
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/kbs', (req, res) => {
    try {
      const kb = box.store.createKb(req.body && req.body.name);
      const cfg = box.store.getConfig();
      if (!cfg.lastKb) box.store.updateConfig({ lastKb: kb.name });
      res.status(201).json(kb);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.patch('/api/kbs/:kb', (req, res) => {
    try {
      const kb = box.store.renameKb(req.params.kb, req.body && req.body.name);
      const cfg = box.store.getConfig();
      if (cfg.lastKb === req.params.kb) {
        box.store.updateConfig({ lastKb: kb.name });
      }
      res.json(kb);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.delete('/api/kbs/:kb', (req, res) => {
    try {
      box.store.deleteKb(req.params.kb);
      const cfg = box.store.getConfig();
      if (cfg.lastKb === req.params.kb) {
        box.store.updateConfig({ lastKb: null });
      }
      res.json({ ok: true });
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/kbs/:kb/notes', (req, res) => {
    try {
      res.json(box.store.getNotesTree(req.params.kb));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/kbs/:kb/notes', (req, res) => {
    try {
      const body = req.body || {};
      const note = box.store.createNote(req.params.kb, body);
      box.store.updateConfig({ lastKb: req.params.kb });
      res.status(201).json(note);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/templates', (_req, res) => {
    try {
      res.json(box.store.listTemplates());
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/templates', (req, res) => {
    try {
      const tpl = box.store.saveAsTemplate(req.body || {});
      res.status(201).json(tpl);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/kbs/:kb/from-template', (req, res) => {
    try {
      const body = req.body || {};
      const templateId = body.templateId;
      if (!templateId) {
        const err = new Error('templateId required');
        err.status = 400;
        throw err;
      }
      const result = box.store.instantiateTemplate(req.params.kb, templateId, {
        parent: body.parent,
      });
      box.store.updateConfig({ lastKb: req.params.kb });
      res.status(201).json(result);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/notes/:id', (req, res) => {
    try {
      res.json(box.store.getNote(req.params.id));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/notes/:id/history/:ts', (req, res) => {
    try {
      res.json(box.store.getNoteHistorySnapshot(req.params.id, req.params.ts));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/notes/:id/history', (req, res) => {
    try {
      res.json(box.store.listNoteHistory(req.params.id));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/notes/:id/history/:ts/restore', (req, res) => {
    try {
      res.json(box.store.restoreNoteHistory(req.params.id, req.params.ts));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.put('/api/notes/:id', (req, res) => {
    try {
      const note = box.store.updateNote(req.params.id, req.body || {});
      res.json(note);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.delete('/api/notes/:id', (req, res) => {
    try {
      const purge = String(req.query.purge || '').toLowerCase() === 'true';
      res.json(box.store.deleteNote(req.params.id, { purge }));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/trash', (_req, res) => {
    try {
      res.json(box.store.listTrash());
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/trash/:id/restore', (req, res) => {
    try {
      res.json(box.store.restoreTrash(req.params.id));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.delete('/api/trash/:id', (req, res) => {
    try {
      res.json(box.store.purgeTrash(req.params.id));
    } catch (e) {
      sendError(res, e);
    }
  });

  async function handleNoteExport(req, res) {
    try {
      const format = String(req.query.format || '').toLowerCase();
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      const options = {};
      if (body.embedResources != null) options.embedResources = body.embedResources;
      if (body.previewHtml != null) options.previewHtml = body.previewHtml;
      const result = await box.store.exportNote(req.params.id, format, options);
      sendExportFile(res, result);
    } catch (e) {
      sendError(res, e);
    }
  }

  app.get('/api/notes/:id/export', handleNoteExport);
  app.post('/api/notes/:id/export', handleNoteExport);

  app.post('/api/kbs/:kb/tables', (req, res) => {
    try {
      const table = box.store.createTable(req.params.kb, req.body || {});
      box.store.updateConfig({ lastKb: req.params.kb });
      res.status(201).json(table.meta);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/kbs/:kb/boards', (req, res) => {
    try {
      const board = box.store.createBoard(req.params.kb, req.body || {});
      box.store.updateConfig({ lastKb: req.params.kb });
      res.status(201).json(board.meta);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/boards/:id', (req, res) => {
    try {
      res.json(box.store.getBoard(req.params.id));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.put('/api/boards/:id', (req, res) => {
    try {
      res.json(box.store.replaceBoard(req.params.id, req.body || {}));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/tables/:id', (req, res) => {
    try {
      res.json(box.store.getTable(req.params.id));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/tables/:id/export', (req, res) => {
    try {
      const format = String(req.query.format || '').toLowerCase();
      const result = box.store.exportTable(req.params.id, format);
      sendExportFile(res, result);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.put('/api/tables/:id', (req, res) => {
    try {
      res.json(box.store.replaceTable(req.params.id, req.body || {}));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/tables/:id/rows', (req, res) => {
    try {
      const row = box.store.addTableRow(req.params.id, req.body || {});
      res.status(201).json(row);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.put('/api/tables/:id/rows/:rid', (req, res) => {
    try {
      res.json(box.store.updateTableRow(req.params.id, req.params.rid, req.body || {}));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.delete('/api/tables/:id/rows/:rid', (req, res) => {
    try {
      res.json(box.store.deleteTableRow(req.params.id, req.params.rid));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/search', (req, res) => {
    try {
      const q = req.query.q || '';
      const kb = req.query.kb || undefined;
      const tag = req.query.tag || undefined;
      res.json(box.store.search({ q, kb, tag }));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/tags', (req, res) => {
    try {
      const kb = req.query.kb || undefined;
      res.json(box.store.listTags(kb));
    } catch (e) {
      sendError(res, e);
    }
  });

  // 重建索引（设置页会用；M1 可用 curl 验收）
  app.post('/api/index/rebuild', (_req, res) => {
    try {
      const result = box.store.rebuildIndex();
      res.json(result);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/settings', (_req, res) => {
    const cfg = box.store.getConfig();
    res.json({
      dataDir: box.store.dataDir,
      defaultDataDir: config.defaultDataDir(),
      needsChoice: needsChoice(),
      port: box.port || cfg.port,
    });
  });

  app.get('/api/settings/ui', (_req, res) => {
    res.json({ mdPreviewPanel: false });
  });

  app.put('/api/settings/ui', (req, res) => {
    try {
      const body = req.body || {};
      const patch = {};
      for (const [k, v] of Object.entries(body)) {
        if (k === 'mdPreviewPanel') continue;
        patch[k] = v;
      }
      if (Object.keys(patch).length) writePrefs(patch);
      res.json({ mdPreviewPanel: false });
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/settings/data-dir', (req, res) => {
    try {
      const store = switchDataDir(box, req.body && req.body.path);
      res.json({ dataDir: store.dataDir });
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/settings/open', (_req, res) => {
    execFile('open', [box.store.dataDir], (err) => {
      if (err) return sendError(res, err);
      res.json({ ok: true });
    });
  });

  app.get('/api/settings/ai', (_req, res) => {
    try {
      res.json(publicAiSettings());
    } catch (e) {
      sendError(res, e);
    }
  });

  app.put('/api/settings/ai', (req, res) => {
    try {
      const body = req.body || {};
      res.json(
        writeAiSettings({
          baseURL: body.baseURL,
          model: body.model,
          apiKey: body.apiKey,
          clearKey: !!body.clearKey,
        })
      );
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/ai/ask', async (req, res) => {
    try {
      const result = await askLibrary(box.store, req.body || {});
      res.json(result);
    } catch (e) {
      sendError(res, e);
    }
  });

  /** 测试用：仅检索与组 prompt，不调用外部 LLM */
  app.post('/api/ai/preview', (req, res) => {
    try {
      const body = req.body || {};
      const question = String(body.question || '').trim();
      if (!question) {
        const err = new Error('请输入问题');
        err.status = 400;
        throw err;
      }
      const kb = body.kb != null ? String(body.kb) : undefined;
      const sources = pickSources(box.store, question, { kb, topK: 5 });
      const messages = buildMessages({ question, sources, history: body.history });
      res.json({
        sources: sources.map(({ id, kb: kbName, title }) => ({ id, kb: kbName, title })),
        messageCount: messages.length,
        system: messages[0] && messages[0].content,
      });
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/dialog/folder', async (req, res) => {
    try {
      const chosen = await chooseFolder((req.body && req.body.prompt) || '选择文件夹');
      res.json({ path: chosen });
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/backup', (_req, res) => {
    try {
      const zip = zipDirectory(box.store.dataDir);
      const filename = encodeURIComponent('知识库备份.zip');
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="kb-backup.zip"; filename*=UTF-8''${filename}`
      );
      res.send(zip);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post(
    '/api/backup',
    express.raw({ type: () => true, limit: '512mb' }),
    (req, res) => {
      try {
        const store = restoreZip(box, req.body, req.query.target);
        res.json({ dataDir: store.dataDir });
      } catch (e) {
        sendError(res, e);
      }
    }
  );

  app.post('/api/import/markdown', (req, res) => {
    try {
      const result = importMarkdownFolder(box.store.dataDir, req.body && req.body.path);
      box.store.rebuildIndex();
      res.status(201).json(result);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/notes/:id/attachments', async (req, res) => {
    try {
      const body = req.body || {};
      const result = box.store.addAttachment(req.params.id, body);
      res.status(201).json({
        attachment: result.entry,
        attachments: result.note.attachments || [],
      });
    } catch (e) {
      sendError(res, e);
    }
  });

  app.get('/api/attachments/:id', (req, res) => {
    try {
      const hit = box.store.getAttachmentFile(req.params.id);
      res.setHeader('Content-Type', hit.mime);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename*=UTF-8''${encodeURIComponent(hit.name)}`
      );
      res.send(fs.readFileSync(hit.filePath));
    } catch (e) {
      sendError(res, e);
    }
  });

  app.delete('/api/attachments/:id', (req, res) => {
    try {
      const result = box.store.deleteAttachment(req.params.id);
      res.json(result);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/import/file', async (req, res) => {
    try {
      const result = await box.store.importFile(req.body || {});
      res.status(201).json(result);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.post('/api/kbs/:kb/import/file', async (req, res) => {
    try {
      const body = { ...(req.body || {}), kb: req.params.kb };
      const result = await box.store.importFile(body);
      res.status(201).json(result);
    } catch (e) {
      sendError(res, e);
    }
  });

  app.use((err, _req, res, _next) => {
    sendError(res, err);
  });

  return app;
}

function tryListen(server, port, host) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve(port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, host);
  });
}

async function listenWithFallback(server, startPort, host, maxTries = 20) {
  let port = startPort;
  for (let i = 0; i < maxTries; i++) {
    try {
      await tryListen(server, port, host);
      return port;
    } catch (err) {
      if (err.code === 'EADDRINUSE') {
        port += 1;
        continue;
      }
      throw err;
    }
  }
  throw new Error(`no free port near ${startPort}`);
}

async function startServer(options = {}) {
  const box = { store: createStore({ dataDir: options.dataDir }), port: null };
  const app = createApp(box);
  const server = http.createServer((req, res) => {
    fixRequestUrl(req);
    app(req, res);
  });

  const cfg = box.store.getConfig();
  const preferred = options.port || cfg.port || config.DEFAULT_PORT;
  const host = options.host || '127.0.0.1';
  const port = await listenWithFallback(server, preferred, host);
  box.port = port;

  if (port !== cfg.port) {
    box.store.updateConfig({ port });
  }

  const shutdown = () => {
    box.store.close();
    server.close();
  };

  return {
    app,
    server,
    get store() {
      return box.store;
    },
    port,
    host,
    shutdown,
  };
}

// 直接运行：API + 静态界面（M2；Electron 在 M5）
if (require.main === module) {
  startServer()
    .then(({ port, host, store }) => {
      console.log(`KB API listening on http://${host}:${port}`);
      console.log(`dataDir: ${store.dataDir}`);
    })
    .catch((err) => {
      console.error('failed to start:', err);
      process.exit(1);
    });
}

module.exports = { createApp, startServer };
