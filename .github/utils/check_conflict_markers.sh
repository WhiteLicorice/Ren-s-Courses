#!/usr/bin/env bash
# Fail the workflow when any tracked text file contains merge conflict markers
# (lines starting with seven '<', '=', or '>').
set -euo pipefail

repo_root="${1:-.}"

if ! git -C "$repo_root" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "::error title=Conflict marker check failed::$repo_root is not a Git work tree."
  exit 1
fi

# -I ignores binary files; git grep scans tracked files only (skipping ignored/untracked paths).
if matches=$(git -C "$repo_root" grep -n -I -E '^(<{7}|={7}|>{7})'); then
  echo "::error title=Merge conflict markers detected::Tracked files contain unresolved conflict markers:"
  printf '%s\n' "$matches"
  exit 1
fi

echo "No merge conflict markers found in tracked text files."
