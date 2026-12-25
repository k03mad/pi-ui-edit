import * as tui from '@earendil-works/pi-tui';

// a redundant foreground reset marks the code boundaries without adding terminal cells
export const codeBoundary = '\u001B[39;39m';

interface Point {
  row: number;
  col: number;
}

interface Screen {
  getSelectionColumns: (line: string, ...args: unknown[]) => {start: number; end: number};
  getActiveSelectionText: () => string | undefined;
  getSelectionBounds: () => {start: Point; end: Point} | undefined;
  getSelectionSourceLine: (point: Point) => string;
}

const dedent = (screen: Screen, text: string): string => {
  const bounds = screen.getSelectionBounds();

  if (!bounds) {
    return text;
  }

  const {start, end} = bounds;
  const lines = text.split('\n');

  if (lines.length !== end.row - start.row + 1) {
    return text;
  }

  let indent = Infinity;
  let skipped = 0;

  for (const [index, line] of lines.entries()) {
    const source = screen.getSelectionSourceLine({...start, row: start.row + index});
    const left = source.indexOf(codeBoundary);

    if (left === -1) {
      return text;
    }

    if (!line) {
      continue;
    }

    const code = index === 0 ? tui.stripTerminalSequences(source.slice(left)) : line;
    const spaces = code.search(/[^ ]/u);

    if (spaces <= 0) {
      return text;
    }

    // a drag can start at the first token, leaving its indentation outside the selection
    if (index === 0) {
      skipped = Math.max(0, start.col - tui.visibleWidth(source.slice(0, left)));

      if (skipped > spaces) {
        return text;
      }
    }

    indent = Math.min(indent, spaces);
  }

  const firstIndent = Math.max(0, indent - skipped);
  return lines.map((line, index) => line.slice(index === 0 ? firstIndent : indent)).join('\n');
};

export const installSelection = (): (() => void) | undefined => {
  const screen = tui.TuiAltScreen?.prototype as unknown as Screen | undefined;
  const original = screen?.getSelectionColumns;

  if (!screen || typeof original !== 'function') {
    return;
  }

  // fullscreen Pi uses the same columns for drag highlighting and clipboard text
  const columns: Screen['getSelectionColumns'] = function (this: Screen, line, ...args) {
    const range = original.call(this, line, ...args);
    const left = line.indexOf(codeBoundary);

    if (left === -1) {
      return range;
    }

    const right = line.indexOf(codeBoundary, left + codeBoundary.length);

    if (right === -1) {
      return range;
    }

    const start = Math.max(range.start, tui.visibleWidth(line.slice(0, left)));
    const end = Math.min(range.end, tui.visibleWidth(line.slice(0, right)));
    return {start, end: Math.max(start, end)};
  };

  screen.getSelectionColumns = columns;

  const read = screen.getActiveSelectionText;

  const copy = function (this: Screen): string | undefined {
    const text = read.call(this);
    return text && screen.getSelectionColumns === columns ? dedent(this, text) : text;
  };

  if (
    typeof read === 'function' &&
    typeof screen.getSelectionBounds === 'function' &&
    typeof screen.getSelectionSourceLine === 'function'
  ) {
    screen.getActiveSelectionText = copy;
  }

  return (): void => {
    if (screen.getSelectionColumns === columns) {
      screen.getSelectionColumns = original;
    }

    if (screen.getActiveSelectionText === copy) {
      screen.getActiveSelectionText = read;
    }
  };
};
