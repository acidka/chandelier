// Before run_script sends code to Illustrator: does it parse as ES3, Illustrator's script language? Language
// errors (let, const, arrow functions, template strings, classes, trailing commas…) fail only inside Illustrator,
// after a round trip; here they are refused in milliseconds with the line (issue #5 C13). Library calls (.map,
// JSON, Object.keys) can't be told from the user's own helpers statically: those get a hint after Illustrator fails.
import { parse } from 'acorn';

/** A comment "// es3:off" anywhere in the code skips the check (ExtendScript extras acorn can't parse, e.g. E4X). */
export const ES3_OFF = /\/\/\s*es3:off\b/;

export interface Es3Problem { line: number; column: number; message: string; hint?: string }

const HINTS: [RegExp, string][] = [
  [/\b(let|const)\b/, 'use var'],
  [/=>/, 'use function () { … }'],
  [/`/, 'use \'…\' + value + \'…\''],
  [/\bclass\b/, 'use a constructor function'],
  [/\.\.\./, 'no spread: copy with a loop'],
  [/,\s*[\]}]/, 'no trailing comma in [ ] or { }'],
  [/\bof\b/, 'for (var i = 0; i < a.length; i++)'],
  [/\basync\b|\bawait\b/, 'ExtendScript runs synchronously'],
];

/** null when the body parses as ES3, else where it fails. #target / #include / #targetengine lines are ExtendScript
 *  preprocessor lines: blanked, so line numbers stay. */
export function es3Problem(body: string): Es3Problem | null {
  if (ES3_OFF.test(body)) return null;
  const src = body.replace(/^[ \t]*#(target|include|targetengine|includepath|script|strict|engine)\b[^\n]*/gm, '');
  try {
    parse(src, { ecmaVersion: 3, allowReturnOutsideFunction: true, allowReserved: true, locations: true });
    return null;
  } catch (e) {
    const err = e as { loc?: { line: number; column: number }; message: string };
    const line = err.loc?.line ?? 0, column = err.loc?.column ?? 0;
    const text = src.split('\n')[line - 1] ?? '';
    const hint = HINTS.find(([re]) => re.test(text.slice(Math.max(0, column - 12), column + 12)))?.[1];
    return { line, column: column + 1, message: err.message.replace(/\s*\(\d+:\d+\)$/, ''), ...(hint ? { hint } : {}) };
  }
}

/** After Illustrator failed: a hint when the error names an ES5+ call the code makes. Illustrator's messages are
 *  localized ("a.map не является функцией"), so the match is on the name in the error, not on its wording. */
const LIBRARY: [RegExp, RegExp, string][] = [
  [/\.(map|forEach|filter|reduce|reduceRight|some|every|find|findIndex|includes)\s*\(/g, /\b(map|forEach|filter|reduce|reduceRight|some|every|find|findIndex|includes)\b/, 'Array .map/.forEach/.filter… (ES5: use a for loop)'],
  [/\bJSON\s*\./g, /\bJSON\b/, 'JSON (use AIA.json / AIA.parse)'],
  [/\bObject\.(keys|assign|entries|values|create)\b/g, /\b(keys|assign|entries|values|create)\b/, 'Object.keys/assign… (use for…in)'],
  [/\.trim\s*\(\s*\)/g, /\btrim\b/, 'String#trim (use .replace(/^\\s+|\\s+$/g, ""))'],
  [/\]\s*\.indexOf\s*\(|\.indexOf\s*\(|\bArray\.isArray\b/g, /\b(indexOf|isArray)\b/, 'Array#indexOf / Array.isArray (loop; instanceof Array)'],
];
export function es3LibraryHint(error: string, body: string): string | undefined {
  const found = LIBRARY.filter(([inCode, inError]) => { inCode.lastIndex = 0; return inCode.test(body) && inError.test(error); }).map(([, , say]) => say);
  return found.length ? 'ExtendScript is ES3, not available: ' + found.join('; ') + '.' : undefined;
}
