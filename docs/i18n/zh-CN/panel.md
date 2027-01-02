# Chandelier 面板

[← README](../../../README.zh-CN.md) · [英文版](../../panel.md)

Illustrator 内的面板，让你和智能体并肩处理同一个文档。macOS；Windows 上需要 x64 版 Illustrator。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/readme/panel-dark.png">
  <img alt="Illustrator 中的 Chandelier 面板，三个标签页：与智能体聊天、历史会话、连接状态" src="../../assets/readme/panel-light.png" width="100%">
</picture>

- **聊天** — 在 Illustrator 中给智能体写消息。选中某物时，「把这个改成红色」指的就是选中内容：智能体随消息拿到对象
  ID，只修改它们。回答显示在面板中。
- **图片附件** — 点击图片按钮选图，或在输入框里粘贴截图。发送前可以预览和添加文字批注，发送后可在历史会话里查看。
- **Codex** — 安装 Codex CLI 后，在面板的「状态」页选择 Codex，即可启动本机桥接。面板消息会带着当前选区和附图启动 Codex 任务。[桥接设置](../../panel-plan.md#codex-bridge)。
- **其他智能体** — 任何 MCP 客户端都能通过 `events` 工具的循环回复面板消息，附 JavaScript 和 Python 示例。[自己编写面板桥接](../../panel-bridge.md)。
- **会话 / 语言** — 点击 `+` 新建会话，或在「会话」里打开历史对话继续聊；面板支持本 README 的九种语言：默认跟随 Illustrator 的语言，可在「状态」中切换。
- **事件** — 智能体能看到你选中了什么、哪个文档在前面、你何时保存，并且可以等你。
- **唤醒** — 借助 Claude Code 的 [channels](https://code.claude.com/docs/en/channels)，面板中的消息会唤醒空闲的会话。

**[安装与设置](../../panel.md#set-up)** (英文).
