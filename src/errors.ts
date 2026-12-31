// Stable error codes (production plan O2): every error reply carries `code` next to its text, so a pipeline can
// branch on the code instead of the wording. The wording may change in any release; a code is renamed or removed
// only in a breaking release. The list and meanings are in docs/api/README.md (unit test errors checks the two agree).
import { errKey } from './transport/errors.js';

export const ERROR_CODES = {
  E_ARGS: 'Arguments missing, unknown, out of range or not allowed together: fix the call',
  E_NOT_FOUND: 'A file, image, data file, preset, recipe or guide named in the call does not exist',
  E_REF_NOT_FOUND: 'Refs matched no item, or an artboard / layer / style / swatch named in the call does not exist',
  E_NO_DOCUMENT: 'No document is open (or the one asked for is not)',
  E_FONT: 'A font is not installed',
  E_EXPECT_DOC: 'batch {expect_doc}: the active document is not the expected one; nothing ran',
  E_UNSAVED_GUARD: 'Refused: the document has unsaved changes this session did not make (unsaved_ok after the user agrees), or a save/close/restart would lose them',
  E_STYLE_READ: 'Refused: the code reads a style\'s attributes, which crashes Illustrator',
  E_ES3: 'Refused: the code is not ES3, Illustrator\'s script language; nothing ran',
  E_SCRIPT: 'The run_script code threw an error in Illustrator (`line` says where), or a run_script batch step returned {ok: false}',
  E_RETRY_LIMIT: 'Refused: the same call failed several times in a row (CHANDELIER_RETRY_LIMIT)',
  E_LOCKED: 'Refused: another Chandelier server is writing to this document (its lease did not end within CHANDELIER_LOCK_WAIT); nothing ran',
  E_KEY: 'A keyed call is still running or its outcome is unknown: check status {call}, retry with a new key',
  E_CALL_UNKNOWN: 'status {call}: no such call id',
  E_MRAP: 'Illustrator\'s transient internal error (MRAP): retry once; if it repeats, save and status {restart}',
  E_NOT_RUNNING: 'Illustrator is not running: start it, or status {launch: true}',
  E_CRASHED: 'Illustrator quit or crashed during the call',
  E_TIMEOUT: 'No answer before the timeout: the call may still finish; check status {call} before repeating a write',
  E_BUSY: 'Illustrator stayed busy or refused the call (often a modal dialog is open)',
  E_PERMISSION: 'The OS blocked the call (macOS Automation permission; Windows elevation mismatch)',
  E_PANEL: 'The Chandelier panel is not connected, closed or disconnected (CHANDELIER_TRANSPORT=panel)',
  E_BRIDGE: 'Another failure between the server and Illustrator',
  E_ILLUSTRATOR: 'Illustrator could not do what was asked (any other error from inside Illustrator)',
  E_INTERNAL: 'Any other error in the server',
} as const;
export type ErrorCode = keyof typeof ERROR_CODES;

/** O2+ (issue #5): did Illustrator run anything before the error? "no" = nothing changed, safe to fix and repeat;
 *  "maybe" = the call may still have run (reconcile with status {call}); "yes" = the script started and failed,
 *  partial changes possible (history undo). */
export type Ran = 'no' | 'maybe' | 'yes';
const RAN_NO = new Set<ErrorCode>(['E_ARGS', 'E_LOCKED', 'E_EXPECT_DOC', 'E_UNSAVED_GUARD', 'E_STYLE_READ', 'E_ES3', 'E_RETRY_LIMIT', 'E_KEY', 'E_CALL_UNKNOWN', 'E_NOT_RUNNING', 'E_PERMISSION', 'E_NO_DOCUMENT']);
const RAN_MAYBE = new Set<ErrorCode>(['E_TIMEOUT', 'E_CRASHED', 'E_BUSY', 'E_BRIDGE', 'E_PANEL']);

/** `ran` of an error: from its code, else from where it came from (a reply of the runtime carries doc/line/where;
 *  a refusal in the server doesn't), else from batch progress. */
export function ranOf(code: ErrorCode, reply?: Record<string, unknown>): Ran {
  if (RAN_MAYBE.has(code)) return 'maybe';
  // a batch that got to some step ran, whatever the failing step's error (a bad colour inside a step is E_ARGS)
  if (reply && typeof reply.completed === 'number' && (reply.completed > 0 || (typeof reply.failed_step === 'number' && reply.failed_step > 0))) return 'yes';
  // a bad value an AIA helper met inside the caller's script: the script ran up to there
  if (code === 'E_ARGS' && reply && ('line' in reply || 'where' in reply)) return 'yes';
  if (RAN_NO.has(code)) return 'no';
  if (reply && (typeof reply.completed === 'number' ? 'failed_step' in reply : ('doc' in reply || 'line' in reply || 'where' in reply))) return 'yes';
  return code === 'E_SCRIPT' || code === 'E_MRAP' || code === 'E_ILLUSTRATOR' ? 'yes' : 'no';
}

/** 0.9.x (from photoshop-mcp): the call to make next, per code — a tool and its arguments an agent can copy. Codes
 *  without one (E_ARGS: the reply already points to the tool's reference; E_SCRIPT: fix the code) get none. */
export const NEXT: Partial<Record<ErrorCode, string>> = {
  E_REF_NOT_FOUND: 'find_items or get_tree: see what exists',
  E_NO_DOCUMENT: 'documents {action: "list"}',
  E_FONT: 'fonts {query: "<name>"}',
  E_EXPECT_DOC: 'documents {action: "list"}, then documents {action: "activate"}',
  E_UNSAVED_GUARD: 'ask the user, then repeat as the error says (unsaved_ok: true; to close: save: true or discard: true)',
  E_ES3: 'rewrite as ES3 (var, for loops), as the hint says',
  E_RETRY_LIMIT: 'change the call: the same arguments failed every time',
  E_LOCKED: 'wait until the other job is done, then retry (or work in another document)',
  E_KEY: 'status {call: "<call>"}',
  E_CALL_UNKNOWN: 'status {call: "list"}',
  E_MRAP: 'retry once; if it repeats, save, then status {restart: true}',
  E_NOT_RUNNING: 'status {launch: true}, once the user agrees',
  E_CRASHED: 'status (the runtime reloads by itself), then check the document',
  E_TIMEOUT: 'status {call: "<call>"} before repeating a write',
  E_BUSY: 'ask the user to close the dialog in Illustrator, then retry',
  E_PANEL: 'ask the user to open Window > Extensions > Chandelier',
  E_PERMISSION: 'ask the user to allow it in System Settings > Privacy & Security > Automation',
};

/** `next` of an error: its code's entry, with the call id filled in when the reply has one. */
export function nextOf(code: ErrorCode, reply?: Record<string, unknown>, message = ''): string | undefined {
  const n = NEXT[code];
  if (!n) return undefined;
  const call = typeof reply?.call === 'string' ? reply.call : /\bcall #?([0-9a-z]+-\d+)\b/.exec(message)?.[1];
  return call ? n.replace('<call>', call) : n;
}

/** Code of a bridge error number (Apple event errno or Windows HRESULT). */
export function codeOfErrno(errno: number | null | undefined): ErrorCode {
  if (errno == null) return 'E_BRIDGE';
  const k = errKey(errno);
  if (k === '-600' || k === '0x800401E3' || k === '0x800401F3') return 'E_NOT_RUNNING';
  if (['-609', '0x80010108', '0x800706BA', '0x800706BE', '0x80010007', '0x80010012'].includes(k)) return 'E_CRASHED';
  if (k === '-1712') return 'E_TIMEOUT';
  if (['0x8001010A', '0x80010001', '0x80080005', '-903', '-1708'].includes(k)) return 'E_BUSY';
  if (k === '-1743' || k === '0x80070005') return 'E_PERMISSION';
  if (k === '1346458189') return 'E_MRAP';
  if (k === '5001' || k === '0x80041389' || k === '0x80020009') return 'E_SCRIPT';
  return 'E_BRIDGE';
}

// first match wins: refusals and specific causes before the broad "not found" / argument wording
const RULES: [RegExp, ErrorCode][] = [
  [/^expect_doc: no step ran/, 'E_EXPECT_DOC'],
  [/not run: the code is not ES3/, 'E_ES3'],
  [/reading a style's attributes crashes Illustrator/, 'E_STYLE_READ'],
  [/^not run: this exact .* call failed/, 'E_RETRY_LIMIT'],
  [/^Another Chandelier server is writing to /, 'E_LOCKED'],
  [/has unsaved changes and was not made in this session|unsaved changes or (was|were) never saved|unsaved changes: pass save:true or discard:true/, 'E_UNSAVED_GUARD'],
  [/^key ".*": call \S+ (is still running|may or may not have run)/, 'E_KEY'],
  [/^No call /, 'E_CALL_UNKNOWN'],
  [/MRAP|1346458189/, 'E_MRAP'],
  [/Illustrator is not running/, 'E_NOT_RUNNING'],
  [/Illustrator quit or crashed/, 'E_CRASHED'],
  [/Timed out waiting for Illustrator|no answer from the (bridge|Chandelier panel) after/, 'E_TIMEOUT'],
  [/Illustrator stayed busy|did not accept the Apple event|did not understand the request|does not answer: it may still be starting/, 'E_BUSY'],
  [/blocked automation|runs as another user or elevated/, 'E_PERMISSION'],
  [/Chandelier panel (closed|disconnected)|need the Chandelier panel|panel is not connected/i, 'E_PANEL'],
  [/No document is open|no document open|is not open\b|^No open document named/, 'E_NO_DOCUMENT'],
  [/Font not found|font .*not (installed|found)/i, 'E_FONT'],
  [/^No items? (for|to|with uuid|named)|^No (layer|artboard|swatch|symbol|gradient|paragraph style|character style|graphic style) (named|called)|matched no item|^(artboard|layer|swatch|style|paragraph style|character style|symbol|gradient) .*(does not exist|not found)|Unknown (swatch|layer|artboard|style)/i, 'E_REF_NOT_FOUND'],
  [/does not exist \(document has/, 'E_REF_NOT_FOUND'],
  [/(File|image|data file|reference|scene\.json|steps_file) not found|not found: |No recipe "|unknown guide|preset .* is not installed|nothing matched/i, 'E_NOT_FOUND'],
  [/^unknown argument|^unknown tool|^step \d+ \(\w+\): |Unrecognized key|^step \d+: (unknown tool|.*cannot be a batch step|artboard must)|Invalid arguments|Input validation|\bneeds? \w|^give |\bgo(es)? with|unknown field|^Unknown reference |works alone|not both|must (be|hold)|at most \d|\bExpected |Unknown (colour|menu command)|^mode |is the folder of/i, 'E_ARGS'],
  [/^Could not load the runtime|Unexpected reply from Illustrator|unknown bridge error|The runtime did not load/, 'E_BRIDGE'],
];

/** Code of an error from its text (and the parsed reply, when it is JSON). */
export function classify(message: string, reply?: Record<string, unknown>): ErrorCode {
  for (const [re, code] of RULES) if (re.test(message)) return code;
  if (reply && typeof reply.line === 'number') return 'E_SCRIPT';
  return reply && ('where' in reply || 'doc' in reply) ? 'E_ILLUSTRATOR' : 'E_INTERNAL';
}

/** Code of an argument error (ArgError): its own cause when the text says one, else E_ARGS. */
export function argCode(message: string): ErrorCode {
  const c = classify(message);
  return c === 'E_INTERNAL' || c === 'E_ILLUSTRATOR' ? 'E_ARGS' : c;
}

/** The error reply's text with `code` in it: a JSON object gets the key (kept when already there); plain text
 *  becomes {error, code}. */
export function withCode(textIn: string): string {
  let o: unknown;
  try { o = JSON.parse(textIn); } catch { o = undefined; }
  if (o && typeof o === 'object' && !Array.isArray(o) && typeof (o as { error?: unknown }).error === 'string') {
    const r = o as Record<string, unknown>;
    const { error, code: had, ran: hadRan, next: hadNext, ...rest } = r;
    const code = (typeof had === 'string' && had in ERROR_CODES ? had : classify(error as string, r)) as ErrorCode;
    const next = typeof hadNext === 'string' ? hadNext : nextOf(code, r, error as string);
    return JSON.stringify({ error, code, ran: typeof hadRan === 'string' ? hadRan : ranOf(code, r), ...(next ? { next } : {}), ...rest });
  }
  if (o && typeof o === 'object' && !Array.isArray(o)) {
    // a structured failure without an error string (batch results): code from the first step error
    const r = o as Record<string, unknown>;
    if (typeof r.code === 'string' && typeof r.ran === 'string') return textIn;
    const first = JSON.stringify(r).match(/"error":"((?:[^"\\]|\\.)*)"/)?.[1] ?? '';
    // a step may carry its own code (a run_script step that returned {ok:false} is E_SCRIPT)
    const step = Array.isArray(r.results) && typeof r.failed_step === 'number' ? (r.results[r.failed_step] as { code?: unknown } | undefined) : undefined;
    const own = typeof r.code === 'string' ? r.code : (typeof step?.code === 'string' && step.code in ERROR_CODES ? step.code : undefined);
    const code = (own ?? classify(JSON.parse(`"${first}"`))) as ErrorCode;
    const { code: _c, ran: _r, ...rest } = r;
    const next = nextOf(code, r);
    return JSON.stringify({ code, ran: ranOf(code, r), ...(next ? { next } : {}), ...rest });
  }
  const code = classify(textIn);
  const next = nextOf(code, undefined, textIn);
  return JSON.stringify({ error: textIn, code, ran: ranOf(code), ...(next ? { next } : {}) });
}
