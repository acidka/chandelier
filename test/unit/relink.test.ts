// Relinking: modify_items {link} arguments, and which old file a missing link had (runtime A.links, quirk C46).
import { describe, it, expect } from 'vitest';
import { loadRuntime } from './shim.mjs';
import { modify_items } from '../../src/tools/modify.js';

const placed = (uuid: string, path: string | null) => ({ typename: 'PlacedItem', uuid, get file() { if (!path) throw new Error('There is no file associated with this item'); return { fsName: path }; } });
const manifest = (...paths: string[]) => `<xmpMM:Ingredients><stRef:filePath>/x/ingredient.png</stRef:filePath></xmpMM:Ingredients><xmpMM:Manifest><rdf:Bag>${paths.map((p) => `<stRef:filePath>${p}</stRef:filePath>`).join('')}</rdf:Bag></xmpMM:Manifest>`;
const links = (items: ReturnType<typeof placed>[], xmp: string) => {
  const { A, doc } = loadRuntime();
  Object.assign(doc, { placedItems: items, XMPString: xmp });
  return A.links(doc).map((l: any) => [l.item.uuid, l.path, l.missing]);
};

describe('old file of a missing link', () => {
  it('by its place in the manifest when the readable links fit it', () => {
    expect(links([placed('1', null), placed('2', '/a/k.png'), placed('3', null)], manifest('/a/one &amp; co.png', '/a/k.png', '/a/three.png')))
      .toEqual([['1', '/a/one & co.png', true], ['2', '/a/k.png', false], ['3', '/a/three.png', true]]);
  });
  it('the one path left over when the order no longer fits', () => {
    expect(links([placed('2', '/a/k.png'), placed('9', '/a/new.png'), placed('1', null)], manifest('/a/one.png', '/a/k.png'))[2]).toEqual(['1', '/a/one.png', true]);
  });
  it('unknown rather than guessed when several are left, or there is no manifest', () => {
    expect(links([placed('2', '/a/new.png'), placed('1', null)], manifest('/a/one.png', '/a/two.png', '/a/k.png'))[1]).toEqual(['1', null, true]);
    expect(links([placed('1', null)], '')).toEqual([['1', null, true]]);
  });
});

describe('modify_items link', () => {
  const step = (a: any) => (modify_items.step!(a, {} as any) as any).args;
  it('says whether it is a folder, also per item', () => {
    const a = step({ refs: '1', link: 'src', items: [{ ref: '2', link: 'package.json' }, { ref: '3', opacity: 50 }] });
    expect(a.link).toMatch(/\/src$/);
    expect(a.link_dir).toBe(true);
    expect(a.items[0].link_dir).toBe(false);
    expect(a.items[1]).toEqual({ ref: '3', opacity: 50 });
  });
  it('refuses a path that does not exist', () => expect(() => step({ refs: '1', link: '/nope/x.png' })).toThrow(/^File not found: /));
});
