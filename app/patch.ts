import {stripTerminalSequences} from '@earendil-works/pi-tui';
import {type ArrayChange, diffArrays, parsePatch} from 'diff';

const segmenter = new Intl.Segmenter('und', {granularity: 'word'});
const maxInlineLength = 4096;

interface Part {
  text: string;
  changed: boolean;
}

export interface Line {
  type: 'add' | 'del' | 'context' | 'meta';
  oldLine: number | null;
  newLine: number | null;
  content: string;
  parts?: Part[];
}

export const plain = (text: string): string =>
  stripTerminalSequences(text).replaceAll(/[\p{Cc}--[\n\t]]/gv, '');

// separate code punctuation that word segmentation can join, keeping decimal numbers intact
const tokenize = (line: Line): string[] =>
  line.content
    .split(/([,:;]|(?<!\d)\.|\.(?!\d))/u)
    .flatMap(text => Array.from(segmenter.segment(text), part => part.segment));

const partsFor = (changes: ArrayChange<string>[], skip: 'added' | 'removed'): Part[] => {
  const parts: Part[] = [];

  for (const change of changes) {
    if (change[skip]) {
      continue;
    }

    const text = change.value.join('');
    const changed = change.added || change.removed;
    const previous = parts.at(-1);

    // bridge single-character gaps without highlighting the unchanged suffix
    if (previous?.changed && (changed || (text.length === 1 && change !== changes.at(-1)))) {
      previous.text += text;
    } else {
      parts.push({text, changed});
    }
  }

  return parts;
};

const highlightPair = (removed: Line, added: Line, deadline: number): void => {
  if (
    removed.content.length > maxInlineLength ||
    added.content.length > maxInlineLength ||
    performance.now() >= deadline
  ) {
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
    removed.parts = partsFor(changes, 'added');
    added.parts = partsFor(changes, 'removed');
  }
};

export const parse = (patch: string): Line[] => {
  const lines: Line[] = [];
  const hunks = parsePatch(patch.replaceAll(/\r$/gmu, '')).flatMap(file => file.hunks);

  // share one word highlighting budget across all hunks, keeping the line diff intact
  const deadline = performance.now() + 50;

  for (const hunk of hunks) {
    if (lines.length > 0) {
      lines.push({type: 'meta', oldLine: null, newLine: null, content: '...'});
    }

    let oldLine = hunk.oldStart;
    let newLine = hunk.newStart;
    const removed: Line[] = [];
    let pair = 0;

    for (const raw of hunk.lines) {
      const marker = raw[0];

      if (marker === '\\') {
        lines.push({type: 'meta', oldLine: null, newLine: null, content: plain(raw)});
        continue;
      }

      const content = plain(raw.slice(1));

      if (marker === '-') {
        const line: Line = {type: 'del', oldLine: oldLine++, newLine: null, content};
        removed.push(line);
        lines.push(line);
      } else if (marker === '+') {
        const line: Line = {type: 'add', oldLine: null, newLine: newLine++, content};
        const original = removed[pair++];

        if (original) {
          highlightPair(original, line, deadline);
        }

        lines.push(line);
      } else {
        removed.length = 0;
        pair = 0;
        lines.push({type: 'context', oldLine: oldLine++, newLine: newLine++, content});
      }
    }
  }

  return lines;
};
