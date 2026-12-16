<p align="center">
  <a href="https://github.com/k03mad/pi-cmd-btw">btw</a>
  <a href="https://github.com/k03mad/pi-cmd-context">context</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-tool-background">background</a>
  <a href="https://github.com/k03mad/pi-tool-recall">recall</a>
  <a href="https://github.com/k03mad/pi-tool-todo">todo</a>
  <a href="https://github.com/k03mad/pi-tool-web">web</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-ui-bell">bell</a>
  <a href="https://github.com/k03mad/pi-ui-clean-copy">copy</a>
  <strong><code>edit</code></strong>
  <a href="https://github.com/k03mad/pi-ui-footer">footer</a>
  <a href="https://github.com/k03mad/pi-ui-timer">timer</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-session-name">name</a>
  <a href="https://github.com/k03mad/pi-session-temp">temp</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-openai-fast">fast</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-config-backup">backup</a>&thinsp;│&thinsp;<a href="https://github.com/k03mad/pi-prompt-code-audit">audit</a>
  <a href="https://github.com/k03mad/pi-prompt-codex-image">image</a>
</p>

# Pi UI Edit

See exactly which words changed in [Pi](https://pi.dev)’s `edit` results, with syntax highlighting and line numbers right in the conversation.

![After: Pi UI Edit highlights the changed retry delays and the new delay variable in retry.ts](./after.png)

<details>
<summary>Before — the same edit in Pi without the extension</summary>

![Before: Pi’s default line diff for retry.ts](./before.png)

</details>

## Install

```bash
pi install npm:@k03mad/pi-ui-edit
```

## Features

- Spot small changes within a line without comparing the entire old and new lines by eye.
- Follow additions and deletions with numbered rows, `+` and `−` markers, and dimmed context.
- Read long lines without scrolling sideways. Wrapped code stays aligned with its first line.
- Use your current Pi theme. The extension changes only how `edit` looks, not how it modifies files.
