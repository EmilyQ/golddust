'use strict';

function parseTextSuffixNum(s) {
  const m = String(s == null ? '' : s).match(/^(.*?)(\d+)$/);
  if (!m) return null;
  return { prefix: m[1], num: parseInt(m[2], 10), width: m[2].length };
}

function parseIsoDate(val) {
  if (val == null || val === '') return null;
  const d = new Date(String(val));
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + day;
}

function seedNextInSeries(value, fieldType) {
  const ft = fieldType || 'text';
  const last = value;
  if (ft === 'text') return last;
  if (ft === 'number') {
    const b = Number(last);
    if (Number.isFinite(b)) return b + 1;
  }
  if (ft === 'date') {
    const db = parseIsoDate(last);
    if (db) return formatIsoDate(new Date(db.getTime() + 86400000));
  }
  const pb = parseTextSuffixNum(last);
  if (pb) {
    return pb.prefix + String(pb.num + 1).padStart(pb.width, '0');
  }
  return last;
}

function nextInSeries(series, fieldType) {
  const n = series.length;
  if (n === 0) return '';
  if (n === 1) return series[0];

  const last = series[n - 1];
  const prev = series[n - 2];
  const ft = fieldType || 'text';

  if (ft === 'number') {
    const a = Number(prev);
    const b = Number(last);
    if (Number.isFinite(a) && Number.isFinite(b)) return b + (b - a);
  }

  if (ft === 'date') {
    const da = parseIsoDate(prev);
    const db = parseIsoDate(last);
    if (da && db) {
      const step = db.getTime() - da.getTime();
      return formatIsoDate(new Date(db.getTime() + step));
    }
  }

  const pa = parseTextSuffixNum(prev);
  const pb = parseTextSuffixNum(last);
  if (pa && pb && pa.prefix === pb.prefix) {
    const step = pb.num - pa.num;
    const next = pb.num + step;
    return pa.prefix + String(next).padStart(pb.width, '0');
  }

  const a = Number(prev);
  const b = Number(last);
  if (
    ft === 'text' &&
    String(prev).trim() !== '' &&
    String(last).trim() !== '' &&
    Number.isFinite(a) &&
    Number.isFinite(b)
  ) {
    return String(b + (b - a));
  }

  return last;
}

function extendSeries(series, fieldType, count) {
  const working = series.slice();
  const out = [];
  for (let i = 0; i < count; i++) {
    const next =
      working.length === 1 ? seedNextInSeries(working[0], fieldType) : nextInSeries(working, fieldType);
    out.push(next);
    working.push(next);
  }
  return out;
}

function prevInSeries(series, fieldType) {
  const n = series.length;
  if (n === 0) return '';
  if (n === 1) return series[0];
  return nextInSeries([series[1], series[0]], fieldType);
}

const fillSeries = {
  parseTextSuffixNum,
  nextInSeries,
  seedNextInSeries,
  prevInSeries,
  extendSeries,
  formatIsoDate,
  parseIsoDate,
};

if (typeof window !== 'undefined') {
  window.fillSeries = fillSeries;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = fillSeries;
}