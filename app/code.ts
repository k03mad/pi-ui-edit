import {highlightCode, type Theme} from '@earendil-works/pi-coding-agent';
import {
  mixColors,
  sliceByColumn,
  stripTerminalSequences,
  visibleWidth,
  wrapTextWithAnsi,
} from '@earendil-works/pi-tui';

import type {Line} from './patch.ts';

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
  line: Line,
  styled: string,
  theme: Theme,
  start: number,
  length: number,
): string => {
  if (!line.parts) {
    return styled;
  }

  const background = line.type === 'add' ? 'toolSuccessBg' : 'toolErrorBg';
  const foreground = line.type === 'add' ? 'toolDiffAdded' : 'toolDiffRemoved';
  const bg = mixColors(theme.colors[background], theme.colors[foreground], 0.3, 'srgb');
  let offset = 0;
  let column = 0;
  let result = '';

  // Patch offsets are in JS string units; styled terminal slices use display columns.
  for (const part of line.parts) {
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
): string[] => {
  const text = line.content.replaceAll('\t', '  ');
  const code = highlight(text, language);
  const styled = line.type === 'context' ? `\u001B[2m${code}\u001B[22m` : code;

  // Adding inline backgrounds before wrapping can change where whitespace breaks.
  const wrapped = wrapTextWithAnsi(styled, width);
  let offset = 0;

  return wrapped.map(row => {
    if (!line.parts || !row) {
      return row || ' ';
    }

    const fragment = stripTerminalSequences(row);
    const start = text.indexOf(fragment, offset);

    if (start === -1) {
      return row;
    }

    offset = start + fragment.length;
    return inlineChanges(line, row, theme, start, fragment.length);
  });
};
