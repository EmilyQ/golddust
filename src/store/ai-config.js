'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { readPrefs, writePrefs, prefsFile } = require('./prefs');

const ENC_PREFIX = 'v1:';

function secretFile() {
  return path.join(path.dirname(prefsFile()), 'ai-secret');
}

function loadSecretKey() {
  const file = secretFile();
  try {
    if (fs.existsSync(file)) {
      const buf = fs.readFileSync(file);
      if (buf.length >= 32) return buf.subarray(0, 32);
    }
  } catch {
    /* create new */
  }
  const key = crypto.randomBytes(32);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, key);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* windows */
  }
  return key;
}

function encryptSecret(plain) {
  const key = loadSecretKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ENC_PREFIX + Buffer.concat([iv, tag, enc]).toString('base64');
}

function decryptSecret(stored) {
  if (!stored || typeof stored !== 'string') return '';
  if (!stored.startsWith(ENC_PREFIX)) return '';
  const buf = Buffer.from(stored.slice(ENC_PREFIX.length), 'base64');
  if (buf.length < 28) return '';
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const data = buf.subarray(28);
  try {
    const key = loadSecretKey();
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return '';
  }
}

function keyHint(key) {
  const k = String(key || '');
  if (!k) return '';
  if (k.length <= 4) return '****';
  return k.slice(0, 3) + '…' + k.slice(-4);
}

function readAiRaw() {
  const prefs = readPrefs();
  const ai = prefs.ai && typeof prefs.ai === 'object' ? prefs.ai : {};
  return {
    baseURL: String(ai.baseURL || '').trim(),
    model: String(ai.model || '').trim(),
    apiKeyEnc: ai.apiKeyEnc || '',
  };
}

function getApiKey() {
  return decryptSecret(readAiRaw().apiKeyEnc);
}

function isAiConfigured() {
  const raw = readAiRaw();
  const key = getApiKey();
  return !!(raw.baseURL && raw.model && key);
}

function publicAiSettings() {
  const raw = readAiRaw();
  const key = getApiKey();
  return {
    configured: !!(raw.baseURL && raw.model && key),
    baseURL: raw.baseURL,
    model: raw.model,
    hasKey: !!key,
    keyHint: key ? keyHint(key) : '',
  };
}

/**
 * @param {{ baseURL?: string, model?: string, apiKey?: string, clearKey?: boolean }} patch
 */
function writeAiSettings(patch) {
  const prev = readAiRaw();
  const next = {
    baseURL: 'baseURL' in patch ? String(patch.baseURL || '').trim() : prev.baseURL,
    model: 'model' in patch ? String(patch.model || '').trim() : prev.model,
    apiKeyEnc: prev.apiKeyEnc,
  };
  if (patch && patch.clearKey) {
    next.apiKeyEnc = '';
  } else if (patch && patch.apiKey != null && String(patch.apiKey).trim()) {
    next.apiKeyEnc = encryptSecret(String(patch.apiKey).trim());
  }
  if (!next.baseURL && !next.model && !next.apiKeyEnc) {
    writePrefs({ ai: undefined });
  } else {
    writePrefs({ ai: next });
  }
  return publicAiSettings();
}

function chatCompletionsUrl(baseURL) {
  const base = String(baseURL || '').replace(/\/+$/, '');
  if (/\/chat\/completions$/i.test(base)) return base;
  return base + '/chat/completions';
}

module.exports = {
  publicAiSettings,
  writeAiSettings,
  isAiConfigured,
  getApiKey,
  readAiRaw,
  chatCompletionsUrl,
};