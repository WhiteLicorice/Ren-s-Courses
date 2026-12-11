#!/usr/bin/env bash
# Copy one vendored skill from its pinned submodule into .agents/skills and
# .claude/skills. Use this script when the upstream keeps SKILL.md at its
# repository root.
#
#   bash .vendored/<name>-sync.sh            copy the pinned commit
#   bash .vendored/<name>-sync.sh --update   move the pin to the upstream tip, then copy
#
# The file name gives the submodule. <name>-sync.sh reads .vendored/<name>.
#
# The script copies only the listed files. The submodule root also holds files
# that are not part of the skill, and its .git file breaks every git command
# run inside a copy.

set -euo pipefail

# The skill folder name in .agents/skills and .claude/skills.
skill="humanizer"
# The files of the skill, relative to the submodule root.
files=(SKILL.md LICENSE agents/openai.yaml)

here="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
root="$(cd "$here/.." && pwd)"
name="$(basename "${BASH_SOURCE[0]}" -sync.sh)"
submodule="$here/$name"

if [ "${1:-}" = "--update" ] && [ $# -eq 1 ]; then
  git -C "$root" submodule update --init --remote --depth 1 -- ".vendored/$name"
elif [ $# -gt 0 ]; then
  echo "Usage: bash .vendored/$name-sync.sh [--update]" >&2
  exit 2
fi

# Check every source before the first delete.
for file in "${files[@]}"; do
  if [ ! -f "$submodule/$file" ]; then
    echo "$name: .vendored/$name/$file is missing." >&2
    echo "Run: git submodule update --init --depth 1 .vendored/$name" >&2
    exit 1
  fi
done

copy_skill() {
  local target="$root/$1/skills/$skill" file
  rm -rf "${target:?}"
  for file in "${files[@]}"; do
    mkdir -p "$(dirname "$target/$file")"
    cp "$submodule/$file" "$target/$file"
  done
}

copy_skill .agents
copy_skill .claude

echo "$name: synced 1 skill folder(s) from $(git -C "$submodule" rev-parse --short HEAD)."
