#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."

agent=$(mktemp -d "${TMPDIR:-/tmp}/pi-demo.XXXXXXXX")
trap 'rm -rf -- "$agent"' EXIT
export PI_CODING_AGENT_DIR="$agent"
printf '%s\n' '{"theme":"dark","quietStartup":true,"tuiMode":"fullscreen","fullscreenExitOutput":"resume-hint"}' > "$agent/settings.json"

args=(--offline --model openai/gpt-5 --no-extensions --no-mcp --no-approve --no-skills
  --no-context-files --no-prompt-templates --fork ./demo/session.jsonl)

pi "${args[@]}"
pi "${args[@]}" -e ./index.ts
