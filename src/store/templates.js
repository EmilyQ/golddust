'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const notes = require('./notes');
const tables = require('./tables');

const BUILTIN_DAILY_ID = 'builtin:daily-report';
const BUILTIN_TEST_ISSUES_ID = 'builtin:test-issues';

function templatesDir(dataDir) {
  return path.join(dataDir, '_templates');
}

function todayYmd() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dailyReportTitle(date) {
  return `${date} 日报`;
}

function dailyReportContent(date) {
  return `# ${date} 日报\n\n## 今日工作\n- \n\n## 明日计划\n- \n\n## 问题 / 风险\n- \n`;
}

function buildTestIssuesTableDef() {
  const fTitle = 'builtin-test-f-title';
  const fStatus = 'builtin-test-f-status';
  const fSeverity = 'builtin-test-f-severity';
  const fDate = 'builtin-test-f-date';
  const fOwner = 'builtin-test-f-owner';
  const fDesc = 'builtin-test-f-desc';

  const optPending = 'builtin-test-opt-pending';
  const optPass = 'builtin-test-opt-pass';
  const optFail = 'builtin-test-opt-fail';
  const optBlock = 'builtin-test-opt-block';
  const optHigh = 'builtin-test-opt-high';
  const optMid = 'builtin-test-opt-mid';
  const optLow = 'builtin-test-opt-low';

  const fields = [
    { id: fTitle, name: '问题标题', type: 'text' },
    {
      id: fStatus,
      name: '状态',
      type: 'select',
      options: [
        { id: optPending, name: '待测', color: '#3370ff' },
        { id: optPass, name: '通过', color: '#25b864' },
        { id: optFail, name: '失败', color: '#f54a45' },
        { id: optBlock, name: '阻塞', color: '#ff8800' },
      ],
    },
    {
      id: fSeverity,
      name: '严重程度',
      type: 'select',
      options: [
        { id: optHigh, name: '高', color: '#f54a45' },
        { id: optMid, name: '中', color: '#ff8800' },
        { id: optLow, name: '低', color: '#3370ff' },
      ],
    },
    { id: fDate, name: '发现日期', type: 'date' },
    { id: fOwner, name: '负责人', type: 'text' },
    { id: fDesc, name: '描述', type: 'text' },
  ];

  const sampleDate = todayYmd();
  const rows = [
    {
      cells: {
        [fTitle]: '登录页按钮无响应',
        [fStatus]: optPending,
        [fSeverity]: optHigh,
        [fDate]: sampleDate,
        [fOwner]: '示例',
        [fDesc]: 'Chrome 最新版可复现',
      },
    },
    {
      cells: {
        [fTitle]: '导出 PDF 文件名乱码',
        [fStatus]: optFail,
        [fSeverity]: optMid,
        [fDate]: sampleDate,
        [fOwner]: '',
        [fDesc]: '仅 Windows 出现',
      },
    },
    {
      cells: {
        [fTitle]: '列表排序偶发错乱',
        [fStatus]: optBlock,
        [fSeverity]: optLow,
        [fDate]: sampleDate,
        [fOwner]: 'QA',
        [fDesc]: '待后端接口修复',
      },
    },
  ];

  return {
    title: '测试问题清单',
    fields,
    rows,
  };
}

function builtinTemplates() {
  const date = todayYmd();
  return [
    {
      id: BUILTIN_DAILY_ID,
      name: '工作日报',
      kind: 'note',
      builtin: true,
      title: dailyReportTitle(date),
      content: dailyReportContent(date),
    },
    {
      id: BUILTIN_TEST_ISSUES_ID,
      name: '测试问题清单',
      kind: 'table',
      builtin: true,
      ...buildTestIssuesTableDef(),
    },
  ];
}

function ensureTemplatesDir(dataDir) {
  const dir = templatesDir(dataDir);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function safeTemplateFilename(name, id) {
  const base = String(name || 'template')
    .trim()
    .replace(/[/\\:*?"<>|]/g, '_')
    .slice(0, 80);
  return `${base || 'template'}-${id}.json`;
}

function readCustomTemplates(dataDir) {
  const dir = templatesDir(dataDir);
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!f.isFile() || !f.name.endsWith('.json')) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(dir, f.name), 'utf8'));
      if (!raw || !raw.id || !raw.name || !raw.kind) continue;
      out.push({ ...raw, builtin: false });
    } catch {
      /* skip bad file */
    }
  }
  return out.sort((a, b) => String(a.name).localeCompare(String(b.name), 'zh'));
}

function listTemplates(dataDir) {
  return [...builtinTemplates(), ...readCustomTemplates(dataDir)];
}

function findTemplate(dataDir, templateId) {
  const id = String(templateId || '');
  const hit = listTemplates(dataDir).find((t) => t.id === id);
  if (!hit) {
    const err = new Error(`template not found: ${id}`);
    err.status = 404;
    throw err;
  }
  return hit;
}

function saveAsTemplate(dataDir, { name, fromId }) {
  const trimmed = String(name || '').trim();
  if (!trimmed) {
    const err = new Error('template name required');
    err.status = 400;
    throw err;
  }
  const note = notes.findNoteById(dataDir, fromId);
  if (!note) {
    const err = new Error(`note not found: ${fromId}`);
    err.status = 404;
    throw err;
  }
  const type = note.type || 'note';
  if (type === 'board') {
    const err = new Error('画板不支持存为模板');
    err.status = 400;
    throw err;
  }
  const id = crypto.randomUUID();
  const dir = ensureTemplatesDir(dataDir);
  let payload;
  if (type === 'table') {
    const table = tables.getTable(dataDir, fromId);
    payload = {
      id,
      name: trimmed,
      kind: 'table',
      title: table.meta.title,
      fields: table.fields,
      rows: table.rows,
      created: notes.nowIso(),
    };
  } else {
    payload = {
      id,
      name: trimmed,
      kind: 'note',
      title: note.title,
      content: note.content || '',
      tags: note.tags || [],
      created: notes.nowIso(),
    };
  }
  fs.writeFileSync(path.join(dir, safeTemplateFilename(trimmed, id)), JSON.stringify(payload, null, 2), 'utf8');
  return payload;
}

function instantiateTemplate(dataDir, kbName, templateId, { parent } = {}) {
  const tpl = findTemplate(dataDir, templateId);
  if (tpl.kind === 'table') {
    const table = tables.createTable(dataDir, kbName, {
      title: tpl.title || tpl.name,
      parent: parent || null,
      fields: tpl.fields,
      rows: tpl.rows,
    });
    return { kind: 'table', meta: table.meta };
  }
  let title = tpl.title || tpl.name;
  let content = tpl.content != null ? String(tpl.content) : '';
  if (tpl.id === BUILTIN_DAILY_ID) {
    const date = todayYmd();
    title = dailyReportTitle(date);
    content = dailyReportContent(date);
  }
  const note = notes.createNote(dataDir, kbName, {
    title,
    content,
    parent: parent || null,
    tags: tpl.tags,
  });
  return { kind: 'note', meta: note };
}

module.exports = {
  BUILTIN_DAILY_ID,
  BUILTIN_TEST_ISSUES_ID,
  templatesDir,
  listTemplates,
  saveAsTemplate,
  instantiateTemplate,
  todayYmd,
  dailyReportTitle,
  dailyReportContent,
  buildTestIssuesTableDef,
};