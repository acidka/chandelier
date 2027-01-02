// The docs hold together (docs/updating-docs.md): links and anchors resolve, every page is indexed, and the facts a
// script can check (version, tool count, environment variables, live suites) match the code.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (f: string) => readFileSync(join(root, f), 'utf8').replace(/\r\n/g, '\n');
const git = (...a: string[]) => execFileSync('git', a, { cwd: root, encoding: 'utf8' }).split('\0').filter((f) => f && existsSync(join(root, f)));
const pages = git('ls-files', '-zco', '--exclude-standard', '--', '*.md');
const version = JSON.parse(read('package.json')).version as string;
const prose = (f: string) => read(f).replace(/^(```|~~~)[\s\S]*?^\1/gm, '');

/** The ids GitHub gives a page's headings, plus explicit ones. */
const idCache = new Map<string, Set<string>>();
function ids(f: string) {
  let out = idCache.get(f);
  if (out) return out;
  out = new Set<string>();
  const seen: Record<string, number> = {};
  for (const [, h] of prose(f).matchAll(/^#{1,6} (.+?)\s*$/gm)) {
    const s = h.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<[^>]+>/g, '').toLowerCase().trim().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');
    out.add(seen[s] ? `${s}-${seen[s]}` : s);
    seen[s] = (seen[s] ?? 0) + 1;
  }
  for (const [, id] of prose(f).matchAll(/\bid="([^"]+)"/g)) out.add(id);
  idCache.set(f, out);
  return out;
}

describe('docs', () => {
  it('every relative link and anchor resolves', () => {
    const broken: string[] = [];
    for (const f of pages) {
      for (const m of prose(f).replace(/`[^`\n]*`/g, '').matchAll(/\]\(([^)\s]+)\)|(?:href|src|srcset)="([^"]+)"/g)) {
        const link = m[1] ?? m[2];
        if (/^[a-z]+:/i.test(link)) continue;
        const [path, anchor] = link.split('#');
        const target = path ? posix.normalize(posix.join(posix.dirname(f), decodeURI(path))) : f;
        if (!existsSync(join(root, target)) || (anchor && target.endsWith('.md') && !ids(target).has(decodeURI(anchor)))) broken.push(`${f}: ${link}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it('docs/README.md lists every page', () => {
    const index = read('docs/README.md');
    const missing = pages.filter((f) => /^docs\/(research\/)?[^/]+\.md$/.test(f) && f !== 'docs/README.md' && !index.includes(`(${f.slice(5)})`));
    expect(missing).toEqual([]);
  });

  it('pages about the current state name the current version', () => {
    for (const f of ['README.md', 'docs/README.md', 'docs/roadmap.md', 'docs/plan.md', 'docs/production-plan.md', 'CHANGELOG.md']) expect(read(f), f).toContain(version);
  });

  it('the tool count is the real one', () => {
    const table = /<!-- tools:start[\s\S]*<!-- tools:end -->/.exec(read('docs/api/README.md'))![0]; // kept current by the test api-docs
    const names = [...table.matchAll(/^\| \[`([a-z_]+)`\]/gm)].map((m) => m[1]);
    const count = names.length - 1; // `events` is there only with the panel
    for (const f of ['README.md', 'docs/README.md', 'docs/features.md', 'docs/plan.md', 'plugin/README.md']) expect(read(f), f).toContain(`${count} tools`);
    for (const n of names) expect(read('docs/features.md'), n).toContain(`\`${n}\``);
  });

  it('every CHANDELIER_* variable is explained in the API reference', () => {
    const internal = ['CALLS_FILE', 'CODEX_BASE', 'CODEX_HOME', 'DIR', 'DIST', 'FAKE_COM', 'FAKE_RUNNING', 'PANEL_FILE', 'SCENE']; // tests and the panel's own launcher
    const names = new Set(git('ls-files', '-z', '--', 'src').flatMap((f) => [...read(f).matchAll(/CHANDELIER_([A-Z_]*[A-Z])/g)].map((m) => m[1])));
    const api = read('docs/api/README.md');
    expect([...names].filter((n) => !internal.includes(n) && !api.includes(`CHANDELIER_${n}`))).toEqual([]);
  });

  it('AGENTS.md lists every live suite', () => {
    const agents = read('AGENTS.md');
    expect(readdirSync(join(root, 'test')).filter((f) => /^live-.*\.mjs$/.test(f) && f !== 'live-lib.mjs' && !agents.includes(f))).toEqual([]);
  });
});
