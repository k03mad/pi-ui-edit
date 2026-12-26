import assert from 'node:assert/strict';
import {homedir} from 'node:os';
import path from 'node:path';
import {test} from 'node:test';
import {pathToFileURL} from 'node:url';

import type {ExtensionAPI} from '@earendil-works/pi-coding-agent';
import {
  getCapabilities,
  setCapabilities,
  rgbColor,
  stripTerminalSequences,
  visibleWidth,
} from '@earendil-works/pi-tui';

import edit from '../app/index.ts';

const color = (_: string, s: string): string => s;

const theme = {
  appearance: 'dark',
  fg: color,
  bg: color,
  bold: (s: string): string => s,
  style: (s: string): string => s,
  getBgAnsi: (): string => '',
  colors: new Proxy({}, {get: (): ReturnType<typeof rgbColor> => rgbColor(20, 30, 40)}),
};

test('renders updates into one card, wraps code by terminal columns and retains clean-copy markers', t => {
  const caps = getCapabilities();
  t.after(() => setCapabilities(caps));
  setCapabilities({...caps, hyperlinks: true});
  const registerToolRenderer = t.mock.fn();
  edit({registerToolRenderer} as unknown as ExtensionAPI);
  const resolve = registerToolRenderer.mock.calls[0]?.arguments[0];

  assert.equal(
    resolve('other', () => 1),
    1,
  );

  const view = resolve('edit');
  const ctx = {state: {}, cwd: '/work', isError: false};

  const update = (details?: object, content: object[] = []): string[] =>
    view.renderResult({details, content}, {}, theme, ctx).render(60);

  assert.deepEqual(update(), []);
  const card = view.renderCall({}, theme, ctx);
  const render = (width = 60): string => stripTerminalSequences(card.render(width).join('\n'));
  assert.match(render(), /edit/u);
  assert.equal(card.render(60), card.render(60));

  for (const [file, label] of [
    ['/work', 'edit /work'],
    ['/work/a.ts', 'edit /work/a.ts'],
    ['./a.ts', 'edit ./a.ts'],
    ['file://%', 'edit file://%'],
    [homedir(), 'edit ~'],
    ['/other/file', 'edit /other/file'],
    ['/', 'edit /'],
  ] as const) {
    assert.equal(view.renderCall({path: file}, theme, ctx), card);
    assert.ok(render().includes(label));
  }

  const cwd = path.join(homedir(), 'git');
  const file = path.join(cwd, 'pi-ui-editor/test/index.ts');
  view.renderCall({path: file}, theme, {...ctx, cwd});
  assert.match(render(), /edit ~\/git\/pi-ui-editor\/test\/index\.ts/u);
  assert.ok(card.render(60).join('').includes(pathToFileURL(file).href));

  const literal = '@types/hello\u3000world.ts';
  view.renderCall({path: literal}, theme, ctx);
  const {href} = pathToFileURL(path.join(ctx.cwd, literal));
  assert.ok(card.render(60).join('').includes(href));
  view.renderCall({path: 'code.ts'}, theme, ctx);

  const patch =
    '@@ -1,2 +1,3 @@\n context\n-const old = 1;\n+const newer = 2;\n+\n@@ -100 +101 @@\n-\told words here\n+\t中 new words here\n';

  update({patch});
  update({patch});
  assert.match(render(), /101 \+ │/u);
  assert.match(render(), /newer/u);
  assert.ok(card.render(26).every((line: string) => visibleWidth(line) <= 26));
  const marker = '\u001B[39;39m';
  assert.ok(card.render(60).join('').includes(marker));
  update();
  assert.doesNotMatch(render(), /newer/u);

  view.renderCall({path: 'CHANGELOG.md'}, theme, ctx);
  const first = 'Files marked `Created` in earlier summaries carry over to';
  update({patch: `@@ -0,0 +1,2 @@\n+${first} \`Modified\`.\n+next\n`});
  const rows: string[] = card.render(68).slice(4, 7);

  assert.deepEqual(
    rows.map(row => row.split(marker).length - 1),
    [2, 4, 2],
  );

  assert.deepEqual(
    rows.map(row => stripTerminalSequences(row).slice(10).trimEnd()),
    [first, '`Modified`.', 'next'],
  );

  ctx.isError = true;
  update({}, [{type: 'text', text: 'failed'}, {type: 'image'}]);
  assert.match(render(), /failed/u);
  update();
  assert.match(render(), /Edit failed/u);
  view.renderCall({path: 'a.txt'}, {...theme, appearance: 'light'}, {...ctx, isError: false});
  ctx.isError = false;
  update({patch: '@@ -1 +1 @@\n-a\n+b\n'});
  assert.match(render(), /\+ │ b/u);
});
