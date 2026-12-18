#!/bin/sh
# Commits the built package, as npm would get it, to the `package` branch, to install from git:
# a package manager may not build a git dependency (bun never does). It leaves out the scripts
# and devDependencies, so nothing builds or runs on install. Push the branch afterwards:
# git push origin package
set -eu
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain)" ]; then
	echo 'Commit your changes first: the branch names the commit it is packed from.' >&2
	exit 1
fi

git_dir=$(git rev-parse --absolute-git-dir)
from=$(git rev-parse --short HEAD)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

bun run prepack
npm pack --ignore-scripts --silent --pack-destination "$work" > /dev/null
tar xzf "$work"/*.tgz -C "$work"
name=$(node -e '
	const { readFileSync, writeFileSync } = require("node:fs");
	const file = process.argv[1];
	const { scripts, devDependencies, ...pkg } = JSON.parse(readFileSync(file, "utf8"));
	writeFileSync(file, JSON.stringify(pkg, null, "\t") + "\n");
	console.log(pkg.name, pkg.version);
' "$work/package/package.json")

export GIT_INDEX_FILE="$work/index"
(cd "$work/package" && git --git-dir="$git_dir" --work-tree=. add -A -f .)
tree=$(git write-tree)
parent=$(git rev-parse -q --verify refs/heads/package || true)
if [ -n "$parent" ] && [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then
	echo "package is up to date: $parent"
	exit 0
fi
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "$name, packed from $from")
git update-ref refs/heads/package "$commit"
echo "package is at $commit"
