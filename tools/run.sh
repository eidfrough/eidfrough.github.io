#!/usr/bin/env bash
# Used by the GitHub workflow. Folders: main/ (published site) and src/ (branch scholarai-source).
set -euo pipefail
L=scholarai/data/scholarships.json; cp "main/$L" old.json; cp old.json new.json
node src/tools/check.mjs new.json; node src/tools/validate.mjs old.json new.json
git config --global user.name "ScholarAI date check"; git config --global user.email "41898282+github-actions[bot]@users.noreply.github.com"
send() { git -C "$1" add "${@:3}"; git -C "$1" diff --cached --quiet && return 0; git -C "$1" commit -qm "$2"; git -C "$1" push -q || { git -C "$1" pull -q --rebase; git -C "$1" push -q; }; }
K=scholarai/data/alive.json; M=$(date -u +%Y-%m) # One small commit a month keeps GitHub from switching the daily check off.
grep -qs "$M" "main/$K" || { echo "{ \"month\": \"$M\" }" > "main/$K"; send main "ScholarAI: monthly sign of life" "$K"; }
gh api -X PUT "repos/$GITHUB_REPOSITORY/actions/workflows/scholarai-check.yml/enable" --silent || true
BEFORE=$(git -C main rev-parse HEAD)
if ! cmp -s old.json new.json; then
  cp new.json "main/$L"; send main "ScholarAI: update scholarship dates" "$L"; cp new.json src/public/data/scholarships.json; send src "Update scholarship dates" public/data/scholarships.json
fi
# The pages for Google (en/, fa/, sitemap.xml) follow the list and the date of today. If this step fails, the pages of yesterday stay.
if node src/tools/search-pages.mjs main/scholarai; then send main "ScholarAI: update the search pages" scholarai/en scholarai/fa scholarai/sitemap.xml; else git -C main checkout -q -- scholarai; git -C main clean -fdq scholarai; fi
if [ "$BEFORE" != "$(git -C main rev-parse HEAD)" ]; then gh api -X POST "repos/$GITHUB_REPOSITORY/pages/builds" --silent; fi
