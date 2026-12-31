// Arguments a tool doesn't take, with the closest ones it does: for single calls (server.ts) and batch steps.
import type { ToolDef } from './types.js';

/** Arguments agents guess (seen in suite runs) → the real ones. */
// keys lower case without _ and -: fontSize, font_size and fontsize are one guess
const ALIASES: Record<string, string> = { move: 'dx, dy', offset: 'dx, dy', translate: 'dx, dy', angle: 'rotate', rotation: 'rotate', degrees: 'rotate', ref: 'refs', itemsref: 'refs', id: 'refs', uuid: 'refs', uuids: 'refs', items: 'refs', color: 'fill', colour: 'fill', fillcolor: 'fill', text: 'contents', fontsize: 'size', fontfamily: 'font', strokecolor: 'stroke', strokewidth: 'stroke_width', width: 'w', height: 'h', artboardindex: 'artboard', mode: 'action', op: 'action', type: 'shape' };

/** keys a tool doesn't take → an error naming the closest ones (null when all are known) */
export function unknownArgs(tool: ToolDef, args: Record<string, unknown>): string | null {
  const known = Object.keys(tool.shape);
  const bad = Object.keys(args ?? {}).filter((k) => !known.includes(k));
  if (!bad.length) return null;
  const dist = (a: string, b: string) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  };
  const hint = (k: string) => {
    const al = ALIASES[k.toLowerCase().replace(/[_-]/g, '')];
    if (al && al.split(', ').every((x) => known.includes(x))) return al;
    const near = known.map((x) => [x, dist(k.toLowerCase(), x)] as const).filter(([x, d]) => d <= Math.max(2, Math.floor(x.length / 3))).sort((a, b) => a[1] - b[1]);
    return near.length ? near[0][0] : null;
  };
  return bad.map((k) => { const h = hint(k); return `unknown argument "${k}"${h ? ` (did you mean ${h}?)` : ''}`; }).join('; ') + `. ${tool.name} takes: ${known.join(', ')}.`;
}
