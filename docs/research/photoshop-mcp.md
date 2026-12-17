# photoshop-mcp: what we can learn (2026-12-16)

[alisaitteke/photoshop-mcp](https://github.com/alisaitteke/photoshop-mcp) (MIT, TypeScript; ~1.1 k stars on
2026-12-16): an MCP server for Photoshop through ExtendScript (AppleScript `do javascript` on macOS, COM on Windows),
an optional UXP bridge for Neural Filters, 128 tools (111 atomic + 17 recipes), 23 MCP prompts, and a browser chat
app in the same npm package. Read from its README, `docs/architecture.md`, `docs/prompt-layer.md`,
`docs/standalone-ui.md`, `src/core/tool-annotations.ts`, `src/errors/envelope.ts`, `src/apps/`, `src/feedback/`,
`src/platform/install-font.ts`, `docs/anonymous-usage-analytics.md`.

## Already on par

Typed error codes (ours also carry `ran`), recipes, MCP prompts (we register 2), a Claude Code plugin with skills, a
Claude Desktop bundle, the MCP Registry, README translations, CONTRIBUTING / SECURITY / issue templates, never
launching the app on a health check.

## Worth taking (on the [roadmap](../roadmap.md#next-010-from-photoshop-mcp-2026-12-16))

Shipped in 0.9.1 (2026-12-17): tool annotations, next step in errors, update notice, one-click install with a Cursor
plugin. The rest is on the roadmap for 0.10 or later.

| Idea | Theirs | For us |
|------|--------|--------|
| Tool annotations | every tool: read-only / destructive / idempotent / open-world | clients can auto-approve read-only tools; costs tool-list bytes |
| Next step in errors | `suggested_next_tool` (+ args) per error code | `next` per code, next to `ran` |
| Update notice | a block in replies when npm has a newer version | `status` / `doctor`, once a day |
| One-click install | Cursor and VS Code deeplink badges; a Cursor plugin manifest with icon and skills | same |
| Prompts for every recipe | 16 recipe prompts 1:1 with recipe tools (a check keeps them in step) + 7 guide prompts | our recipes and guides as prompts |
| Preview as an MCP App | `ui://photoshop/preview`: the user sees the JPEG, the model doesn't; buttons run export recipes | fewer image tokens |
| Capabilities | `get_capabilities`: version-aware features | Illustrator 29 / 31 differences, platform limits |
| Font install | a `.ttf` / `.otf` into the user font folder (macOS, Windows) | opt-in, after `preflight missing_font` |
| Action plan (chat app) | one planning call, direct execution, re-plan failed steps ≤ 3× | panel chat |
| Instant routing (chat app) | a small model routes safe one-liners to a tool with no LLM call | panel: plain matching |
| Generative | Firefly fill / remove / expand through `executeAction` | spike: is Illustrator's Firefly scriptable? |

## Not taking

- **Analytics on by default** (CPU model, uptime, locale, MCP client, tool counts; opt-out): not how we treat users' data.
- **128 tools**: our tool-list budget points the other way; recipes and prompts cover the same need.
- **Feedback nudge** injected into tool replies: too pushy for a production tool.
