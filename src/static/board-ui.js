'use strict';

(function (global) {
  const COLORS = ['#1f2329', '#3370ff', '#25b864', '#ff8800', '#f54a45'];
  const STROKES = [1, 2, 4];
  const TOOLS = [
    { id: 'select', label: '选择' },
    { id: 'pen', label: '画笔' },
    { id: 'rect', label: '矩形' },
    { id: 'ellipse', label: '圆形' },
    { id: 'line', label: '线条' },
    { id: 'arrow', label: '箭头' },
    { id: 'text', label: '文本' },
  ];

  function uid() {
    return typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : 'b-' + Math.random().toString(36).slice(2, 10);
  }

  function cloneShapes(shapes) {
    return JSON.parse(JSON.stringify(shapes || []));
  }

  function samplePenPoint(points, x, y, minDist) {
    const list = points ? points.slice() : [];
    const md = minDist > 0 ? minDist : 2;
    if (!list.length) {
      list.push({ x, y });
      return list;
    }
    const last = list[list.length - 1];
    const dx = x - last.x;
    const dy = y - last.y;
    if (dx * dx + dy * dy >= md * md) list.push({ x, y });
    return list;
  }

  class HistoryStack {
    constructor() {
      this.undo = [];
      this.redo = [];
    }
    seed(shapes) {
      this.undo = [cloneShapes(shapes)];
      this.redo = [];
    }
    push(shapes) {
      this.undo.push(cloneShapes(shapes));
      if (this.undo.length > 80) this.undo.shift();
      this.redo = [];
    }
    canUndo() {
      return this.undo.length > 1;
    }
    canRedo() {
      return this.redo.length > 0;
    }
    applyUndo(current) {
      if (!this.canUndo()) return current;
      this.redo.push(cloneShapes(current));
      this.undo.pop();
      return cloneShapes(this.undo[this.undo.length - 1]);
    }
    applyRedo(current) {
      if (!this.canRedo()) return current;
      const next = this.redo.pop();
      this.undo.push(cloneShapes(next));
      return cloneShapes(next);
    }
  }

  function hitTest(shape, wx, wy) {
    if (!shape) return false;
    const pad = 6;
    if (shape.type === 'pen') {
      const pts = shape.points || [];
      for (const p of pts) {
        const dx = p.x - wx;
        const dy = p.y - wy;
        if (dx * dx + dy * dy <= (shape.stroke + pad) ** 2) return true;
      }
      return false;
    }
  if (shape.type === 'text') {
      return wx >= shape.x && wx <= shape.x + shape.w && wy >= shape.y && wy <= shape.y + shape.h;
    }
    const x1 = Math.min(shape.x, shape.x + shape.w);
    const x2 = Math.max(shape.x, shape.x + shape.w);
    const y1 = Math.min(shape.y, shape.y + shape.h);
    const y2 = Math.max(shape.y, shape.y + shape.h);
    return wx >= x1 - pad && wx <= x2 + pad && wy >= y1 - pad && wy <= y2 + pad;
  }

  function drawShape(ctx, shape) {
    ctx.save();
    ctx.strokeStyle = shape.color || '#1f2329';
    ctx.fillStyle = shape.color || '#1f2329';
    ctx.lineWidth = shape.stroke || 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (shape.type === 'pen') {
      const pts = shape.points || [];
      if (pts.length < 2) {
        if (pts.length === 1) {
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, shape.stroke / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (shape.type === 'rect') {
      const x = Math.min(shape.x, shape.x + shape.w);
      const y = Math.min(shape.y, shape.y + shape.h);
      const w = Math.abs(shape.w);
      const h = Math.abs(shape.h);
      ctx.strokeRect(x, y, w, h);
      ctx.restore();
      return;
    }
    if (shape.type === 'ellipse') {
      const x = shape.x + shape.w / 2;
      const y = shape.y + shape.h / 2;
      const rx = Math.abs(shape.w) / 2;
      const ry = Math.abs(shape.h) / 2;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (shape.type === 'line' || shape.type === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(shape.x, shape.y);
      ctx.lineTo(shape.x + shape.w, shape.y + shape.h);
      ctx.stroke();
      if (shape.type === 'arrow') {
        const x2 = shape.x + shape.w;
        const y2 = shape.y + shape.h;
        const ang = Math.atan2(shape.h, shape.w);
        const len = 10 + shape.stroke;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - len * Math.cos(ang - 0.4), y2 - len * Math.sin(ang - 0.4));
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - len * Math.cos(ang + 0.4), y2 - len * Math.sin(ang + 0.4));
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (shape.type === 'text') {
      const fs = shape.fontSize || 16;
      ctx.font = fs + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText(shape.text || '', shape.x, shape.y);
      ctx.restore();
      return;
    }
    ctx.restore();
  }

  function drawSelection(ctx, shape) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#3370ff';
    ctx.lineWidth = 1;
    if (shape.type === 'pen') {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const p of shape.points || []) {
        minX = Math.min(minX, p.x);
        minY = Math.min(minY, p.y);
        maxX = Math.max(maxX, p.x);
        maxY = Math.max(maxY, p.y);
      }
      ctx.strokeRect(minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8);
    } else if (shape.type === 'text') {
      ctx.strokeRect(shape.x - 2, shape.y - 2, shape.w + 4, shape.h + 4);
    } else if (shape.type === 'line' || shape.type === 'arrow') {
      const x1 = Math.min(shape.x, shape.x + shape.w);
      const y1 = Math.min(shape.y, shape.y + shape.h);
      const x2 = Math.max(shape.x, shape.x + shape.w);
      const y2 = Math.max(shape.y, shape.y + shape.h);
      ctx.strokeRect(x1 - 4, y1 - 4, x2 - x1 + 8, y2 - y1 + 8);
    } else {
      const x = Math.min(shape.x, shape.x + shape.w);
      const y = Math.min(shape.y, shape.y + shape.h);
      ctx.strokeRect(x - 2, y - 2, Math.abs(shape.w) + 4, Math.abs(shape.h) + 4);
    }
    ctx.restore();
  }

  class BoardEditor {
    constructor(root, options) {
      this.root = root;
      this.onChange = options && options.onChange;
      this.askConfirm = (options && options.askConfirm) || (async () => true);
      this.width = (options && options.width) || 1600;
      this.height = (options && options.height) || 1200;
      this.shapes = cloneShapes((options && options.shapes) || []);
      this.tool = 'select';
      this.color = COLORS[0];
      this.stroke = STROKES[1];
      this.selectedId = null;
      this.scale = 1;
      this.panX = 40;
      this.panY = 40;
      this.spaceDown = false;
      this.panning = false;
      this.drawing = null;
      this.drag = null;
      this.history = new HistoryStack();
      this.history.seed(this.shapes);
      this._build();
      this._bind();
      this._syncToolbar();
      this._draw();
    }

    getPayload() {
      return { width: this.width, height: this.height, shapes: cloneShapes(this.shapes) };
    }

    destroy() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      this.root.innerHTML = '';
    }

    _build() {
      this.root.innerHTML = '';
      const toolbar = document.createElement('div');
      toolbar.className = 'board-toolbar';
      this.toolbar = toolbar;

      this.toolBtns = {};
      for (const t of TOOLS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'board-tool-btn';
        btn.textContent = t.label;
        btn.dataset.tool = t.id;
        btn.addEventListener('click', () => this._setTool(t.id));
        this.toolBtns[t.id] = btn;
        toolbar.append(btn);
      }

      const sep = () => {
        const s = document.createElement('span');
        s.className = 'board-toolbar-sep';
        toolbar.append(s);
      };
      sep();

      this.colorBtns = [];
      for (const c of COLORS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'board-color-btn';
        btn.style.background = c;
        btn.dataset.color = c;
        btn.addEventListener('click', () => {
          this.color = c;
          this._syncToolbar();
        });
        this.colorBtns.push(btn);
        toolbar.append(btn);
      }
      sep();

      this.strokeBtns = [];
      for (const w of STROKES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'board-stroke-btn';
        btn.textContent = String(w);
        btn.dataset.stroke = String(w);
        btn.addEventListener('click', () => {
          this.stroke = w;
          this._syncToolbar();
        });
        this.strokeBtns.push(btn);
        toolbar.append(btn);
      }
      sep();

      this.btnUndo = document.createElement('button');
      this.btnUndo.type = 'button';
      this.btnUndo.className = 'btn btn-secondary btn-sm';
      this.btnUndo.textContent = '撤销';
      this.btnUndo.addEventListener('click', () => this._undo());
      toolbar.append(this.btnUndo);

      this.btnRedo = document.createElement('button');
      this.btnRedo.type = 'button';
      this.btnRedo.className = 'btn btn-secondary btn-sm';
      this.btnRedo.textContent = '重做';
      this.btnRedo.addEventListener('click', () => this._redo());
      toolbar.append(this.btnRedo);

      this.btnClear = document.createElement('button');
      this.btnClear.type = 'button';
      this.btnClear.className = 'btn btn-secondary btn-sm';
      this.btnClear.textContent = '清空';
      this.btnClear.addEventListener('click', () => this._clear());
      toolbar.append(this.btnClear);

      this.zoomLabel = document.createElement('span');
      this.zoomLabel.className = 'board-zoom';
      toolbar.append(this.zoomLabel);

      this.btnZoomReset = document.createElement('button');
      this.btnZoomReset.type = 'button';
      this.btnZoomReset.className = 'btn btn-secondary btn-sm';
      this.btnZoomReset.textContent = '重置缩放';
      this.btnZoomReset.addEventListener('click', () => this._resetZoom());
      toolbar.append(this.btnZoomReset);

      const stage = document.createElement('div');
      stage.className = 'board-stage';
      this.stage = stage;

      const canvas = document.createElement('canvas');
      canvas.className = 'board-canvas';
      this.canvas = canvas;
      stage.append(canvas);

      this.textInput = document.createElement('textarea');
      this.textInput.className = 'board-text-input';
      this.textInput.hidden = true;
      this.textInput.rows = 2;
      stage.append(this.textInput);

      this.root.append(toolbar, stage);
      this._resizeCanvas();
    }

    _resizeCanvas() {
      const rect = this.stage.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.viewW = w;
      this.viewH = h;
      this.dpr = dpr;
      this._draw();
    }

    _bind() {
      this._onKeyDown = (ev) => {
        if (ev.code === 'Space' && !this.spaceDown && document.activeElement !== this.textInput) {
          this.spaceDown = true;
          this.stage.classList.add('board-pan-ready');
          ev.preventDefault();
        }
        if (ev.key === 'Delete' || ev.key === 'Backspace') {
          if (document.activeElement === this.textInput) return;
          if (this.selectedId && this.tool === 'select') {
            ev.preventDefault();
            this._deleteSelected();
          }
        }
      };
      this._onKeyUp = (ev) => {
        if (ev.code === 'Space') {
          this.spaceDown = false;
          this.panning = false;
          this.stage.classList.remove('board-pan-ready');
        }
      };
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);

      this.canvas.addEventListener('wheel', (ev) => this._onWheel(ev), { passive: false });
      this.canvas.addEventListener('mousedown', (ev) => this._onDown(ev));
      window.addEventListener('mousemove', (ev) => this._onMove(ev));
      window.addEventListener('mouseup', (ev) => this._onUp(ev));
      this.textInput.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') this._cancelTextEdit();
      });
      this.textInput.addEventListener('blur', () => this._commitTextEdit());
      window.addEventListener('resize', () => this._resizeCanvas());
    }

    _screenToWorld(sx, sy) {
      return { x: (sx - this.panX) / this.scale, y: (sy - this.panY) / this.scale };
    }

    _setTool(tool) {
      this.tool = tool;
      this._hideTextInput();
      this._syncToolbar();
    }

    _syncToolbar() {
      for (const [id, btn] of Object.entries(this.toolBtns)) {
        btn.classList.toggle('active', id === this.tool);
      }
      for (const btn of this.colorBtns) {
        btn.classList.toggle('active', btn.dataset.color === this.color);
      }
      for (const btn of this.strokeBtns) {
        btn.classList.toggle('active', Number(btn.dataset.stroke) === this.stroke);
      }
      this.btnUndo.disabled = !this.history.canUndo();
      this.btnRedo.disabled = !this.history.canRedo();
      this.zoomLabel.textContent = Math.round(this.scale * 100) + '%';
    }

    _findShapeAt(wx, wy) {
      for (let i = this.shapes.length - 1; i >= 0; i--) {
        if (hitTest(this.shapes[i], wx, wy)) return this.shapes[i];
      }
      return null;
    }

    _notify() {
      if (this.onChange) this.onChange(this.getPayload());
    }

    _commitShapes(pushHistory) {
      if (pushHistory) this.history.push(this.shapes);
      this._syncToolbar();
      this._draw();
      this._notify();
    }

    _undo() {
      this.shapes = this.history.applyUndo(this.shapes);
      this.selectedId = null;
      this._syncToolbar();
      this._draw();
      this._notify();
    }

    _redo() {
      this.shapes = this.history.applyRedo(this.shapes);
      this.selectedId = null;
      this._syncToolbar();
      this._draw();
      this._notify();
    }

    async _clear() {
      const ok = await this.askConfirm({
        title: '清空画板',
        message: '将删除画布上的全部元素，且可撤销一步。',
        okText: '清空',
        danger: true,
      });
      if (!ok) return;
      this.shapes = [];
      this.selectedId = null;
      this._commitShapes(true);
    }

    _deleteSelected() {
      this.shapes = this.shapes.filter((s) => s.id !== this.selectedId);
      this.selectedId = null;
      this._commitShapes(true);
    }

    _resetZoom() {
      this.scale = 1;
      this.panX = 40;
      this.panY = 40;
      this._syncToolbar();
      this._draw();
    }

    _onWheel(ev) {
      ev.preventDefault();
      const rect = this.canvas.getBoundingClientRect();
      const sx = ev.clientX - rect.left;
      const sy = ev.clientY - rect.top;
      const before = this._screenToWorld(sx, sy);
      const factor = ev.deltaY < 0 ? 1.1 : 0.9;
      const next = Math.min(4, Math.max(0.2, this.scale * factor));
      this.scale = next;
      this.panX = sx - before.x * this.scale;
      this.panY = sy - before.y * this.scale;
      this._syncToolbar();
      this._draw();
    }

    _onDown(ev) {
      if (ev.button !== 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const sx = ev.clientX - rect.left;
      const sy = ev.clientY - rect.top;
      if (this.spaceDown) {
        this.panning = { sx, sy, panX: this.panX, panY: this.panY };
        return;
      }
      const w = this._screenToWorld(sx, sy);
      if (this.tool === 'select') {
        const hit = this._findShapeAt(w.x, w.y);
        this.selectedId = hit ? hit.id : null;
        if (hit) {
          this.drag = {
            id: hit.id,
            ox: w.x,
            oy: w.y,
            start: cloneShapes(this.shapes),
          };
          if (hit.type === 'pen') {
            this.drag.points = (hit.points || []).map((p) => ({ ...p }));
          } else {
            this.drag.shapeX = hit.x;
            this.drag.shapeY = hit.y;
          }
        }
        this._draw();
        return;
      }
      if (this.tool === 'text') {
        this._startTextEdit(w.x, w.y);
        return;
      }
      if (this.tool === 'pen') {
        const shape = {
          id: uid(),
          type: 'pen',
          x: 0,
          y: 0,
          w: 0,
          h: 0,
          points: [{ x: w.x, y: w.y }],
          color: this.color,
          stroke: this.stroke,
        };
        this.drawing = { kind: 'pen', shape };
        this.shapes.push(shape);
        this._draw();
        return;
      }
      this.drawing = {
        kind: 'box',
        type: this.tool,
        x0: w.x,
        y0: w.y,
        id: uid(),
      };
    }

    _onMove(ev) {
      if (this.panning) {
        const rect = this.canvas.getBoundingClientRect();
        const sx = ev.clientX - rect.left;
        const sy = ev.clientY - rect.top;
        this.panX = this.panning.panX + (sx - this.panning.sx);
        this.panY = this.panning.panY + (sy - this.panning.sy);
        this._draw();
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      const sx = ev.clientX - rect.left;
      const sy = ev.clientY - rect.top;
      const w = this._screenToWorld(sx, sy);
      if (this.drag) {
        const dx = w.x - this.drag.ox;
        const dy = w.y - this.drag.oy;
        const idx = this.shapes.findIndex((s) => s.id === this.drag.id);
        if (idx < 0) return;
        const shape = this.shapes[idx];
        if (shape.type === 'pen') {
          shape.points = this.drag.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
        } else {
          shape.x = this.drag.shapeX + dx;
          shape.y = this.drag.shapeY + dy;
        }
        this._draw();
        return;
      }
      if (!this.drawing) return;
      if (this.drawing.kind === 'pen') {
        const shape = this.drawing.shape;
        shape.points = samplePenPoint(shape.points, w.x, w.y, 2 / this.scale);
        this._draw();
        return;
      }
      const d = this.drawing;
      const temp = {
        id: d.id,
        type: d.type,
        x: d.x0,
        y: d.y0,
        w: w.x - d.x0,
        h: w.y - d.y0,
        color: this.color,
        stroke: this.stroke,
      };
      this._previewShape = temp;
      this._draw();
    }

    _onUp() {
      if (this.panning) {
        this.panning = null;
        return;
      }
      if (this.drag) {
        this.drag = null;
        this._commitShapes(true);
        return;
      }
      if (!this.drawing) return;
      if (this.drawing.kind === 'pen') {
        const shape = this.drawing.shape;
        if (!shape.points || shape.points.length < 2) {
          this.shapes = this.shapes.filter((s) => s.id !== shape.id);
        }
        this.drawing = null;
        this._commitShapes(true);
        return;
      }
      const d = this.drawing;
      const preview = this._previewShape;
      this.drawing = null;
      this._previewShape = null;
      if (!preview || (Math.abs(preview.w) < 3 && Math.abs(preview.h) < 3)) {
        this._draw();
        return;
      }
      this.shapes.push(preview);
      this._commitShapes(true);
    }

    _startTextEdit(wx, wy) {
      const fs = 16;
      this._textWorld = { x: wx, y: wy, id: uid(), fontSize: fs };
      const sx = wx * this.scale + this.panX;
      const sy = wy * this.scale + this.panY;
      this.textInput.style.left = sx + 'px';
      this.textInput.style.top = sy + 'px';
      this.textInput.style.fontSize = fs + 'px';
      this.textInput.value = '';
      this.textInput.hidden = false;
      this.textInput.focus();
    }

    _hideTextInput() {
      this.textInput.hidden = true;
      this.textInput.blur();
      this._textWorld = null;
    }

    _cancelTextEdit() {
      this._hideTextInput();
    }

    _commitTextEdit() {
      const tw = this._textWorld;
      if (!tw) return;
      const text = this.textInput.value.trim();
      this._hideTextInput();
      if (!text) return;
      const ctx = this.canvas.getContext('2d');
      ctx.font = tw.fontSize + 'px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const w = Math.max(40, ctx.measureText(text).width + 8);
      const h = tw.fontSize + 10;
      this.shapes.push({
        id: tw.id,
        type: 'text',
        x: tw.x,
        y: tw.y,
        w,
        h,
        text,
        color: this.color,
        stroke: this.stroke,
        fontSize: tw.fontSize,
      });
      this._commitShapes(true);
    }

    _draw() {
      const ctx = this.canvas.getContext('2d');
      const dpr = this.dpr || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, this.viewW, this.viewH);
      ctx.fillStyle = '#f7f8fa';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.save();
      ctx.translate(this.panX, this.panY);
      ctx.scale(this.scale, this.scale);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.strokeStyle = '#e5e6eb';
      ctx.lineWidth = 1 / this.scale;
      ctx.strokeRect(0, 0, this.width, this.height);
      for (const shape of this.shapes) {
        if (this._previewShape && shape.id === this._previewShape.id) continue;
        drawShape(ctx, shape);
      }
      if (this._previewShape) drawShape(ctx, this._previewShape);
      if (this.selectedId) {
        const sel = this.shapes.find((s) => s.id === this.selectedId);
        if (sel) drawSelection(ctx, sel);
      }
      ctx.restore();
    }
  }

  global.BoardEditor = BoardEditor;
  global.BoardUi = { COLORS, STROKES, samplePenPoint, HistoryStack, cloneShapes };
})(typeof window !== 'undefined' ? window : globalThis);