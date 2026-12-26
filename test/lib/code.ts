import assert from 'node:assert/strict';
import {test} from 'node:test';

import type {Theme} from '@earendil-works/pi-coding-agent';
import {rgbColor, stripTerminalSequences} from '@earendil-works/pi-tui';

import code from '../../app/lib/code.ts';
import {type Line, parse} from '../../app/lib/patch.ts';

test('marks only changed words after tabs and wide characters', t => {
  t.mock.method(performance, 'now', () => 0);
  const color = rgbColor(20, 30, 40);

  const theme = {
    colors: {
      toolErrorBg: color,
      toolSuccessBg: color,
      toolDiffRemoved: color,
      toolDiffAdded: color,
    },
    style: (text: string) => `[${text}]`,
    getBgAnsi: () => '',
  } as unknown as Theme;

  const lines = parse('@@ -1 +1 @@\n-\t中 old end\n+\t中 new end\n');

  assert.deepEqual(
    lines.flatMap(line =>
      code(line, undefined, 40, theme).map(row => stripTerminalSequences(row.code)),
    ),
    ['  中 [old] end', '  中 [new] end'],
  );
});

test('keeps wrapped output readable when stripped ANSI text no longer matches the original offsets', () => {
  const content = 'a\u001B[31mb\u001B[39m';

  const line: Line = {
    type: 'add',
    content,
    oldLine: null,
    newLine: 1,
    parts: [{text: content, changed: true}],
  };

  const [row] = code(line, undefined, 20, {} as Theme);

  assert.ok(row);
  assert.equal(stripTerminalSequences(row.code), 'ab');

  assert.deepEqual(code({...line, content: '\n'}, undefined, 10, {} as Theme), [
    {code: ' ', spaces: 0},
    {code: ' ', spaces: 0},
  ]);
});

test('counts skipped spaces between wrapped fragments but not within long words', () => {
  const line: Line = {type: 'add', content: '中中   abcdefghi', oldLine: null, newLine: 1};

  assert.deepEqual(code(line, undefined, 4, {} as Theme), [
    {code: '中中', spaces: 0},
    {code: 'abcd', spaces: 3},
    {code: 'efgh', spaces: 0},
    {code: 'i', spaces: 0},
  ]);
});
