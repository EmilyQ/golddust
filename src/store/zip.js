'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crcOf(buf) {
  return zlib.crc32(buf) >>> 0;
}

function listFiles(root) {
  const out = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === '.index.db-wal' || ent.name === '.index.db-shm') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile()) out.push(full);
    }
  };
  if (fs.existsSync(root)) walk(root);
  return out;
}

function zipDirectory(root) {
  const files = listFiles(root);
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const full of files) {
    const rel = path.relative(root, full).split(path.sep).join('/');
    const data = fs.readFileSync(full);
    const compressed = zlib.deflateRawSync(data);
    const name = Buffer.from(rel, 'utf8');
    const crc = crcOf(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(name.length, 26);
    chunks.push(local, name, compressed);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(8, 10);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(compressed.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(name.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, name);
    offset += local.length + name.length + compressed.length;
  }
  const centralBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...chunks, centralBuf, end]);
}

function findEocd(buf) {
  const min = Math.max(0, buf.length - (22 + 65535));
  for (let i = buf.length - 22; i >= min; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  const err = new Error('不是有效的 zip 文件');
  err.status = 400;
  throw err;
}

function safeDest(root, name) {
  const cleaned = String(name || '').replace(/\\/g, '/').replace(/^\/+/, '');
  if (!cleaned || cleaned.endsWith('/')) return null;
  if (cleaned.split('/').some((part) => part === '..' || part === '')) {
    const err = new Error('zip 路径不合法');
    err.status = 400;
    throw err;
  }
  const dest = path.resolve(root, cleaned);
  const base = path.resolve(root) + path.sep;
  if (!dest.startsWith(base)) {
    const err = new Error('zip 路径不合法');
    err.status = 400;
    throw err;
  }
  return dest;
}

function unzip(buffer, destDir) {
  const buf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer || '');
  if (buf.length < 22) {
    const err = new Error('不是有效的 zip 文件');
    err.status = 400;
    throw err;
  }
  const eocd = findEocd(buf);
  const count = buf.readUInt16LE(eocd + 10);
  let ptr = buf.readUInt32LE(eocd + 16);
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(ptr) !== 0x02014b50) {
      const err = new Error('zip 目录损坏');
      err.status = 400;
      throw err;
    }
    const method = buf.readUInt16LE(ptr + 10);
    const compSize = buf.readUInt32LE(ptr + 20);
    const nameLen = buf.readUInt16LE(ptr + 28);
    const extraLen = buf.readUInt16LE(ptr + 30);
    const commentLen = buf.readUInt16LE(ptr + 32);
    const localOff = buf.readUInt32LE(ptr + 42);
    const name = buf.slice(ptr + 46, ptr + 46 + nameLen).toString('utf8');
    const localNameLen = buf.readUInt16LE(localOff + 26);
    const localExtraLen = buf.readUInt16LE(localOff + 28);
    const dataOff = localOff + 30 + localNameLen + localExtraLen;
    const compressed = buf.slice(dataOff, dataOff + compSize);
    let data;
    if (method === 0) data = compressed;
    else if (method === 8) data = zlib.inflateRawSync(compressed);
    else {
      const err = new Error('不支持的 zip 压缩方式');
      err.status = 400;
      throw err;
    }
    entries.push({ name, data });
    ptr += 46 + nameLen + extraLen + commentLen;
  }
  const tops = new Set(entries.map((e) => e.name.split('/')[0]).filter(Boolean));
  let files = entries;
  if (tops.size === 1) {
    const top = [...tops][0];
    const stripped = entries
      .map((e) => ({ ...e, name: e.name.startsWith(top + '/') ? e.name.slice(top.length + 1) : e.name }))
      .filter((e) => e.name);
    const looksLikeData = stripped.some(
      (e) => e.name === 'config.json' || e.name.startsWith('kb-') || e.name.startsWith('_inbox/')
    );
    if (looksLikeData) files = stripped;
  }
  fs.mkdirSync(destDir, { recursive: true });
  let countWritten = 0;
  for (const file of files) {
    const dest = safeDest(destDir, file.name);
    if (!dest) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, file.data);
    countWritten += 1;
  }
  return { files: countWritten };
}

module.exports = { zipDirectory, unzip };
