#!/bin/sh
# Downloads up to 200 animated 7TV emotes (2x GIF) into assets/emotes for the chat window test.
# The images belong to their authors: assets/ is ignored by Git.
set -eu
cd "$(dirname "$0")"
mkdir -p assets/emotes
user="${1:-71092938}" # a Twitch user id whose 7TV set to use
{
  curl -fsS "https://7tv.io/v3/users/twitch/$user" | python3 -I -c '
import json, sys
for e in json.load(sys.stdin)["emote_set"]["emotes"]:
    if e["data"]["animated"] and any(f["name"] == "2x.gif" for f in e["data"]["host"]["files"]):
        print(e["id"])'
  curl -fsS "https://7tv.io/v3/emote-sets/global" | python3 -I -c '
import json, sys
for e in json.load(sys.stdin)["emotes"]:
    if e["data"]["animated"]: print(e["id"])'
} | awk '!seen[$0]++' | head -200 > assets/ids.txt
sed 's#.*#url = "https://cdn.7tv.app/emote/&/2x.gif"\noutput = "assets/emotes/&.gif"#' assets/ids.txt |
  curl -fsS --parallel --parallel-max 8 -K -
echo "$(ls assets/emotes | wc -l) emotes, $(du -sh assets/emotes | cut -f1)"
