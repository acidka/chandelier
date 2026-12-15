// Issue #5 C13: run_script code that isn't ES3 is refused before it reaches Illustrator.
import { describe, it, expect } from 'vitest';
import { es3Problem, es3LibraryHint } from '../../src/es3check.js';

describe('es3Problem', () => {
  it('accepts ES3 function bodies, return included, and preprocessor lines', () => {
    expect(es3Problem('#target illustrator\nvar d = app.activeDocument;\nreturn d.name;')).toBeNull();
    expect(es3Problem('var o = {a: 1, b: [1, 2]};\nfor (var k in o) {}\nreturn o;')).toBeNull();
  });
  it('names the line and a fix for ES6', () => {
    expect(es3Problem('var a = 1;\nlet b = 2;')).toMatchObject({ line: 2, hint: 'use var' });
    expect(es3Problem('var f = (x) => x;')).toMatchObject({ line: 1, hint: 'use function () { … }' });
    expect(es3Problem('var s = `x${1}`;')).toMatchObject({ line: 1 });
    expect(es3Problem('var o = {a: 1,};\nreturn o;')?.line).toBe(1);
  });
  it('// es3:off skips the check', () => expect(es3Problem('// es3:off\nlet x = 1;')).toBeNull());
});

describe('es3LibraryHint', () => {
  it('explains a failed ES5 call', () => {
    expect(es3LibraryHint('items.map is not a function', 'return items.map(function (i) { return i; });')).toMatch(/for loop/);
    expect(es3LibraryHint('JSON is undefined', 'return JSON.stringify(x);')).toMatch(/AIA.json/);
    expect(es3LibraryHint('a.map не является функцией', 'return a.map(f);')).toMatch(/for loop/);
  });
  it('stays quiet for other errors', () => {
    expect(es3LibraryHint('No such element', 'return items.map(f);')).toBeUndefined();
    expect(es3LibraryHint('x is not a function', 'return x();')).toBeUndefined();
  });
});
