'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  findNoteById,
  readNoteFile,
  writeNoteFile,
  scanAllNotes,
  nowIso,
  kbPath,
} = require('./notes');
const { resolveUnder, normalizeAttachments } = require('./util');

const ATTACH_DIR = '_attachments';

const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp']);
const MIME_BY_EXT = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
};

function attachmentsRoot(dataDir, kbName) {
  const dir = path.join(kbPath(dataDir, kbName), ATTACH_DIR);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function safeBasename(name) {
  const base = path.basename(String(name || 'file'));
  return base.replace(/[/\\:*?"<>|]/g, '_') || 'file';
}

function storageRelPath(id, originalName) {
  return `${ATTACH_DIR}/${id}-${safeBasename(originalName)}`;
}

function resolveAttachmentFile(dataDir, kbName, relPath) {
  const kbRoot = kbPath(dataDir, kbName);
  return resolveUnder(kbRoot, relPath);
}

function findAttachmentOwner(dataDir, attachmentId) {
  for (const note of scanAllNotes(dataDir)) {
    const fileNote = readNoteFile(note.filePath);
    const hit = normalizeAttachments(fileNote.attachments).find((a) => a.id === attachmentId);
    if (hit) return { note: fileNote, kb: note.kb, entry: hit };
  }
  return null;
}

function readNoteWithAttachments(dataDir, id) {
  const existing = findNoteById(dataDir, id);
  if (!existing) return null;
  const fileNote = readNoteFile(existing.filePath);
  return { ...existing, attachments: normalizeAttachments(fileNote.attachments) };
}

function persistAttachments(dataDir, noteMeta, attachments) {
  const fileNote = readNoteFile(noteMeta.filePath);
  const next = {
    ...fileNote,
    attachments: attachments || [],
    updated: nowIso(),
  };
  writeNoteFile(noteMeta.filePath, next);
  return next;
}

function addAttachmentToNote(dataDir, noteId, { buffer, filename }) {
  if (!buffer || !buffer.length) {
    const err = new Error('empty file');
    err.status = 400;
    throw err;
  }
  const meta = findNoteById(dataDir, noteId);
  if (!meta) {
    const err = new Error(`note not found: ${noteId}`);
    err.status = 404;
    throw err;
  }
  const fileNote = readNoteFile(meta.filePath);
  const attachments = normalizeAttachments(fileNote.attachments);
  const id = crypto.randomUUID();
  const name = safeBasename(filename || 'file');
  const rel = storageRelPath(id, name);
  const dest = resolveAttachmentFile(dataDir, meta.kb, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buffer);
  const entry = { id, name, path: rel };
  attachments.push(entry);
  const saved = persistAttachments(dataDir, fileNote, attachments);
  return { entry, note: { ...meta, attachments: saved.attachments, updated: saved.updated } };
}

function getAttachment(dataDir, attachmentId) {
  const owner = findAttachmentOwner(dataDir, attachmentId);
  if (!owner) {
    const err = new Error(`attachment not found: ${attachmentId}`);
    err.status = 404;
    throw err;
  }
  const abs = resolveAttachmentFile(dataDir, owner.kb, owner.entry.path);
  if (!fs.existsSync(abs)) {
    const err = new Error('attachment file missing on disk');
    err.status = 404;
    throw err;
  }
  const ext = path.extname(owner.entry.name).toLowerCase();
  return {
    owner,
    filePath: abs,
    mime: MIME_BY_EXT[ext] || 'application/octet-stream',
    name: owner.entry.name,
  };
}

function deleteAttachment(dataDir, attachmentId) {
  const owner = findAttachmentOwner(dataDir, attachmentId);
  if (!owner) {
    const err = new Error(`attachment not found: ${attachmentId}`);
    err.status = 404;
    throw err;
  }
  const abs = resolveAttachmentFile(dataDir, owner.kb, owner.entry.path);
  if (fs.existsSync(abs)) fs.unlinkSync(abs);
  const fileNote = readNoteFile(owner.note.filePath);
  const next = normalizeAttachments(fileNote.attachments).filter((a) => a.id !== attachmentId);
  const saved = persistAttachments(dataDir, fileNote, next);
  return {
    ok: true,
    noteId: owner.note.id,
    note: { ...owner.note, attachments: saved.attachments, updated: saved.updated },
  };
}

function storeSourceFile(dataDir, kbName, buffer, filename) {
  const id = crypto.randomUUID();
  const name = safeBasename(filename);
  const rel = storageRelPath(id, name);
  const dest = resolveAttachmentFile(dataDir, kbName, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buffer);
  return { id, name, path: rel };
}

function isImageFilename(name) {
  return IMAGE_EXT.has(path.extname(String(name || '')).toLowerCase());
}

module.exports = {
  ATTACH_DIR,
  attachmentsRoot,
  addAttachmentToNote,
  getAttachment,
  deleteAttachment,
  storeSourceFile,
  findAttachmentOwner,
  readNoteWithAttachments,
  resolveAttachmentFile,
  storageRelPath,
  isImageFilename,
  MIME_BY_EXT,
};