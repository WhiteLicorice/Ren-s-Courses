# Copy one vendored skill from its pinned submodule into .agents/skills and
# .claude/skills. Use this script when the upstream keeps SKILL.md at its
# repository root.
#
#   pwsh -File .vendored/<name>-sync.ps1            copy the pinned commit
#   pwsh -File .vendored/<name>-sync.ps1 -Update    move the pin to the upstream tip, then copy
#
# The file name gives the submodule. <name>-sync.ps1 reads .vendored/<name>.
#
# The script copies only the listed files. The submodule root also holds files
# that are not part of the skill, and its .git file breaks every git command
# run inside a copy.

param([switch] $Update)

$ErrorActionPreference = 'Stop'

# The skill folder name in .agents/skills and .claude/skills.
$skill = 'humanizer'
# The files of the skill, relative to the submodule root.
$files = @('SKILL.md', 'LICENSE', 'agents/openai.yaml')

$root = Split-Path -Parent $PSScriptRoot
$name = (Split-Path -Leaf $PSCommandPath) -replace '-sync\.ps1$', ''
$submodule = Join-Path $PSScriptRoot $name

if ($Update) {
  git -C $root submodule update --init --remote --depth 1 -- ".vendored/$name"
  if ($LASTEXITCODE -ne 0) {
    throw "${name}: git submodule update failed."
  }
}

# Check every source before the first delete.
foreach ($file in $files) {
  if (-not (Test-Path (Join-Path $submodule $file))) {
    throw "${name}: .vendored/$name/$file is missing. Run: git submodule update --init --depth 1 .vendored/$name"
  }
}

function Copy-Skill {
  param([string] $Harness)

  $target = Join-Path $root "$Harness/skills/$skill"
  if (Test-Path $target) {
    Remove-Item -Recurse -Force $target
  }
  foreach ($file in $files) {
    $destination = Join-Path $target $file
    New-Item -ItemType Directory -Force (Split-Path -Parent $destination) | Out-Null
    Copy-Item (Join-Path $submodule $file) $destination
  }
}

Copy-Skill -Harness '.agents'
Copy-Skill -Harness '.claude'

$commit = git -C $submodule rev-parse --short HEAD
Write-Output "${name}: synced 1 skill folder(s) from $commit."
