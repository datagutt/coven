#!/bin/bash
# Runs the server and the app from this checkout against a pretend Twitch. Nothing opens a window.
#
#   try.sh DIR build              builds both, changed for testing, into DIR
#   try.sh DIR build app          the same, but leaves the server that was built before
#   try.sh DIR up                 starts Twitch, a fresh server and the app on ports chosen by `build`
#   try.sh DIR new [HOST]         starts them as when both are new: nobody is signed in, and HOST (a Twitch name such as
#                                 coventester, or kick:Coven_Tester) is the server's host. JOIN=ask as in coven.toml
#   try.sh DIR alone              starts them and the app as somebody has it who just downloaded it: the
#                                 server is beside it, for "Use this computer". `alone again` leaves
#                                 what the app and its server had. DIR/home/server is the server's folder
#   try.sh DIR do 'COMMANDS' [S]  gives the app commands, \n between them, then waits S seconds
#   try.sh DIR browse [no]        does what the user does in the browser when logging in to Kick
#                                 or YouTube, once "Open ..." was clicked; `no` refuses
#   try.sh DIR twitch PATH        makes the pretend Twitch do something; eventsub.mjs lists the paths
#   try.sh DIR seven PATH         makes the pretend 7TV do something; seven.mjs lists the paths
#   try.sh DIR emotes PATH        the same for the pretend 7TV, BetterTTV, FrankerFaceZ and Kick website;
#                                 emotes.mjs says how to have thousands of emotes
#   try.sh DIR earlier PATH       the same for the pretend recent-messages.robotty.de, which the server only
#                                 asks after RECENT=true up; earlier.mjs lists the paths
#   try.sh DIR translator PATH    the same for the pretend LibreTranslate; translator.mjs lists the paths. The app
#                                 uses it instead of macOS's own after TRANSLATE=true up (or alone). TRANSLATE=http://...
#                                 has the server use a real one, and TRANSLATE=none none at all. TRANSLATE=both
#                                 has the server use the pretend one and leaves the app macOS's
#   try.sh DIR chatterino [N]     makes a Chatterino with settings for the app to find, with N channels
#   try.sh DIR front [PLATFORM NAME]
#                                 a pretend browser with our extension in it, which shows this channel;
#                                 without one it closes. `try.sh DIR up` first
#   try.sh DIR tokens             says which files under DIR have one of the made-up tokens in them
#   try.sh DIR down               stops what `up` started
#
# Commands: click X Y, doubleclick X Y, move X Y, drag X Y X Y, wheel X Y DY [DX], text ..., enter, tab, shifttab, escape,
# home, end, pageup, pagedown, arrowup, arrowdown, cmd KEY,
# arrowleft, arrowright, cmdshift KEY, shiftenter, shiftclick X Y, rightclick X Y (both in the emote
# picker only), size W H, shot FILE.png (twice the size in points), and press X Y and release X Y
# for a drag in parts, with move between. alert CHANNEL_ID TEXT acts as if a message deserved a
# notification; app.log says what is shown. set hidden, set gone and set full act as if the window
# was covered, minimised or in full screen, set light as if the Mac was light, set solid as if it reduced transparency, set away as if the user was in another app, and `unset` undoes it. set obs acts as if OBS ran.
# window N: from the next `do` on, commands are for window N, where 0 is the main one and tabs moved to a window
# of their own get 1 and up; `do` waits for nothing if there is no such window. close closes it, as its button does.
# front N acts as if window N had the keyboard, and front none as if another app had. set hidden1, gone1 and
# full1 are about window 1, and DIR/home/place1 is where it is, "X Y". under N X Y acts as if the pointer
# was over window N, in parts of 10000 of its size, for dragging from one to another, and `unset under` as
# if it was over none. set noscreen acts as if the screen they were on is gone.
# The computer is in English. set norsk acts as if it was in Norwegian, and set madeup has the app in a made-up
# language: what is still plain English isn't translated yet, and what has no ] at its end is cut off.
# set slow has the app wait as long as the real one does, a second at most, for measuring what it costs.
# key NAME, a key as client/keys.blood writes it such as left, f5 or a letter, with any of cmd, shift, opt, ctrl after
# it; compose TEXT and composed TEXT are an input method at work; say writes to app.log what is in the
# message box; typing N types N letters, one a frame, and app.log says how long each took to show.
# texts writes to app.log every text that is drawn, with the middle of its place, its width and the width it
# would like, and tap TEXT clicks
# the first one that says TEXT.
# What the app copies and pastes is in DIR/home/clipboard. `rightclick X Y`
# opens menus. The pretend Twitch has the channels `modded`, where its user is a moderator, and
# `other`. Logging in under Settings works after a few seconds; `DIR/twitch.log` has the requests,
# and `DIR/kick.log` those to a pretend Kick, which has the API. Another has the chat of `kicker`;
# kick_chat.mjs says how to make things happen there.
# CHANNELS='modded coventester' up shows those channels instead; the user owns `coventester`.
# MERGE=1 up shows them in one merged split.
# TABS=1 up gives each a tab of its own. One the pretend Twitch doesn't know stays at "joining".
# tools.mjs has the mod tools. The pretend YouTube has `@streaming` and `@resting`, which the app can
# add; youtube.mjs says how to give it trouble, and google.mjs has its login and official API.
# tools.mjs has the mod tools, and private.mjs what needs the second login: `twitch '/tv/predict?room=other'`
# starts a prediction, and `twitch '/tv/say?how=integrity'` makes it refuse.
# FILM=1 build makes the app stand still between frames; film/film.mjs films it.
# GOOGLE= up starts a server without a Google app; google.mjs also knows one a user could add.
# "Add from clipboard" and "Add from a file" for plugins both take DIR/home/plugin instead, and
# plugins fetch from the pretend web in web.mjs, whatever the host. The app's home folder is
# DIR/home/me, and "Choose a file" for Chatterino takes the path in DIR/home/chosen,
# as it does for a sound. app.log says what is played; nothing is.
set -u
here=$(cd "$(dirname "$0")" && pwd); root=$(cd "$here/../.." && pwd)
mkdir -p "$1"; dir=$(cd "$1" && pwd)
ports() { base=$(cat "$dir/port"); irc=$base; api=$((base + 1)); port=$((base + 2)); kick=$((base + 3)); tube=$((base + 4)); kick_chat=$((base + 5)); seven=$((base + 6)); web=$((base + 7)); emotes=$((base + 8)); earlier=$((base + 10)); translator=$((base + 11)); }
case ${2:-} in
build)
  [ -f "$dir/port" ] || echo $((20000 + RANDOM % 20000)) > "$dir/port"; ports
  mkdir -p "$dir/src"; rsync -a --delete --exclude .git --exclude spikes --exclude /target --exclude .blood "$root/" "$dir/src/"
  cd "$dir/src" || exit 1
  python3 -c "p='workspace.blood'; s=open(p).read(); open(p,'w').write(s.replace(', \"spikes/*\"',''))"
  python3 tools/try/app.py || exit 1
  sed -i.bak "s/\"irc.chat.twitch.tv\"/\"localhost\"/; s/TWITCH_PORT: u64 = 6697/TWITCH_PORT: u64 = $irc/; s/TWITCH_PORT, true, 10000/TWITCH_PORT, false, 10000/" server/reader.blood
  sed -i.bak "s/secret: set.get(\"twitch.secret\", \"\") }/secret: set.get(\"twitch.secret\", \"\"), api: \"localhost\", auth: \"localhost\", events: \"localhost\", gql: \"localhost\", port: $api, tls: false }/" server/main.blood
  sed -i.bak "s/back: \"\$url\$KICK_BACK\", /back: \"\$url\$KICK_BACK\", api: \"localhost\", auth: \"localhost\", port: $kick, tls: false, /" server/main.blood
  sed -i.bak "s/back: \"\$url\$TUBE_BACK\" }/back: \"\$url\$TUBE_BACK\", api: \"localhost\", auth: \"localhost\", port: $tube, tls: false }/" server/main.blood
  sed -i.bak "s/Site.new(TUBE_HOST, 443, true)/Site.new(\"localhost\", $tube, false)/" server/youtube_reader.blood
  sed -i.bak "s/kick.chat\", KICK_CHAT) }/kick.chat\", KICK_CHAT), site: \"localhost\", pusher: \"localhost\", port: $kick_chat, tls: false }/" server/main.blood
  sed -i.bak "s/\"events.7tv.io\"/\"localhost\"/; s/SEVEN_PORT: u64 = 443/SEVEN_PORT: u64 = $seven/; s/SEVEN_TLS: bool = true/SEVEN_TLS: bool = false/; s/\"sockets.betterttv.net\"/\"localhost\"/; s/BTTV_PORT: u64 = 443/BTTV_PORT: u64 = $seven/; s/BTTV_TLS: bool = true/BTTV_TLS: bool = false/" server/seven.blood
  sed -i.bak "s/Site.new(KICK_WEB, 443, true)/Site.new(\"localhost\", $kick_chat, false)/" server/profiles.blood
  sed -i.bak "s/WEB_PORT: u64 = 443/WEB_PORT: u64 = $web/; s/WEB_TLS: bool = true/WEB_TLS: bool = false/; s/WEB_AT: str = \"\"/WEB_AT: str = \"127.0.0.1\"/" server/plugin_web.blood
  # Films have pictures of their own, on the same port.
  if [ -z "${FILM:-}" ]; then
    sed -i.bak "s/Site.new(host, 443, true)/Site.new(\"localhost\", $emotes, false)/" server/abouts.blood
    sed -i.bak "s/Site.new(q.host, 443, true)/Site.new(\"localhost\", $emotes, false)/; s/Site.new(\"7tv.io\", 443, true)/Site.new(\"localhost\", $emotes, false)/" server/lists.blood
    sed -i.bak "s/Site.new(\"7tv.io\", 443, true)/Site.new(\"localhost\", $emotes, false)/" server/presence.blood
    sed -i.bak "s/Site.new(host, 443, true)/Site.new(\"localhost\", $emotes, false)/" server/pictures.blood
  fi
  # What is on is asked for every few seconds, and a stream is over sooner.
  sed -i.bak "s/Site.new(s.twitch, s.port, s.tls)/Site.new(\"localhost\", $api, false)/; s/Site.new(s.tube, s.port, s.tls)/Site.new(\"localhost\", $tube, false)/; s/AIR_NS: u64 = 60000000000/AIR_NS: u64 = 3000000000/; s/AIR_EACH_NS: u64 = 120000000000/AIR_EACH_NS: u64 = 3000000000/; s/AIR_GONE_MS: i64 = 45000/AIR_GONE_MS: i64 = 4000/" server/on_air.blood
  sed -i.bak "s/Site.new(EARLIER_HOST, 443, true)/Site.new(\"localhost\", $earlier, false)/" server/earlier.blood
  sed -i.bak "s/id: COVEN_TWITCH, secret: \"\" }/id: \"fakeid\", secret: \"\", api: \"localhost\", auth: \"localhost\", events: \"localhost\", gql: \"localhost\", port: $api, tls: false }/; s/chat: KICK_CHAT }/chat: KICK_CHAT, site: \"localhost\", pusher: \"localhost\", port: $kick_chat, tls: false }/" server/local.blood
  # A changed line in the source must not leave one of these at the real platform.
  for app in "TwitchApp { id" "KickApp { id" "GoogleSite { back"; do grep -o "$app: [^}]*}" server/main.blood | grep -q localhost || { echo "no pretend service for $app"; exit 1; }; done
  grep -q 'site: "localhost", pusher: "localhost"' server/main.blood || { echo "no pretend chat of Kick"; exit 1; }
  [ "$(grep -o 'Site.new("localhost"' server/on_air.blood | wc -l)" -eq 2 ] || { echo "no pretend service for what is on"; exit 1; }
  # Whatever is added later mustn't reach a real service either. Only pictures of paints come from 7TV itself.
  real=$(grep -n '443, true' server/*.blood | grep -v '_tests.blood\|cdn.7tv.app'); [ -z "$real" ] || { echo "no pretend service for:"; echo "$real"; exit 1; }
  sed -i.bak "s/LOCAL_PORT: u16 = [0-9]*/LOCAL_PORT: u16 = $((base + 9))/" libs/protocol/local.blood
  rm -f server/*.bak libs/protocol/*.bak; [ -z "${FILM:-}" ] || python3 tools/try/film/film.py $((base + 8)) || exit 1
  blood pkg lock > /dev/null 2>&1
  if [ "${3:-}" != app ]; then
    blood build coven_server.main --release -o "$dir/server" 2>&1 | grep -v '^  '
    rm -f "$dir/coven-server"; cp "$dir/server" "$dir/coven-server"
  fi
  blood build coven.main --release -o "$dir/app" 2>&1 | grep -v '^  ' ;;
up|alone|new)
  "$here/try.sh" "$dir" down; ports; cd "$dir" || exit 1
  [ "${3:-}" = again ] || rm -rf chat.db* token home *.log; mkdir -p home
  IRC_PORT=$irc API_PORT=$api node "$here/twitch.mjs" > twitch.log 2>&1 & echo $! >> pids
  KICK_PORT=$kick node "$here/kick.mjs" > kick.log 2>&1 & echo $! >> pids
  KICK_PORT=$kick_chat node "$here/kick_chat.mjs" > kick_chat.log 2>&1 & echo $! >> pids
  SEVEN_PORT=$seven node "$here/seven.mjs" > seven.log 2>&1 & echo $! >> pids
  EMOTES_PORT=$emotes node "$here/emotes.mjs" > emotes.log 2>&1 & echo $! >> pids
  for _ in $(seq 40); do grep -q ready emotes.log && break; sleep 0.1; done
  EARLIER_PORT=$earlier IRC_PORT=$irc node "$here/earlier.mjs" > earlier.log 2>&1 & echo $! >> pids
  TRANSLATOR_PORT=$translator node "$here/translator.mjs" > translator.log 2>&1 & echo $! >> pids
  nomac=${TRANSLATE:-}; [ "$nomac" = both ] && nomac=
  case ${TRANSLATE:-} in true|both) lt=http://localhost:$translator;; http*) lt=$TRANSLATE;; *) lt=;; esac
  host=; [ "$2" = new ] && host=${3:-}
  if [ "$2" != alone ]; then COVEN_HOST_ACCOUNT=$host COVEN_JOIN=${JOIN:-} COVEN_TRANSLATE_URL=$lt COVEN_TWITCH_RECENT_MESSAGES=${RECENT:-} COVEN_PORT=$port COVEN_DB=chat.db COVEN_TWITCH_ID=fakeid COVEN_TWITCH_SECRET=fakesecret COVEN_KICK_ID=kickid COVEN_KICK_SECRET=kicksecret COVEN_GOOGLE_ID=${GOOGLE-111-host.apps.googleusercontent.com} COVEN_GOOGLE_SECRET=${GOOGLE-GOCSPX-host} ./server > server.log 2>&1 & echo $! >> pids; fi
  WEB_PORT=$web node "$here/web.mjs" > web.log 2>&1 & echo $! >> pids
  TUBE_PORT=$tube node "$here/youtube.mjs" > youtube.log 2>&1 & echo $! >> pids
  if [ "$2" != alone ]; then for _ in $(seq 40); do grep -q listening server.log && break; sleep 0.25; done; fi
  if [ "$2" = up ]; then
  node "$here/join.mjs" "$port" "$(sed -n 's#.*/i/\([^ ]*\).*#\1#p' server.log | head -1)" ${CHANNELS:-modded other https://kick.com/kicker} || exit 1
  (umask 077; python3 -c "import json; json.dump({'host':'localhost','port':$port,'tls':False,'token':open('token').read()},open('home/account.json','w'))")
  fi
  NO_MAC_TRANSLATION=$nomac HOME=$dir/home/me COVEN_BROWSERS=$dir/home/me COVEN_HOME=$dir/home ./app > app.log 2>&1 & echo $! >> pids
  sleep 2; "$here/try.sh" "$dir" do 'size 1000 720' 1 ;;
do)
  printf '%b' "$3" > "$dir/home/cmd.t"; mv "$dir/home/cmd.t" "$dir/home/cmd"
  for _ in $(seq 60); do [ -e "$dir/home/cmd" ] || break; sleep 0.05; done; sleep "${4:-0.4}" ;;
browse)
  ports; url=$(sed -n 's/^browse //p' "$dir/app.log" | tail -1); case $url in *google*) with=google.mjs;; *) with=kick.mjs;; esac
  KICK_PORT=$kick TUBE_PORT=$tube node "$here/$with" browse "$url" "${3:-}" ;;
twitch) ports; curl -s "http://localhost:$api$3" ;;
seven) ports; curl -s "http://localhost:$seven$3" ;;
emotes) ports; curl -s "http://localhost:$emotes$3" ;;
earlier) ports; curl -s "http://localhost:$earlier$3" ;;
translator) ports; curl -s "http://localhost:$translator$3" ;;
chatterino) node "$here/chatterino.mjs" "$dir/home/me" ${3:-} ;;
front)
  # The app itself is what a browser starts, with the same words after it.
  echo "${3:-}" > "$dir/front.t"; mv "$dir/front.t" "$dir/front"
  if [ -n "${3:-}" ] && ! { [ -f "$dir/browser.pid" ] && kill -0 "$(cat "$dir/browser.pid")" 2> /dev/null; }; then
    COVEN_HOME=$dir/home node "$here/browser.mjs" "$dir/app" "$dir/front" > "$dir/browser.log" 2>&1 & echo $! > "$dir/browser.pid"; cat "$dir/browser.pid" >> "$dir/pids"
  fi ;;
tokens) grep -rlF made-up-token "$dir" --exclude-dir=src ;;
down)
  # The one the app started outlives it.
  python3 - "$dir/home/server/state.json" 2> /dev/null <<'PY'
import json,sys,urllib.request
s=json.load(open(sys.argv[1])); urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{s['port']}/v1/local/{s['key']}",data=b''),timeout=2)
PY
  if [ -f "$dir/pids" ]; then while read -r p; do kill "$p" 2> /dev/null; done < "$dir/pids"; rm "$dir/pids"; sleep 0.5; fi ;;
*) sed -n '2,50p' "$0" ;;
esac
exit 0
