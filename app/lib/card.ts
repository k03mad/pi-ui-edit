import {createRequire} from 'node:module';
import {homedir} from 'node:os';
import path from 'node:path';

import {
  getLanguageFromPath,
  getPackageDir,
  type Theme,
  type ThemeStyle,
} from '@earendil-works/pi-coding-agent';
import {mixColors, rgbColor, truncateToWidth, visibleWidth} from '@earendil-works/pi-tui';

import renderCode, {styles} from './code.ts';
import {type Line, plain} from './patch.ts';

// pi-ui-clean-copy reads one marker before labels and a pair around code
const boundary = '\u001B[39;39m';

const shortenHome = (file: string): string => {
  const home = homedir();

  return file === home || file.startsWith(`${home}${path.sep}`)
    ? `~${file.slice(home.length)}`
    : file;
};

interface PathUtils {
  shortenPath: (file: string) => string;
  linkPath: (label: string, file: string, cwd: string) => string;
}

// match the built-in read tool without probing the file system during render
const {shortenPath, linkPath} = ((): PathUtils => {
  try {
    const load = createRequire(path.join(getPackageDir(), 'package.json'));
    return load('./dist/core/tools/render-utils.js') as PathUtils;
  } catch {
    // bundled hosts may not expose internal modules
    return {shortenPath: shortenHome, linkPath: label => label};
  }
})();

const renderPath = (cwd: string, file: string): string => {
  const label = plain(shortenPath(file)).replaceAll(/[\n\t]/gu, ' ');

  try {
    return label && linkPath(label, file, cwd);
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

  const labelRow = (text: string): string => cardRow(boundary + text);
  const label = renderPath(cwd, file);
  const title = theme.fg('toolTitle', theme.bold('edit'));
  const header = label ? `${title} ${theme.fg('accent', label)}` : title;
  const output = [cardRow(''), labelRow(header), cardRow('')];

  if (error) {
    for (const line of error.split('\n')) {
      output.push(labelRow(theme.fg('error', line)));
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
  const border = labelRow(theme.fg('dim', '╌'.repeat(inner)));
  const divider = theme.fg('dim', '│');
  output.push(border);

  for (const line of lines) {
    if (line.type === 'meta') {
      output.push(labelRow(theme.fg('dim', line.content)));
      continue;
    }

    const {sign, fg, bg} = styles[line.type];
    const number = line.newLine ?? line.oldLine;
    const stripe = bg ? theme.fg(fg, '▌') : ' ';
    const lineNumber = theme.fg(fg, String(number).padStart(digits));
    const prefix = `${stripe} ${lineNumber} ${theme.fg(fg, sign)} ${divider} `;
    const continuation = `${stripe} ${padding}   ${divider} `;
    const wrapped = renderCode(line, language, codeWidth, theme);

    for (const [index, {code, spaces}] of wrapped.entries()) {
      const gutter = index === 0 ? prefix : continuation;
      // a second opening marker means continuation, then one per omitted space
      const opening = boundary.repeat(index === 0 ? 1 : 2 + spaces);
      const content = `${gutter}${opening}${code}${boundary}${bg ? theme.getBgAnsi(bg) : ''}`;
      output.push(cardRow(content, bg));
    }
  }

  output.push(border);
  return output;
};
