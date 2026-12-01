# 金粉知识库

本地知识库桌面应用（Electron + Markdown 文件即真相 + SQLite 全文索引）。

## 环境要求

- Node.js ≥ 18（仅开发、`npm run server` 或打包时需要）
- macOS 上编译 `better-sqlite3` 可能需要 [Xcode Command Line Tools](https://developer.apple.com/xcode/resources/)：`xcode-select --install`

## 安装桌面版（推荐）

从 [Releases 页面](https://github.com/EmilyQ/golddust/releases)下载对应平台的安装包(直链:[macOS dmg](https://github.com/EmilyQ/golddust/releases/download/v1.0.0/GoldDust-1.0.0-arm64.dmg) · [Windows 安装包](https://github.com/EmilyQ/golddust/releases/download/v1.0.0/GoldDust-Setup-1.0.0.exe)):

| 平台 | 文件 | 说明 |
|------|------|------|
| macOS (Apple Silicon) | `金粉知识库-<版本>-arm64.dmg` | 打开 dmg，把 **金粉知识库** 拖入「应用程序」 |
| Windows (64 位) | `金粉知识库 Setup <版本>.exe` | NSIS 安装向导，可按提示选安装目录 |

### 未签名应用首次打开

- **macOS**：因未做 Apple 公证，首次请 **右键「金粉知识库」→ 打开**（或 系统设置 → 隐私与安全性 → 仍要打开），之后可正常双击。
- **Windows**：SmartScreen 可能提示「未知发布者」→ 点 **仍要运行** 或 **更多信息 → 仍要运行**。

安装后数据写在用户目录（见「数据目录」），与开发版、纯 Web 版共用同一份数据。

应用图标见 `build/icon.png`（512×512）；**未做代码签名**，分发包仅限可信内网或自用。

![GoldDust 演示 — 对 Agent 说一句话,笔记自己出现](docs/demo.gif)

## 功能清单

| 能力 | 说明 |
|------|------|
| **多知识库** | 新建 / 重命名 / 删除 / 切换 |
| **层级笔记** | 树形父子、拖拽改 parent、循环检测 |
| **文档** | Markdown 双栏编辑与实时预览、行 gutter 格式菜单、附件、插图 |
| **多维表格** | `.table.md` 笔记类型，列类型、筛选、填充分列 |
| **画板** | 白板类笔记，块与自由排版 |
| **图表块** | Mermaid 图表插入与预览 |
| **流程图** | AntV X6 流程图块（离线 vendor 包在 `src/static/`） |
| **搜索与标签** | FTS5 全文搜、按库 / 全部库、标签过滤 |
| **导入 / 导出** | zip 整库备份恢复、Markdown 文件夹导入、笔记导出 Word / PDF |
| **回收站** | 删除先入回收站，可恢复或永久删除 |
| **历史版本** | 每次保存写入 `_history/`，可对比与回滚 |
| **置顶** | 笔记 pinned，树内优先展示 |
| **TOC** | 预览区标题目录导航 |
| **托盘常驻** | 关闭窗口退到托盘，可从托盘再次打开 |
| **Hermes / Agent** | 本地 REST API(默认 `127.0.0.1`)+ 直接读写数据目录 Markdown;接口契约见 `docs/AI-API.md` |

## 开发运行

```bash
npm install        # postinstall 会为 Electron 重编译 better-sqlite3
npm run bundle:diagram   # 流程图依赖从 node_modules 拷到 src/static（发版前也会跑）
npm start          # Electron 窗口（标题：金粉知识库）
npm run server     # 仅 Express，浏览器访问 http://127.0.0.1:3210
```

`better-sqlite3` 在 **系统 Node** 与 **Electron** 之间 ABI 不同。`npm start`、`npm run server`、`npm run dist` 会在必要时自动运行 `tools/ensure-abi.js` 重编译,匹配则秒过。**不必在两者之间手动 `npm rebuild`。**

单独检查：`npm run ensure-abi:node` / `npm run ensure-abi:electron`。

## 打包

```bash
npm run dist
```

依次执行：`bundle:diagram` → `ensure-abi:electron` → electron-builder（macOS `.dmg` + Windows NSIS `.exe`）→ `install-app-deps`。

在 macOS 上交叉打 Windows 包时，electron-builder 会下载所需工具，**首次较慢**。产物输出到 `dist/`。

## 数据目录

默认：`~/Documents/kb-data/`

- 环境变量覆盖：`KB_DATA_DIR=/path/to/dir npm start`
- 设置页可更换目录；偏好记在 `~/.kb-system/prefs.json`（**不**放在数据目录内，便于整夹迁移后重新指定路径）

默认端口 `3210`；被占用则 **+1** 重试，实际端口写入数据目录内 `config.json`，也可查 `GET /api/health`。

目录结构概要：

```
kb-data/
├── config.json
├── .index.db              # 可删，启动时自动重建
├── kb-<知识库名>/
│   ├── 笔记标题.md
│   └── 表格标题.table.md
├── _trash/                  # 回收站
└── _history/                # 笔记历史版本
```

## 迁移（换电脑 / 换路径）

1. **拷文件夹**：整份 `kb-data`（或自定义数据目录）复制到新机器任意路径。
2. **打开金粉知识库**：首次提示选目录时指向新路径；或在设置页修改数据目录。
3. **prefs**：新机用户名不同时，`~/.kb-system/prefs.json` 里旧绝对路径可能失效，在设置里重新指定即可。

`.index.db` 可不带，启动后会按 Markdown 重建。

## 备份与恢复

应用内 **设置 → 迁移与备份**：

- **导出 zip**：当前数据目录完整快照。
- **导入 zip**：解压覆盖到选定目录（操作前请自留副本）。
- **导入 Markdown 文件夹**：将现有 `.md` 树导入为知识库。

亦可直接复制整个 `kb-data` 文件夹,或使用 API:`GET /api/backup` 下载 zip、`POST /api/backup` 上传恢复(详见 `docs/AI-API.md`)。

## 接入 Agent（MCP）

仓库内置 **stdio MCP 服务**(零额外 npm 依赖),工具与语义契约一致(见 `docs/AI-API.md`):`list_kbs`、`list_notes`、`get_note`、`save_note`、`delete_note`、`search`、`get_tags`。与桌面应用共用 `src/store` 数据层;通过环境变量 `KB_DATA_DIR` 指定数据目录(默认 `~/Documents/kb-data`)。国产通用 Agent(CodeBuddy、DeepSeek Harness、WorkBuddy 等)可经 MCP、REST 或文件契约直接接入,配置示例见 `docs/AI-API.md` 的 Client Cookbook。

**Claude Desktop** — 编辑 `claude_desktop_config.json`：

```json
{
  "mcpServers": {
    "golddust": {
      "command": "node",
      "args": ["/绝对路径/kb-system/bin/golddust-mcp.js"],
      "env": {
        "KB_DATA_DIR": "/Users/你的用户名/Documents/kb-data"
      }
    }
  }
}
```

**Cursor** — 设置 → MCP → 添加服务器：

```json
{
  "mcpServers": {
    "golddust": {
      "command": "node",
      "args": ["/绝对路径/kb-system/bin/golddust-mcp.js"],
      "env": { "KB_DATA_DIR": "/Users/你的用户名/Documents/kb-data" }
    }
  }
}
```

**Hermes 等 MCP 客户端** — 同上：`node` + `bin/golddust-mcp.js` + 可选 `KB_DATA_DIR`。节点验收：`npm run spec-9k`。

## API

Base：`http://127.0.0.1:<port>/api`（端口见 `config.json` 或 `/api/health`）。

完整路由与 AI Agent 操作约定(搜索、建库、写笔记、表格等与自然语言映射)见 `docs/AI-API.md`。

## 测试(开发)

自动化验收套件(190 条 Playwright UI 用例 + MCP 协议测试 + 各里程碑 spec)随内部质量流水线维护,不随仓库分发。