# 发布物料(B 路线第一波)

## 1. Show HN(英文,Hacker News)

**Title:** Show HN: Agent-native local knowledge base (files as truth, agents write directly)

**Body:**

I quit cloud note tools after watching my knowledge sit in someone else's database — and AI features sold back to me as a paid add-on. So I built GoldDust: a local knowledge base where **AI agents are first-class citizens**.

The idea: your notes are plain Markdown files on disk. On top of that there's a small `AGENTS.md` semantic contract + a localhost REST API. Any agent — Hermes, Claude Code, Cursor, your script — can do knowledge ops in natural language: "save today's report to the Work KB", "organize my RAG notes", "find X". The agent writes real files, even while the app is closed; the app reconciles search indexes on next open.

It's also a complete human-facing app: WYSIWYG Markdown, multi-dimensional tables, Mermaid + drag-and-drop flowcharts, canvas blocks, FTS5 search, version history, trash, Word/Excel/PDF import-export. Electron + SQLite, ~190 automated Playwright UI tests.

Notable design choices:
- Files-as-truth: no proprietary format, no lock-in. grep/git/backups work on your data.
- The agent contract is a documented, stable spec — not an API key upsell. AI features are free forever, local forever.
- One person's daily driver (banking IT engineer), built with/for AI coding agents.

Looking for feedback especially from people building agent memory/RAG workflows: is "agent-native" the right frame for personal knowledge tools?

Links: https://github.com/EmilyQ/golddust (see AGENTS.md contract in repo, README available in 中文; demo GIF at the top of the README).

## 2. V2EX / Linux.do(中文)

**标题:** 受不了在线文档工具的 AI 收费和数据锁定,我做了个"AI 能直接读写"的本地知识库(GoldDust)

**正文:**

被在线文档工具伤过的人说两句:数据锁在别人服务器上,画流程图要单独付费,AI 操作不开放给 Agent,免费版还在清理用户。

于是有了 GoldDust 金粉知识库:本地 Electron 应用,笔记就是 Markdown 文件(文件即真相),但重点是 —— 它带一份 AGENTS.md 语义契约 + 本地 REST API,任何 AI Agent(Hermes/Claude Code/Cursor)可以用自然语言直接操作知识库:

- "把今天的日报存到工作知识库" → 真写文件(frontmatter+正文)
- "整理我的 RAG 笔记" → 读取→重组→写回
- 应用关着也能操作,打开时自动对齐索引

人类这边的功能也没缺:所见即所得 Markdown、多维表格(Excel 导入导出)、Mermaid 图表+拖拽流程图、画板、全文搜索、历史版本、回收站、Word/PDF 导入。全套 185 条 UI 自动化用例。

免费、买断制路线、不联网、无账号。想听大家意见:「Agent 原生」是不是个人知识库的下一个形态?

## 3. 发布检查单

- [x] 英文名定稿:**GoldDust**
- [x] gh auth login → 创建公开仓库 → push(https://github.com/EmilyQ/golddust)
- [x] Releases 上传 dmg/exe(附 SHA256):https://github.com/EmilyQ/golddust/releases/tag/v1.0.0
- [x] 录 30 秒 GIF:说一句"把今天的日报存到工作知识库",Agent 写入,应用内可见(docs/demo.gif,已过终审)
- [ ] Show HN 发帖(周二-周四 早上 美西时间)
- [ ] V2EX 分享发现 / Linux.do 资源分享 发帖
- [ ] 回帖跟进第一波反馈,收集进 GitHub Issues
