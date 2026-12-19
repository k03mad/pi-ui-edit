import {stripTerminalSequences} from '@earendil-works/pi-tui';
import {type ArrayChange, diffArrays, parsePatch} from 'diff';

const segmenter = new Intl.Segmenter('und', {granularity: 'word'});

interface Part {
  text: string;
  changed: boolean;
}

export interface Line {
  type: 'add' | 'del' | 'context' | 'separator';
  oldLine: number | null;
  newLine: number | null;
  content: string;
  parts?: Part[];
}

export const plain = (text: string): string =>
  stripTerminalSequences(text).replaceAll(/[\p{Cc}--[\n\t]]/gv, '');

const tokenize = (lines: Line[]): string[] => {
  const text = lines.map(line => line.content).join('\n');

  return Array.from(segmenter.segment(text), part => part.segment);
};

const assignParts = (
  lines: Line[],
  changes: ArrayChange<string>[],
  skip: 'added' | 'removed',
): void => {
  let index = 0;

  for (const change of changes) {
    if (change[skip]) {
      continue;
    }

    for (const [offset, text] of change.value.join('').split('\n').entries()) {
      if (offset > 0) {
        index++;
      }

      const line = lines[index];

      if (text && line) {
        line.parts ??= [];
        line.parts.push({text, changed: change.added || change.removed});
      }
    }
  }
};

const highlightBlock = (removed: Line[], added: Line[], deadline: number): void => {
  if (removed.length === 0 || added.length === 0 || performance.now() >= deadline) {
    return;
  }

  const before = tokenize(removed);
  const after = tokenize(added);
  const timeout = deadline - performance.now();

  if (timeout <= 0) {
    return;
  }

  const changes = diffArrays(before, after, {timeout, maxEditLength: 2000});

  if (changes) {
    assignParts(removed, changes, 'added');
    assignParts(added, changes, 'removed');
  }
};

export const parse = (patch: string): Line[] => {
  const lines: Line[] = [];
  const hunks = parsePatch(patch.replaceAll(/\r$/gmu, '')).flatMap(file => file.hunks);

  // share one word highlighting budget across all hunks, keeping the line diff intact
  const deadline = performance.now() + 50;

  for (const hunk of hunks) {
    if (lines.length > 0) {
      lines.push({type: 'separator', oldLine: null, newLine: null, content: ''});
    }

    let oldLine = hunk.oldStart;
    let newLine = hunk.newStart;
    const removed: Line[] = [];
    const added: Line[] = [];

    for (const raw of hunk.lines) {
      const marker = raw[0];

      if (marker === '\\') {
        continue;
      }

      const content = plain(raw.slice(1));

      if (marker === '-') {
        const line: Line = {type: 'del', oldLine: oldLine++, newLine: null, content};
        removed.push(line);
        lines.push(line);
      } else if (marker === '+') {
        const line: Line = {type: 'add', oldLine: null, newLine: newLine++, content};
        added.push(line);
        lines.push(line);
      } else {
        highlightBlock(removed, added, deadline);
        removed.length = 0;
        added.length = 0;
        lines.push({type: 'context', oldLine: oldLine++, newLine: newLine++, content});
      }
    }

    highlightBlock(removed, added, deadline);
  }

  return lines;
};
