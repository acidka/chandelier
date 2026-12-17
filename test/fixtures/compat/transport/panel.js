// Panel transport (phase 8, panel MVP; opt-in: CHANDELIER_TRANSPORT=panel). Scripts go to Illustrator through the
// Chandelier CEP panel (src/cep/) over a local socket when the panel is open, and through the usual OS bridge when it
// isn't. The panel also pushes what the designer does (selection, active document, saves, edits) as events, kept here
// in an EventLog for the `events` tool.
//
// Discovery: the panel writes {port, token} to ~/.chandelier/panel.json. While disconnected we retry every few
// seconds, so events start flowing as soon as the panel opens, without waiting for a tool call.
// Non-script ops (running, launch, quit, activate) always use the OS bridge: they work when Illustrator is closed.
import { connect } from 'node:net';
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Transport } from './transport.js';
import { ascii } from './ascii.js';
/** The panel protocol this server speaks (the panel sends its own in hello; src/cep/panel-core.js PROTOCOL). */
export const PANEL_PROTOCOL = 1;
export const panelFile = (home = homedir()) => join(home, '.chandelier', 'panel.json');
/** Ring buffer of events with sequence numbers and long-poll waiting. */
export class EventLog {
    max;
    items = [];
    seq = 0;
    waiters = new Set();
    constructor(max = 200) {
        this.max = max;
    }
    get last() { return this.seq; }
    push(e) {
        const ev = { ...e, seq: ++this.seq, t: e.t ?? Date.now() };
        this.items.push(ev);
        if (this.items.length > this.max)
            this.items.shift();
        for (const w of [...this.waiters])
            w();
        return ev;
    }
    since(seq, types) {
        return this.items.filter((e) => e.seq > seq && (!types?.length || types.includes(e.type)));
    }
    /** Events after seq; when there are none yet, wait up to ms for one. */
    async wait(seq, ms, types) {
        const now = this.since(seq, types);
        if (now.length || ms <= 0)
            return now;
        return new Promise((resolve) => {
            const done = () => { clearTimeout(t); this.waiters.delete(check); resolve(this.since(seq, types)); };
            const check = () => { if (this.since(seq, types).length)
                done(); };
            const t = setTimeout(done, ms);
            this.waiters.add(check);
        });
    }
}
export class PanelTransport extends Transport {
    events = new EventLog();
    /** latest snapshot the panel sent: active document, selection */
    state = null;
    /** Selected conversation as of the handshake (fetch a fresh one with history()). */
    chat = null;
    panelVersion = '';
    panelProtocol = null;
    sock = null;
    pending = new Map();
    nextId = 0;
    queue = Promise.resolve();
    connecting = null;
    retry = null;
    stopped = false;
    file;
    agent;
    constructor(opt = {}) {
        super(opt);
        this.file = opt.file ?? panelFile();
        this.agent = opt.agent;
        const every = opt.retryMs ?? 3000;
        if (every > 0) {
            this.retry = setInterval(() => { if (!this.sock)
                void this.ensure(); }, every);
            this.retry.unref();
            void this.ensure();
        }
    }
    /**
     * Channel mode (CHANDELIER_CHANNEL=1): the designer's panel messages go to this sink (pushed into the Claude Code
     * session) instead of the event log, so the agent gets each request once. Set by createServer.
     */
    messageSink = null;
    /** seq of the last designer message handed to the agent: newer ones are unread and never skipped */
    messagesRead = 0;
    pickup = false;
    get connected() { return this.sock !== null; }
    /** A channel server can claim its role even if it was given an already connected transport. */
    setAgent(agent) {
        if (this.agent === agent)
            return;
        this.agent = agent;
        const connected = this.sock ? Promise.resolve(true) : this.connecting;
        if (connected)
            void connected.then((ok) => { if (ok)
                void this.panelRequest({ op: 'identify', agent }); });
    }
    /** Any tool call after a pushed message proves the agent got it: the panel shows "thinking". */
    noteAgentCall() {
        if (!this.pickup)
            return;
        this.pickup = false;
        void this.activity('thinking');
    }
    /** Connect to the panel if it is open. Never throws. */
    ensure() {
        if (this.sock)
            return Promise.resolve(true);
        if (this.stopped)
            return Promise.resolve(false);
        this.connecting ??= this.open().finally(() => { this.connecting = null; });
        return this.connecting;
    }
    open() {
        let info;
        try {
            info = JSON.parse(readFileSync(this.file, 'utf8'));
        }
        catch {
            return Promise.resolve(false);
        }
        if (!info?.port || !info.token)
            return Promise.resolve(false);
        return new Promise((resolve) => {
            const s = connect({ host: '127.0.0.1', port: info.port });
            let buf = '', ready = false;
            const t = setTimeout(() => { s.destroy(); resolve(false); }, 1500);
            s.setEncoding('utf8');
            s.setNoDelay(true);
            s.on('error', () => { });
            s.on('close', () => {
                clearTimeout(t);
                if (!ready) {
                    resolve(false);
                    return;
                }
                if (this.sock === s) {
                    this.sock = null;
                    for (const r of this.pending.values())
                        r({ ok: false, error: 'The Chandelier panel closed during the call (Illustrator quit, or the panel was closed). The call may or may not have finished.' });
                    this.pending.clear();
                    this.events.push({ type: 'panel', connected: false });
                }
            });
            s.on('data', (d) => {
                buf += d;
                let i;
                while ((i = buf.indexOf('\n')) >= 0) {
                    const line = buf.slice(0, i);
                    buf = buf.slice(i + 1);
                    let m;
                    try {
                        m = JSON.parse(line);
                    }
                    catch {
                        continue;
                    }
                    if (!ready) {
                        clearTimeout(t);
                        if (m.id !== 0 || !m.ok) {
                            s.destroy();
                            resolve(false);
                            return;
                        }
                        ready = true;
                        this.sock = s;
                        this.panelVersion = m.panel?.version ?? '';
                        this.panelProtocol = typeof m.panel?.protocol === 'number' ? m.panel.protocol : null;
                        if (m.state)
                            this.state = m.state;
                        this.chat = m.chat ?? null;
                        this.events.push({ type: 'panel', connected: true });
                        resolve(true);
                        continue;
                    }
                    if (m.state && m.id === undefined && !m.event) {
                        this.state = m.state;
                        continue;
                    }
                    if (m.event) {
                        const { type, ...rest } = m.event;
                        if (type === 'paused')
                            this.state = null;
                        if (type === 'message' && this.messageSink) {
                            this.pickup = true;
                            this.messageSink(rest);
                            continue;
                        }
                        this.events.push({ type, ...rest });
                        continue;
                    }
                    const r = this.pending.get(m.id);
                    if (r) {
                        this.pending.delete(m.id);
                        r(m);
                    }
                }
            });
            s.on('connect', () => s.write(JSON.stringify({ op: 'hello', token: info.token, client: 'chandelier-mcp', agent: this.agent }) + '\n'));
        });
    }
    /** Scripts through the panel when it is open, else through the OS bridge. */
    async js(code, timeout = 300) {
        if (!(await this.ensure()))
            return super.js(code, timeout);
        const run = () => new Promise((resolve) => {
            const s = this.sock;
            if (!s) {
                resolve({ ok: false, error: 'The Chandelier panel disconnected.' });
                return;
            }
            const id = ++this.nextId;
            // the panel can't cancel a running script: past the deadline the call is reported as timed out (-1712), and
            // the runtime then pings to tell the agent whether Illustrator answers again
            const t = setTimeout(() => {
                if (!this.pending.delete(id))
                    return;
                resolve({ ok: false, errno: -1712, error: `no answer from the Chandelier panel after ${timeout} s` });
            }, timeout * 1000 + 1000);
            this.pending.set(id, (m) => { clearTimeout(t); resolve(m); });
            s.write(JSON.stringify({ id, op: 'js', code: ascii(code), timeout }) + '\n');
        });
        const p = this.queue.then(run, run);
        this.queue = p.catch(() => { });
        return p;
    }
    /** Show the agent's words in the panel (the chat). false when the panel isn't open. */
    say(text, chatKey, replyTo) {
        return this.panelRequest({ op: 'say', text, chatKey, replyTo }).then((m) => Boolean(m));
    }
    /** The selected conversation (or one by key). null when the panel is closed. */
    async history(key) {
        return (await this.panelRequest({ op: 'chat', key }))?.chat ?? null;
    }
    /** The original bytes for a designer's chat attachment. */
    async chatImage(messageId, chatKey) {
        return (await this.panelRequest({ op: 'chat_image', messageId, chatKey }))?.image ?? null;
    }
    /** Tell the panel what the agent is doing, for its "thinking" line: it read a message, or it waits for the next. */
    /** The panel's activity line and listening count: thinking (read a message), listening (waiting up to `wait` s),
     * idle (the wait ended without a message). */
    activity(state, chatKey, wait) {
        return this.panelRequest({ op: 'activity', state, chatKey, ...(wait ? { wait } : {}) }).then((m) => Boolean(m));
    }
    /** A request the panel answers without queuing an Illustrator script. */
    async panelRequest(req) {
        if (!(await this.ensure()) || !this.sock)
            return null;
        const s = this.sock;
        const id = ++this.nextId;
        return new Promise((resolve) => {
            const t = setTimeout(() => { this.pending.delete(id); resolve(null); }, 3000);
            this.pending.set(id, (m) => { clearTimeout(t); resolve(m.ok ? m : null); });
            s.write(JSON.stringify({ id, ...req }) + '\n');
        });
    }
    stop() {
        this.stopped = true;
        if (this.retry)
            clearInterval(this.retry);
        this.sock?.end();
        this.sock = null;
        super.stop();
    }
}
