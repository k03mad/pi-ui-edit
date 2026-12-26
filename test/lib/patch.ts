import assert from 'node:assert/strict';
import {test} from 'node:test';

import {parse, plain} from '../../app/lib/patch.ts';

test('pairs adjacent edits while preserving hunk metadata', () => {
  const lines = parse(
    '@@ -2,2 +2,3 @@\r\n keep\r\n-a.b = 3.14;\r\n+c.d = 3.14;\r\n+more\r\n@@ -12 +13 @@\n-old\n+new\n\\ No newline at end of file\n',
  );

  assert.deepEqual(
    lines.map(l => [l.type, l.oldLine, l.newLine]),
    [
      ['context', 2, 2],
      ['del', 3, null],
      ['add', null, 3],
      ['add', null, 4],
      ['meta', null, null],
      ['del', 12, null],
      ['add', null, 13],
      ['meta', null, null],
    ],
  );

  assert.equal(lines[1]?.parts?.[0]?.text, 'a.b');
  assert.equal(lines[2]?.parts?.[0]?.text, 'c.d');
  assert.equal(lines[3]?.parts, undefined);
  assert.equal(lines[4]?.content, '…');
});

test('removes ANSI and NUL without stripping layout whitespace', () => {
  assert.equal(plain('\u001B[31mred\n\t\0'), 'red\n\t');
});

test('restarts pairing after a context line in the same hunk', t => {
  t.mock.method(performance, 'now', () => 0);

  const lines = parse('@@ -1,4 +1,3 @@\n-old A\n-orphan\n+new A\n keep\n-old B\n+new B\n');

  assert.equal(lines[1]?.content, 'orphan');
  assert.equal(lines[1]?.parts, undefined);

  assert.deepEqual(
    lines.slice(-2).map(line => line.parts),
    ['old', 'new'].map(text => [
      {text, changed: true},
      {text: ' B', changed: false},
    ]),
  );
});

const checkPlainPair = (before: string, after: string): void => {
  assert.deepEqual(parse(`@@ -1 +1 @@\n-${before}\n+${after}\n`), [
    {type: 'del', oldLine: 1, newLine: null, content: before},
    {type: 'add', oldLine: null, newLine: 1, content: after},
  ]);
};

test('avoids inline highlighting for oversized lines', () => {
  const long = 'x'.repeat(4097);

  for (const [a, b] of [
    [long, 'one'],
    ['one', long],
  ] as const) {
    checkPlainPair(a, b);
  }
});

for (const calls of [1, 2]) {
  test(`stops inline highlighting when the budget expires after ${calls} checks`, t => {
    const clock = t.mock.method(performance, 'now', () => 100);

    let elapsed = 0;
    clock.mock.mockImplementation(() => (elapsed++ < calls ? 0 : 100));
    checkPlainPair('old', 'new');
  });
}
