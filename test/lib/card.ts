import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {homedir} from 'node:os';
import path from 'node:path';
import {test} from 'node:test';

import type {Theme} from '@earendil-works/pi-coding-agent';

test('keeps the plain path and error message when the host does not expose link helpers', async t => {
  const hooks = registerHooks({
    resolve(name, context, next) {
      if (name === './dist/core/tools/render-utils.js') {
        throw new Error('not bundled');
      }

      return next(name, context);
    },
  });

  t.after(() => hooks.deregister());
  const {default: card} = await import('../../app/lib/card.ts');

  const theme = {
    style: (s: string): string => s,
    fg: (_: string, s: string): string => s,
    bold: (s: string): string => s,
  } as unknown as Theme;

  const cwd = path.join(homedir(), 'work');
  const edit = {theme, cwd, lines: [], error: 'read only', isError: true};

  const rows = card({...edit, file: path.join(cwd, 'a.ts')}, 40);

  assert.match(rows.join(''), /edit ~\/work\/a\.ts.*read only/u);
  assert.match(card({...edit, file: homedir()}, 40).join(''), /edit ~ /u);
  assert.match(card({...edit, file: 'a.ts'}, 40).join(''), /edit a\.ts/u);
});
