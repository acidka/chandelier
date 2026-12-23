// Stable error codes (production plan O2): each code from a real message of its kind, the JSON shape, and the list
// in docs/api/README.md.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ERROR_CODES, classify, codeOfErrno, withCode, argCode, ranOf } from '../../src/errors.js';

const SAMPLES: [string, string][] = [
  ['unknown argument "move" (did you mean dx, dy?). transform_items takes: refs, dx, dy.', 'E_ARGS'],
  ['export and close go with action "save"', 'E_ARGS'],
  ['Unknown menu command "grup": names are exact, also in case. Nearest: "group" (Object > Group).', 'E_ARGS'],
  ['image not found: /tmp/x.png', 'E_NOT_FOUND'],
  ['PDF preset "[X4]" is not installed; nothing exported. Installed: "A"', 'E_NOT_FOUND'],
  ['No items for "name:Logo*"', 'E_REF_NOT_FOUND'],
  ['Unknown reference "__nope__". Use a uuid, "selection", "name:X", "layer:X", "artboard:N" or "@n".', 'E_ARGS'],
  ['No item named "Nothing*".', 'E_REF_NOT_FOUND'],
  ['artboard 7 does not exist (document has 2)', 'E_REF_NOT_FOUND'],
  ['No document is open. Create one with documents {action: "new"}.', 'E_NO_DOCUMENT'],
  ['Font not found: Helvetica Nueue. Installed families like it: Helvetica Neue', 'E_FONT'],
  ['expect_doc: no step ran. The active document has name "a.ai" (expected "b.ai").', 'E_EXPECT_DOC'],
  ['"x.ai" has unsaved changes and was not made in this session: a script that crashes Illustrator would lose them (bug #33).', 'E_UNSAVED_GUARD'],
  ["Refused before running: reading a style's attributes crashes Illustrator (quirk B1) and loses unsaved work: st.characterAttributes.size", 'E_STYLE_READ'],
  ["not run: the code is not ES3 (Illustrator's script language): let at 1:1.", 'E_ES3'],
  ['not run: this exact run_script call failed 3 times in a row (last error: x).', 'E_RETRY_LIMIT'],
  ['Another Chandelier server is writing to "Poster" (pid 5, last call batch, its lease ends in 20 s); waited 10 s. Nothing ran.', 'E_LOCKED'],
  ['key "job-1": call ab-3 is still running. Wait, then status {call: "ab-3"}.', 'E_KEY'],
  ['No call "zz-9" in the log or in Illustrator\'s record of its last 30 calls.', 'E_CALL_UNKNOWN'],
  ['Illustrator internal error MRAP. Usually transient: retry once.', 'E_MRAP'],
  ['Illustrator is not running. Start it, or call status with launch:true.', 'E_NOT_RUNNING'],
  ['Illustrator quit or crashed during the call. Restart it; the runtime reloads by itself.', 'E_CRASHED'],
  ['no answer from the Chandelier panel after 60 s', 'E_TIMEOUT'],
  ['Illustrator stayed busy until the timeout (a modal dialog may be open in Illustrator).', 'E_BUSY'],
  ['macOS blocked automation of Illustrator. Allow it in System Settings.', 'E_PERMISSION'],
  ['The Chandelier panel disconnected.', 'E_PANEL'],
  ['Unexpected reply from Illustrator: garbage', 'E_BRIDGE'],
];

describe('error codes', () => {
  it.each(SAMPLES)('%s → %s', (msg, code) => expect(classify(msg)).toBe(code));

  it('every code has a sample or a path of its own', () => {
    const covered = new Set([...SAMPLES.map(([, c]) => c), 'E_SCRIPT', 'E_ILLUSTRATOR', 'E_INTERNAL']);
    expect(Object.keys(ERROR_CODES).filter((c) => !covered.has(c))).toEqual([]);
  });

  it('script errors (a line), other Illustrator errors, the rest', () => {
    expect(classify('undefined is not an object', { error: 'x', line: 2 })).toBe('E_SCRIPT');
    expect(classify('Cannot set the fill', { error: 'x', where: 'modify' })).toBe('E_ILLUSTRATOR');
    expect(classify('something odd')).toBe('E_INTERNAL');
    expect(argCode('levels must be a number')).toBe('E_ARGS');
    expect(argCode('image not found: a.png')).toBe('E_NOT_FOUND');
  });

  it('bridge errnos (macOS and Windows)', () => {
    expect(codeOfErrno(-600)).toBe('E_NOT_RUNNING');
    expect(codeOfErrno(-1712)).toBe('E_TIMEOUT');
    expect(codeOfErrno(-1743)).toBe('E_PERMISSION');
    expect(codeOfErrno(0x800706be | 0)).toBe('E_CRASHED');
    expect(codeOfErrno(0x8001010a | 0)).toBe('E_BUSY');
    expect(codeOfErrno(1346458189)).toBe('E_MRAP');
    expect(codeOfErrno(-1)).toBe('E_BRIDGE');
  });

  it('reply shape: plain text → {error, code}; JSON gets code after error; an existing code stays', () => {
    expect(JSON.parse(withCode('Illustrator is not running.'))).toEqual({ error: 'Illustrator is not running.', code: 'E_NOT_RUNNING', ran: 'no', next: 'status {launch: true}, once the user agrees' });
    expect(withCode('{"error":"boom","line":3,"doc":"a"}')).toBe('{"error":"boom","code":"E_SCRIPT","ran":"yes","line":3,"doc":"a"}');
    expect(withCode('{"error":"x","code":"E_TIMEOUT"}')).toBe('{"error":"x","code":"E_TIMEOUT","ran":"maybe","next":"status {call: \\"<call>\\"} before repeating a write"}');
    expect(withCode(withCode('{"error":"x","code":"E_TIMEOUT"}'))).toBe(withCode('{"error":"x","code":"E_TIMEOUT"}')); // idempotent
    // next: the call to make, with the call id filled in from the reply or the message
    expect(JSON.parse(withCode('no answer from the Chandelier panel after 60 s (call #3b3c11-1)')).next).toBe('status {call: "3b3c11-1"} before repeating a write');
    expect(JSON.parse(withCode('{"error":"No items for \\"name:X\\"","doc":"a"}')).next).toBe('find_items or get_tree: see what exists');
    expect(JSON.parse(withCode('unknown argument "move"')).next).toBeUndefined();
    // a failed batch: the code of the step that failed
    expect(JSON.parse(withCode('{"completed":1,"failed_step":1,"results":[{"ok":true},{"ok":false,"error":"No items for \\"name:X\\""}]}')).code).toBe('E_REF_NOT_FOUND');
    // a run_script step that returned {ok:false}: E_SCRIPT, whatever its text (issue #5)
    expect(JSON.parse(withCode('{"completed":1,"failed_step":0,"results":[{"ok":false,"error":"probe_fail","code":"E_SCRIPT","data":{}}]}'))).toMatchObject({ code: 'E_SCRIPT', ran: 'yes' });
  });

  it('ran: no for refusals, maybe when the call may still run, yes once the runtime started', () => {
    expect(ranOf('E_ARGS')).toBe('no');
    expect(ranOf('E_EXPECT_DOC', { error: 'x', doc: 'a' })).toBe('no'); // checked in Illustrator before any step
    expect(ranOf('E_TIMEOUT')).toBe('maybe');
    expect(ranOf('E_CRASHED')).toBe('maybe');
    expect(ranOf('E_REF_NOT_FOUND', { error: 'x', doc: 'a' })).toBe('yes');
    expect(ranOf('E_NOT_FOUND')).toBe('no'); // a file checked by the server
    expect(ranOf('E_REF_NOT_FOUND', { completed: 0, failed_step: 0 })).toBe('yes');
    // a bad colour inside step 1 of a batch that completed step 0 (live 2026-12-16 reported "no")
    expect(ranOf('E_ARGS', { completed: 2, failed_step: 1, results: [] })).toBe('yes');
    expect(ranOf('E_ARGS', { completed: 0, failed_step: 0, results: [] })).toBe('no');
    expect(ranOf('E_ARGS', { error: 'Unknown colour', where: 'inside an AIA helper called by your code' })).toBe('yes');
    expect(ranOf('E_EXPECT_DOC', { completed: 0, results: [] })).toBe('no');
    expect(JSON.parse(withCode('{"completed":2,"failed_step":2,"results":[{"ok":true},{"ok":true},{"ok":false,"error":"No items for \\"x\\""}]}')).ran).toBe('yes');
  });

  it('docs/api/README.md lists every code', () => {
    const doc = readFileSync(new URL('../../docs/api/README.md', import.meta.url), 'utf8');
    expect(Object.keys(ERROR_CODES).filter((c) => !doc.includes('`' + c + '`'))).toEqual([]);
  });
});
