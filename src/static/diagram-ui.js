'use strict';

(function () {
  const Core = typeof window !== 'undefined' && window.DiagramCore;
  if (!Core) return;

  const NODE_LABELS = {
    start: '开始',
    end: '结束',
    process: '流程',
    decision: '判断',
    text: '文本',
  };

  function getGraphCtor() {
    if (!window.X6 || !window.X6.Graph) throw new Error('X6 未加载');
    return window.X6.Graph;
  }

  function getShape() {
    return window.X6.Shape;
  }

  function registerShapes() {
    if (registerShapes.done) return;
    registerShapes.done = true;
    const { Graph } = window.X6;

    Graph.registerNode(
      'flow-start',
      {
        inherit: 'rect',
        width: 100,
        height: 44,
        attrs: {
          body: { rx: 22, ry: 22, stroke: Core.GREEN, fill: '#fff', strokeWidth: 1.5 },
          label: { fill: '#1f2329', fontSize: 13, fontFamily: 'inherit' },
        },
        ports: portGroups(),
      },
      true
    );
    Graph.registerNode(
      'flow-end',
      {
        inherit: 'rect',
        width: 100,
        height: 44,
        attrs: {
          body: { rx: 22, ry: 22, stroke: Core.GREEN, fill: '#fff', strokeWidth: 1.5 },
          label: { fill: '#1f2329', fontSize: 13, fontFamily: 'inherit' },
        },
        ports: portGroups(),
      },
      true
    );
    Graph.registerNode(
      'flow-process',
      {
        inherit: 'rect',
        width: 120,
        height: 48,
        attrs: {
          body: { rx: 6, stroke: Core.GREEN, fill: '#fff', strokeWidth: 1.5 },
          label: { fill: '#1f2329', fontSize: 13, fontFamily: 'inherit' },
        },
        ports: portGroups(),
      },
      true
    );
    Graph.registerNode(
      'flow-decision',
      {
        inherit: 'polygon',
        width: 100,
        height: 72,
        attrs: {
          body: { refPoints: '0,0.5 0.5,0 1,0.5 0.5,1', stroke: Core.GREEN, fill: '#fff', strokeWidth: 1.5 },
          label: { fill: '#1f2329', fontSize: 12, fontFamily: 'inherit' },
        },
        ports: portGroups(),
      },
      true
    );
    Graph.registerNode(
      'flow-text',
      {
        inherit: 'rect',
        width: 96,
        height: 36,
        attrs: {
          body: {
            rx: 4,
            stroke: '#d0d3d9',
            fill: 'transparent',
            strokeWidth: 1,
            strokeDasharray: '4 2',
          },
          label: { fill: '#646a73', fontSize: 12, fontFamily: 'inherit' },
        },
        ports: portGroups(),
      },
      true
    );
  }

  function portGroups() {
    const items = ['top', 'right', 'bottom', 'left'].map((g) => ({
      id: g,
      group: g,
    }));
    return {
      groups: {
        top: { position: 'top', attrs: { circle: { r: 4, magnet: true, stroke: Core.GREEN, fill: '#fff', strokeWidth: 1 } } },
        right: { position: 'right', attrs: { circle: { r: 4, magnet: true, stroke: Core.GREEN, fill: '#fff', strokeWidth: 1 } } },
        bottom: { position: 'bottom', attrs: { circle: { r: 4, magnet: true, stroke: Core.GREEN, fill: '#fff', strokeWidth: 1 } } },
        left: { position: 'left', attrs: { circle: { r: 4, magnet: true, stroke: Core.GREEN, fill: '#fff', strokeWidth: 1 } } },
      },
      items,
    };
  }

  function shapeForType(type) {
    switch (type) {
      case 'start':
        return 'flow-start';
      case 'end':
        return 'flow-end';
      case 'decision':
        return 'flow-decision';
      case 'text':
        return 'flow-text';
      default:
        return 'flow-process';
    }
  }

  function graphToModel(graph) {
    const nodes = [];
    const edges = [];
    graph.getNodes().forEach((cell) => {
      const p = cell.getPosition();
      const d = cell.getData() || {};
      nodes.push({
        id: cell.id,
        type: d.type || 'process',
        x: p.x,
        y: p.y,
        text: cell.attr('label/text') || '',
      });
    });
    graph.getEdges().forEach((cell) => {
      const src = cell.getSourceCell();
      const tgt = cell.getTargetCell();
      if (!src || !tgt) return;
      edges.push({ id: cell.id, from: src.id, to: tgt.id });
    });
    return { nodes, edges };
  }

  function loadModel(graph, model) {
    graph.clearCells();
    const nodeCells = new Map();
    for (const n of model.nodes) {
      const sz = Core.nodeSize(n.type);
      const cell = graph.addNode({
        id: n.id,
        shape: shapeForType(n.type),
        x: n.x,
        y: n.y,
        width: sz.width,
        height: sz.height,
        label: n.text || '',
        data: { type: n.type },
      });
      nodeCells.set(n.id, cell);
    }
    for (const e of model.edges) {
      const src = nodeCells.get(e.from);
      const tgt = nodeCells.get(e.to);
      if (!src || !tgt) continue;
      graph.addEdge({
        id: e.id,
        source: { cell: src.id },
        target: { cell: tgt.id },
        attrs: {
          line: {
            stroke: '#8a8f98',
            strokeWidth: 1.5,
            targetMarker: { name: 'block', width: 8, height: 6 },
          },
        },
        router: { name: 'orth' },
        connector: { name: 'rounded' },
        zIndex: -1,
      });
    }
  }

  function createToolbar(host, editor) {
    const bar = document.createElement('div');
    bar.className = 'diagram-editor-toolbar';

    const mkBtn = (label, fn, opts) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn btn-secondary btn-sm diagram-tb-btn' + (opts && opts.active ? ' active' : '');
      b.textContent = label;
      if (opts && opts.title) b.title = opts.title;
      b.addEventListener('click', fn);
      return b;
    };

    const typeGroup = document.createElement('div');
    typeGroup.className = 'diagram-tb-group';
    Object.entries(NODE_LABELS).forEach(([type, label]) => {
      typeGroup.appendChild(
        mkBtn(label, () => {
          editor.addNode(type);
        })
      );
    });
    bar.appendChild(typeGroup);

    let connectOn = false;
    const connectBtn = mkBtn('连线', () => {
      connectOn = !connectOn;
      editor.setConnectMode(connectOn);
      connectBtn.classList.toggle('active', connectOn);
    }, { title: '从锚点拖到目标节点' });
    bar.appendChild(connectBtn);

    bar.appendChild(mkBtn('自动布局', () => editor.autoLayout()));
    bar.appendChild(mkBtn('撤销', () => editor.undo()));
    bar.appendChild(mkBtn('重做', () => editor.redo()));
    bar.appendChild(mkBtn('删除', () => editor.removeSelected()));

    host.prepend(bar);
    return bar;
  }

  function DiagramEditor(container, initialModel, callbacks) {
    const self = this;
    registerShapes();
    const Graph = getGraphCtor();
    const history = new Core.DiagramHistory();
    let connectMode = false;
    let disposed = false;
    let onKeyDown = null;

    const shell = document.createElement('div');
    shell.className = 'diagram-editor-shell';
    const canvasHost = document.createElement('div');
    canvasHost.className = 'diagram-editor-canvas';
    shell.appendChild(canvasHost);
    container.innerHTML = '';
    container.appendChild(shell);

    const graph = new Graph({
      container: canvasHost,
      background: { color: '#fafafa' },
      grid: { visible: true, size: 12, type: 'dot', args: { color: '#e8e9ec', thickness: 1 } },
      panning: { enabled: true, eventTypes: ['leftMouseDown'] },
      mousewheel: { enabled: true, modifiers: null, minScale: 0.25, maxScale: 2.5 },
      connecting: {
        snap: { radius: 24 },
        allowBlank: false,
        allowLoop: false,
        allowMulti: false,
        highlight: true,
        connector: { name: 'rounded' },
        router: { name: 'orth' },
        createEdge() {
          const Shape = getShape();
          return new Shape.Edge({
            attrs: {
              line: {
                stroke: '#8a8f98',
                strokeWidth: 1.5,
                targetMarker: { name: 'block', width: 8, height: 6 },
              },
            },
            zIndex: -1,
          });
        },
        validateConnection({ targetMagnet }) {
          return !!targetMagnet;
        },
      },
      selecting: {
        enabled: true,
        rubberband: true,
        showNodeSelectionBox: true,
        showEdgeSelectionBox: true,
      },
      snapline: true,
    });

    onKeyDown = (ev) => {
      if (disposed) return;
      const tag = ev.target && ev.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (ev.key !== 'Delete' && ev.key !== 'Backspace') return;
      ev.preventDefault();
      self.removeSelected();
    };
    canvasHost.setAttribute('tabindex', '0');
    canvasHost.addEventListener('keydown', onKeyDown);
    const pushHistory = () => {
      if (disposed) return;
      history.push(graphToModel(graph));
      callbacks.onChange && callbacks.onChange(graphToModel(graph));
    };

    graph.on('node:mouseup', pushHistory);
    graph.on('edge:mouseup', pushHistory);
    graph.on('node:removed', pushHistory);
    graph.on('edge:removed', pushHistory);
    graph.on('edge:connected', ({ edge }) => {
      if (!edge.id) edge.id = Core.newDiagramId('e');
      pushHistory();
    });

    graph.on('edge:click', ({ edge }) => {
      if (connectMode) return;
      if (confirm('删除这条连线？')) {
        graph.removeEdge(edge);
      }
    });

    graph.on('node:dblclick', ({ node }) => {
      const cur = node.attr('label/text') || '';
      const next = prompt('节点文字', cur);
      if (next == null) return;
      node.attr('label/text', next);
      pushHistory();
    });

    history.reset(initialModel);
    loadModel(graph, initialModel);
    createToolbar(shell, this);

    this.setConnectMode = (on) => {
      connectMode = on;
    };

    this.addNode = (type) => {
      const id = Core.newDiagramId('n');
      const sz = Core.nodeSize(type);
      const cx = container.clientWidth / 2 || 200;
      const cy = container.clientHeight / 2 || 160;
      const matrix = graph.matrix();
      const scale = matrix.a || 1;
      const tx = matrix.e || 0;
      const ty = matrix.f || 0;
      const x = (cx - tx) / scale - sz.width / 2;
      const y = (cy - ty) / scale - sz.height / 2;
      graph.addNode({
        id,
        shape: shapeForType(type),
        x,
        y,
        width: sz.width,
        height: sz.height,
        label: NODE_LABELS[type] || '节点',
        data: { type },
      });
      pushHistory();
    };

    this.autoLayout = () => {
      const laid = Core.applyDagreLayout(graphToModel(graph));
      loadModel(graph, laid);
      pushHistory();
    };

    this.undo = () => {
      const m = history.undo();
      if (m) loadModel(graph, m);
    };

    this.redo = () => {
      const m = history.redo();
      if (m) loadModel(graph, m);
    };

    this.removeSelected = () => {
      const cells = graph.getSelectedCells();
      if (!cells.length) return;
      graph.removeCells(cells);
      pushHistory();
    };

    this.getModel = () => graphToModel(graph);

    this.dispose = () => {
      disposed = true;
      if (onKeyDown) {
        canvasHost.removeEventListener('keydown', onKeyDown);
        onKeyDown = null;
      }
      graph.dispose();
      container.innerHTML = '';
    };
  }

  window.DiagramEditor = DiagramEditor;
})();