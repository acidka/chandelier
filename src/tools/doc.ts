// `doc` on a call: several documents at once (2026-12-31). Agents of one session share one server, and with it one
// working document: two of them building two documents moved each other's calls. A call with doc runs in that open
// document whatever the others do in between, and leaves the session's working document as it was. Illustrator still
// runs one call at a time. Not open: refused, nothing runs (it never falls back to the active document).
import { z } from 'zod';
import { resolve } from 'node:path';
import { scriptPath } from '../platform.js';
import { ArgError, type Ctx, type ToolDef } from './types.js';

/** about the server or the machine, not a document */
const NO_DOC = new Set(['status', 'configure', 'fonts']);
const NOT_IN = new Set(['new', 'open', 'activate', 'list']);

/** the tool with `doc` among its parameters. The tools' own objects stay without it: exports nested in other calls
 * (documents save, batch files, data_merge) run in their call's document */
export const withDoc = (t: ToolDef): ToolDef => (NO_DOC.has(t.name) ? t : { ...t, shape: { ...t.shape, doc: z.string().optional() } });

/** A call's arguments without doc, and the context it runs in: the document looked up and pinned. Throws ArgError. */
export async function pinDoc(tool: ToolDef, args: any, ctx: Ctx): Promise<{ args: any; ctx: Ctx }> {
  if (args?.doc === undefined || !tool.shape.doc) return { args, ctx };
  const { doc, ...rest } = args;
  if (typeof doc !== 'string' || !doc) throw new ArgError('doc must be the name or path of an open document');
  if (tool.name === 'documents' && NOT_IN.has(rest.action)) throw new ArgError(`doc goes with documents save, save_as, close and package, not ${rest.action}`);
  if (rest.files) throw new ArgError('doc goes with steps on an open document, not with files');
  const env = await ctx.rt.cmd<{ key: string }>('resolve_doc', { doc: /[\\/]/.test(doc) ? scriptPath(resolve(doc)) : doc });
  if (!env.ok) throw new ArgError(JSON.stringify({ error: env.error, ...(env.code ? { code: env.code } : {}) }));
  return { args: rest, ctx: { ...ctx, rt: ctx.rt.at(env.data!.key) } };
}
