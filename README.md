# GoldDust Knowledge Base (金粉知识库)

**Agent-native local knowledge base.** Your notes are plain Markdown files on your own disk. AI agents are first-class citizens — they can read, write, search and organize your knowledge directly, through a semantic contract, no cloud required.

> 中文文档见 [README.zh-CN.md](README.zh-CN.md)。

![GoldDust demo — speak to your agent, the note appears](docs/demo.gif)

## Why another note app?

Because the era of "a human types, a human reads" is ending. Cloud knowledge tools keep your data in their proprietary silos and sell AI back to you as an annual add-on. Desktop note apps treat AI as a plugin you assemble yourself.

GoldDust takes the opposite bet:

- **Files are the truth.** Everything is Markdown on disk (`~/Documents/kb-data`). No proprietary format, no lock-in. Agents (and git, grep, backups) operate on your data directly.
- **AI is built into the bone, not bolted on.** A semantic contract ([docs/AI-API.md](docs/AI-API.md)) + a local REST API + a stdio MCP server mean any agent — Hermes, Claude Code, Cursor, CodeBuddy, DeepSeek Harness, or your own script — can perform knowledge operations in natural language: *"Save today's report to the Work KB"*, *"Organize my RAG notes"*, *"Find everything about X"*.
- **Pay once (or not at all), live forever.** Local-first, offline-capable, no subscription for AI features.

## Feature highlights

| Area | What's inside |
|------|---------------|
| Documents | Markdown WYSIWYG + live preview, gutter format menu, TOC, pinned notes |
| Multi-dimensional tables | 6 field types, filter/sort, fill-handle series, Excel import/export |
| Diagrams | Mermaid charts (flowchart/sequence/mindmap/gantt/state) + drag-and-drop X6 flowcharts |
| Canvas | Freehand whiteboard blocks, searchable text |
| Search | SQLite FTS5 full-text search across knowledge bases, tag filters |
| Data safety | Trash + restore, per-note version history (50 snapshots), zip backup/restore |
| Import / Export | Word → editable docs, Excel → tables, PDF/images as attachments, folder import |
| Agent interface | Semantic ops + REST API + MCP server (see [docs/AI-API.md](docs/AI-API.md)) |

## The agent-native contract

The contract ([docs/AI-API.md](docs/AI-API.md)) is a short, stable spec that lets an agent map natural language to real file operations:

```
"Save X to the Work KB, title Y"   → create kb-work/Y.md (frontmatter + body)
"Organize my RAG notes"            → read → restructure/dedupe → write back
"Build me a table for tracking X"  → create X.table.md (typed fields + rows)
"Find X"                           → GET /api/search (or grep the data dir when the app is closed)
```

Notes are plain Markdown with YAML frontmatter. Tables are Markdown + a JSON block. An agent can operate the whole knowledge base **even while the app is not running** — the app reconciles indexes on next open. Full reference & client cookbook (MCP / REST / direct file access, incl. domestic general-purpose agents): [docs/AI-API.md](docs/AI-API.md).

## Quickstart

**Desktop install** — download the installer from the [Releases page](https://github.com/EmilyQ/golddust/releases) (direct: [macOS .dmg](https://github.com/EmilyQ/golddust/releases/download/v1.0.0/GoldDust-1.0.0-arm64.dmg) · [Windows Setup .exe](https://github.com/EmilyQ/golddust/releases/download/v1.0.0/GoldDust-Setup-1.0.0.exe)), or build from source:

```bash
npm install
npm start        # Electron desktop app
npm run server   # headless REST server
```

> The automated test suite (190 Playwright UI cases + MCP protocol tests) runs in our internal quality pipeline and is not shipped in this repo.

Data lives in `~/Documents/kb-data` (overridable via `KB_DATA_DIR`) — copy that folder to migrate machines.

## Connect an agent (MCP)

GoldDust ships a **stdio MCP server** (no extra npm packages): seven tools aligned with the semantic contract (`list_kbs`, `list_notes`, `get_note`, `save_note`, `delete_note`, `search`, `get_tags`). Data uses the same store layer as the desktop app; point `KB_DATA_DIR` at your knowledge-base folder.

**Claude Desktop** — add to `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "golddust": {
      "command": "node",
      "args": ["/absolute/path/to/kb-system/bin/golddust-mcp.js"],
      "env": {
        "KB_DATA_DIR": "/Users/you/Documents/kb-data"
      }
    }
  }
}
```

**Cursor** — Settings → MCP → add server (or edit MCP config):

```json
{
  "mcpServers": {
    "golddust": {
      "command": "node",
      "args": ["/absolute/path/to/kb-system/bin/golddust-mcp.js"],
      "env": { "KB_DATA_DIR": "/Users/you/Documents/kb-data" }
    }
  }
}
```

**Hermes / other MCP clients** — same pattern: `command` = `node`, `args` = path to `bin/golddust-mcp.js`, optional `env.KB_DATA_DIR`. Run headless checks with `npm run spec-9k`.

## Architecture

Electron + plain Markdown as source of truth + SQLite FTS5 for search. The editor, table engine, diagram renderer and agent API are all local. No telemetry, no account, works offline.

## Status & roadmap

Honest status: built and used daily by a working engineer (banking IT), 190 automated UI tests green, unsigned binaries (right-click → Open on first macOS launch).

- [x] Files-as-truth + agent semantic contract + REST API + MCP server
- [x] **MCP server** — connect from MCP-capable clients (Claude, Cursor, CodeBuddy, …) with zero glue code
- [ ] Write integrity guarantees (atomic writes, snapshots, corruption detection)
- [ ] Public roadmap & plugin API

## License

MIT (see [LICENSE](LICENSE)).
