<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/brand/hero-dark.svg">
    <img alt="Chandelier — light up Illustrator for AI agents" src="docs/assets/brand/hero-light.svg" width="100%">
  </picture>
</h1>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-0F1B2D"></a>
  <a href="https://www.npmjs.com/package/chandelier-mcp"><img alt="npm" src="https://img.shields.io/npm/v/chandelier-mcp?color=0F1B2D"></a>
  <img alt="macOS and Windows" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-0F1B2D">
  <img alt="Adobe Illustrator 2025+" src="https://img.shields.io/badge/Illustrator-2025%2B-0F1B2D">
  <img alt="MCP server" src="https://img.shields.io/badge/MCP-server-0F1B2D">
  <a href="https://glama.ai/mcp/servers/acidka/chandelier"><img alt="Chandelier MCP server on Glama" src="https://glama.ai/mcp/servers/acidka/chandelier/badges/score.svg"></a>
  <a href="https://mcpservers.org/servers/acidka/chandelier"><img alt="Listed on mcpservers.org" src="https://mcpservers.org/badge.svg"></a>
  <a href="https://ko-fi.com/acidka"><img alt="Support on Ko-fi" src="https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.uk.md">Українська</a> · <b>简体中文</b> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a> · <a href="README.es.md">Español</a> · <a href="README.pt-BR.md">Português</a> · <a href="README.de.md">Deutsch</a> · <a href="README.fr.md">Français</a>
</p>

<p align="center">
  <a href="#quick-start"><b>快速开始</b></a> ·
  <a href="#features"><b>功能</b></a> ·
  <a href="#what-you-can-ask"><b>可以让它做什么</b></a> ·
  <a href="#chandelier-panel"><b>Chandelier 面板</b></a> ·
  <a href="#how-it-works"><b>工作原理</b></a> ·
  <a href="#status"><b>状态</b></a>
</p>

> 本文译自英文 [README](README.md)；如有出入，以英文版为准。项目文档为英文。

**Chandelier** 是一个 [MCP](https://modelcontextprotocol.io) 服务器，让 AI 智能体（Claude Code、Claude Desktop、Cursor、Codex…）在
**Adobe Illustrator** 中既能动手，也能看见。它们制作可直接印刷的文档、编辑、查看结果、修正并导出。凭借一个持久连接，
每次调用只需**约 5 毫秒，而不是约 330 毫秒**，整页内容只需**一次调用**。

<p align="center">
  <img alt="演示：Claude 通过 Chandelier 在 Illustrator 中制作 12 页 2027 年挂历，自行检查、修正标题颜色并导出 PDF/X-4" src="docs/assets/readme/demo-calendar.gif" width="100%">
</p>

> *Chandelier* 在乌克兰语中是 *люстра*（吊灯），而乌克兰设计师把 Illustrator 叫作「люстра」。

<a id="features"></a>
## 功能

<table>
  <tr>
    <td width="50%"><b>⚡ 快</b><br>每次调用约 5 毫秒，一个 <code>batch</code> 最多 1 000 步</td>
    <td width="50%"><b>👀 会检查自己的结果</b><br>渲染页面，与参考图对比，并列出每一处差异</td>
  </tr>
  <tr>
    <td width="50%"><b>🖨️ 可直接印刷</b><br>CMYK、真实出血、专色、陷印、PDF/X-4，以及细致的 <code>preflight</code></td>
    <td width="50%"><b>📐 34 种印刷品</b><br>名片、小册子、折页、横幅、模切贴纸：一次调用即可正确设置</td>
  </tr>
  <tr>
    <td width="50%"><b>🌿 图像转矢量</b><br><code>scene</code> 把图片变成带全局色板、干净可编辑的形状</td>
    <td width="50%"><b>🏭 批量生产</b><br>CSV 每行一个文件，整个文件夹同样修改，颜色统一到品牌色板</td>
  </tr>
  <tr>
    <td width="50%"><b>🧰 完整脚本能力</b><br>工具不够时，可用带辅助库和现成配方的 ExtendScript</td>
    <td width="50%"><b>🛟 安全设计</b><br>绝不碰没被要求修改的文档；失败的调用会自行清理</td>
  </tr>
</table>

**[全部功能 →](docs/i18n/zh-CN/features.md)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/speed-dark.svg">
  <img alt="Bar charts: overhead per call 150 ms (ExtendScript files), 330 ms (ie3 MCP), 5 ms (Chandelier); design from an image 2.5, 5.0 and 1.2 min; 12-page calendar 2.7, 21.4 and 2.0 min" src="docs/assets/readme/speed-light.svg" width="100%">
</picture>

<p align="center"><sub>相同任务，全新的 Claude 智能体，2026-11-22。<a href="docs/i18n/zh-CN/features.md#why">具体数字</a> · <a href="docs/research/benchmarks.md">每次运行及注意事项</a></sub></p>

<a id="quick-start"></a>
## 快速开始

**需要：** macOS 或 Windows 11，正在运行的 Adobe Illustrator 2025 或更高版本；除 Claude Desktop 外都需要 Node.js 22.15 或更高版本。

**Claude Code — 插件（推荐）：** MCP 服务器、Illustrator 技能以及 `/ai-preview` 和 `/ai-preflight` 命令。

```
/plugin install chandelier --marketplace acidka/chandelier
```

**Claude Desktop：** 从 [releases](https://github.com/acidka/chandelier/releases) 下载 `chandelier-<version>.mcpb`
并打开（或 **Settings → Extensions → Install extension**）。它自带依赖，运行在 Claude Desktop 内置的 Node 上。

**Cursor 和 VS Code — 一键安装：** [![Install in Cursor](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=chandelier&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsImNoYW5kZWxpZXItbWNwIl19) [![Install in VS Code](https://img.shields.io/badge/Install%20in-VS%20Code-0098FF)](https://vscode.dev/redirect/mcp/install?name=chandelier&config=%7B%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22chandelier-mcp%22%5D%7D)

**任意 MCP 客户端 — 仅服务器：**

```json
{ "mcpServers": { "chandelier": { "command": "npx", "args": ["-y", "chandelier-mcp"] } } }
```

在 Windows 上请使用 `"command": "cmd", "args": ["/c", "npx", "-y", "chandelier-mcp"]`：Windows 只有 `npx.cmd`。
插件和 Claude Desktop 包会自行处理。

**确认能用**（Illustrator 已打开）：`npx -y chandelier-mcp try` 几秒内在新文档里做一张小测试卡片并保持打开
（`--launch` 会先启动 Illustrator）。

**[安装指南](docs/setup.md)**（英文）：权限、Windows、Codex 及其他智能体、Illustrator 技能、精简工具列表、日志、故障排除、从源码构建。

<a id="what-you-can-ask"></a>
## 可以让它做什么

> 把 `poster.png` 里的海报重建为可编辑的 CMYK A3 文档，出血 3 mm，使用全局色板和段落样式，并导出 PDF/X-4。

> 做一份 2027 年挂历：12 页 A4 横版，周一开始，ISO 周数，周末用红色。

> 对打开的文档做印前检查，修好所有错误，并告诉我改了什么。

> 为 `attendees.csv` 的每一行做一张证书，每人导出一个以其姓名命名的 PDF。

<a id="chandelier-panel"></a>
## Chandelier 面板

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/panel-dark.png">
  <img alt="Illustrator 中的 Chandelier 面板，三个标签页：与智能体聊天、历史会话、连接状态" src="docs/assets/readme/panel-light.png" width="100%">
</picture>

不离开 Illustrator 就能与智能体对话。选中某物，写「把这个改成红色」，它就只改那一处。可以附上截图，为每个文档保留单独的会话，搭配 Claude Code、Codex 或你自己的智能体使用，支持九种语言。macOS；Windows 需要 x64 版 Illustrator。

**[安装方法与全部功能 →](docs/i18n/zh-CN/panel.md)**

<a id="tools"></a>
## 工具

**36 个工具**（加上面板为 37 个），从 `create_text` 到 `preflight`；每个修改文档的工具也都可以作为 `batch` 中的一步。

[分组列表](docs/i18n/zh-CN/features.md#tools) · [API reference（含示例）](docs/api/README.md) · [Agent guide](docs/agent-guide.md)

<a id="how-it-works"></a>
## 工作原理

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/readme/how-it-works-dark.svg">
  <img alt="How a call travels: AI agent ⇄ MCP ⇄ Chandelier server (Node.js) ⇄ bridge (macOS JXA, Windows COM or the panel's socket) ⇄ Adobe Illustrator with the AIA runtime; previews, differences and preflight results go back to the agent" src="docs/assets/readme/how-it-works-light.svg" width="100%">
</picture>

每次工具调用都变成一个 Apple event（macOS）或 COM 调用（Windows），执行一条运行时命令；Illustrator 重启后运行时会自动
重新加载。在面板模式下，同样的命令经由面板传递（每次约 1.6 毫秒），面板还会把你的选择和输入推送给服务器。架构与决策：
[plan](docs/plan.md)。

<a id="status"></a>
## 状态

**0.13.1**（2027-01-02），支持 macOS 和 Windows：npm、MCP Registry、Claude Code 和 Cursor 插件、Claude Desktop 包。

[更新内容](CHANGELOG.md) · [路线图](docs/roadmap.md) · [全部文档](docs/README.md) · [参与贡献](CONTRIBUTING.md) (英文)

<a id="support"></a>
## 支持

Chandelier 免费开源，利用业余时间开发。如果它为你在 Illustrator 中节省了时间，欢迎在 Ko-fi 上请我喝杯咖啡：

<a href="https://ko-fi.com/acidka"><img alt="Support me on Ko-fi" src="https://storage.ko-fi.com/cdn/kofi3.png?v=6" height="40"></a>

感谢 [ChiayenGu](https://github.com/ChiayenGu) 带来的面板新设计、会话、图片附件和 Codex 桥接（[#1](https://github.com/acidka/chandelier/pull/1)、[#4](https://github.com/acidka/chandelier/pull/4)），以及 [cbnwtzvgf4-oss](https://github.com/cbnwtzvgf4-oss) 来自生产流水线的实测报告（[#2](https://github.com/acidka/chandelier/issues/2)、[#3](https://github.com/acidka/chandelier/issues/3)、[#5](https://github.com/acidka/chandelier/issues/5)）。

<a id="licence"></a>
## 许可

代码：[MIT](LICENSE)。徽标和题图不在 MIT 许可范围内：见 [brand](docs/brand.md#licence)。Adobe 和 Illustrator 是
Adobe Inc. 的商标；本项目与 Adobe 无关，也未获其认可。
