import {highlightCode, type Theme} from '@earendil-works/pi-coding-agent';
import {
  mixColors,
  sliceByColumn,
  stripTerminalSequences,
  visibleWidth,
  wrapTextWithAnsi,
} from '@earendil-works/pi-tui';

import type {Line} from './patch.ts';

export const styles = {
  add: {sign: '+', fg: 'toolDiffAdded', bg: 'toolSuccessBg'},
  del: {sign: '-', fg: 'toolDiffRemoved', bg: 'toolErrorBg'},
  context: {sign: ' ', fg: 'toolDiffContext', bg: undefined},
} as const;

const highlight = (code: string, language: string | undefined): string => {
  if (!language || !code) {
    return code || ' ';
  }

  try {
    return highlightCode(code, language)[0] ?? code;
  } catch {
    return code;
  }
};

const inlineChanges = (
  type: Line['type'],
  parts: NonNullable<Line['parts']>,
  styled: string,
  theme: Theme,
  start: number,
  length: number,
): string => {
  const {fg: foreground, bg: background} = type === 'add' ? styles.add : styles.del;
  const bg = mixColors(theme.colors[background], theme.colors[foreground], 0.3, 'srgb');
  let offset = 0;
  let column = 0;
  let result = '';

  // Patch offsets are in JS string units; styled terminal slices use display columns.
  for (const part of parts) {
    const text = part.text.replaceAll('\t', '  ');
    const fragment = text.slice(Math.max(0, start - offset), Math.max(0, start + length - offset));
    offset += text.length;

    if (!fragment) {
      continue;
    }

    const width = visibleWidth(fragment);
    const span = sliceByColumn(styled, column, width);
    column += width;
    result += part.changed ? `${theme.style(span, {bg})}${theme.getBgAnsi(background)}` : span;
  }

  return `${result}\u001B[39m`;
};

export default (
  line: Line,
  language: string | undefined,
  width: number,
  theme: Theme,
): {code: string; spaces: number}[] => {
  const text = line.content.replaceAll('\t', '  ');
  const code = highlight(text, language);
  const styled = line.type === 'context' ? `\u001B[2m${code}\u001B[22m` : code;

  // Adding inline backgrounds before wrapping can change where whitespace breaks.
  const wrapped = wrapTextWithAnsi(styled, width);
  let offset = 0;

  return wrapped.map(row => {
    if (!row || (!line.parts && wrapped.length === 1)) {
      return {code: row || ' ', spaces: 0};
    }

    const fragment = stripTerminalSequences(row);
    const start = text.indexOf(fragment, offset);

    if (start === -1) {
      return {code: row, spaces: 0};
    }

    // count spaces lost to both Pi's wrapping and clean-copy's trailing trim
    const spaces = start - offset;
    offset = start + fragment.trimEnd().length;

    const rendered = line.parts
      ? inlineChanges(line.type, line.parts, row, theme, start, fragment.length)
      : row;

    return {code: rendered, spaces};
  });
};
