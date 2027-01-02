# Chandelier panel

[← README](../README.md)

A panel inside Illustrator, so you and the agent work on the same document side by side. macOS; on Windows it needs
x64 Illustrator (Illustrator on Windows ARM loads only Adobe's own panels).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/panel-dark.png">
  <img alt="The Chandelier panel in Illustrator, three tabs: the chat with the agent, earlier sessions, and the connection status" src="assets/readme/panel-light.png" width="100%">
</picture>

- **Chat** — write to the agent from Illustrator. With something selected, "make this red" means the selection: the
  agent gets the item ids with your message and changes exactly those. It answers in the panel; a line under the chat
  shows whether it has read your message, is thinking, or is working in Illustrator. Send with the arrow or ⌘/Ctrl+Enter.
- **Image attachments** — click the image button or paste a screenshot into the message box. Preview it before sending and see it again in the conversation history.
- **Sessions / language** — use `+` to start a separate conversation or **Sessions** to continue an earlier one.
  The panel speaks nine languages (Illustrator's language by default; change it under **Status**).
- **Events** — the agent can see what you select, which document is in front and when you save, and wait for you
  ("select the headline and I'll fix it").
- **Wake-up** — with Claude Code [channels](https://code.claude.com/docs/en/channels) (research preview), a message in
  the panel wakes an idle session; no need to ask the agent to listen first.
- **Codex** — with Codex CLI installed, choose Codex in the panel’s Status tab to start the local bridge. Panel messages
  start a Codex run with the current selection and any attached image. [Codex bridge setup](panel-plan.md#codex-bridge).
- **Other agents** — any MCP client can answer panel messages: a loop over the `events` tool, with examples in
  JavaScript and Python. [Writing your own panel bridge](panel-bridge.md).

## Set up

For Claude Code:

1. `npx chandelier-mcp install-panel`, restart Illustrator, then **Window → Extensions → Chandelier**. After that the
   panel opens by itself whenever Illustrator starts (a hidden starter extension opens it: Illustrator 31 ignores
   the usual auto-open setting).
2. Add the server in panel mode — pick one:
   - *Listening* (any MCP client): `claude mcp add chandelier-panel -e CHANDELIER_TRANSPORT=panel -- npx -y chandelier-mcp`,
     then tell the agent: "I'll write to you from the Chandelier panel."
   - *Wake-up* (Claude Code channels): add `-e CHANDELIER_CHANNEL=1` to that command and always start Claude Code with
     `claude --dangerously-load-development-channels server:chandelier-panel`. Started without that flag, the session
     doesn't receive panel messages (the panel then keeps showing "Message sent…").
3. Write in the panel's **Chat** tab. The **Status** tab shows the connection and lets you pause sharing your selection.

After an external display is plugged in or out, CEP on macOS can draw the panel twice too large; since 0.9.0 the panel
notices and reopens itself, keeping an unsent message. If it still looks wrong, close it and open it again from
Window > Extensions > Chandelier.

The panel is unsigned, so the installer allows unsigned panels for your user (Adobe's `PlayerDebugMode`);
`npx chandelier-mcp install-panel --uninstall` removes the panel. Without `CHANDELIER_TRANSPORT=panel` nothing
changes. How it was tested and its limits: [panel plan](panel-plan.md).
