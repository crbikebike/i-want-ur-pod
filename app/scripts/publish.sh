#!/usr/bin/env bash
# Build, check, and push the site to the gh-pages branch that GitHub Pages serves.
#   npm run publish:site
# Each publish is a commit on gh-pages. To undo one, push its parent:
#   git push --force origin origin/gh-pages~1:gh-pages
set -euo pipefail
cd "$(dirname "$0")/.."
root=$(git rev-parse --show-toplevel)
[[ -z $(git -C "$root" status --porcelain) ]] || { echo "Commit your changes first, so the live site matches a commit." >&2; exit 1; }

npm test --silent >/dev/null && npm run check --silent
npm run build --silent
node scripts/check-site.mjs

git fetch -q origin gh-pages 2>/dev/null && parent=$(git rev-parse FETCH_HEAD) || parent=
index=$(mktemp -u); trap 'rm -f "$index"' EXIT
export GIT_INDEX_FILE=$index
git --work-tree="$PWD/dist" -C "$PWD/dist" add -A -f .
tree=$(git write-tree)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Publish $(git rev-parse --short HEAD)")
unset GIT_INDEX_FILE
echo "Publishing $(git ls-tree -r --full-tree --name-only "$tree" | wc -l) files"
git push -q origin "$commit:refs/heads/gh-pages"
echo "Pushed $(git rev-parse --short "$commit") to gh-pages"
