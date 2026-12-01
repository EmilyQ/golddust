# GoldDust AI Interface(智能体接入接口文档)

> 任何 AI Agent 都可以直接操作 GoldDust 知识库。本文档是完整的接入契约:文件格式、语义操作、REST API、MCP 协议、以及各类客户端(含国产通用 Agent)的接入方式。
> This document is the complete integration contract for AI agents: file formats, semantic operations, REST API, MCP protocol, and client setup (including domestic general-purpose agents).

---

## Part 1 · Access Layers(三层接入面)

GoldDust 为 Agent 提供三层接入,按客户端能力任选:

| Layer | 适用 | 说明 |
|-------|------|------|
| **1. 文件契约** | 任何能读写文件的 Agent | Markdown 文件即真相,直接读写数据目录,无需运行应用 |
| **2. REST API** | 任何能发 HTTP 的 Agent | 本地服务(`npm run server`),默认 `http://127.0.0.1:3210` |
| **3. MCP Server** | 支持 MCP 的客户端 | `node bin/golddust-mcp.js`,stdio 传输,协议 `2024-11-05`,零依赖 |

三层写的是同一份数据,可混用。应用没开时用文件层,应用开着时用 REST/MCP(索引自动同步)。

---

## Part 2 · File Contract(文件契约)

### 目录结构

```
~/Documents/kb-data/          # 数据目录(可用 KB_DATA_DIR 覆盖)
├── kb-<知识库名>/             # 每个知识库一个文件夹
│   ├── <笔记标题>.md          # 文档笔记
│   └── <标题>.table.md        # 多维表格笔记
├── _attachments/             # 附件(图片等)
├── _history/<note-id>/       # 历史版本快照
└── _trash/                   # 回收站
```

### 笔记文件格式(文档)

```markdown
---
id: <uuid>
title: <标题>
parent: <父笔记 id 或空>
tags: [a, b]
created: 'ISO8601'
updated: 'ISO8601'
---
正文 Markdown
```

### 表格文件格式(多维表格)

frontmatter 同上,另加 `type: table`;正文为一个 json 代码块:

````
```json
{"fields":[{"id":"f1","name":"名称","type":"text"}],
 "rows":[{"id":"r1","cells":{"f1":"值"}}]}
```
````

字段类型:`text` / `number` / `select` / `multiSelect` / `date` / `checkbox`

### 图表块(Mermaid)

正文里用标准 mermaid 代码围栏,应用会渲染为可编辑图表块:

````
```mermaid
flowchart TD
    A[开始] --> B[结束]
```
````

### Semantic Operations(语义操作映射)

Agent 按用户自然语言意图映射到文件操作:

| 用户说 | 动作 |
|--------|------|
| 把XX保存到XX知识库,标题XX | 建 `kb-库名/标题.md`(frontmatter+正文);库不存在先建文件夹 |
| 整理XX笔记/XX知识库 | 读取 → 重组结构/去重/归类 → 写回(updated 刷新) |
| 记一条XX | 当天日报文件追加,或建新笔记(视语境) |
| 查XX | 优先 REST `/api/search`;应用没开则 grep 数据目录 |
| 建个表/记录XX清单 | 建 `.table.md`(fields+rows) |

---

## Part 3 · REST API

服务启动:`npm run server`(或桌面应用自带)。端口见 `config.json`,默认 `3210`,仅绑定 `127.0.0.1`。

### Endpoints

| Method & Path | 说明 |
|---------------|------|
| `GET/POST /api/kbs`;`PATCH/DELETE /api/kbs/:kb` | 知识库增删改查 |
| `GET/POST /api/kbs/:kb/notes`;`GET/PUT/DELETE /api/notes/:id` | 笔记 CRUD。DELETE 默认移入回收站(响应含 trashed+movedChildren),`?purge=true` 真删;PUT 支持 pinned |
| `GET /api/trash`;`POST /api/trash/:id/restore`;`DELETE /api/trash/:id` | 回收站 |
| `GET /api/notes/:id/history`;`GET /api/notes/:id/history/:ts`;`POST .../restore` | 历史版本 |
| `GET /api/search?q=&kb=&tag=`;`GET /api/tags?kb=` | 全文搜索 / 标签 |
| `POST /api/kbs/:kb/tables`;`GET/PUT /api/tables/:id` | 多维表格 |
| `POST/PUT/DELETE /api/tables/:id/rows[/:rid]` | 表格行 |
| `POST /api/backup(?target=)`;`POST /api/import/markdown {path}` | 备份 / 导入 |
| `POST /api/index/rebuild`;`GET /api/settings` | 索引 / 设置 |

注意:query 参数必须 URL 编码(curl 用 `--get --data-urlencode`)。

### Examples(curl)

```bash
# 建库 + 存笔记
curl -X POST http://127.0.0.1:3210/api/kbs -d '{"name":"工作"}'
curl -X POST http://127.0.0.1:3210/api/kbs/%E5%B7%A5%E4%BD%9C/notes \
  -H 'Content-Type: application/json' \
  -d '{"title":"2026-11-30 日报","content":"今天完成了开源发布。","tags":["日报"]}'

# 搜索(query 必须 URL 编码)
curl --get --data-urlencode "q=日报" http://127.0.0.1:3210/api/search

# 改笔记 / 删笔记(进回收站)
curl -X PUT http://127.0.0.1:3210/api/notes/<id> -H 'Content-Type: application/json' -d '{"content":"更新后的正文"}'
curl -X DELETE http://127.0.0.1:3210/api/notes/<id>
```

---

## Part 4 · MCP Server

零依赖 Node 实现,协议版本 `2024-11-05`,`serverInfo.name = GoldDust`。任何支持 MCP 的客户端即可接入。

### Tools

| Tool | 参数 | 说明 |
|------|------|------|
| `list_kbs` | — | 知识库列表(名称+笔记数) |
| `list_notes` | `kb`, `parent?` | 笔记列表(id/title/parent/tags/updated) |
| `get_note` | `id` 或 `kb`+`title` | 读取 frontmatter+正文 |
| `save_note` | `kb`, `title`, `content`, `parent?`, `tags?` | 按标题建/改(库不存在自动建) |
| `delete_note` | `id`, `purge?` | 默认移入回收站;`purge=true` 真删 |
| `search` | `q`, `kb?`, `tag?` | 全文搜索 |
| `get_tags` | `kb?` | 标签列表(含计数) |

### Client configuration(通用 mcpServers 配置)

适用于 Claude Desktop / Cursor / **CodeBuddy** 及其他兼容 MCP 的客户端:

```json
{
  "mcpServers": {
    "golddust": {
      "command": "node",
      "args": ["/absolute/path/to/golddust/bin/golddust-mcp.js"],
      "env": { "KB_DATA_DIR": "/Users/you/Documents/kb-data" }
    }
  }
}
```

配置文件位置因客户端而异(见各客户端的 MCP 文档);参数语义一致:**command + args 指向本仓库 bin/golddust-mcp.js,env 传数据目录**。

---

## Part 5 · Client Cookbook(含国产通用 Agent)

按客户端能力对号入座:

### A. 支持 MCP 的客户端(CodeBuddy、Cursor、Claude 系等)
用 Part 4 的 mcpServers 配置即可,七个工具直接可用。协议为 MCP 标准 `2024-11-05`(经协议级自动化测试验证);若客户端要求更高协议版本,以客户端文档为准,tools 语义不变。

### B. 能执行 shell / HTTP 的 Agent 框架(DeepSeek Harness、WorkBuddy、自研框架等)
两种等价路径任选:
1. **REST**:起服务后按 Part 3 发 HTTP(适合长驻工作流);
2. **文件直读写**:按 Part 2 的文件契约直接读写数据目录(适合离线/无服务场景,应用下次打开自动对齐索引)。

给 Agent 的系统提示词可以直接粘贴本文 **Part 2 的语义操作映射 + 文件格式**(即"操作提示词块"),Agent 即可按自然语言意图落盘。

### C. 纯对话、无工具的 Agent
建议用户改用 A/B 类接入;GoldDust 不做云端中转,数据始终在本地。

### 兼容性承诺
- 接口层:文件契约、REST、MCP 三者写同一份数据,行为一致;
- MCP 实现零依赖、无网络调用,可被任何能 spawn 子进程的客户端拉起;
- 机器上装了 Node.js ≥ 18 即可运行全部接入层(纯 Web/服务模式无需 Electron)。

---

## 安全边界(Safety)

- 服务仅绑定 `127.0.0.1`,不对局域网开放;
- 删除笔记默认进回收站(`purge` 才真删);删除会级联上移子级;
- Agent 只应读写数据目录内的文件;应用代码不接受运行时写入。
