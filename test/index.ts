import assert from 'node:assert/strict';
import {homedir} from 'node:os';
import path from 'node:path';
import {test, type TestContext} from 'node:test';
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

test('delegates unrelated tool calls', t => {
  const registerToolRenderer = t.mock.fn();
  edit({registerToolRenderer} as unknown as ExtensionAPI);
  const resolve = registerToolRenderer.mock.calls[0]?.arguments[0];

  assert.equal(
    resolve('other', () => 1),
    1,
  );
});

test('ignores a result before the first call card', t => {
  const registerToolRenderer = t.mock.fn();
  edit({registerToolRenderer} as unknown as ExtensionAPI);
  const resolve = registerToolRenderer.mock.calls[0]?.arguments[0];
  const view = resolve('edit');
  const ctx = {state: {}, cwd: '/work', isError: false};

  const update = (details?: object, content: object[] = []): string[] =>
    view.renderResult({details, content}, {}, theme, ctx).render(60);

  assert.deepEqual(update(), []);
});

const setup = (
  t: TestContext,
): {
  view: {renderCall: (args: object, theme: object, ctx: object) => unknown};
  ctx: {state: object; cwd: string; isError: boolean};
  update: (details?: object, content?: object[]) => string[];
  card: {render: (width: number) => string[]};
  render: (width?: number) => string;
} => {
  const caps = getCapabilities();
  t.after(() => setCapabilities(caps));
  setCapabilities({...caps, hyperlinks: true});
  const registerToolRenderer = t.mock.fn();
  edit({registerToolRenderer} as unknown as ExtensionAPI);
  const resolve = registerToolRenderer.mock.calls[0]?.arguments[0];
  const view = resolve('edit');
  const ctx = {state: {}, cwd: '/work', isError: false};

  const update = (details?: object, content: object[] = []): string[] =>
    view.renderResult({details, content}, {}, theme, ctx).render(60);

  const card = view.renderCall({}, theme, ctx);
  const render = (width = 60): string => stripTerminalSequences(card.render(width).join('\n'));

  return {view, ctx, update, card, render};
};

test('reuses the call card for an empty update', t => {
  const {update, card, render} = setup(t);

  assert.deepEqual(update(), []);
  assert.match(render(), /edit/u);
  assert.equal(card.render(60), card.render(60));
});

for (const [file, label] of [
  ['/work', 'edit /work'],
  ['/work/a.ts', 'edit /work/a.ts'],
  ['./a.ts', 'edit ./a.ts'],
  ['file://%', 'edit file://%'],
  [homedir(), 'edit ~'],
  ['/other/file', 'edit /other/file'],
  ['/', 'edit /'],
] as const) {
  test(`labels the edit card for ${file}`, t => {
    const {view, ctx, card, render} = setup(t);

    assert.equal(view.renderCall({path: file}, theme, ctx), card);
    assert.ok(render().includes(label));
  });
}

test('shortens a home path without changing its link target', t => {
  const {view, ctx, card, render} = setup(t);
  const cwd = path.join(homedir(), 'git');
  const file = path.join(cwd, 'pi-ui-editor/test/index.ts');

  view.renderCall({path: file}, theme, {...ctx, cwd});

  assert.match(render(), /edit ~\/git\/pi-ui-editor\/test\/index\.ts/u);
  assert.ok(card.render(60).join('').includes(pathToFileURL(file).href));
});

test('links literal paths without normalizing their spelling', t => {
  const {view, ctx, card} = setup(t);
  const literal = '@types/hello\u3000world.ts';
  view.renderCall({path: literal}, theme, ctx);

  const {href} = pathToFileURL(path.join(ctx.cwd, literal));

  assert.ok(card.render(60).join('').includes(href));
});

test('wraps repeated patch updates to the available columns', t => {
  const {view, ctx, update, card, render} = setup(t);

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
});

test('preserves clean-copy markers across wrapped lines', t => {
  const {view, ctx, update, card} = setup(t);
  const marker = '\u001B[39;39m';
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
});

test('falls back to a default error when details disappear', t => {
  const {ctx, update, render} = setup(t);

  ctx.isError = true;

  update({}, [{type: 'text', text: 'failed'}, {type: 'image'}]);

  assert.match(render(), /failed/u);

  update();

  assert.match(render(), /Edit failed/u);
});

test('renders a light-theme patch', t => {
  const {view, ctx, update, render} = setup(t);

  view.renderCall({path: 'a.txt'}, {...theme, appearance: 'light'}, {...ctx, isError: false});
  ctx.isError = false;

  update({patch: '@@ -1 +1 @@\n-a\n+b\n'});

  assert.match(render(), /\+ │ b/u);
});
