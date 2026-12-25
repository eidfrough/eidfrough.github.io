#!/usr/bin/env bash
# Used by the two GitHub workflows. Folders: main/ (published site) and src/ (branch scholarai-source).   run.sh check | save
set -euo pipefail
L=scholarai/data/scholarships.json; cp "main/$L" old.json; cp old.json new.json; : > report.md
if [ "$1" = check ]; then before=$(grep -m1 '"saved"' src/tools/state.json 2>/dev/null || true); node src/tools/check.mjs new.json src/tools/state.json report.md; else node src/tools/save-date.mjs new.json; fi
node src/tools/validate.mjs old.json new.json
git config --global user.name "ScholarAI date check"; git config --global user.email "41898282+github-actions[bot]@users.noreply.github.com"
send() { git -C "$1" add "${@:3}"; git -C "$1" diff --cached --quiet && return 0; git -C "$1" commit -qm "$2"; git -C "$1" push -q || { git -C "$1" pull -q --rebase; git -C "$1" push -q; }; }
if ! cmp -s old.json new.json; then
  cp new.json "main/$L"; send main "ScholarAI: update scholarship dates" "$L"; cp new.json src/public/data/scholarships.json
  gh api -X POST "repos/$GITHUB_REPOSITORY/pages/builds" --silent || echo "::warning::The page rebuild could not be requested"
fi
if [ "$1" = check ] && [ "$before" = "$(grep -m1 '"saved"' src/tools/state.json)" ] && cmp -s old.json new.json; then git -C src checkout -q -- . 2>/dev/null || true; else send src "Update scholarship dates" public/data/scholarships.json $([ "$1" = check ] && echo tools/state.json); fi
if [ -s report.md ]; then
  cat report.md >> "$GITHUB_STEP_SUMMARY"; gh label create scholarai --force >/dev/null 2>&1 || true
  n=$(gh issue list --label scholarai --state open --limit 1 --json number -q '.[0].number // empty')
  if [ -n "$n" ]; then gh issue comment "$n" --body-file report.md; else gh issue create --title "ScholarAI: scholarship dates" --label scholarai --assignee "$GITHUB_REPOSITORY_OWNER" --body-file report.md; fi
fi
