#!/usr/bin/env bash
# PreToolUse(Bash) hook — block destructive/irreversible git operations.
#
# Reads the tool-call JSON on stdin, extracts the Bash command, and denies it
# (exit code 2 = block, stderr shown to the agent) when it matches a known
# destructive git pattern. Everything else passes through (exit 0).
#
# Blocked: force-push, reset --hard, clean -f, branch -D, checkout --force,
#          filter-branch, update-ref -d, reflog expire --expire=now.
# Allowed: normal push, commit, status, diff, add, checkout <branch>, etc.

set -euo pipefail

input="$(cat)"

# Extract tool_input.command without requiring jq (node is always present here).
cmd="$(printf '%s' "$input" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{process.stdout.write((JSON.parse(s).tool_input||{}).command||"")}catch(e){process.stdout.write("")}})')"

# Only scrutinize commands that actually invoke git.
if ! printf '%s' "$cmd" | grep -Eq '(^|[;&|[:space:]])git([[:space:]]|$)'; then
  exit 0
fi

deny() {
  echo "⛔ Blocked by .claude/hooks/block-dangerous-git.sh" >&2
  echo "Destructive git operation detected: $1" >&2
  echo "Command: $cmd" >&2
  echo "This guardrail blocks irreversible git ops. If this is intentional, run it yourself in a terminal." >&2
  exit 2
}

printf '%s' "$cmd" | grep -Eq 'git[[:space:]]+push[[:space:]].*(--force-with-lease|--force|(^|[[:space:]])-f([[:space:]]|$))' && deny "force push"
printf '%s' "$cmd" | grep -Eq 'reset[[:space:]]+--hard' && deny "reset --hard"
printf '%s' "$cmd" | grep -Eq 'git[[:space:]]+clean[[:space:]]+-[[:alnum:]]*f' && deny "clean -f"
printf '%s' "$cmd" | grep -Eq 'branch[[:space:]]+-D' && deny "branch -D (force delete)"
printf '%s' "$cmd" | grep -Eq 'checkout[[:space:]].*(--force|(^|[[:space:]])-f([[:space:]]|$))' && deny "checkout --force"
printf '%s' "$cmd" | grep -Eq 'git[[:space:]]+filter-branch' && deny "filter-branch"
printf '%s' "$cmd" | grep -Eq 'update-ref[[:space:]]+-d' && deny "update-ref -d"
printf '%s' "$cmd" | grep -Eq 'reflog[[:space:]]+expire.*--expire=now' && deny "reflog expire --expire=now"

exit 0
