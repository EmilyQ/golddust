'use strict';

const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const notes = require('./notes');
const { expandHome } = require('./util');

function timeValue(value) {
  if (value == null || value === '') return undefined;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    // gray-matter 会把无时区的时间读成 Date。按 UTC 取时钟，才能留住原文里的时间。
    const pad = (n) => String(n).padStart(2, '0');
    return (
      `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())}` +
      `T${pad(value.getUTCHours())}:${pad(value.getUTCMinutes())}:${pad(value.getUTCSeconds())}`
    );
  }
  return String(value);
}

function readMaybeMatter(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const hasFrontmatter = raw.startsWith('---\n') || raw.startsWith('---\r\n');
  if (!hasFrontmatter) {
    return {
      title: path.basename(filePath, '.md'),
      content: raw.replace(/^\uFEFF/, ''),
      tags: [],
    };
  }
  const parsed = matter(raw);
  const data = parsed.data || {};
  const filename = path.basename(filePath, '.md');
  return {
    id: data.id ? String(data.id) : undefined,
    title: data.title != null && String(data.title).trim() ? String(data.title).trim() : filename,
    content: parsed.content || '',
    tags: data.tags,
    created: timeValue(data.created),
    updated: timeValue(data.updated),
  };
}

function importMarkdownFolder(dataDir, folderPath) {
  const abs = expandHome(folderPath);
  if (!abs || !fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    const err = new Error('文件夹不存在');
    err.status = 400;
    throw err;
  }
  const dataRoot = path.resolve(dataDir);
  if (abs === dataRoot || abs.startsWith(dataRoot + path.sep)) {
    const err = new Error('不能导入数据目录自身');
    err.status = 400;
    throw err;
  }
  let name = path.basename(abs).replace(/[/\\:*?"<>|]/g, '_').trim();
  if (!name) name = '导入';
  const existing = notes.listKbs(dataDir).some((kb) => kb.name === name);
  if (existing) {
    const err = new Error(`知识库已存在: ${name}`);
    err.status = 409;
    throw err;
  }
  notes.createKb(dataDir, name);

  let noteCount = 0;
  const walk = (dir, parentId) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    const files = entries
      .filter((ent) => ent.isFile() && !ent.name.startsWith('.') && ent.name.toLowerCase().endsWith('.md'))
      .sort((a, b) => a.name.localeCompare(b.name, 'zh'));
    const dirs = entries
      .filter((ent) => ent.isDirectory() && !ent.name.startsWith('.'))
      .sort((a, b) => a.name.localeCompare(b.name, 'zh'));
    for (const file of files) {
      const meta = readMaybeMatter(path.join(dir, file.name));
      notes.createNote(dataDir, name, {
        id: meta.id,
        title: meta.title,
        parent: parentId,
        tags: meta.tags,
        content: meta.content,
        created: meta.created,
        updated: meta.updated,
      });
      noteCount += 1;
    }
    for (const sub of dirs) {
      const folderNote = notes.createNote(dataDir, name, {
        title: sub.name,
        parent: parentId,
        content: '',
      });
      noteCount += 1;
      walk(path.join(dir, sub.name), folderNote.id);
    }
  };
  try {
    walk(abs, null);
  } catch (err) {
    try {
      notes.deleteKb(dataDir, name);
    } catch {
      /* 导入失败时尽量不留下半截知识库 */
    }
    throw err;
  }
  return { name, noteCount };
}

module.exports = { importMarkdownFolder };
