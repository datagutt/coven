#!/bin/bash
# Prints the version of this source. With a tag, such as v0.1.0, it fails unless that is the same.
set -eu
cd "$(dirname "$0")/../.."
of() { sed -n 's/^ *version: "\(.*\)"/\1/p' "$1/package.blood"; }
version=$(of client)
for part in server phone; do
  [ "$version" = "$(of $part)" ] || { echo "client/package.blood says $version and $part/package.blood $(of $part). Give all the same version." >&2; exit 1; }
done
[ -z "${1:-}" ] || [ "$1" = "v$version" ] || { echo "The tag is $1, but client/, server/ and phone/package.blood say $version." >&2; exit 1; }
echo "$version"
