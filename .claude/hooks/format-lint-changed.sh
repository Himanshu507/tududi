#!/usr/bin/env bash
# PostToolUse(Edit|Write|MultiEdit) hook — auto-format and lint-fix the file that
# was just edited. Non-blocking: it tidies the changed file and reports, but never
# fails the tool call (exit 0 always). Keeps committed code consistent with the
# repo's Prettier + ESLint config without a separate manual step.

set -uo pipefail

input="$(cat)"

file="$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write((JSON.parse(s).tool_input||{}).file_path||"")}catch(e){process.stdout.write("")}})')"

[ -z "$file" ] && exit 0

# Only touch source files Prettier/ESLint handle.
case "$file" in
  *.ts|*.tsx|*.js|*.jsx|*.mjs|*.cjs) ;;
  *) exit 0 ;;
esac

[ -f "$file" ] || exit 0

cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0

# Skip non-source trees.
case "$file" in
  *node_modules/*|*/dist/*) exit 0 ;;
esac

npx --no-install prettier --write "$file" >/dev/null 2>&1 || true
npx --no-install eslint --fix "$file" >/dev/null 2>&1 || true

echo "🧹 format-lint-changed: tidied $file"
exit 0
