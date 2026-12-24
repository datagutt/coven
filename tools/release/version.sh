#!/bin/bash
# Prints the version of this source. With a tag, such as v0.1.0, it fails unless that is the same.
set -eu
cd "$(dirname "$0")/../.."
of() { sed -n 's/^ *version: "\(.*\)"/\1/p' "$1/package.blood"; }
version=$(of client)
[ "$version" = "$(of server)" ] || { echo "The app is $version and the server $(of server). Give both the same version." >&2; exit 1; }
[ -z "${1:-}" ] || [ "$1" = "v$version" ] || { echo "The tag is $1, but client/package.blood and server/package.blood say $version." >&2; exit 1; }
echo "$version"
