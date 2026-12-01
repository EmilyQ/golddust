'use strict';

const NODE_TYPES = ['start', 'end', 'process', 'decision', 'text'];

const GREEN = '#00b96b';

function nodeSize(type) {
  switch (type) {
    case 'start':
    case 'end':
      return { width: 100, height: 44 };
    case 'decision':
      return { width: 100, height: 72 };
    case 'text':
      return { width: 96, height: 36 };
    default:
      return { width: 120, height: 48 };
  }
}

function cloneDiagram(model) {
  return JSON.parse(JSON.stringify(model));
}

function newDiagramId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

const EMPTY_DIAGRAM = {
  nodes: [
    { id: 'n1', type: 'start', x: 80, y: 40, text: '开始' },
    { id: 'n2', type: 'process', x: 70, y: 140, text: '流程' },
    { id: 'n3', type: 'end', x: 80, y: 260, text: '结束' },
  ],
  edges: [
    { id: 'e1', from: 'n1', to: 'n2' },
    { id: 'e2', from: 'n2', to: 'n3' },
  ],
};

function emptyDiagram() {
  return cloneDiagram(EMPTY_DIAGRAM);
}

function validateNode(n, i) {
  if (!n || typeof n !== 'object') return `nodes[${i}] 无效`;
  if (!n.id || typeof n.id !== 'string') return `nodes[${i}].id 无效`;
  if (!NODE_TYPES.includes(n.type)) return `nodes[${i}].type 无效`;
  if (typeof n.x !== 'number' || typeof n.y !== 'number') return `nodes[${i}].x/y 无效`;
  if (typeof n.text !== 'string') return `nodes[${i}].text 无效`;
  return null;
}

function validateEdge(e, i) {
  if (!e || typeof e !== 'object') return `edges[${i}] 无效`;
  if (!e.id || typeof e.id !== 'string') return `edges[${i}].id 无效`;
  if (!e.from || typeof e.from !== 'string') return `edges[${i}].from 无效`;
  if (!e.to || typeof e.to !== 'string') return `edges[${i}].to 无效`;
  return null;
}

function parseDiagramJson(raw) {
  const str = String(raw || '').trim();
  if (!str) {
    return { ok: false, error: '流程图 JSON 为空' };
  }
  let data;
  try {
    data = JSON.parse(str);
  } catch (err) {
    return { ok: false, error: err.message || 'JSON 解析失败' };
  }
  if (!data || typeof data !== 'object' || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
    return { ok: false, error: '缺少 nodes / edges 数组' };
  }
  for (let i = 0; i < data.nodes.length; i++) {
    const err = validateNode(data.nodes[i], i);
    if (err) return { ok: false, error: err };
  }
  for (let i = 0; i < data.edges.length; i++) {
    const err = validateEdge(data.edges[i], i);
    if (err) return { ok: false, error: err };
  }
  const ids = new Set(data.nodes.map((n) => n.id));
  for (const e of data.edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) {
      return { ok: false, error: `边 ${e.id} 引用不存在的节点` };
    }
  }
  return {
    ok: true,
    model: {
      nodes: data.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        x: n.x,
        y: n.y,
        text: n.text,
      })),
      edges: data.edges.map((e) => ({ id: e.id, from: e.from, to: e.to })),
    },
  };
}

function serializeDiagram(model) {
  const compact = {
    nodes: (model.nodes || []).map((n) => ({
      id: n.id,
      type: n.type,
      x: Math.round(n.x * 10) / 10,
      y: Math.round(n.y * 10) / 10,
      text: n.text,
    })),
    edges: (model.edges || []).map((e) => ({ id: e.id, from: e.from, to: e.to })),
  };
  return JSON.stringify(compact, null, 2);
}

function findDiagramBlocksFromSource(src) {
  const lines = String(src || '').split('\n');
  const out = [];
  let i = 0;
  while (i < lines.length) {
    if (/^```\s*diagram\s*$/i.test(String(lines[i]).trim())) {
      const start = i;
      i++;
      const body = [];
      while (i < lines.length && !/^```\s*$/.test(String(lines[i]).trim())) {
        body.push(lines[i]);
        i++;
      }
      const end = i < lines.length ? i : lines.length - 1;
      if (i < lines.length) i++;
      out.push({ startLine: start, endLine: end, source: body.join('\n') });
      continue;
    }
    i++;
  }
  return out;
}

function replaceDiagramBlockBody(src, blockIndex, newBody) {
  const blocks = findDiagramBlocksFromSource(src);
  const block = blocks[blockIndex];
  if (!block) return src;
  const lines = src.split('\n');
  const inner = String(newBody || '').trim().split('\n');
  const next = [...lines.slice(0, block.startLine + 1), ...inner, ...lines.slice(block.endLine)];
  return next.join('\n');
}

function diagramSearchText(modelOrRaw) {
  let model = modelOrRaw;
  if (typeof modelOrRaw === 'string') {
    const p = parseDiagramJson(modelOrRaw);
    if (!p.ok) return '';
    model = p.model;
  }
  return (model.nodes || [])
    .map((n) => n.text || '')
    .filter(Boolean)
    .join(' ');
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function centerOf(node) {
  const sz = nodeSize(node.type);
  return { cx: node.x + sz.width / 2, cy: node.y + sz.height / 2 };
}

function boundaryPoint(fromC, toC, node) {
  const sz = nodeSize(node.type);
  const cx = node.x + sz.width / 2;
  const cy = node.y + sz.height / 2;
  const dx = toC.x - fromC.x;
  const dy = toC.y - fromC.y;
  if (dx === 0 && dy === 0) return { x: cx, y: cy };
  const hw = sz.width / 2;
  const hh = sz.height / 2;
  const absDx = Math.abs(dx);
  const absDy = Math.abs(dy);
  let scale;
  if (absDx * hh > absDy * hw) {
    scale = hw / absDx;
  } else {
    scale = hh / absDy;
  }
  return { x: cx + dx * scale, y: cy + dy * scale };
}

function wrapText(text, maxChars) {
  const t = String(text || '');
  if (t.length <= maxChars) return [t];
  const lines = [];
  let i = 0;
  while (i < t.length) {
    lines.push(t.slice(i, i + maxChars));
    i += maxChars;
  }
  return lines;
}

function nodeSvg(node) {
  const sz = nodeSize(node.type);
  const x = node.x;
  const y = node.y;
  const lines = wrapText(node.text, node.type === 'text' ? 12 : 8);
  const lineH = 16;
  const textY = y + sz.height / 2 - ((lines.length - 1) * lineH) / 2 + 5;
  const tspans = lines
    .map((ln, idx) => `<tspan x="${x + sz.width / 2}" dy="${idx === 0 ? 0 : lineH}">${escapeXml(ln)}</tspan>`)
    .join('');
  const text = `<text class="diagram-node-label" text-anchor="middle" x="${x + sz.width / 2}" y="${textY}">${tspans}</text>`;
  let shape;
  const sw = 1.5;
  const fill = node.type === 'text' ? 'transparent' : '#ffffff';
  const stroke = node.type === 'text' ? '#d0d3d9' : GREEN;
  switch (node.type) {
    case 'start':
    case 'end':
      shape = `<rect x="${x}" y="${y}" width="${sz.width}" height="${sz.height}" rx="22" ry="22" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
      break;
    case 'decision': {
      const cx = x + sz.width / 2;
      const cy = y + sz.height / 2;
      const pts = `${cx},${y} ${x + sz.width},${cy} ${cx},${y + sz.height} ${x},${cy}`;
      shape = `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
      break;
    }
    case 'text':
      shape = `<rect x="${x}" y="${y}" width="${sz.width}" height="${sz.height}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1" stroke-dasharray="4 2"/>`;
      break;
    default:
      shape = `<rect x="${x}" y="${y}" width="${sz.width}" height="${sz.height}" rx="6" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  }
  return `<g class="diagram-node diagram-node-${node.type}" data-node-id="${escapeXml(node.id)}">${shape}${text}</g>`;
}

function edgePath(fromNode, toNode) {
  const fc = centerOf(fromNode);
  const tc = centerOf(toNode);
  const p1 = boundaryPoint(fc, tc, fromNode);
  const p2 = boundaryPoint(tc, fc, toNode);
  const mx = (p1.x + p2.x) / 2;
  const d = `M ${p1.x} ${p1.y} L ${mx} ${p1.y} L ${mx} ${p2.y} L ${p2.x} ${p2.y}`;
  return d;
}

function diagramBounds(model) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const n of model.nodes) {
    const sz = nodeSize(n.type);
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + sz.width);
    maxY = Math.max(maxY, n.y + sz.height);
  }
  if (!model.nodes.length) {
    return { minX: 0, minY: 0, maxX: 320, maxY: 200 };
  }
  const pad = 24;
  return {
    minX: minX - pad,
    minY: minY - pad,
    maxX: maxX + pad,
    maxY: maxY + pad,
  };
}

function renderDiagramToSvg(model) {
  const b = diagramBounds(model);
  const w = Math.max(120, b.maxX - b.minX);
  const h = Math.max(80, b.maxY - b.minY);
  const nodeById = new Map(model.nodes.map((n) => [n.id, n]));
  const edges = model.edges
    .map((e) => {
      const from = nodeById.get(e.from);
      const to = nodeById.get(e.to);
      if (!from || !to) return '';
      const d = edgePath(from, to);
      return `<path class="diagram-edge" data-edge-id="${escapeXml(e.id)}" d="${d}" fill="none" stroke="#8a8f98" stroke-width="1.5" marker-end="url(#diagram-arrow)"/>`;
    })
    .join('\n');
  const nodes = model.nodes.map((n) => nodeSvg(n)).join('\n');
  return (
    `<svg class="diagram-svg" xmlns="http://www.w3.org/2000/svg" viewBox="${b.minX} ${b.minY} ${w} ${h}" width="100%" role="img" aria-label="流程图">` +
    `<defs><marker id="diagram-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">` +
    `<path d="M 0 0 L 10 5 L 0 10 z" fill="#8a8f98"/></marker></defs>` +
  edges +
  nodes +
  `</svg>`
  );
}

function getDagreLayout() {
  if (typeof module !== 'undefined' && module.exports) {
    return require('@antv/layout').DagreLayout;
  }
  if (typeof globalThis !== 'undefined') {
    const L = globalThis.AntVLayout || globalThis.layout;
    if (L && L.DagreLayout) return L.DagreLayout;
  }
  throw new Error('DagreLayout 不可用');
}

function applyDagreLayout(model) {
  const next = cloneDiagram(model);
  const DagreLayout = getDagreLayout();
  const dagre = new DagreLayout({
    type: 'dagre',
    rankdir: 'TB',
    align: 'UL',
    nodesep: 40,
    ranksep: 56,
    controlPoints: true,
  });
  const layoutNodes = next.nodes.map((n) => {
    const sz = nodeSize(n.type);
    return { id: n.id, width: sz.width, height: sz.height };
  });
  const layoutEdges = next.edges.map((e) => ({ source: e.from, target: e.to, id: e.id }));
  const result = dagre.layout({ nodes: layoutNodes, edges: layoutEdges });
  const pos = new Map(result.nodes.map((n) => [n.id, n]));
  for (const n of next.nodes) {
    const p = pos.get(n.id);
    if (p) {
      n.x = (p.x || 0) - (p.width || nodeSize(n.type).width) / 2;
      n.y = (p.y || 0) - (p.height || nodeSize(n.type).height) / 2;
    }
  }
  return next;
}

class DiagramHistory {
  constructor(limit = 64) {
    this.limit = limit;
    this.stack = [];
    this.pointer = -1;
  }

  reset(model) {
    this.stack = [cloneDiagram(model)];
    this.pointer = 0;
  }

  push(model) {
    const snap = cloneDiagram(model);
    this.stack = this.stack.slice(0, this.pointer + 1);
    this.stack.push(snap);
    if (this.stack.length > this.limit) {
      this.stack.shift();
    } else {
      this.pointer += 1;
    }
  }

  canUndo() {
    return this.pointer > 0;
  }

  canRedo() {
    return this.pointer >= 0 && this.pointer < this.stack.length - 1;
  }

  undo() {
    if (!this.canUndo()) return null;
    this.pointer -= 1;
    return cloneDiagram(this.stack[this.pointer]);
  }

  redo() {
    if (!this.canRedo()) return null;
    this.pointer += 1;
    return cloneDiagram(this.stack[this.pointer]);
  }

  current() {
    if (this.pointer < 0) return null;
    return cloneDiagram(this.stack[this.pointer]);
  }
}

function modelFromGraphCells(nodes, edges) {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type,
      x: n.x,
      y: n.y,
      text: n.text,
    })),
    edges: edges.map((e) => ({ id: e.id, from: e.from, to: e.to })),
  };
}

const DiagramCoreApi = {
  NODE_TYPES,
  GREEN,
  nodeSize,
  cloneDiagram,
  newDiagramId,
  EMPTY_DIAGRAM,
  emptyDiagram,
  parseDiagramJson,
  serializeDiagram,
  findDiagramBlocksFromSource,
  replaceDiagramBlockBody,
  diagramSearchText,
  renderDiagramToSvg,
  applyDagreLayout,
  DiagramHistory,
  modelFromGraphCells,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = DiagramCoreApi;
}
if (typeof window !== 'undefined') {
  window.DiagramCore = DiagramCoreApi;
}