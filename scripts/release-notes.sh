#!/bin/sh
# Prints the notes of a release, its section of CHANGELOG.md, or says why the tag can't be
# released: scripts/release-notes.sh v0.1.0
set -eu
cd "$(dirname "$0")/.."

fail() {
	echo "$1" >&2
	exit 1
}

tag=${1:?a tag, such as v0.1.0}
version=$(node -p 'JSON.parse(require("node:fs").readFileSync("package.json", "utf8")).version')
[ "$tag" = "v$version" ] || fail "The tag is $tag, but package.json has version $version."

git merge-base --is-ancestor HEAD origin/main || fail "$tag is not on main."

heading=$(awk -v v="$version" '/^## / && $2 == v' CHANGELOG.md)
[ -n "$heading" ] || fail "CHANGELOG.md has no section for $version."
case $heading in *unreleased*) fail "CHANGELOG.md still has $version as unreleased." ;; esac

notes=$(awk -v v="$version" '/^## / { on = $2 == v; next } on' CHANGELOG.md | sed '/./,$!d')
[ -n "$notes" ] || fail "CHANGELOG.md says nothing about $version."
printf '%s\n' "$notes"
