import assert from 'node:assert/strict';
import {test} from 'node:test';

import type {Theme} from '@earendil-works/pi-coding-agent';
import {stripTerminalSequences} from '@earendil-works/pi-tui';

import code from '../../app/lib/code.ts';
import type {Line} from '../../app/lib/patch.ts';

test('keeps wrapped output readable when stripped ANSI text no longer matches the original offsets', () => {
  const content = 'a\u001B[31mb\u001B[39m';

  const line: Line = {
    type: 'add',
    content,
    oldLine: null,
    newLine: 1,
    parts: [{text: content, changed: true}],
  };

  assert.equal(stripTerminalSequences(code(line, undefined, 20, {} as Theme).join('')), 'ab');
  assert.deepEqual(code({...line, content: '\n'}, undefined, 10, {} as Theme), [' ', ' ']);
});
