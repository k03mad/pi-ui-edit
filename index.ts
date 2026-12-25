import type {
  EditToolDetails,
  EditToolInput,
  ExtensionAPI,
  Theme,
  ToolRenderers,
} from '@earendil-works/pi-coding-agent';
import {type Component, Container} from '@earendil-works/pi-tui';

import renderCard, {type Edit} from './app/card.ts';
import {parse, plain} from './app/patch.ts';
import {installSelection} from './app/selection.ts';

const empty = new Container();

class EditCard implements Component {
  private readonly edit: Edit;
  private cache: {width: number; rows: string[]} | undefined;
  private patch = '';

  public constructor(file: string, cwd: string, theme: Theme, isError: boolean) {
    this.edit = {file, cwd, theme, isError, lines: [], error: ''};
  }

  public update(file: string, cwd: string, theme: Theme, isError: boolean): void {
    Object.assign(this.edit, {file, cwd, theme, isError});
    this.invalidate();
  }

  public setResult(patch: string, error: string): void {
    if (patch !== this.patch) {
      this.edit.lines = parse(patch);
      this.patch = patch;
    }

    this.edit.error = plain(error);
    this.edit.isError = Boolean(error);
    this.invalidate();
  }

  public render(width: number): string[] {
    const size = Math.max(1, Math.floor(width));

    if (this.cache?.width !== size) {
      this.cache = {width: size, rows: renderCard(this.edit, size)};
    }

    return this.cache.rows;
  }

  public invalidate(): void {
    this.cache = undefined;
  }
}

interface State {
  editCard?: EditCard;
}

const renderer: ToolRenderers = {
  renderShell: 'self',
  renderCall(args, theme, context) {
    const state: State = context.state;
    const input = args as Partial<EditToolInput>;
    const file = String(input?.path ?? '');
    const {cwd, isError} = context;

    if (state.editCard) {
      state.editCard.update(file, cwd, theme, isError);
    } else {
      state.editCard = new EditCard(file, cwd, theme, isError);
    }

    return state.editCard;
  },
  renderResult(result, _options, _theme, context) {
    const {editCard}: State = context.state;

    if (!editCard) {
      return empty;
    }

    if (context.isError) {
      const message = result.content
        .filter(part => part.type === 'text')
        .map(part => part.text)
        .join('\n');

      editCard.setResult('', message || 'Edit failed');
    } else {
      const details: EditToolDetails | undefined = result.details;
      editCard.setResult(details?.patch ?? '', '');
    }

    return empty;
  },
};

export default (pi: ExtensionAPI): void => {
  pi.registerToolRenderer((name, next) => (name === 'edit' ? renderer : next()));

  let restore: (() => void) | undefined;

  pi.on('session_start', (_event, ctx) => {
    restore?.();
    restore = ctx.mode === 'tui' ? installSelection() : undefined;
  });

  pi.on('session_shutdown', () => {
    restore?.();
    restore = undefined;
  });
};
