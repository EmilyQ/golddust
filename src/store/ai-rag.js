'use strict';

const aiConfig = require('./ai-config');

const SYSTEM_PROMPT =
  '你是知识库问答助手。只能根据用户提供的「知识库摘录」作答；若摘录中没有依据，明确说不知道，不要编造。' +
  '回答请用简体中文，条理清晰，并在正文中用《标题》形式标注信息来源。';

const NOTE_BODY_MAX = 3500;

function trimBody(text) {
  const s = String(text || '').trim();
  if (s.length <= NOTE_BODY_MAX) return s;
  return s.slice(0, NOTE_BODY_MAX) + '\n…（内容已截断）';
}

function buildContextBlock(sources) {
  if (!sources.length) {
    return '（未检索到与问题相关的笔记，请基于空上下文作答：说明知识库中暂无相关内容。）';
  }
  return sources
    .map((s, i) => {
      const tags = (s.tags || []).length ? `\n标签: ${s.tags.join(', ')}` : '';
      return (
        `【摘录 ${i + 1}】\n` +
        `标题: ${s.title}\n` +
        `知识库: ${s.kb}\n` +
        `笔记 id: ${s.id}${tags}\n` +
        `正文:\n${trimBody(s.content)}\n`
      );
    })
    .join('\n');
}

function buildMessages({ question, sources, history }) {
  const context = buildContextBlock(sources);
  const messages = [{ role: 'system', content: SYSTEM_PROMPT }];
  const hist = Array.isArray(history) ? history : [];
  for (const turn of hist.slice(-8)) {
    const role = turn && turn.role === 'assistant' ? 'assistant' : turn && turn.role === 'user' ? 'user' : null;
    const content = turn && turn.content != null ? String(turn.content) : '';
    if (role && content.trim()) messages.push({ role, content: content.trim() });
  }
  messages.push({
    role: 'user',
    content:
      `以下是从知识库检索到的内容，仅供作答参考：\n\n${context}\n\n` +
      `用户问题：${String(question || '').trim()}`,
  });
  return messages;
}

function pickSources(store, question, options = {}) {
  const topK = options.topK || 5;
  const kb = options.kb || undefined;
  const hits = store.search({ q: question, kb });
  const out = [];
  const seen = new Set();
  for (const h of hits) {
    if (seen.has(h.id)) continue;
    seen.add(h.id);
    let note;
    try {
      note = store.getNote(h.id);
    } catch {
      note = null;
    }
    if (!note) continue;
    out.push({
      id: h.id,
      kb: h.kb,
      title: note.title || h.title || '',
      content: note.content || '',
      tags: note.tags || [],
    });
    if (out.length >= topK) break;
  }
  return out;
}

async function callChatCompletions({ baseURL, apiKey, model, messages, timeoutMs = 90000, fetchImpl }) {
  const fetchFn = fetchImpl || globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    const err = new Error('当前环境不支持 fetch');
    err.status = 500;
    throw err;
  }
  const url = aiConfig.chatCompletionsUrl(baseURL);
  const ac = AbortSignal.timeout(timeoutMs);
  let res;
  try {
    res = await fetchFn(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.2,
      }),
      signal: ac,
    });
  } catch (e) {
    const err = new Error(
      e && e.name === 'TimeoutError' ? '请求超时，请检查网络或接口地址' : '无法连接大模型接口，请检查 baseURL 与网络'
    );
    err.status = 502;
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const hint =
      (data.error && (data.error.message || data.error.code)) ||
      data.message ||
      `接口返回 ${res.status}`;
    const err = new Error(
      res.status === 401 || res.status === 403
        ? 'API Key 无效或无权访问，请在设置中检查 AI 配置'
        : String(hint)
    );
    err.status = res.status >= 400 && res.status < 500 ? 400 : 502;
    throw err;
  }
  const text =
    data.choices &&
    data.choices[0] &&
    data.choices[0].message &&
    data.choices[0].message.content != null
      ? String(data.choices[0].message.content)
      : '';
  if (!text.trim()) {
    const err = new Error('大模型未返回有效内容');
    err.status = 502;
    throw err;
  }
  return text.trim();
}

function mockAnswer(question, sources) {
  const q = String(question || '').trim();
  if (!sources.length) {
    return `（模拟回答）知识库中未找到与「${q}」相关的内容，因此无法作答。`;
  }
  const titles = sources.map((s) => `《${s.title}》`).join('、');
  return `（模拟回答）根据 ${titles}：这是关于「${q}」的检索摘要，正式环境会由大模型综合摘录生成答案。`;
}

async function askLibrary(store, body, options = {}) {
  const question = String((body && body.question) || '').trim();
  if (!question) {
    const err = new Error('请输入问题');
    err.status = 400;
    throw err;
  }
  const kb = body && body.kb != null ? String(body.kb) : undefined;
  const history = body && body.history;
  const sources = pickSources(store, question, { kb, topK: options.topK || 5 });
  const messages = buildMessages({ question, sources, history });

  if (options.mock || process.env.KB_AI_MOCK) {
    return {
      answer: mockAnswer(question, sources),
      sources: sources.map(({ id, kb: kbName, title }) => ({ id, kb: kbName, title })),
      mock: true,
    };
  }

  if (!aiConfig.isAiConfigured()) {
    const err = new Error('请先在「设置 → AI 设置」中配置大模型接口');
    err.status = 400;
    throw err;
  }
  const raw = aiConfig.readAiRaw();
  const apiKey = aiConfig.getApiKey();
  const answer = await callChatCompletions({
    baseURL: raw.baseURL,
    apiKey,
    model: raw.model,
    messages,
    fetchImpl: options.fetchImpl,
  });
  return {
    answer,
    sources: sources.map(({ id, kb: kbName, title }) => ({ id, kb: kbName, title })),
  };
}

module.exports = {
  SYSTEM_PROMPT,
  buildContextBlock,
  buildMessages,
  pickSources,
  askLibrary,
  callChatCompletions,
  mockAnswer,
};