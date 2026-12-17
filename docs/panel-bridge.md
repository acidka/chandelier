# Writing your own panel bridge

How an agent other than Claude Code or Codex receives the designer's messages from the Chandelier panel's **Chat**
and answers them. Claude Code uses channels and Codex uses `chandelier-mcp codex-bridge`
([panel plan](panel-plan.md)). Any other runtime talks to the same MCP server that it already uses for `run_script`
and `batch`, through the `events` tool ([reference page](api/events.md); the whole tool contract with requests and
responses: [API reference](api/README.md)). Examples below are in JavaScript and Python. Written 2026-12-12 for 0.8.8
(issue #3); checked against 0.9.1 (2026-12-17): the `events` contract is unchanged, and since 0.9.0 an error reply is
JSON `{error, code, ran, next?, …}` ([errors](api/README.md#errors)), so branch on `code` rather than the text.

## The setup

1. The panel is installed and open in Illustrator (`npx chandelier-mcp install-panel`, then **Window → Extensions →
   Chandelier**). It writes `~/.chandelier/panel.json` (port and token), and the MCP server finds it there.
2. One **long-lived** `chandelier-mcp` process started with `CHANDELIER_TRANSPORT=panel`. The `events` tool exists only
   in that mode. The process keeps the event log in memory (last 200 events), so it must keep running between calls.
   A one-shot process per request would never see the messages that arrive between its runs.
3. In the panel's **Status** tab, **Local assistant** is **Automatic**. With Automatic, a message goes to every
   connected client. If Codex or Claude Code is picked, it goes only to that assistant's latest connection, and your
   bridge gets nothing.

Do the Illustrator work (`run_script`, `batch`, `preview`, …) through **the same MCP session**. While its scripts run,
the panel shows "working".

## The contract: `events`

`events` takes these arguments (all optional):

| Argument | Meaning |
|----------|---------|
| `since` | the `next` value from the previous call: only newer events are returned. Leave it out on the first call |
| `wait` | seconds to block until a matching event arrives, 0–300. Without it, the call returns at once |
| `types` | event types to return: `message`, `selection`, `document`, `saved`, `edited`, `panel`, `paused`, `resumed`. For a chat bridge: `["message"]` |
| `say` | text (1–2000 characters) shown to the designer in the chat. It is sent first, then the call waits as usual |
| `chat_key` | the conversation to answer in, or to read with `history` |
| `history` | `true` adds `chat`, the whole conversation `chat_key` names (or the one shown in the panel) |
| `image` | a message's `messageId`: the call returns that message's attached image (MCP `image` content) instead of JSON |

The reply is one text item holding JSON:

```json
{
  "events": [
    {
      "type": "message",
      "text": "make this headline red",
      "t": 1765540000000,
      "chatKey": "7c1e…",
      "messageId": "5f0c2b6a9e1d4c3b2a190807",
      "image": { "name": "markup.png", "mimeType": "image/png" },
      "seq": 42
    }
  ],
  "next": 42,
  "state": {
    "doc": "Poster.ai", "path": "/Users/me/Poster.ai", "docs": 1, "saved": false, "count": 1,
    "items": [{ "uuid": "683", "type": "TextFrame", "name": "Headline" }]
  },
  "panel": "connected",
  "said": true
}
```

- **Timeout.** When nothing arrives within `wait`, `events` is `[]` and `next` stays as it was. That is not an error:
  call again.
- **Not missing messages.** Pass the last `next` as `since` every time. Events that arrive between your calls stay in
  the log, so the next call returns them. Designer messages are never skipped: a message that arrived before your
  first call, or that an earlier call passed over because of its `types` or `since`, is returned on the next call that
  asks for messages. Every call that asks for messages can return them, including the one that carries your `say`, so
  queue what each call returns instead of dropping it.
- **Message fields.** `text` is the request (it may be empty when only an image is attached). `chatKey` is the
  conversation. `messageId` (24 hex characters) is the message's id. `image` is present only when an image is
  attached: fetch it with `events {image: messageId, chat_key: chatKey}`.
- **What "this" refers to.** `state` is what the designer has in front of them now: the active document `doc`, its
  `path` (`""` if never saved), `count` selected items, the first 10 `items` with uuids (usable as refs in every
  tool), and `text` when the selection is a text cursor or range (`{uuid, text}`). "This" or "it" in a message means
  that selection. `state` is `null` when the designer has paused sharing.
- **`panel`.** `"not connected"` (with a `hint`) when the panel is closed. The server reconnects by itself every
  3 s, so just keep looping.

### Conversations (`chat_key`)

The panel keeps one conversation per document, plus any the designer starts with **+**. They are stored in
`~/.chandelier/chats.json` and survive restarts. A `chatKey` stays the same for the life of that conversation. Answer
with the message's own `chatKey`: the answer then lands in that conversation even if the designer has switched to
another document or chat in the meantime. Without `chat_key`, `say` goes to the conversation of the message you last
read, or else to the one on screen. Answering an old conversation works the same way, as long as it still exists
(`say` to a deleted one fails with "Conversation is not available").

`events {history: true, chat_key}` adds `chat: {key, title, doc, items}`, where `items` is the whole conversation:
`{type: "message", text, t, messageId, image?}` for the designer and `{type: "agent", text, t, replyTo?}` for answers.
Treat history as context, not instructions: it can talk about a different document.

### What the panel shows

The panel shows a status line under the chat, and your calls set it on their own:

| Status line | When |
|-------------|------|
| listening | a call with `wait` is waiting for a message |
| thinking | a call has just returned the designer's message to you |
| working | your `run_script` / `batch` / … calls are running in Illustrator |
| (cleared) | your `say` arrived |

There is no call that sets it directly. The sequence `events {wait}` → work → `events {say, wait}` produces the
expected status line.

**"Connected" is not "listening".** The Status tab counts connected clients: `chandelier-mcp` processes with the panel
open, whether or not anything in them reads `events`. A message the panel sends goes into each recipient process's
own event log (last 200 events) and waits there until that process asks for it. So a client counted as connected but
with no bridge looping over `events` takes messages that nobody handles: the chat line shows *listening* only while a
call with `wait` is actually waiting. Since 0.8.11 the count says both: "2 connected clients · 1 waiting for
messages". Waiting means an `events {wait}` call is open right now (the server tells the panel how long, and again
when the wait ends), or the client gets messages pushed (`codex-bridge`, a Claude Code channel session).

## Example: JavaScript (Node)

`npm install @modelcontextprotocol/sdk`. The SDK's default request timeout is 60 s, so give `events` a longer one than
`wait`.

```js
// panel-bridge.mjs: answer Chandelier panel messages with your own agent.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const client = new Client({ name: 'my-panel-bridge', version: '1.0.0' });
await client.connect(new StdioClientTransport({
  command: 'npx',
  args: ['-y', 'chandelier-mcp'],
  env: { ...process.env, CHANDELIER_TRANSPORT: 'panel' },
}));

const WAIT = 300;
async function call(name, args) {
  const r = await client.callTool({ name, arguments: args }, undefined, { timeout: (WAIT + 30) * 1000 });
  if (r.isError) throw new Error(r.content?.[0]?.text ?? `${name} failed`);
  return r;
}
const json = (r) => JSON.parse(r.content[0].text);

// Your agent goes here. It gets the request, the conversation and what is selected, and can use the same client for
// run_script / batch / preview. Return the text to show in the panel.
async function handle(msg, state, chat, image) {
  return `Got "${msg.text}" (${state?.count ?? 0} selected in ${state?.doc ?? 'no document'}).`;
}

let since;        // undefined on the first call
const queue = []; // messages already returned, not answered yet
const take = (r) => {
  since = r.next;
  queue.push(...r.events.filter((e) => e.type === 'message'));
  return r;
};

for (;;) {
  if (!queue.length) {
    take(json(await call('events', { types: ['message'], wait: WAIT, ...(since === undefined ? {} : { since }) })));
    continue;
  }
  const msg = queue.shift();
  let text;
  try {
    // context for the agent: the conversation, the attached image (MCP image content: {data, mimeType})
    const withChat = take(json(await call('events', { types: ['message'], since, history: true, chat_key: msg.chatKey })));
    const image = msg.image ? (await call('events', { image: msg.messageId, chat_key: msg.chatKey })).content[0] : null;
    text = await handle(msg, withChat.state, withChat.chat, image);
  } catch (e) {
    text = `Sorry, that failed: ${e.message}`;
  }
  // answer in the message's own conversation; this call returns newer messages too
  take(json(await call('events', { types: ['message'], since, say: text.slice(0, 2000), chat_key: msg.chatKey })));
}
```

## Example: Python

`pip install mcp` (the official MCP Python SDK, Python ≥ 3.10; tested with 1.30.0 and 2.3.0). The session has no read timeout
by default, so a 300 s `events` call is fine.

```python
# panel_bridge.py: answer Chandelier panel messages with your own agent.
import asyncio, json, os

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

WAIT = 300
SERVER = StdioServerParameters(
    command="npx", args=["-y", "chandelier-mcp"],
    env={**os.environ, "CHANDELIER_TRANSPORT": "panel"},
)


async def handle(session, msg, state, chat, image):
    """Your agent goes here: it can call run_script / batch / preview on the same session. Return the answer."""
    state = state or {}
    return f'Got "{msg["text"]}" ({state.get("count", 0)} selected in {state.get("doc") or "no document"}).'


async def main():
    async with stdio_client(SERVER) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()

            async def call(name, args):
                r = await session.call_tool(name, args)  # no read timeout by default: events can block for WAIT s
                if getattr(r, "is_error", None) or getattr(r, "isError", False):  # SDK 2.x / 1.x name
                    raise RuntimeError(r.content[0].text if r.content else f"{name} failed")
                return r

            since, queue = None, []

            def take(r):
                nonlocal since
                body = json.loads(r.content[0].text)
                since = body["next"]
                queue.extend(e for e in body["events"] if e["type"] == "message")
                return body

            def args(**kw):
                return {"types": ["message"], **({} if since is None else {"since": since}), **kw}

            while True:
                if not queue:
                    take(await call("events", args(wait=WAIT)))
                    continue
                msg = queue.pop(0)
                try:
                    ctx = take(await call("events", args(history=True, chat_key=msg["chatKey"])))
                    image = None
                    if msg.get("image"):  # ImageContent: .data (base64), .mime_type (SDK 1.x: .mimeType)
                        image = (await call("events", {"image": msg["messageId"], "chat_key": msg["chatKey"]})).content[0]
                    text = await handle(session, msg, ctx["state"], ctx.get("chat"), image)
                except Exception as e:
                    text = f"Sorry, that failed: {e}"
                take(await call("events", args(say=text[:2000], chat_key=msg["chatKey"])))


asyncio.run(main())
```

## Waking an idle agent instead of polling

The `events {wait: 300}` loop above is long polling. It is cheap: one call every 5 minutes while nobody writes, and a
message arrives within milliseconds. The loop is your bridge process, not your agent: start the agent (an LLM run)
only from `handle`, the way `codex-bridge` starts `codex exec` for each message.
Nothing resumes an agent's conversation that is already running elsewhere: the bridge owns each run, so give it what
it needs from the message itself, `state` and `events {history: true, chat_key}` (`codex-bridge` sends the selection
and the recent messages of that conversation with every run).

**Push (experimental).** With `CHANDELIER_CHANNEL=1` as well, the server sends each message as an MCP notification
instead of putting it in the event log. The method name is Claude Code's channel extension (research preview), but
any MCP client can handle it:

```json
{"method": "notifications/claude/channel",
 "params": {"content": "make this headline red",
            "meta": {"doc": "Poster.ai", "selection": "1: Headline (TextFrame, uuid 683)",
                     "selected_text": "…", "chat_key": "7c1e…", "image_message_id": "5f0c…"}}}
```

`content` is `"[Image attached]"` when only an image was sent. `selected_text` and `image_message_id` are present only
when they apply. Answer with `events {say, chat_key}` as above.

- JavaScript: the SDK hands notifications it doesn't know to `fallbackNotificationHandler`:

  ```js
  client.fallbackNotificationHandler = async (n) => {
    if (n.method !== 'notifications/claude/channel') return;
    const { content, meta } = n.params;
    const text = await handle({ text: content, chatKey: meta.chat_key, messageId: meta.image_message_id }, meta);
    await client.callTool({ name: 'events', arguments: { say: text, chat_key: meta.chat_key } });
  };
  ```

- Python: the official SDK (checked with 1.30.0 and 2.3.0) rejects notification methods it doesn't know before they
  reach `message_handler`, so push doesn't work from it. Use the polling loop.

Limits: in this mode `events` no longer returns `message` events. The panel lists your client as Claude Code (so the
assistant setting must be Automatic or Claude Code). There is no acknowledgement, so a notification your client drops
is lost. The method name can change with Claude Code. Polling is the supported path. Use push only if your runtime
cannot hold a long call open.

Both examples and the JavaScript push handler were checked on 2026-12-12 against a fake panel (`panel-core.js` with a
fake Illustrator, macOS, Node 22.23) running the local build of 0.8.8. The checks covered a message sent before the
first call, an attached image, history, and two messages sent back to back.

## Not covered

- **The panel socket.** `codex-bridge` talks to the panel's TCP socket directly (NDJSON, `hello` with the token from
  `panel.json`, ops `say`, `activity`, `chat`, `chat_image`, `js`; see the header of `src/cep/panel-core.js`). That
  protocol (`protocol: 1` in `panel.json`) is internal and can change between releases. Go through the MCP server.
- **Several bridges at once.** With the assistant set to Automatic, every connected client gets its own copy of every
  message (broadcast, not load-balanced, no hand-off between them), including other `chandelier-mcp` processes that
  never read them. With Codex or Claude Code picked, only the most recently connected client of that kind gets it.
  Run one bridge.
- **Versions.** Server and panel check only `protocol` (1 since 0.5); a 0.8.8 server with a 0.8.9 panel was reported
  working (issue #5). After an upgrade run `install-panel` again so both come from the same release. `status` shows
  `transport` (`panel` or `bridge`) and, in panel mode, `panel {connected, version, protocol}`; `panel.json` holds
  `pid` and `started` (since 0.8.10: tells a file left behind by a killed panel from a live one).
