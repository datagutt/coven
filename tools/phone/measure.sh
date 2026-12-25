#!/bin/bash
# measure.sh SERIAL [SECONDS]: measures Coven for Android on the emulator or phone with that adb serial, for a minute
# unless told otherwise. The app must be installed and signed in, with the chat to measure as the one it opens.
#
# First three cold starts, each until the first chat is on the screen. Then half the time with the chat left alone and
# half with it scrolled up and down without a stop, and for each half:
#   frames     shown by Android, and how many were shown late: more than 25 ms after the one before, which at 60 Hz is
#              a missed turn. Only scrolling asks for a frame every turn, so only there does late mean anything.
#   cpu        the app's own, where 100 % is one whole core; what drawing costs elsewhere isn't in it
#   memory     PSS and RSS at the end of the half
set -eu
[ $# -ge 1 ] || { sed -n '2,11p' "$0"; exit 1; }
serial=$1 half=$((${2:-60} / 2)) app=im.coven.android.dev
adb=${ADB:-$HOME/Library/Android/sdk/platform-tools/adb}
sh() { "$adb" -s "$serial" shell "$@"; }

for i in 1 2 3; do
  sh "am force-stop $app; logcat -c; am start -n $app/im.coven.android.MainActivity > /dev/null"
  for t in $(seq 50); do drawn=$(sh logcat -d -s ActivityTaskManager:I | sed -n 's/.*Fully drawn.*: +//p'); [ -z "$drawn" ] || break; sleep 0.2; done
  echo "cold start $i: ${drawn:-no chat within 10 s}"
done
sleep 3
size=$(sh wm size | tail -1 | sed 's/.*: //'); x=$((${size%x*} / 2)) top=$((${size#*x} * 3 / 10)) low=$((${size#*x} * 7 / 10))

measure() { # NAME COMMAND, which must take half the time
  sh "pid=\$(pidof $app)
    used() { cut -d')' -f2 /proc/\$pid/stat | awk '{print \$12 + \$13}'; }
    now() { cut -d' ' -f1 /proc/uptime | tr -d .; }
    dumpsys SurfaceFlinger --timestats -clear -enable > /dev/null
    a=\$(used); s=\$(now); $2; b=\$(used); e=\$(now)
    echo cpu \$((b - a)) \$(((e - s) * 10)) \$(getconf CLK_TCK)
    dumpsys SurfaceFlinger --timestats -dump -disable
    dumpsys meminfo $app | grep 'TOTAL PSS'" | awk -v name="$1" '
    $1 == "cpu" { cpu = $2 * 1000 / $4 / $3 * 100; ms = $3 }
    /^layerName/ { ours = /SurfaceView.*coven/ }
    ours && /^totalFrames/ { n += $3 }
    ours && /^present2present histogram/ { getline
      for (i = 1; i <= NF; i++) { split($i, v, "ms="); all += v[2]; if (v[1] > 25) late += v[2]; if (v[1] > 50) far += v[2]; if (v[2] && v[1] + 0 > most) most = v[1] + 0 } }
    /TOTAL PSS/ { pss = $3; rss = $6 }
    END { printf "%-10s %d frames in %.0f s, %.0f a second; late %d (%.1f %%), over 50 ms %d, longest gap %d ms; cpu %.0f %%; PSS %.0f MB, RSS %.0f MB\n",
      name, n, ms / 1000, n * 1000 / ms, late, all ? late * 100 / all : 0, far, most, cpu, pss / 1024, rss / 1024 }'
}
measure "left alone" "sleep $half"
# Three pulls back in time and three forward again.
measure scrolled "end=\$((\$(date +%s) + $half)); while [ \$(date +%s) -lt \$end ]; do for i in 1 2 3; do input swipe $x $top $x $low 250; done; for i in 1 2 3; do input swipe $x $low $x $top 250; done; done"
