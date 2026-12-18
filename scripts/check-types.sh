#!/bin/sh
# Fails if the packaged types name this site's own routes. A type made from a JSDoc comment can
# spell out `RouteId` as it stands here, and an app that installs the package would then be told
# its own routes don't exist. The type tests can't see that: here, those are the right routes.
set -eu
dist=${1:-"$(dirname "$0")/../dist"}

[ -f "$dist/index.d.ts" ] || { echo "No types in $dist: build the package first." >&2; exit 1; }
if found=$(grep -rn --include='*.d.ts' --exclude='*.spec.d.ts' '/(docs)' "$dist"); then
	echo "$found" | cut -c1-160 >&2
	echo "The packaged types name this site's routes. Refer to RouteId and LayoutId by name." >&2
	exit 1
fi
