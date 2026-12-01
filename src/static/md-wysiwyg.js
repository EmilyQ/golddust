'use strict';

const MdWysiwyg = (() => {
  let editor = null;
  let textarea = null;
  let sourceMode = false;
  let composing = false;
  let syncTimer = null;
  let syncContinueId = null;
  let syncContinueUsesRaf = false;
  let hooks = {};
  let lastRenderGen = 0;
  let blockMdParts = null;
  let inFlushSync = false;
  let renderComplete = true;
  let sourceMarkdown = '';
  let syncDraft = null;
  let postRenderSyncPending = false;
  let renderExpectedBlocks = 0;
  let renderKickLastKids = -1;
  let renderKickStablePasses = 0;
  let renderBlockList = null;
  let renderHydrateAt = 0;
  let renderContinueId = null;

  const UNDO_LIMIT = 60;
  const TYPING_COALESCE_MS = 480;
  let undoStack = [];
  let redoStack = [];
  let restoring = false;
  let typingGroupUntil = 0;
  let historyQueue = [];
  let historyApplyBusy = false;
  let historyGestureSeq = 0;
  const historyGestures = new Map();
  const HISTORY_GESTURE_TTL_MS = 800;
  const HISTORY_GESTURE_TS_EPS = 0.5;
  let plainPastePending = false;
  let pasteApplying = false;

  const SYNC_MS = 120;
  const SYNC_MS_MED = 200;
  const SYNC_MS_LARGE = 400;
  const LARGE_DOC = 80000;
  const INCREMENTAL_MIN = 50000;
  const RENDER_BLOCKS_PER_FRAME = 400;
  const RENDER_HTML_SUB_CHUNK = 40;
  const RENDER_BURST_PER_FRAME = 3;
  const RENDER_HYDRATE_PER_FRAME = 500;
  const SYNC_BLOCKS_PER_TICK = 200;
  const CHUNKED_RENDER_MIN_LEN = 60000;
  const CHUNKED_RENDER_MIN_BLOCKS = 2500;

  function getSerialize() {
    return typeof MdSerialize !== 'undefined' ? MdSerialize : null;
  }

  function syncDelayMs() {
    const len = textarea ? (textarea.value || '').length : 0;
    if (len >= LARGE_DOC) return SYNC_MS_LARGE;
    if (len >= 8000) return SYNC_MS_MED;
    return SYNC_MS;
  }

  function canonicalMd(md) {
    const ser = getSerialize();
    if (ser && ser.canonicalMarkdown) return ser.canonicalMarkdown(md);
    let out = String(md || '').replace(/\n{3,}/g, '\n\n');
    return out.replace(/\s+$/, '');
  }

  function blockPartsReady(parts, n) {
    if (!parts || n <= 0) return !n;
    for (let i = 0; i < n; i++) {
      if (parts[i] === undefined) return false;
    }
    return true;
  }

  function editorChildCount() {
    return editor ? editor.childElementCount : 0;
  }

  function syncTargetChildCount(children) {
    const kids = children ? children.length : editorChildCount();
    const expected = renderExpectedBlocks > 0 ? renderExpectedBlocks : 0;
    return Math.max(kids, expected);
  }

  function ensureSyncDraft(children) {
    const target = syncTargetChildCount(children);
    if (!syncDraft) {
      syncDraft = { childCount: target, parts: new Array(target), next: 0 };
      return;
    }
    if (syncDraft.childCount === target) return;
    if (syncDraft.childCount < target) {
      const parts = syncDraft.parts;
      if (parts.length < target) {
        parts.length = target;
      }
      syncDraft.childCount = target;
      return;
    }
    syncDraft = { childCount: target, parts: new Array(target), next: 0 };
  }

  function splitMarkdownBlocks(md) {
    const ser = getSerialize();
    if (ser && ser.splitMarkdownBlocks) return ser.splitMarkdownBlocks(md);
    const src = String(md || '');
    if (!src.trim()) return [];
    return src.split(/\n\n+/);
  }

  function syncBlocksPerTick(childCount) {
    if (childCount >= 15000) return 1000;
    if (childCount >= 8000) return 500;
    return SYNC_BLOCKS_PER_TICK;
  }

  function preferRafSyncContinuation() {
    return !!(
      postRenderSyncPending ||
      (syncDraft && syncDraft.childCount >= CHUNKED_RENDER_MIN_BLOCKS) ||
      (editor && editor.childElementCount >= CHUNKED_RENDER_MIN_BLOCKS)
    );
  }

  function markPostRenderSyncDone() {
    postRenderSyncPending = false;
  }

  function cancelSyncContinue() {
    if (syncContinueId == null) return;
    if (syncContinueUsesRaf) {
      if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(syncContinueId);
    } else if (typeof cancelIdleCallback === 'function') {
      cancelIdleCallback(syncContinueId);
    } else if (typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(syncContinueId);
    }
    syncContinueId = null;
    syncContinueUsesRaf = false;
  }

  function cancelRenderContinue() {
    if (renderContinueId == null) return;
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(renderContinueId);
    renderContinueId = null;
  }

  function resetSyncState() {
    cancelSyncContinue();
    cancelRenderContinue();
    syncDraft = null;
    blockMdParts = null;
    postRenderSyncPending = false;
    renderExpectedBlocks = 0;
    renderBlockList = null;
    renderHydrateAt = 0;
    renderKickLastKids = -1;
    renderKickStablePasses = 0;
  }

  function isPlainParagraphBlock(blockMd) {
    const t = String(blockMd || '').trim();
    if (!t) return false;
    return !/^#{1,6}\s|^\s*[-*+]\s|^\s*\d+\.\s|^>\s|^```|^\s*\|[^|]+\||^---\s*$|\[[^\]]+\]\(|!\[|^\s*-\s+\[[ xX]\]/m.test(t);
  }

  function childBlockHasText(el) {
    if (!el) return false;
    if (/^HR$/i.test(el.tagName)) return true;
    const t = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
    if (t) return true;
    if (
      el.querySelector &&
      el.querySelector(
        'img,svg,table,pre,input,textarea,iframe,video,canvas,.mermaid-chart-block,.diagram-flow-block'
      )
    ) {
      return true;
    }
    return false;
  }

  function renderDomTextComplete() {
    if (!editor || renderExpectedBlocks <= 0) return true;
    const n = editor.childElementCount;
    if (n < renderExpectedBlocks) return false;
    const mid = Math.min(14999, n - 1);
    const probe = editor.children[mid];
    const tail = editor.children[n - 1];
    return childBlockHasText(probe) && childBlockHasText(tail);
  }

  function fillBlockElement(el, blockMd) {
    if (!el || blockMd == null) return;
    if (isPlainParagraphBlock(blockMd)) {
      if (el.tagName === 'P') {
        el.textContent = blockMd;
        return;
      }
      const p = document.createElement('p');
      p.textContent = blockMd;
      el.replaceWith(p);
      return;
    }
    const html = hooks.buildHtml ? hooks.buildHtml(blockMd) : '';
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const newEl = wrap.firstElementChild;
    if (newEl) el.replaceWith(newEl);
  }

  function repairEmptyChunkChildren(fromIdx, slice) {
    if (!editor || !slice || !slice.length) return;
    for (let i = 0; i < slice.length; i++) {
      const el = editor.children[fromIdx + i];
      if (!el) return;
      if (!childBlockHasText(el) && String(slice[i] || '').trim()) {
        fillBlockElement(el, slice[i]);
      }
    }
  }

  function serializeChildrenSync(children, ser, from, to, parts) {
    const end = Math.min(to, children.length);
    for (let i = from; i < end; i++) {
      parts[i] = ser.serializeElementToMarkdown(children[i]);
    }
    return end;
  }

  function applySyncedMarkdown(md) {
    if (!textarea) return md;
    const can = canonicalMd(md);
    textarea.value = can;
    sourceMarkdown = can;
    return can;
  }

  /** Canonical body: full DOM walk only; never join partial blockMdParts / syncDraft. */
  function readEditorMarkdownCanonical() {
    const ser = getSerialize();
    if (!editor || !ser || !ser.serializeRootToMarkdown) return '';
    return canonicalMd(ser.serializeRootToMarkdown(editor));
  }

  function syncToTextarea(opts) {
    const forceComplete = !!(opts && opts.forceComplete);
    const ser = getSerialize();
    if (!editor || !textarea || !ser || sourceMode) return textarea ? textarea.value : '';
    if (!renderComplete && !forceComplete) {
      return textarea.value || sourceMarkdown || '';
    }

    const sourceLen = Math.max(
      (sourceMarkdown || '').length,
      (textarea.value || '').length
    );
    const children = [...editor.children];
    const large = sourceLen >= INCREMENTAL_MIN;

    if (large && children.length > 1 && ser.serializeElementToMarkdown) {
      const block = getSelectionBlock();

      if (forceComplete || inFlushSync) {
        blockMdParts = null;
        syncDraft = null;
        markPostRenderSyncDone();
        return applySyncedMarkdown(readEditorMarkdownCanonical());
      }

      if (
        blockMdParts &&
        blockMdParts.length === children.length &&
        blockPartsReady(blockMdParts, children.length) &&
        block &&
        block.parentElement === editor
      ) {
        const idx = children.indexOf(block);
        if (idx >= 0) blockMdParts[idx] = ser.serializeElementToMarkdown(block);
        return applySyncedMarkdown(readEditorMarkdownCanonical());
      }

      ensureSyncDraft(children);

      const targetKids = syncDraft.childCount;
      const perTick = syncBlocksPerTick(targetKids);
      const bursts = postRenderSyncPending ? 3 : 1;

      for (let burst = 0; burst < bursts && syncDraft.next < targetKids; burst++) {
        syncDraft.next = serializeChildrenSync(
          children,
          ser,
          syncDraft.next,
          syncDraft.next + perTick,
          syncDraft.parts
        );
      }

      const kidsNow = Math.max(children.length, targetKids);
      if (
        syncDraft.next < kidsNow ||
        syncDraft.childCount < kidsNow ||
        !blockPartsReady(syncDraft.parts, kidsNow)
      ) {
        queueSyncContinue();
        return textarea.value || sourceMarkdown || '';
      }

      blockMdParts = null;
      syncDraft = null;
      markPostRenderSyncDone();
      return applySyncedMarkdown(readEditorMarkdownCanonical());
    }

    blockMdParts = null;
    syncDraft = null;
    markPostRenderSyncDone();
    return applySyncedMarkdown(readEditorMarkdownCanonical());
  }

  function queueSyncContinue() {
    if (syncContinueId != null) return;
    const step = () => {
      syncContinueId = null;
      const md = syncToTextarea();
      const target = syncDraft ? syncTargetChildCount() : editorChildCount();
      if (
        syncDraft &&
        (syncDraft.next < target ||
          syncDraft.childCount < target ||
          !blockPartsReady(syncDraft.parts, target))
      ) {
        queueSyncContinue();
        return;
      }
      if (!isSyncComplete()) {
        if (postRenderSyncPending) queueSyncContinue();
        return;
      }
      markMdSyncAt();
      if (hooks.onMarkdownChange) hooks.onMarkdownChange(md, { synced: true });
    };
    if (preferRafSyncContinuation()) {
      syncContinueUsesRaf = true;
      syncContinueId = requestAnimationFrame(step);
      return;
    }
    if (typeof requestIdleCallback === 'function') {
      syncContinueUsesRaf = false;
      syncContinueId = requestIdleCallback(step, { timeout: 120 });
    } else {
      syncContinueUsesRaf = true;
      syncContinueId = requestAnimationFrame(step);
    }
  }

  function kickPostRenderSync() {
    if (!editor || !textarea || sourceMode || !isRenderComplete()) return;
    const can = sourceMarkdown || textarea.value || '';
    const childN = editorChildCount();
    const need =
      childN >= CHUNKED_RENDER_MIN_BLOCKS || String(can).length >= INCREMENTAL_MIN;
    if (!need) {
      postRenderSyncPending = false;
      return;
    }
    const expected = renderExpectedBlocks > 0 ? renderExpectedBlocks : childN;
    if (childN < expected) {
      requestAnimationFrame(() => kickPostRenderSync());
      return;
    }
    if (childN !== renderKickLastKids) {
      renderKickLastKids = childN;
      renderKickStablePasses = 0;
      requestAnimationFrame(() => kickPostRenderSync());
      return;
    }
    if (renderKickStablePasses < 1) {
      renderKickStablePasses++;
      requestAnimationFrame(() => kickPostRenderSync());
      return;
    }
    postRenderSyncPending = true;
    blockMdParts = null;
    syncDraft = null;
    cancelSyncContinue();
    syncToTextarea();
    if (postRenderSyncPending) queueSyncContinue();
  }

  function markMdSyncAt() {
    if (typeof window !== 'undefined') window.__lastMdSyncAt = performance.now();
  }

  function runScheduledSync() {
    syncTimer = null;
    if (postRenderSyncPending) {
      queueSyncContinue();
      return;
    }
    const md = syncToTextarea();
    const target = syncDraft ? syncTargetChildCount() : editorChildCount();
    if (
      syncDraft &&
      (syncDraft.next < target ||
        syncDraft.childCount < target ||
        !blockPartsReady(syncDraft.parts, target))
    ) {
      queueSyncContinue();
      return;
    }
    if (!isSyncComplete()) {
      if (postRenderSyncPending) queueSyncContinue();
      return;
    }
    markMdSyncAt();
    if (hooks.onMarkdownChange) hooks.onMarkdownChange(md, { synced: true });
  }

  function scheduleSync() {
    clearTimeout(syncTimer);
    const delay = syncDelayMs();
    const run = () => runScheduledSync();
    if (delay >= SYNC_MS_LARGE && typeof requestIdleCallback === 'function') {
      syncTimer = setTimeout(() => {
        requestIdleCallback(run, { timeout: delay + 120 });
      }, delay);
    } else {
      syncTimer = setTimeout(run, delay);
    }
  }

  function flushSync() {
    clearTimeout(syncTimer);
    cancelSyncContinue();
    if (inFlushSync) return textarea ? textarea.value : '';
    inFlushSync = true;
    try {
      const md = syncToTextarea({ forceComplete: true });
      markMdSyncAt();
      if (hooks.onMarkdownChange) hooks.onMarkdownChange(md, { flushed: true, fromFlush: true });
      return md;
    } finally {
      inFlushSync = false;
    }
  }

  function isSyncComplete() {
    if (!renderComplete) return false;
    if (renderContinueId != null) return false;
    if (postRenderSyncPending) return false;
    if (syncContinueId != null) return false;
    const target = syncTargetChildCount();
    if (renderExpectedBlocks > 0 && editorChildCount() < renderExpectedBlocks) return false;
    if (renderExpectedBlocks > 0 && !renderDomTextComplete()) return false;
    if (syncDraft && syncDraft.next < target) return false;
    if (syncDraft && syncDraft.childCount < target) return false;
    if (syncDraft && !blockPartsReady(syncDraft.parts, target)) return false;
    if (blockMdParts && target > 0 && !blockPartsReady(blockMdParts, target)) return false;
    return true;
  }

  function getMarkdown() {
    if (sourceMode && textarea) return textarea.value;
    if (!renderComplete) return canonicalMd(textarea ? textarea.value : sourceMarkdown || '');
    if (!isSyncComplete()) flushSync();
    if (!editor || sourceMode) return textarea ? textarea.value : '';
    const ser = getSerialize();
    if (!ser || !ser.serializeRootToMarkdown) return syncToTextarea({ forceComplete: true });
    blockMdParts = null;
    syncDraft = null;
    markPostRenderSyncDone();
    return applySyncedMarkdown(readEditorMarkdownCanonical());
  }

  function resetUndoHistory() {
    undoStack = [];
    redoStack = [];
    typingGroupUntil = 0;
    historyQueue = [];
    historyApplyBusy = false;
    historyGestures.clear();
  }

  function selectionTextOffset() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !editor) return 0;
    const range = sel.getRangeAt(0);
    if (!editor.contains(range.startContainer)) return 0;
    const probe = range.cloneRange();
    probe.selectNodeContents(editor);
    probe.setEnd(range.startContainer, range.startOffset);
    return probe.toString().length;
  }

  function placeCaretAtTextOffset(offset) {
    if (!editor) return;
    const want = Math.max(0, offset | 0);
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT, null);
    let pos = 0;
    let node;
    while ((node = walker.nextNode())) {
      const len = node.textContent.length;
      if (pos + len >= want) {
        const range = document.createRange();
        range.setStart(node, Math.min(want - pos, len));
        range.collapse(true);
        const sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
        editor.focus();
        return;
      }
      pos += len;
    }
    const last = editor.lastElementChild;
    if (last) placeCaretIn(last, true);
    else editor.focus();
  }

  function captureSnapshot() {
    if (!editor || sourceMode) return null;
    const md = flushSync();
    return { md: canonicalMd(md || ''), sel: selectionTextOffset() };
  }

  function pushUndoPoint() {
    if (restoring || sourceMode || !editor) return;
    const snap = captureSnapshot();
    if (!snap) return;
    const top = undoStack[undoStack.length - 1];
    if (top && top.md === snap.md) return;
    undoStack.push(snap);
    if (undoStack.length > UNDO_LIMIT) undoStack.shift();
    redoStack = [];
    typingGroupUntil = 0;
  }

  function noteTypingGroupStart() {
    typingGroupUntil = Date.now() + TYPING_COALESCE_MS;
  }

  function shouldSkipTypingUndoPush() {
    return typingGroupUntil > Date.now();
  }

  function isTypingUndoChainStep(curSnap, prevSnap, olderSnap) {
    if (!curSnap || !prevSnap || !olderSnap || olderSnap.md === prevSnap.md) return false;
    const curMd = curSnap.md;
    const prevMd = prevSnap.md;
    const olderMd = olderSnap.md;
    if (!curMd.startsWith(prevMd) || !prevMd.startsWith(olderMd)) return false;
    if (curMd.length <= olderMd.length) return false;
    const step = prevMd.length - olderMd.length;
    const added = curMd.length - olderMd.length;
    if (step <= 0 || added <= 0) return false;
    // Merge incremental typing bursts (Playwright / slow typers create many 1-char steps).
    if (step <= 8 && added <= 512) return true;
    return false;
  }

  function isTypingForwardChainStep(fromSnap, toSnap) {
    if (!fromSnap || !toSnap || fromSnap.md === toSnap.md) return false;
    const a = fromSnap.md || '';
    const b = toSnap.md || '';
    if (!b.startsWith(a) || b.length <= a.length) return false;
    const added = b.length - a.length;
    return added > 0 && added <= 512;
  }

  function collapseTypingUndoTarget(curSnap, target) {
    if (!curSnap || !target) return { target, merged: 0 };
    let prev = target;
    let merged = 0;
    while (undoStack.length) {
      const older = undoStack[undoStack.length - 1];
      if (!isTypingUndoChainStep(curSnap, prev, older)) break;
      prev = undoStack.pop();
      merged++;
    }
    return { target: prev, merged };
  }

  function collapseTypingRedoTarget(curSnap, target) {
    if (!target) return target;
    let head = target;
    while (redoStack.length) {
      const peek = redoStack[redoStack.length - 1];
      if (!peek) break;
      let takePeek = false;
      if (
        curSnap &&
        isTypingForwardChainStep(curSnap, peek) &&
        isTypingForwardChainStep(curSnap, head) &&
        (peek.md || '').length > (head.md || '').length
      ) {
        takePeek = true;
      } else if (
        isTypingForwardChainStep(head, peek) &&
        (peek.md || '').length > (head.md || '').length
      ) {
        takePeek = true;
      }
      if (!takePeek) break;
      head = redoStack.pop();
    }
    return head;
  }

  function buildTypingRedoSnap(curSnap, undoTarget) {
    const live = captureSnapshot();
    let pick = curSnap;
    if (live && (live.md || '').length > (pick.md || '').length) pick = live;
    if (
      undoTarget &&
      pick &&
      (pick.md || '').length > (undoTarget.md || '').length &&
      !(pick.md || '').startsWith(undoTarget.md || '')
    ) {
      if (live && (live.md || '').length >= (pick.md || '').length) pick = live;
    }
    return pick || curSnap;
  }

  function historyGestureEventTs(ev) {
    if (ev && Number.isFinite(ev.timeStamp)) return ev.timeStamp;
    if (typeof performance !== 'undefined' && performance.now) return performance.now();
    return Date.now();
  }

  function pruneHistoryGestures() {
    const now = Date.now();
    for (const [id, meta] of historyGestures) {
      if (now - meta.at > HISTORY_GESTURE_TTL_MS) historyGestures.delete(id);
    }
  }

  /** One physical undo/redo chord (keydown + matching beforeinput): first channel wins. */
  function consumeHistoryGesture(kind, ev) {
    pruneHistoryGestures();
    const ts = historyGestureEventTs(ev);
    for (const meta of historyGestures.values()) {
      if (meta.kind !== kind) continue;
      if (meta.ts === ts || Math.abs(meta.ts - ts) < HISTORY_GESTURE_TS_EPS) return false;
    }
    const id = ++historyGestureSeq;
    historyGestures.set(id, { kind, ts, at: Date.now() });
    return true;
  }

  function historyApplyDone() {
    historyApplyBusy = false;
    drainHistoryQueue();
  }

  function drainHistoryQueue() {
    if (historyApplyBusy || !historyQueue.length) return;
    const kind = historyQueue.shift();
    historyApplyBusy = true;
    let ok = false;
    if (kind === 'undo') ok = performUndo();
    else if (kind === 'redo') ok = performRedo();
    if (!ok) historyApplyDone();
  }

  function enqueueHistory(kind, ev) {
    if (sourceMode || !editor || composing) return false;
    if (ev && !consumeHistoryGesture(kind, ev)) return true;
    if (kind === 'undo' && !undoStack.length && !historyQueue.includes('undo')) return false;
    if (
      kind === 'redo' &&
      !redoStack.length &&
      !historyQueue.includes('undo')
    ) {
      return false;
    }
    historyQueue.push(kind);
    drainHistoryQueue();
    return true;
  }

  function maybePushTypingUndoFromKey(ev) {
    if (restoring || sourceMode || composing || !editor || !ev) return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.key == null) return;
    const k = ev.key;
    if (k.length !== 1) return;
    if (ev.isComposing) return;
    if (shouldSkipTypingUndoPush()) return;
    pushUndoPoint();
    noteTypingGroupStart();
  }

  function notifyBeforeExternalMutation() {
    pushUndoPoint();
  }

  function waitRenderThen(fn) {
    const run = () => {
      if (!isRenderComplete()) {
        requestAnimationFrame(run);
        return;
      }
      fn();
    };
    requestAnimationFrame(run);
  }

  function applySnapshot(snap, done) {
    if (!snap || !editor) {
      if (done) done();
      return;
    }
    restoring = true;
    const text = canonicalMd(snap.md || '');
    loadFromMarkdown(text, { keepUndo: true });
    waitRenderThen(() => {
      placeCaretAtTextOffset(snap.sel);
      restoring = false;
      markMdSyncAt();
      if (hooks.onMarkdownChange) hooks.onMarkdownChange(text, { undoRestore: true });
      if (hooks.onInput) hooks.onInput();
      if (done) done();
    });
  }

  function performUndo() {
    const cur = captureSnapshot();
    if (!cur) return false;
    typingGroupUntil = 0;
    let prev = undoStack.pop();
    if (!prev) return false;
    const collapsed = collapseTypingUndoTarget(cur, prev);
    prev = collapsed.target;
    const redoSnap = buildTypingRedoSnap(cur, prev);
    if (collapsed.merged > 0) redoStack.length = 0;
    redoStack.push(redoSnap);
    applySnapshot(prev, historyApplyDone);
    return true;
  }

  function performRedo() {
    typingGroupUntil = 0;
    const cur = captureSnapshot();
    let next = redoStack.pop();
    if (!next) return false;
    next = collapseTypingRedoTarget(cur, next);
    if (cur) undoStack.push(cur);
    applySnapshot(next, historyApplyDone);
    return true;
  }

  function undo(ev) {
    return enqueueHistory('undo', ev);
  }

  function redo(ev) {
    return enqueueHistory('redo', ev);
  }

  function handleHistoryBeforeInput(ev) {
    if (sourceMode || !editor || composing) return false;
    const t = ev.inputType || '';
    if (t !== 'historyUndo' && t !== 'historyRedo') return false;
    ev.preventDefault();
    const kind = t === 'historyUndo' ? 'undo' : 'redo';
    enqueueHistory(kind, ev);
    return true;
  }

  function maybePushBeforeEdit(ev) {
    if (restoring || pasteApplying || sourceMode || composing || !editor) return;
    const t = ev && ev.inputType ? ev.inputType : '';
    if (
      t === 'insertText' ||
      t === 'insertReplacementText' ||
      t === 'insertCompositionText'
    ) {
      if (shouldSkipTypingUndoPush()) return;
      pushUndoPoint();
      noteTypingGroupStart();
      return;
    }
    if (
      t === 'deleteContentBackward' ||
      t === 'deleteContentForward' ||
      t === 'deleteByCut' ||
      t === 'deleteContent' ||
      t === 'insertFromPaste' ||
      t === 'insertFromDrop' ||
      t === 'insertFromYank'
    ) {
      pushUndoPoint();
      return;
    }
    if (t && t !== 'historyUndo' && t !== 'historyRedo') {
      pushUndoPoint();
    }
  }

  function getSelectionBlock() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || !editor) return null;
    let node = sel.anchorNode;
    if (node && node.nodeType === 3) node = node.parentElement;
    while (node && node !== editor) {
      if (node.parentElement === editor) return node;
      node = node.parentElement;
    }
    return editor.firstElementChild;
  }

  function replaceBlock(block, newEl) {
    if (!block || !block.parentElement) return;
    pushUndoPoint();
    block.parentElement.replaceChild(newEl, block);
    placeCaretIn(newEl, true);
    scheduleSync();
    if (hooks.onStructureChange) hooks.onStructureChange();
  }

  function placeCaretIn(el, atEnd) {
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    if (atEnd) {
      range.selectNodeContents(el);
      range.collapse(false);
    } else {
      range.setStart(el, 0);
      range.collapse(true);
    }
    sel.removeAllRanges();
    sel.addRange(range);
    if (editor && el && (editor === el || editor.contains(el))) editor.focus();
  }

  function isWidgetBlock(el) {
    return !!(
      el &&
      el.classList &&
      (el.classList.contains('diagram-flow-block') || el.classList.contains('mermaid-chart-block'))
    );
  }

  function findWidgetAncestor(node) {
    let n = node;
    if (n && n.nodeType === 3) n = n.parentElement;
    while (n && n !== editor) {
      if (n.nodeType === 1 && isWidgetBlock(n)) return n;
      n = n.parentElement;
    }
    return null;
  }

  function blockNeedsTypingTail(el) {
    return (
      el &&
      (isWidgetBlock(el) ||
        (el.classList && el.classList.contains('kb-md-table-wrap')) ||
        /^H[1-6]$|PRE|HR|TABLE$/i.test(el.tagName || ''))
    );
  }

  function ensureTypingAfterWidget(widget) {
    if (!editor || !widget || widget.parentElement !== editor) return null;
    let next = widget.nextElementSibling;
    if (!next || blockNeedsTypingTail(next)) {
      const p = document.createElement('p');
      p.innerHTML = '<br>';
      widget.after(p);
      next = p;
      scheduleSync();
    } else if (next.tagName === 'P' && !next.textContent && !next.querySelector('br')) {
      next.innerHTML = '<br>';
    }
    return next;
  }

  function focusTypingAfterWidget(widget, atEnd) {
    const tail = ensureTypingAfterWidget(widget);
    if (tail) placeCaretIn(tail, atEnd !== false);
    return tail;
  }

  function blockPlainText(block) {
    return (block && (block.textContent || '')) || '';
  }

  function cloneBlockContent(block) {
    if (!block) return '';
    const frag = block.cloneNode(true);
    frag.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
      const marker = cb.checked ? '[x]' : '[ ]';
      cb.replaceWith(document.createTextNode(marker + ' '));
    });
    return frag.innerHTML;
  }

  function transformCurrentBlock(kind) {
    const block = getSelectionBlock();
    if (!block || !editor || !editor.contains(block)) return false;
    if (isWidgetBlock(block)) return false;
    const inner = cloneBlockContent(block);
    if (kind === 'body') {
      const p = document.createElement('p');
      p.innerHTML = inner || '<br>';
      replaceBlock(block, p);
      return true;
    }
    const hm = kind.match(/^h([1-6])$/);
    if (hm) {
      const h = document.createElement('h' + hm[1]);
      h.innerHTML = inner || '';
      if (!h.textContent) h.innerHTML = '<br>';
      replaceBlock(block, h);
      return true;
    }
    const am = kind.match(/^align-(left|center|right)$/);
    if (am) {
      const tags = /^(P|H[1-6]|LI|BLOCKQUOTE)$/i;
      let target = block;
      if (block.tagName === 'BLOCKQUOTE') {
        const p = block.querySelector('p') || block;
        target = p;
      }
      if (!tags.test(target.tagName)) return false;
      pushUndoPoint();
      target.style.textAlign = am[1] === 'left' ? '' : am[1];
      scheduleSync();
      if (hooks.onStructureChange) hooks.onStructureChange();
      return true;
    }
    return false;
  }

  function toggleUnderline() {
    if (sourceMode || !editor) return false;
    pushUndoPoint();
    editor.focus();
    let ok = false;
    try {
      ok = document.execCommand('underline', false, null);
    } catch {
      ok = false;
    }
    if (ok) scheduleSync();
    return ok;
  }

  function applyTextColor(hex) {
    if (sourceMode || !editor) return false;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return false;
    const range = sel.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return false;
    pushUndoPoint();
    editor.focus();
    let ok = false;
    try {
      document.execCommand('styleWithCSS', false, true);
      const color = hex || '#1f2329';
      ok = document.execCommand('foreColor', false, color);
    } catch {
      ok = false;
    }
    if (ok) scheduleSync();
    return ok;
  }

  function applyBlockShortcut(block, text) {
    const t = text.trimStart();
    let m;
    m = t.match(/^(#{1,6})\s+(.*)$/);
    if (m && m[2].trim() !== '') {
      const level = m[1].length;
      const h = document.createElement('h' + level);
      h.textContent = m[2].replace(/\s+$/, '');
      replaceBlock(block, h);
      ensureTypingAfterWidget(h);
      return true;
    }
    if (/^---\s*$/.test(t)) {
      const hr = document.createElement('hr');
      replaceBlock(block, hr);
      const p = document.createElement('p');
      p.innerHTML = '<br>';
      hr.after(p);
      placeCaretIn(p, false);
      scheduleSync();
      return true;
    }
    if (t.startsWith('> ')) {
      const bq = document.createElement('blockquote');
      const p = document.createElement('p');
      p.textContent = t.slice(2);
      bq.appendChild(p);
      replaceBlock(block, bq);
      return true;
    }
    m = t.match(/^-\s+\[([ xX])\]\s(.*)$/);
    if (m) {
      const li = document.createElement('li');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = m[1].toLowerCase() === 'x';
      li.appendChild(cb);
      li.append(' ' + m[2]);
      const ul = document.createElement('ul');
      ul.className = 'contains-task-list';
      ul.appendChild(li);
      replaceBlock(block, ul);
      return true;
    }
    if (t.match(/^-\s+/)) {
      const ul = document.createElement('ul');
      const li = document.createElement('li');
      li.textContent = t.replace(/^-\s+/, '');
      ul.appendChild(li);
      replaceBlock(block, ul);
      return true;
    }
    m = t.match(/^(\d+)\.\s+(.*)$/);
    if (m) {
      const ol = document.createElement('ol');
      const li = document.createElement('li');
      li.textContent = m[2];
      ol.appendChild(li);
      replaceBlock(block, ol);
      return true;
    }
    if (t === '```' || /^```\s*\w*\s*$/.test(t)) {
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = '';
      pre.appendChild(code);
      replaceBlock(block, pre);
      return true;
    }
    return false;
  }

  function tryInlineWrap(block) {
    if (!block) return;
    const html = block.innerHTML || '';
    const wrapRe = [
      [/\*\*([^*]+)\*\*/g, '<strong>$1</strong>'],
      [/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>'],
      [/~~([^~]+)~~/g, '<del>$1</del>'],
      [/(?<![`])`([^`]+)`(?![`])/g, '<code>$1</code>'],
    ];
    let next = html;
    for (const [re, rep] of wrapRe) {
      next = next.replace(re, rep);
    }
    if (next !== html && block.innerHTML !== next) {
      block.innerHTML = next;
      scheduleSync();
    }
  }

  function onEditorMouseDown(ev) {
    if (sourceMode || !editor) return;
    const widget = findWidgetAncestor(ev.target);
    if (
      !widget ||
      widget.classList.contains('diagram-editing') ||
      widget.classList.contains('mermaid-editing')
    )
      return;
    if (widget.classList.contains('mermaid-chart-block')) return;
    if (widget.classList.contains('diagram-flow-block')) {
      ev.preventDefault();
      focusTypingAfterWidget(widget, true);
    }
  }

  function getPasteSanitize() {
    return typeof PasteSanitize !== 'undefined' ? PasteSanitize : null;
  }

  function preparePlainPaste() {
    plainPastePending = true;
  }

  function insertClipboardText(text) {
    const raw = String(text || '');
    if (!raw) return false;
    let ok = false;
    pasteApplying = true;
    try {
      ok = document.execCommand('insertText', false, raw);
    } catch {
      ok = false;
    } finally {
      pasteApplying = false;
    }
    return ok;
  }

  function insertClipboardHtml(html) {
    const raw = String(html || '').trim();
    if (!raw) return false;
    let ok = false;
    pasteApplying = true;
    try {
      ok = document.execCommand('insertHTML', false, raw);
    } catch {
      ok = false;
    } finally {
      pasteApplying = false;
    }
    return ok;
  }

  function onEditorCopy(ev) {
    if (sourceMode || !editor) return;
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;
    const ps = getPasteSanitize();
    if (!ps || !ev.clipboardData) return;
    const fragment = range.cloneContents();
    const wrap = document.createElement('div');
    wrap.appendChild(fragment);
    const html = ps.markInternalPasteHtml(wrap.innerHTML);
    const plain = wrap.textContent || '';
    ev.preventDefault();
    ev.clipboardData.setData('text/html', html);
    ev.clipboardData.setData('text/plain', plain);
  }

  function onEditorPaste(ev) {
    if (sourceMode || !editor || composing) return;
    const cd = ev.clipboardData;
    if (!cd) return;
    const plainOnly = plainPastePending || !!(ev.shiftKey && (ev.metaKey || ev.ctrlKey));
    plainPastePending = false;
    ev.preventDefault();
    pushUndoPoint();
    editor.focus();
    if (plainOnly) {
      insertClipboardText(cd.getData('text/plain'));
      scheduleSync();
      if (hooks.onInput) hooks.onInput();
      return;
    }
    const ps = getPasteSanitize();
    let html = cd.getData('text/html');
    if (html && ps && ps.sanitizePasteHtml) {
      html = ps.sanitizePasteHtml(html);
    }
    if (html && html.trim()) {
      insertClipboardHtml(html);
    } else {
      insertClipboardText(cd.getData('text/plain'));
    }
    scheduleSync();
    if (hooks.onInput) hooks.onInput();
  }

  function onKeyDown(ev) {
    if (sourceMode || !editor) return;
    if ((ev.metaKey || ev.ctrlKey) && ev.key === 'v' && ev.shiftKey) {
      plainPastePending = true;
    }
    maybePushTypingUndoFromKey(ev);
    if (ev.key === 'End' && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.shiftKey) {
      const sel = window.getSelection();
      let node = sel && sel.anchorNode;
      if (node && node.nodeType === 3) node = node.parentElement;
      const widget = findWidgetAncestor(node);
      const block = getSelectionBlock();
      const w = widget || (isWidgetBlock(block) ? block : null);
      if (w) {
        ev.preventDefault();
        focusTypingAfterWidget(w, true);
        return;
      }
      if (block && /^H[1-6]$/i.test(block.tagName)) {
        ev.preventDefault();
        focusTypingAfterWidget(block, true);
        return;
      }
    }
    if (
      ev.key === 'Enter' &&
      !ev.shiftKey &&
      !ev.ctrlKey &&
      !ev.metaKey &&
      !ev.altKey
    ) {
      const block = getSelectionBlock();
      if (block && block.tagName === 'P') {
        const text = blockPlainText(block);
        if (applyBlockShortcut(block, text)) {
          ev.preventDefault();
          return;
        }
      }
    }
    if (ev.key === ' ' && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
      const block = getSelectionBlock();
      if (block && block.tagName === 'P') {
        const text = blockPlainText(block);
        if (applyBlockShortcut(block, text + ' ')) {
          ev.preventDefault();
        }
      }
    }
  }

  function onBeforeInput(ev) {
    if (sourceMode || composing) return;
    if (typeof window !== 'undefined') window.__lastMdInputAt = performance.now();
    if (ev && handleHistoryBeforeInput(ev)) return;
    maybePushBeforeEdit(ev);
  }

  function onInput() {
    if (sourceMode || composing) return;
    if (typeof window !== 'undefined') {
      window.__lastMdInputAt = performance.now();
    }
    const block = getSelectionBlock();
    if (block && /^(P|LI|H[1-6])$/.test(block.tagName)) {
      tryInlineWrap(block);
    }
    scheduleSync();
    if (hooks.onInput) hooks.onInput();
  }

  function onCompositionStart() {
    composing = true;
  }
  function onCompositionEnd() {
    composing = false;
    onInput();
  }

  function ensureEditorParagraph() {
    if (!editor) return;
    if (!editor.childNodes.length) {
      const p = document.createElement('p');
      p.innerHTML = '<br>';
      editor.appendChild(p);
    }
  }

  function appendHtmlChunk(html) {
    if (!html || !editor) return;
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    const frag = document.createDocumentFragment();
    while (wrap.firstChild) frag.appendChild(wrap.firstChild);
    editor.appendChild(frag);
  }

  function appendPlainParagraphSlice(slice) {
    if (!editor || !slice || !slice.length) return;
    const frag = document.createDocumentFragment();
    for (const block of slice) {
      const p = document.createElement('p');
      p.textContent = block;
      frag.appendChild(p);
    }
    editor.appendChild(frag);
  }

  function appendMarkdownBlockSlice(slice) {
    if (!editor || !slice || !slice.length) return;
    const startIdx = editor.childElementCount;
    const allPlain = slice.every((b) => isPlainParagraphBlock(b));
    if (allPlain) {
      appendPlainParagraphSlice(slice);
      return;
    }
    for (let i = 0; i < slice.length; i += RENDER_HTML_SUB_CHUNK) {
      const sub = slice.slice(i, i + RENDER_HTML_SUB_CHUNK);
      const chunkMd = sub.join('\n\n');
      const html = hooks.buildHtml
        ? hooks.buildHtml(chunkMd)
        : '<p class="preview-placeholder"><br></p>';
      appendHtmlChunk(html);
    }
    repairEmptyChunkChildren(startIdx, slice);
  }

  function runRenderHydrate(gen, md) {
    if (gen != null && gen !== lastRenderGen) return;
    const blocks = renderBlockList;
    if (!editor || !blocks || !blocks.length) {
      finishRender(md, gen);
      return;
    }
    const children = editor.children;
    let n = 0;
    while (
      renderHydrateAt < blocks.length &&
      renderHydrateAt < children.length &&
      n < RENDER_HYDRATE_PER_FRAME
    ) {
      const el = children[renderHydrateAt];
      const src = blocks[renderHydrateAt];
      if (el && String(src || '').trim() && !childBlockHasText(el)) {
        fillBlockElement(el, src);
      }
      renderHydrateAt++;
      n++;
    }
    if (children.length < blocks.length) {
      const slice = blocks.slice(children.length, children.length + RENDER_BLOCKS_PER_FRAME);
      appendMarkdownBlockSlice(slice);
      renderContinueId = requestAnimationFrame(() => runRenderHydrate(gen, md));
      return;
    }
    if (renderHydrateAt < blocks.length) {
      renderContinueId = requestAnimationFrame(() => runRenderHydrate(gen, md));
      return;
    }
    if (!renderDomTextComplete()) {
      if (renderHydrateAt >= blocks.length) renderHydrateAt = 0;
      renderContinueId = requestAnimationFrame(() => runRenderHydrate(gen, md));
      return;
    }
    renderContinueId = null;
    finishRender(md, gen);
  }

  function completeChunkedRender(md, gen) {
    if (gen != null && gen !== lastRenderGen) return;
    renderHydrateAt = 0;
    if (!renderDomTextComplete()) {
      runRenderHydrate(gen, md);
      return;
    }
    finishRender(md, gen);
  }

  function finishRender(md, gen) {
    if (gen != null && gen !== lastRenderGen) return;
    cancelRenderContinue();
    ensureEditorParagraph();
    renderComplete = true;
    clearTimeout(syncTimer);
    syncTimer = null;
    blockMdParts = null;
    cancelSyncContinue();
    syncDraft = null;
    postRenderSyncPending = false;
    renderExpectedBlocks = 0;
    const can = canonicalMd(md || '');
    if (textarea) textarea.value = can;
    sourceMarkdown = can;
    if (hooks.afterRender) hooks.afterRender(editor);
    requestAnimationFrame(() => {
      if (hooks.onProgrammaticRender) hooks.onProgrammaticRender();
      kickPostRenderSync();
    });
  }

  function renderFromMarkdown(md, gen) {
    if (!editor || sourceMode) return;
    if (gen != null && gen !== lastRenderGen) return;
    const blocks = splitMarkdownBlocks(md);
    renderBlockList = blocks;
    renderHydrateAt = 0;
    cancelRenderContinue();
    renderExpectedBlocks = blocks.length;
    renderKickLastKids = -1;
    renderKickStablePasses = 0;
    const useChunked =
      String(md || '').length >= CHUNKED_RENDER_MIN_LEN ||
      blocks.length >= CHUNKED_RENDER_MIN_BLOCKS;

    if (!useChunked) {
      const html = hooks.buildHtml
        ? hooks.buildHtml(md || '')
        : '<p class="preview-placeholder"><br></p>';
      editor.innerHTML = html;
      finishRender(md, gen);
      return;
    }

    editor.innerHTML = '';
    let at = 0;
    const runFrame = () => {
      renderContinueId = null;
      if (gen != null && gen !== lastRenderGen) return;
      for (let burst = 0; burst < RENDER_BURST_PER_FRAME && at < blocks.length; burst++) {
        const slice = blocks.slice(at, at + RENDER_BLOCKS_PER_FRAME);
        at += slice.length;
        appendMarkdownBlockSlice(slice);
      }
      if (at < blocks.length) {
        renderContinueId = requestAnimationFrame(runFrame);
      } else {
        completeChunkedRender(md, gen);
      }
    };
    renderContinueId = requestAnimationFrame(runFrame);
  }

  function loadFromMarkdown(md, opts) {
    clearTimeout(syncTimer);
    syncTimer = null;
    if (!opts || !opts.keepUndo) resetUndoHistory();
    resetSyncState();
    lastRenderGen++;
    const gen = lastRenderGen;
    const text = canonicalMd(md || '');
    sourceMarkdown = text;
    renderComplete = false;
    if (textarea) textarea.value = text;
    if (sourceMode) {
      renderComplete = true;
      return;
    }
    if (String(text).length > LARGE_DOC) {
      requestAnimationFrame(() => renderFromMarkdown(text, gen));
    } else {
      renderFromMarkdown(text, gen);
    }
  }

  function setSourceMode(on) {
    sourceMode = !!on;
    if (!editor || !textarea) return;
    if (sourceMode) {
      flushSync();
      if (hooks.onSourceMode) hooks.onSourceMode(sourceMode);
      editor.hidden = true;
      editor.setAttribute('contenteditable', 'false');
      textarea.hidden = false;
      textarea.classList.remove('md-source-hidden');
      textarea.focus();
    } else {
      textarea.hidden = true;
      textarea.classList.add('md-source-hidden');
      editor.hidden = false;
      editor.setAttribute('contenteditable', 'true');
      if (hooks.onSourceMode) hooks.onSourceMode(sourceMode);
      else loadFromMarkdown(textarea.value);
      editor.focus();
    }
  }

  function isSourceMode() {
    return sourceMode;
  }

  function isComposing() {
    return composing;
  }

  function isRenderComplete() {
    if (!renderComplete) return false;
    if (renderContinueId != null) return false;
    if (renderExpectedBlocks > 0 && !renderDomTextComplete()) return false;
    return true;
  }

  function activeEditSurface() {
    return sourceMode ? textarea : editor;
  }

  function bind() {
    if (!editor) return;
    editor.addEventListener('mousedown', onEditorMouseDown, true);
    editor.addEventListener('keydown', onKeyDown);
    editor.addEventListener('copy', onEditorCopy);
    editor.addEventListener('paste', onEditorPaste);
    editor.addEventListener('beforeinput', onBeforeInput);
    editor.addEventListener('input', onInput);
    editor.addEventListener('compositionstart', onCompositionStart);
    editor.addEventListener('compositionend', onCompositionEnd);
    editor.addEventListener('click', (ev) => {
      if (hooks.onEditorClick) hooks.onEditorClick(ev);
    });
    editor.addEventListener('scroll', () => {
      if (hooks.onEditorScroll) hooks.onEditorScroll();
    });
    textarea.addEventListener('input', () => {
      if (!sourceMode) return;
      if (hooks.onMarkdownChange) hooks.onMarkdownChange(textarea.value, { userInput: true });
    });
  }

  function init(options) {
    editor = options.editor;
    textarea = options.textarea;
    hooks = {
      buildHtml: options.buildHtml,
      afterRender: options.afterRender,
      onMarkdownChange: options.onMarkdownChange,
      onSourceMode: options.onSourceMode,
      onEditorClick: options.onEditorClick,
      onEditorScroll: options.onEditorScroll,
      onInput: options.onInput,
      onStructureChange: options.onStructureChange,
      onProgrammaticRender: options.onProgrammaticRender,
    };
    sourceMode = false;
    textarea.hidden = true;
    textarea.classList.add('md-source-hidden');
    editor.hidden = false;
    bind();
  }

  return {
    init,
    loadFromMarkdown,
    getMarkdown,
    syncToTextarea,
    flushSync,
    scheduleSync,
    setSourceMode,
    isSourceMode,
    isComposing,
    isRenderComplete,
    isSyncComplete,
    activeEditSurface,
    getSelectionBlock,
    focusCaret: placeCaretIn,
    focusTypingAfterWidget,
    ensureTypingAfterWidget,
    transformCurrentBlock,
    toggleUnderline,
    applyTextColor,
    undo,
    redo,
    pushUndoPoint,
    preparePlainPaste,
    notifyBeforeExternalMutation,
    resetUndoHistory,
  };
})();

if (typeof window !== 'undefined') {
  window.MdWysiwyg = MdWysiwyg;
}