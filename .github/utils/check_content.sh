#!/usr/bin/env bash
# Fail the workflow when the material depot checkout is incomplete or holds no
# real course material with YAML frontmatter.
# The public repository tracks only Content/.gitkeep. The workflow clones the
# private depot into Content before this script runs.
set -euo pipefail

content_root="${1:-Content}"
required_dirs=("Bookings" "Events" "FAQs" "Materials" "Projects")

for dir in "${required_dirs[@]}"; do
  if [ ! -d "$content_root/$dir" ]; then
    echo "::error title=Material depot checkout failed::Missing required folder $content_root/$dir. Check the MATERIAL_DEPOT_DEPLOY_KEY secret and the depot repository."
    exit 1
  fi
done

materials_dir="$content_root/Materials"
valid_count=0
total_md=0

has_yaml_frontmatter() {
  local file="$1"
  local bom
  bom="$(printf '\357\273\277')"
  awk -v bom="$bom" '
    NR == 1 {
      if (substr($0, 1, length(bom)) == bom) {
        $0 = substr($0, length(bom) + 1)
      }
      sub(/\r$/, "")
      if ($0 != "---") exit 1
      in_fm = 1
      next
    }
    in_fm {
      sub(/\r$/, "")
      if ($0 == "---" || $0 == "...") {
        if (has_key) { found = 1; exit 0 }
        exit 1
      }
      if ($0 ~ /^[A-Za-z0-9_-]+[[:space:]]*:/) {
        has_key = 1
      }
    }
    END {
      if (!found) exit 1
    }
  ' "$file"
}

while IFS= read -r -d '' md_file; do
  total_md=$((total_md + 1))
  if has_yaml_frontmatter "$md_file"; then
    valid_count=$((valid_count + 1))
  fi
done < <(find "$materials_dir" -type f -name '*.md' -print0)

if [ "$valid_count" -eq 0 ]; then
  echo "::error title=Material depot checkout failed::No Markdown file with valid YAML frontmatter under $materials_dir (scanned $total_md .md files). Check the MATERIAL_DEPOT_DEPLOY_KEY secret and the depot repository."
  exit 1
fi

echo "Verified required content folders (${required_dirs[*]}) and found $valid_count material(s) with YAML frontmatter under $materials_dir ($total_md .md files total)."
