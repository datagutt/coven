"""Changes a copy of the app so that it opens no window and obeys commands from $COVEN_HOME/cmd."""
import os,re
# The app can't be given a click with a key held, so the emote picker looks here for it.
p='client/picker.blood'; s=open(p).read()
for a,b in [('if e.mods.ctrl { .Like','if a.trying.ctrl { .Like'),('keep: e.mods.shift','keep: a.trying.shift')]:
    assert a in s,a; s=s.replace(a,b,1)
open(p,'w').write(s)
p='client/app.blood'; s=open(p).read(); a='    picker: Picker = Picker {}\n'; assert a in s; open(p,'w').write(s.replace(a,a+'    trying: ui.Mods = ui.Mods {}\n',1))
# A script's right-click is a click a quarter of a point to the right.
for p in ['client/menu.blood','client/mention.blood','client/laying.blood']:
    s=open(p).read(); assert 'e.mods.ctrl' in s; s=s.replace('e.mods.ctrl','right(e)')
    if 'menu' in p: s+='\nfn right(e: ui.InputEvent) -> bool { let x = e.rect.x + e.x; x - std.f32.floor(x) == 0.25 }\n'
    open(p,'w').write(s)
p='client/alerts.blood'; s=open(p).read()
for a,b in [('needs { NativeAlerts,','needs { std.sys.Stdio, NativeAlerts,'),
            ('        NativeAlerts.show(','        std.sys.Stdio.eprintln("notification ${x.channel} \'${x.title}\' \'$also\' \'${x.text}\' sound ${sound ?? "off"}")\n        NativeAlerts.show('),
            ('        a.bell.number = number\n','        a.bell.number = number\n        std.sys.Stdio.eprintln("dock $number")\n')]:
    assert a in s,a; s=s.replace(a,b,1)
open(p,'w').write(s)
# Sounds are written down, not played. One with `broken` in its name can't be played.
p='client/sounds.blood'; s=open(p).read()
for a,b in [('needs { NativeAlerts }','needs { std.sys.Stdio, NativeAlerts }'),
            ('    if NativeAlerts.play(std.bytes.of_str(path)) != 0 { return false }\n','    std.sys.Stdio.eprintln("play \'$path\'")\n    if !path.contains("broken") { return false }\n'),
            ('let _ = NativeAlerts.play(std.bytes.of_str(""))','std.sys.Stdio.eprintln("play \'\'")')]:
    assert a in s,a; s=s.replace(a,b,1)
open(p,'w').write(s)
# Never opens System Settings.
p='client/translate.blood'; s=open(p).read()
for a,b in [('NativeTranslate.settings() }','std.sys.Stdio.eprintln("system settings") }'),('-> bool needs { NativeTranslate, ui.WindowHost,','-> bool needs { std.sys.Stdio, NativeTranslate, ui.WindowHost,')]:
    assert a in s,a; s=s.replace(a,b,1)
open(p,'w').write(s)
# Without a window nothing runs the main thread's queue, which macOS's translation needs.
p='client/native/translate_mac.m'; s=open(p).read()
for a in ['    if (known == nil) return 0;\n','    if (answers == nil) return 0;\n']:
    assert a in s,a; s=s.replace(a,a+'    CFRunLoopRunInMode(kCFRunLoopDefaultMode, 0, false);\n',1)
# As on a Mac without macOS 26.
a='void coven_translate_start(void) {\n'; assert a in s; s=s.replace(a,a+'    if (getenv("NO_MAC_TRANSLATION") != NULL && getenv("NO_MAC_TRANSLATION")[0] != 0) return;\n',1)
open(p,'w').write(s)
p='client/main.blood'; s=open(p).read()
def r(a,b):
    global s
    assert a in s,a; s=s.replace(a,b,1)
r('ui.SurfaceMode.Standard { tabbed: true, start_hidden: berth.known }','ui.SurfaceMode.Headless {}')
r('} else { 1000 }) }','} else if (try std.sys.Fs.exists("$dir/slow")) is .Ok(yes) && yes { 1000 } else { 50 }) }')
r('        let vp = w.vp()\n','        let shot = if read_file("$dir/window").trim() is "" | "0" { obey(dir, mut a, mut w) } else { "" }\n        let vp = w.vp()\n')
r('        if !(kind is ui.engine.FrameKind.Idle) || moved { let _ = sh.present(mut w, if kind is ui.engine.FrameKind.Idle { .Paint } else { kind }, w.wants_frame()) }','        if !(kind is ui.engine.FrameKind.Idle) || moved { let _ = sh.present_offscreen(mut w, if kind is ui.engine.FrameKind.Idle { .Paint } else { kind }, false) }\n        if shot == "quit" { return 0 }\n        if !shot.is_empty() { let _ = sh.screenshot(shot); std.sys.Stdio.eprintln("shot panes ${a.panes.len()} rows ${[p.rows.rows.len() for p in a.panes]} follow ${[p.rows.follow for p in a.panes]} below ${[p.rows.below for p in a.panes]} online ${a.m.online} pictures ${a.gallery.shots.len()} uploaded ${a.gallery.uploaded_ix[0].len()} failed ${a.gallery.failed.len()} waiting ${a.gallery.asked.len()} top ${[if p.rows.rows.is_empty() { 0 } else { p.rows.rows[p.rows.list.anchor.row].seq } for p in a.panes]} offset ${[ui.engine.points(p.rows.list.offset()) for p in a.panes]} thumb ${[(p.rows.thumb() ?? Thumb { top: -1.0, tall: 0.0 }).top for p in a.panes]} bar ${[p.rows.bar for p in a.panes]} held ${a.held} card ${w.scroll_of(ui.Id.root().child("window").child("root").child("body").child("card_place").child("card").child("said"))} MB ${a.gallery.bytes / 1000000}") }')
# Whatever runs on this computer; it is looked at more often, too.
p2='client/streaming.blood'; t=open(p2).read(); assert 'NativePrograms.streaming() != 0' in t and 'PROGRAMS_NS: u64 = 20000000000' in t
open(p2,'w').write(t.replace('NativePrograms.streaming() != 0','a.streamer.pretend').replace('PROGRAMS_NS: u64 = 20000000000','PROGRAMS_NS: u64 = 500000000').replace('pub struct Streamer { ','pub struct Streamer { pretend: bool = false, '))
r('        if a.tend_streamer(','        a.streamer.pretend = (try std.sys.Fs.exists("$dir/obs")) is .Ok(yes) && yes\n        if a.tend_streamer(')
# What the system would say about the windows comes from files.
os.replace('tools/try/window.m','client/native/window_mac.m')
# `front N` acts as if window N had the keyboard, and `front none` as if another app had.
r('        // Empty the pipe before','        looking = read_file("$dir/front") == "0"\n        // Empty the pipe before')
end=re.search(r'        if !open \{ (.*return 0 \})\n',s).group(1)
r('        let vp = w.vp()\n','        let vp = w.vp()\n        if shot == "close" { '+end+'\n')
r('let others = Others {}','let others = Others { home: dir.clone() }')
# The other windows open no window either, and obey the commands after `window N`.
p2='client/own_windows.blood'; t=open(p2).read()
for a,b,n in [('ui.SurfaceMode.Standard { tabbed: true, start_hidden: true }','ui.SurfaceMode.Headless {}',1),
              ('needs { NativeWindow, ui.WindowHost, std.sys.Clock }','needs { NativeWindow, ui.WindowHost, std.sys.Clock, std.sys.Fs, std.sys.Stdio }',1),
              ('mut ev: Vec<ui.engine.HostEvent>, wait: u64) -> bool needs { ui.WindowHost }','mut ev: Vec<ui.engine.HostEvent>, home: str, wait: u64) -> bool needs { ui.WindowHost, std.sys.Clock, std.sys.Fs, std.sys.Stdio }',1),
              ('NativeSpell, ui.WindowHost, std.sys.Clock }','NativeSpell, ui.WindowHost, std.sys.Clock, std.sys.Fs, std.sys.Stdio }',2),
              ('mut o.ev, ','mut o.ev, o.home, ',2),
              ('    all: Vec<Own> = []\n','    all: Vec<Own> = []\n    home: str = ""\n',1),
              ('struct Own {\n','struct Own {\n    shot: str = ""\n',1),
              ('    let open = {\n        let into = ev','    if x.shot.is_empty() && read_file("$home/window") == "${x.id}" { if (try std.sys.Fs.exists("$home/cmd")) is .Ok(yes) && yes { x.woken = true }; x.shot = obey(home, mut a, mut x.w) }\n    let open = {\n        let into = ev',1),
              ('    if !open { x.closing = true }','    if x.shot == "close" { x.closing = true }\n    if !open { x.closing = true }',1),
              ('    if some { x.woken = true }','    x.looking = read_file("$home/front") == "${x.id}"\n    if some { x.woken = true }',1),
              ('|| moved { x.show(kind) }','|| moved || !x.shot.is_empty() { x.show(kind) }',1),
              ('fn Own.show(mut x: Own, kind: ui.engine.FrameKind) needs { ui.WindowHost }','fn Own.show(mut x: Own, kind: ui.engine.FrameKind) needs { ui.WindowHost, std.sys.Stdio }',1),
              ('x.sh.present(mut x.w, if kind is ui.engine.FrameKind.Idle { .Paint } else { kind }, x.w.wants_frame())','x.sh.present_offscreen(mut x.w, if kind is ui.engine.FrameKind.Idle { .Paint } else { kind }, false)\n    if x.shot.is_empty() { return }\n    let _ = x.sh.screenshot(x.shot)\n    std.sys.Stdio.eprintln("shot window ${x.id}")\n    x.shot = ""',1)]:
    assert t.count(a)==n,(t.count(a),a); t=t.replace(a,b)
open(p2,'w').write(t)
# `typing N` types N letters, one a frame, and says how long it took from the key to the picture.
r('    let looking = true\n','    let looking = true\n    let left: u64 = 0\n    let took: Vec<u64> = []\n')
r('        let vp = w.vp()\n','        if shot.starts_with("typing ") { left = std.num.parse_u64(shot[7..shot.len()]) ?? 0; took = [] }\n        let pressed = std.sys.Clock.now()\n        let typing = left > 0\n        if typing { left -= 1; w.input_with(mut a, .Commit { text: if left % 6 == 0 { " " } else { "e" } }, draw, on) }\n        let vp = w.vp()\n')
r('        if shot == "quit"','        if typing { took.push((std.sys.Clock.now() - pressed) / 1000); if left == 0 { took.sort(); std.sys.Stdio.eprintln("typed ${took.len()}: median ${took[took.len() / 2]} us, 95% ${took[took.len() * 95 / 100]} us, worst ${took[took.len() - 1]} us") } }\n        if shot == "quit"')
r('if !shot.is_empty() { let _ = sh.screenshot','if !shot.is_empty() && shot != "close" && !shot.starts_with("typing ") { let _ = sh.screenshot')
# Pages are written to app.log, never opened.
r('NativeDesktop.open(std.bytes.of_str(a.browse)) == 0','{ std.sys.Stdio.eprintln("browse ${a.browse}"); false }')
r('NativeDesktop.open(std.bytes.of_str(a.follow)) == 0','{ std.sys.Stdio.eprintln("follow ${a.follow}"); false }')
# The clipboard is a file, so the user's own stays as it is.
r('let _ = sh.clipboard_write(a.copy)','let _ = try std.sys.Fs.write("$dir/clipboard", std.bytes.of_str(a.copy))')
s=s.replace('sh.clipboard_read() ?? ""','read_file("$dir/clipboard")')
# `set light` acts as if the Mac was set to light, `set solid` as if it was set to reduce transparency.
p2='client/theme.blood'; t=open(p2).read(); assert 'NativeLook.dark() != 0' in t
assert 'NativeLook.solid() != 0' in t
open(p2,'w').write(t.replace('a.mac_dark = NativeLook.dark() != 0\n','').replace('a.mac_solid = NativeLook.solid() != 0\n',''))
r('        if a.restyle(mut sh)','        a.mac_dark = !((try std.sys.Fs.exists("$dir/light")) is .Ok(yes) && yes)\n        a.mac_solid = (try std.sys.Fs.exists("$dir/solid")) is .Ok(yes) && yes\n        if a.restyle(mut sh)')
# The computer's language is English whatever this one has. `set norsk` acts as if it was Norwegian, and `set madeup`
# has the made-up language of libs/words, which users can't choose.
r('    a.computer_speech = computer_speaks()\n','')
r('        if a.restyle(mut sh)','        let odd = (try std.sys.Fs.exists("$dir/madeup")) is .Ok(yes) && yes\n        let spoken = a.ink.rev\n        if odd != a.words.made_up { a.say_with(if odd { words.made_up() } else { words.english() }) }\n        a.computer_speech = if (try std.sys.Fs.exists("$dir/norsk")) is .Ok(yes) && yes { "nb-NO" } else { "" }\n        if !odd { a.speak() }\n        if a.ink.rev != spoken { changed = true }\n        if a.restyle(mut sh)')
# `set away` acts as if the user was in another app.
r('a.prefs.display.still(others.front(looking))','a.prefs.display.still(others.front(looking) && !((try std.sys.Fs.exists("$dir/away")) is .Ok(yes) && yes))')
# The user's clipboard is theirs, and a file dialog would open a window.
r('if a.fetch_plugin(sh) { changed = true }','if a.pick_sound { a.pick_sound = false; let _ = a.took_sound(read_file("$dir/chosen").trim()); changed = true }\n        if a.paste_plugin || a.pick_plugin { a.paste_plugin = false; a.pick_plugin = false; a.add_plugin((try std.sys.Fs.read_text("$dir/plugin")).ok() ?? ""); changed = true }')
r('if a.tend_import(','if a.import.pick { a.import.pick = false; a.import.picking = true; let _ = a.took_old(read_file("$dir/chosen").trim()) }\n        if a.tend_import(')
r('pub fn main()','''fn read_file(path: str) -> str needs { std.sys.Fs } { let text: Option<str> = try std.sys.Fs.read_text(path); text ?? "" }

fn number(s: str) -> f32 { (std.num.parse_f64(s) ?? 0.0).to_f32() }

fn obey(dir: str, mut a: App, mut w: ui.Scene<Msg>) -> str needs { std.sys.Fs, std.sys.Clock, std.sys.Stdio } {
    // Without a window nothing else moves the clock of what fades.
    w.input_with(mut a, .Tick { now_ns: std.sys.Clock.now() }, draw, on)
    let path = "$dir/cmd"
    let all: Option<str> = try std.sys.Fs.read_text(path)
    let lines = all ?? return ""
    let _ = try std.sys.Fs.remove(path)
    for line in std.text.split(lines, "\\n") {
        let p = [x.clone() for x in std.text.split(line, " ")]
        if p.len() < 1 { continue }
        let rest = if line.len() > p[0].len() { line[p[0].len() + 1..line.len()].clone() } else { "" }
        match p[0] {
            "shot" => return rest
            "typing" => return "typing $rest"
            "quit" => return "quit"
            "close" => return "close"
            // What follows is for window N, from the next `do` on.
            "window" | "front" | "under" => { let _ = try std.sys.Fs.write("$dir/${p[0]}", std.bytes.of_str(rest)) }
            "click" | "shiftclick" | "rightclick" => {
                a.trying = ui.Mods { shift: p[0] == "shiftclick", ctrl: p[0] == "rightclick" }
                let x = (std.num.parse_u64(p[1]) ?? 0).to_f32() + (if p[0] == "rightclick" { 0.25 } else { 0.0 })
                let y = (std.num.parse_u64(p[2]) ?? 0).to_f32()
                w.input_with(mut a, .Move { x, y }, draw, on)
                w.input_with(mut a, .Down { x, y }, draw, on)
                w.input_with(mut a, .Up { x, y }, draw, on)
                a.trying = ui.Mods {}
            }
            "doubleclick" => for _ in 0..2u64 {
                w.input_with(mut a, .Move { x: number(p[1]), y: number(p[2]) }, draw, on)
                w.input_with(mut a, .Down { x: number(p[1]), y: number(p[2]) }, draw, on)
                w.input_with(mut a, .Up { x: number(p[1]), y: number(p[2]) }, draw, on)
            }
            "shiftenter" => w.input_with(mut a, .Key { key: .Enter, mods: ui.Mods { shift: true } }, draw, on)
            "arrowleft" => w.input_with(mut a, .Key { key: .Left }, draw, on)
            "arrowright" => w.input_with(mut a, .Key { key: .Right }, draw, on)
            "move" => w.input_with(mut a, .Move { x: number(p[1]), y: number(p[2]) }, draw, on)
            "text" => w.input_with(mut a, .Commit { text: rest }, draw, on)
            "enter" => w.input_with(mut a, .Key { key: .Enter }, draw, on)
            "tab" => w.input_with(mut a, .Key { key: .Tab }, draw, on)
            "shifttab" => w.input_with(mut a, .Key { key: .Tab, mods: ui.Mods { shift: true } }, draw, on)
            "escape" => w.input_with(mut a, .Key { key: .Escape }, draw, on)
            "drag" => {
                let n: Vec<f32> = [(std.num.parse_u64(x) ?? 0).to_f32() for x in p]
                w.input_with(mut a, .Move { x: n[1], y: n[2] }, draw, on)
                w.input_with(mut a, .Down { x: n[1], y: n[2] }, draw, on)
                for i in 1..11u64 { w.input_with(mut a, .Move { x: n[1] + (n[3] - n[1]) * i.to_f32() / 10.0, y: n[2] + (n[4] - n[2]) * i.to_f32() / 10.0 }, draw, on) }
                w.input_with(mut a, .Up { x: n[3], y: n[4] }, draw, on)
            }
            "press" => {
                w.input_with(mut a, .Move { x: number(p[1]), y: number(p[2]) }, draw, on)
                w.input_with(mut a, .Down { x: number(p[1]), y: number(p[2]) }, draw, on)
            }
            "wheel" => {
                // As macOS does: a move first, whether or not the pointer moved.
                w.input_with(mut a, .Move { x: number(p[1]), y: number(p[2]) }, draw, on)
                w.input_with(mut a, .Wheel { x: number(p[1]), y: number(p[2]), dy: number(p[3]), dx: if p.len() > 4 { number(p[4]) } else { 0.0 }, precise: true }, draw, on)
            }
            "cmdshift" => w.input_with(mut a, .Key { key: .Char { ch: p[1].byte(0).to_u32() }, mods: ui.Mods { cmd: true, shift: true } }, draw, on)
            "pageup" => w.input_with(mut a, .Key { key: .PageUp }, draw, on)
            "pagedown" => w.input_with(mut a, .Key { key: .PageDown }, draw, on)
            "home" => w.input_with(mut a, .Key { key: .Home }, draw, on)
            // The arrow keys; `up` and `down` turn the wheel.
            "arrowup" => w.input_with(mut a, .Key { key: .Up }, draw, on)
            "arrowdown" => w.input_with(mut a, .Key { key: .Down }, draw, on)
            "end" => w.input_with(mut a, .Key { key: .End }, draw, on)
            "release" => w.input_with(mut a, .Up { x: number(p[1]), y: number(p[2]) }, draw, on)
            "cmd" => w.input_with(mut a, .Key { key: .Char { ch: p[1].byte(0).to_u32() }, mods: ui.Mods { cmd: true } }, draw, on)
            "up" => w.input_with(mut a, .Wheel { x: 600.0, y: 300.0, dy: 0.0 - (std.num.parse_u64(p[1]) ?? 0).to_f32() }, draw, on)
            "down" => w.input_with(mut a, .Wheel { x: 600.0, y: 300.0, dy: (std.num.parse_u64(p[1]) ?? 0).to_f32() }, draw, on)
            "size" => w.input_with(mut a, .Resize { width: (std.num.parse_u64(p[1]) ?? 0).to_f32(), height: (std.num.parse_u64(p[2]) ?? 0).to_f32() }, draw, on)
            "alert" => a.alerts.push(Alert { channel: (std.num.parse_u64(p[1]) ?? 0).to_i64(), seq: (std.sys.Clock.now() / 1000000).to_i64(), title: "someone", text: rest })
            "set" => { let _ = try std.sys.Fs.write("$dir/${p[1]}", std.bytes.of_str("")) }
            "unset" => { let _ = try std.sys.Fs.remove("$dir/${p[1]}") }
            "blur" => {}
            // `key left cmd shift` and the like.
            "key" => {
                let m = ui.Mods { cmd: p.contains("cmd"), shift: p.contains("shift"), opt: p.contains("opt"), ctrl: p.contains("ctrl") }
                let key: ui.KeyIn = if chord_of(p[1]) is .Some(c) { c.key } else { .Char { ch: p[1].byte(0).to_u32() } }
                w.input_with(mut a, .Key { key, mods: m }, draw, on)
            }
            // What an input method shows, and what it makes of that.
            "compose" => { let end = rest.len().to_u32(); w.input_with(mut a, .Preedit { text: rest, cursor_start: end, cursor_end: end }, draw, on) }
            "composed" => w.input_with(mut a, .Commit { text: rest, composed: true }, draw, on)
            "say" => {
                for x in a.writings { if x.channel == a.in_box { std.sys.Stdio.eprintln("box ${x.channel} '${x.field.value}' marked '${x.field.marked_line}' from ${x.field.selection.anchor} to ${x.field.selection.caret} lines ${x.page.lines.len()} high ${x.page.box_h} scroll ${x.scroll} sent ${x.sent.len()} at ${x.at}") } }
                if a.in_box == 0 { std.sys.Stdio.eprintln("no box has the keyboard, but ${w.focused().bits}, nothing pressed ${w.pressed().is_none()}, nor dragged ${w.drag_id().is_none()}, visible ${w.focus_visible()}, no caret ${w.eph.caret is .None}") }
            }
            // Every text that is drawn, with the middle of its place, and a click on one of them.
            "texts" | "tap" => {
                for i in 0..w.slab.v.decl.text_at.len() {
                    let from = w.slab.v.decl.text_at[i].to_u64()
                    let said = std.text.from_utf8_lossy(std.buf.slice(w.slab.v.decl.bytes.items, from, from + w.slab.v.decl.text_len[i].to_u64()))
                    if said.is_empty() || i >= w.slab.shown.presented.len() { continue }
                    let at = w.slab.shown.presented[i]
                    let (x, y) = (at.x + at.w / 2.0, at.y + at.h / 2.0)
                    if p[0] == "texts" { std.sys.Stdio.eprintln("text ${x.to_i64()} ${y.to_i64()} ${at.w.to_i64()} ${w.slab.laid.nat[i].w.to_i64()} $said") }
                    if p[0] == "tap" && said == rest {
                        w.input_with(mut a, .Move { x, y }, draw, on)
                        w.input_with(mut a, .Down { x, y }, draw, on)
                        w.input_with(mut a, .Up { x, y }, draw, on)
                        break
                    }
                }
            }
            _ => std.sys.Stdio.eprintln("? $line")
        }
    }
    ""
}

pub fn main()''')
open(p,'w').write(s)
