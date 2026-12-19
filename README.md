[cmd-btw](https://github.com/k03mad/pi-cmd-btw/blob/master/README.md) · [cmd-context](https://github.com/k03mad/pi-cmd-context/blob/master/README.md)\
[prompt-code-audit](https://github.com/k03mad/pi-prompt-code-audit/blob/master/README.md) · [prompt-codex-image](https://github.com/k03mad/pi-prompt-codex-image/blob/master/README.md) · [prompt-deps-rollout](https://github.com/k03mad/pi-prompt-deps-rollout/blob/master/README.md)\
[tool-background](https://github.com/k03mad/pi-tool-background/blob/master/README.md) · [tool-recall](https://github.com/k03mad/pi-tool-recall/blob/master/README.md) · [tool-reload](https://github.com/k03mad/pi-tool-reload/blob/master/README.md) · [tool-todo](https://github.com/k03mad/pi-tool-todo/blob/master/README.md) · [tool-web](https://github.com/k03mad/pi-tool-web/blob/master/README.md)\
[ui-bell](https://github.com/k03mad/pi-ui-bell/blob/master/README.md) · [ui-clean-copy](https://github.com/k03mad/pi-ui-clean-copy/blob/master/README.md) · **`ui-edit`** · [ui-footer](https://github.com/k03mad/pi-ui-footer/blob/master/README.md) · [ui-rounded](https://github.com/k03mad/pi-ui-rounded/blob/master/README.md) · [ui-shell](https://github.com/k03mad/pi-ui-shell/blob/master/README.md) · [ui-sidebar](https://github.com/k03mad/pi-ui-sidebar/blob/master/README.md) · [ui-timer](https://github.com/k03mad/pi-ui-timer/blob/master/README.md)\
[session-name](https://github.com/k03mad/pi-session-name/blob/master/README.md) · [session-temp](https://github.com/k03mad/pi-session-temp/blob/master/README.md)\
[agents-md](https://github.com/k03mad/pi-agents-md/blob/master/README.md) · [config-backup](https://github.com/k03mad/pi-config-backup/blob/master/README.md) · [openai-fast](https://github.com/k03mad/pi-openai-fast/blob/master/README.md)

# [Pi UI Edit](https://pi.dev/packages/@k03mad/pi-ui-edit)

See exactly which words changed in [Pi](https://pi.dev)’s `edit` results, with syntax highlighting and line numbers right in the conversation.

## After

![Pi UI Edit highlights the changed retry delays and the new delay variable in retry.ts](https://raw.githubusercontent.com/k03mad/pi-ui-edit/master/after.svg)

## Before

![Pi’s default line diff for retry.ts](https://raw.githubusercontent.com/k03mad/pi-ui-edit/master/before.svg)

## Install

```bash
pi install npm:@k03mad/pi-ui-edit
```

## Features

- Spot small changes within a line without comparing the entire old and new lines by eye.
- Follow additions and deletions with numbered rows, `+` and `−` markers, and dimmed context.
- Read long lines without scrolling sideways. Wrapped code stays aligned with its first line.
- Use your current Pi theme. The extension changes only how `edit` looks, not how it modifies files.
