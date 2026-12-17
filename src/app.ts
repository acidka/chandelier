// Preview as an MCP App (0.10, SEP-1865 "MCP Apps"): in clients that render apps, preview shows its artboards in a
// small view next to the chat, with buttons for preflight, refresh and export. preview {show: "user"} puts the images
// only there (structuredContent, which hosts keep out of the model's context): fewer tokens when the agent doesn't
// need to look itself. In other clients nothing changes: the image goes to the model as before.
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

export const APP_EXT = 'io.modelcontextprotocol/ui';
export const APP_MIME = 'text/html;profile=mcp-app';
export const PREVIEW_APP = 'ui://chandelier/preview';
/** Tools that declare the app (tools/list carries _meta.ui only for clients that render apps). */
export const APP_TOOLS = new Set(['preview']);

/** Does the connected client render MCP Apps (its initialize named the extension with our MIME type)? */
export function clientHasApps(server: McpServer): boolean {
  const caps = server.server.getClientCapabilities() as { extensions?: Record<string, { mimeTypes?: string[] }> } | undefined;
  const ext = caps?.extensions?.[APP_EXT];
  return !!ext && (!Array.isArray(ext.mimeTypes) || ext.mimeTypes.includes(APP_MIME));
}

/** preview {show: "user"} in a client with apps: images → structuredContent (the app shows them), a short text for the
 * model instead. Anything else is returned unchanged. */
export function forApp(r: CallToolResult, show: unknown, apps: boolean): CallToolResult {
  if (show !== 'user' || !apps || r.isError) return r;
  const images = r.content.filter((c): c is { type: 'image'; data: string; mimeType: string } => c.type === 'image');
  if (!images.length) return r;
  const rest = r.content.filter((c) => c.type !== 'image');
  return {
    ...r,
    content: [...rest, { type: 'text', text: `${images.length} image(s) shown to the user in the preview view, not sent to you; call preview without show: "user" to look yourself.` }],
    structuredContent: { ...(r.structuredContent ?? {}), images: images.map((i) => ({ data: i.data, mimeType: i.mimeType })) },
  };
}

export function registerApp(server: McpServer): void {
  server.registerResource('preview-app', PREVIEW_APP, {
    title: 'Chandelier preview',
    description: 'Shows preview images of the Illustrator document, with preflight, refresh and export buttons (MCP Apps).',
    mimeType: APP_MIME,
  }, () => ({ contents: [{ uri: PREVIEW_APP, mimeType: APP_MIME, text: PREVIEW_HTML, _meta: { ui: { prefersBorder: true } } }] }));
}

// The view: plain HTML and JSON-RPC over postMessage (no library, no network: the default CSP is enough).
export const PREVIEW_HTML = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Chandelier preview</title>
<style>
:root{color-scheme:light dark;--fg:#1d1d1f;--muted:#6e6e73;--line:#d2d2d7;--bg:transparent;--btn:#f2f2f4}
@media (prefers-color-scheme:dark){:root{--fg:#f5f5f7;--muted:#a1a1a6;--line:#3a3a3c;--btn:#2c2c2e}}
body{margin:0;font:13px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--fg);background:var(--bg)}
.bar{display:flex;gap:6px;align-items:center;padding:8px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.bar b{margin-right:auto;font-weight:600}
button{font:inherit;padding:4px 10px;border:1px solid var(--line);border-radius:6px;background:var(--btn);color:var(--fg);cursor:pointer}
button:disabled{opacity:.5;cursor:default}
#imgs{display:flex;flex-wrap:wrap;gap:8px;padding:8px}
#imgs img{max-width:100%;height:auto;border:1px solid var(--line);background:#fff}
#note{padding:0 8px 8px;color:var(--muted);white-space:pre-wrap}
</style></head><body>
<div class="bar"><b id="title">Chandelier preview</b>
<button id="refresh" disabled>Refresh</button><button id="preflight" disabled>Preflight</button><button id="export" disabled>Export PDF…</button></div>
<div id="imgs"></div><div id="note">Waiting for a preview…</div>
<script>
(function () {
  var nextId = 1, pending = {}, lastArgs = null;
  var $ = function (id) { return document.getElementById(id); };
  function send(msg) { window.parent.postMessage(msg, '*'); }
  function request(method, params) {
    var id = nextId++;
    send({ jsonrpc: '2.0', id: id, method: method, params: params || {} });
    return new Promise(function (ok, bad) { pending[id] = { ok: ok, bad: bad }; });
  }
  function notify(method, params) { send({ jsonrpc: '2.0', method: method, params: params || {} }); }
  function textOf(r) { return ((r && r.content) || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\\n'); }
  function jsonOf(r) { try { return JSON.parse(textOf(r).split('\\n')[0]); } catch (e) { return null; } }
  function show(r) {
    var imgs = (r.structuredContent && r.structuredContent.images) || (r.content || []).filter(function (c) { return c.type === 'image'; });
    var box = $('imgs'); box.innerHTML = '';
    imgs.forEach(function (i) { var el = document.createElement('img'); el.src = 'data:' + i.mimeType + ';base64,' + i.data; el.alt = 'preview'; box.appendChild(el); });
    var j = jsonOf(r);
    $('title').textContent = j && (j.doc || j.document) ? 'Chandelier · ' + (j.doc || j.document) : 'Chandelier preview';
    $('note').textContent = r.isError ? textOf(r).slice(0, 600) : (imgs.length ? '' : 'No image in this reply.');
    ['refresh', 'preflight', 'export'].forEach(function (b) { $(b).disabled = false; });
    resized();
  }
  function resized() { var r = document.body.getBoundingClientRect(); notify('ui/notifications/size-changed', { width: Math.ceil(r.width), height: Math.ceil(r.height) }); }
  window.addEventListener('message', function (e) {
    var m = e.data;
    if (!m || m.jsonrpc !== '2.0') return;
    if (m.id !== undefined && pending[m.id] && !m.method) {
      var p = pending[m.id]; delete pending[m.id];
      if (m.error) p.bad(m.error); else p.ok(m.result);
      return;
    }
    if (m.method === 'ui/notifications/tool-input') lastArgs = (m.params && m.params.arguments) || {};
    else if (m.method === 'ui/notifications/tool-result') show(m.params || {});
  });
  $('refresh').onclick = function () {
    var a = {}; for (var k in (lastArgs || {})) a[k] = lastArgs[k];
    a.show = 'user'; delete a.reference; delete a.save_to;
    $('note').textContent = 'Refreshing…';
    request('tools/call', { name: 'preview', arguments: a }).then(show, function (err) { $('note').textContent = 'Refresh failed: ' + (err && err.message || err); resized(); });
  };
  $('preflight').onclick = function () {
    $('note').textContent = 'Preflight…'; resized();
    request('tools/call', { name: 'preflight', arguments: {} }).then(function (r) {
      var j = jsonOf(r), s = j && j.summary;
      $('note').textContent = s ? 'Preflight: ' + s.errors + ' error(s), ' + s.warnings + ' warning(s).' + (s.errors || s.warnings ? ' Ask the agent to fix them.' : '') : textOf(r).slice(0, 600);
      resized();
    }, function (err) { $('note').textContent = 'Preflight failed: ' + (err && err.message || err); resized(); });
  };
  $('export').onclick = function () {
    request('ui/message', { role: 'user', content: { type: 'text', text: 'Export the active Illustrator document as a print PDF (PDF/X-4 with bleed) next to the .ai file, and tell me where it is.' } });
  };
  if (window.ResizeObserver) new ResizeObserver(resized).observe(document.body);
  request('ui/initialize', { protocolVersion: '2026-01-26', appInfo: { name: 'chandelier-preview', version: '1' }, appCapabilities: {} })
    .then(function () { notify('ui/notifications/initialized'); }, function () { notify('ui/notifications/initialized'); });
})();
</script></body></html>`;
