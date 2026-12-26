import assert from 'node:assert/strict';
import {test} from 'node:test';

import {parse, plain} from '../../app/lib/patch.ts';

test('pairs adjacent changes while keeping hunk numbers, contextual lines and EOF markers', () => {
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
  assert.equal(plain('\u001B[31mred\n\t\0'), 'red\n\t');
});

test('preserves line changes without inline highlighting for oversized lines or exhausted time budgets', t => {
  const long = 'x'.repeat(4097);

  for (const [a, b] of [
    [long, 'one'],
    ['one', long],
  ]) {
    const lines = parse(`@@ -1 +1 @@\n-${a}\n+${b}\n`);
    assert.equal(lines.length, 2);
    assert.equal(lines[0]?.parts, undefined);
  }

  const clock = t.mock.method(performance, 'now', () => 100);

  for (const calls of [1, 2]) {
    let elapsed = 0;
    clock.mock.mockImplementation(() => (elapsed++ < calls ? 0 : 100));

    const lines = parse('@@ -1 +1 @@\n-old\n+new\n');
    assert.equal(lines[0]?.parts, undefined);
  }
});
