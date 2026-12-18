import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

import {getLanguageFromPath, type Theme, type ThemeStyle} from '@earendil-works/pi-coding-agent';
import {
  getCapabilities,
  hyperlink,
  mixColors,
  rgbColor,
  truncateToWidth,
  visibleWidth,
} from '@earendil-works/pi-tui';

import renderCode from './code.ts';
import {type Line, plain} from './patch.ts';

const styles = {
  add: {sign: '+', fg: 'toolDiffAdded', bg: 'toolSuccessBg'},
  del: {sign: '-', fg: 'toolDiffRemoved', bg: 'toolErrorBg'},
  context: {sign: ' ', fg: 'toolDiffContext', bg: undefined},
} as const;

const displayPath = (cwd: string, file: string): string => {
  if (!file) {
    return '';
  }

  const absolute = path.resolve(cwd, file);
  const relative = path.relative(cwd, absolute);

  if (relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative)) {
    return relative || '.';
  }

  const home = homedir();

  if (absolute === home || absolute.startsWith(`${home}${path.sep}`)) {
    return `~${absolute.slice(home.length)}`;
  }

  return file;
};

const renderPath = (cwd: string, file: string): string => {
  const label = plain(displayPath(cwd, file)).replaceAll(/[\n\t]/gu, ' ');

  if (!label || !getCapabilities().hyperlinks) {
    return label;
  }

  const target = file.replace(/^@/u, '');
  const home = target === '~' || target.startsWith('~/') || target.startsWith(`~${path.sep}`);

  try {
    const absolute = target.startsWith('file://')
      ? fileURLToPath(target)
      : path.resolve(cwd, home ? path.join(homedir(), target.slice(2)) : target);

    return hyperlink(label, pathToFileURL(absolute).href);
  } catch {
    // a file URL may be incomplete while arguments are streaming
    return label;
  }
};

const cardStyle = (theme: Theme, isError: boolean): ThemeStyle => {
  if (isError) {
    return {bg: 'toolErrorBg'};
  }

  const bg =
    theme.appearance === 'dark'
      ? mixColors(theme.colors.toolPendingBg, rgbColor(0, 0, 0), 0.2, 'srgb')
      : 'toolPendingBg';

  return {bg};
};

export interface Edit {
  file: string;
  cwd: string;
  theme: Theme;
  isError: boolean;
  lines: Line[];
  error: string;
}

export default (edit: Edit, width: number): string[] => {
  const {file, cwd, theme, isError, lines, error} = edit;
  const inner = Math.max(1, width - 2);
  const style = cardStyle(theme, isError);
  const outer = (text: string): string => theme.style(text, style);

  const margin = outer(' ');

  const cardRow = (content: string, bg?: 'toolSuccessBg' | 'toolErrorBg'): string => {
    // A full reset after clipping would also clear the background under the padding.
    const row = truncateToWidth(content, inner, '', true).replaceAll('\u001B[0m', '\u001B[22;39m');
    const text = bg ? `${margin}${theme.bg(bg, row)}${margin}` : outer(` ${row} `);
    return truncateToWidth(text, width, '');
  };

  const label = renderPath(cwd, file);
  const title = theme.fg('toolTitle', theme.bold('edit'));
  const header = label ? `${title} ${theme.fg('accent', label)}` : title;
  const output = [cardRow(''), cardRow(header), cardRow('')];

  if (error) {
    for (const line of error.split('\n')) {
      output.push(cardRow(theme.fg('error', line)));
    }
  }

  if (lines.length === 0 || error) {
    return output;
  }

  const largest = lines.reduce(
    (max, line) => Math.max(max, line.oldLine ?? 0, line.newLine ?? 0),
    0,
  );

  const digits = Math.max(2, String(largest).length);
  const padding = ' '.repeat(digits);
  const codeWidth = Math.max(1, inner - visibleWidth(`▌ ${padding}   │ `));
  const language = getLanguageFromPath(file);
  const border = cardRow(theme.fg('dim', '╌'.repeat(inner)));
  const divider = theme.fg('dim', '│');
  output.push(border);

  for (const line of lines) {
    if (line.type === 'separator') {
      output.push(cardRow(theme.fg('dim', '...')));
      continue;
    }

    const {sign, fg, bg} = styles[line.type];
    const number = line.newLine ?? line.oldLine;
    const stripe = bg ? theme.fg(fg, '▌') : ' ';
    const lineNumber = theme.fg(fg, String(number).padStart(digits));
    const prefix = `${stripe} ${lineNumber} ${theme.fg(fg, sign)} ${divider} `;
    const continuation = `${stripe} ${padding}   ${divider} `;
    const wrapped = renderCode(line, language, codeWidth, theme);

    for (const [index, code] of wrapped.entries()) {
      // Restore the line background before padding a wrapped, highlighted span.
      const content = `${index === 0 ? prefix : continuation}${code}${bg ? theme.getBgAnsi(bg) : ''}`;
      output.push(cardRow(content, bg));
    }
  }

  output.push(border);
  return output;
};
