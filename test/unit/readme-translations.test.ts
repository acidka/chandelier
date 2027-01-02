// The translated READMEs stay in step with the English one: same release, same language bar, badges and images,
// and every in-page link has its anchor. So do the features and panel pages (docs/i18n/<lang>/).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../../', import.meta.url);
const read = (f: string) => readFileSync(new URL(f, root), 'utf8');
const LANGS = ['README.uk.md', 'README.zh-CN.md', 'README.ja.md', 'README.ko.md', 'README.es.md', 'README.pt-BR.md', 'README.de.md', 'README.fr.md'];
const en = read('README.md');
const version = JSON.parse(read('package.json')).version as string;
const badges = /<p align="center">\n {2}<a href="LICENSE">[\s\S]*?<\/p>/.exec(en)![0];
const images = (s: string) => [...s.matchAll(/(?:src|srcset)="(docs\/assets\/[^"]+)"/g)].map((m) => m[1]).sort();
const anchors = (s: string) => new Set([...s.matchAll(/<a id="([^"]+)"><\/a>/g)].map((m) => m[1]));
const inPage = (s: string) => [...new Set([...s.matchAll(/(?:href="|\]\()#([a-z0-9-]+)/g)].map((m) => m[1]))];

describe('README translations', () => {
  it('the English README links every translation', () => {
    for (const f of LANGS) expect(en, f).toContain(`<a href="${f}">`);
  });
  for (const f of LANGS) {
    it(f, () => {
      const s = read(f);
      expect(s, 'current release').toContain(`**${version}**`);
      expect(s, 'badges as in English').toContain(badges);
      expect(images(s), 'same images').toEqual(images(en));
      expect(s, 'link back to English').toContain('<a href="README.md">English</a>');
      for (const o of LANGS) expect(s, o).toContain(o === f ? '<b>' : `<a href="${o}">`);
      const ids = anchors(s);
      for (const id of inPage(s)) expect(ids.has(id), `#${id} has an anchor`).toBe(true);
    });
    const lang = f.slice('README.'.length, -'.md'.length);
    for (const page of ['features', 'panel']) {
      it(`docs/i18n/${lang}/${page}.md`, () => {
        const s = read(`docs/i18n/${lang}/${page}.md`), e = read(`docs/${page}.md`);
        const bullets = (t: string) => (t.match(/^- \*\*/gm) ?? []).length;
        const tools = (t: string) => [...t.matchAll(/^\| .*$/gm)].flatMap((m) => [...m[0].matchAll(/`([a-z_]+)`/g)].map((n) => n[1]));
        const shots = (t: string) => [...t.matchAll(/(?:src|srcset)="[^"]*?(assets\/[^"]+)"/g)].map((m) => m[1]);
        expect(bullets(s), 'bullets').toBe(bullets(e));
        expect(tools(s), 'tool table').toEqual(tools(e));
        expect(shots(s), 'images').toEqual(shots(e));
        expect(read(f), 'linked from the README').toContain(`docs/i18n/${lang}/${page}.md`);
      });
    }
  }
});
