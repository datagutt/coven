"""Changes a copy of the app so that it opens no window and obeys commands from $COVEN_HOME/cmd."""
p='client/menu.blood'; s=open(p).read(); s=s.replace('.Down { .. } => if e.mods.ctrl','.Down { clicks, .. } => if clicks == 2'); open(p,'w').write(s)
# The app can't be given a click with a key held, so the emote picker looks here for it.
p='client/picker.blood'; s=open(p).read()
for a,b in [('if e.mods.ctrl { .Like','if a.trying.ctrl { .Like'),('keep: e.mods.shift','keep: a.trying.shift')]:
    assert a in s,a; s=s.replace(a,b,1)
open(p,'w').write(s)
p='client/app.blood'; s=open(p).read(); a='    picker: Picker = Picker {}\n'; assert a in s; open(p,'w').write(s.replace(a,a+'    trying: ui.Mods = ui.Mods {}\n',1))
p='client/alerts.blood'; s=open(p).read()
for a,b in [('needs { NativeAlerts,','needs { std.sys.Stdio, NativeAlerts,'),
            ('        NativeAlerts.show(','        std.sys.Stdio.eprintln("notification ${x.channel} \'${x.title}\' \'$also\' \'${x.text}\' sound ${a.prefs.alert_sound}")\n        NativeAlerts.show('),
            ('        a.bell.number = number\n','        a.bell.number = number\n        std.sys.Stdio.eprintln("dock $number")\n')]:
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
open(p,'w').write(s)
p='client/main.blood'; s=open(p).read()
def r(a,b):
    global s
    assert a in s,a; s=s.replace(a,b,1)
r('ui.SurfaceMode.Standard { tabbed: true }','ui.SurfaceMode.Headless {}')
r('} else { 1000 })','} else { 50 })')
r('        let vp = w.vp()\n','        let shot = obey(dir, mut a, mut w)\n        let vp = w.vp()\n')
r('        if !(kind is ui.engine.FrameKind.Idle) || moved { let _ = sh.present(mut w, if kind is ui.engine.FrameKind.Idle { .Paint } else { kind }, w.wants_frame()) }','        if !(kind is ui.engine.FrameKind.Idle) || moved { let _ = sh.present_offscreen(mut w, if kind is ui.engine.FrameKind.Idle { .Paint } else { kind }, false) }\n        if shot == "quit" { return 0 }\n        if !shot.is_empty() { let _ = sh.screenshot(shot); std.sys.Stdio.eprintln("shot panes ${a.panes.len()} rows ${[p.rows.rows.len() for p in a.panes]} follow ${[p.rows.follow for p in a.panes]} below ${[p.rows.below for p in a.panes]} online ${a.m.online} pictures ${a.gallery.shots.len()} uploaded ${a.gallery.uploaded} failed ${a.gallery.failed.len()} waiting ${a.gallery.asked.len()} top ${[if p.rows.rows.is_empty() { 0 } else { p.rows.rows[p.rows.list.anchor.row].seq } for p in a.panes]} offset ${[ui.engine.points(p.rows.list.offset()) for p in a.panes]} thumb ${[(p.rows.thumb() ?? Thumb { top: -1.0, tall: 0.0 }).top for p in a.panes]} bar ${[p.rows.bar for p in a.panes]} held ${a.held} card ${w.scroll_of(ui.Id.root().child("window").child("root").child("body").child("card_place").child("card").child("said"))} MB ${a.gallery.bytes / 1000000}") }')
r('NativeWindow.visible() == 0','((try std.sys.Fs.exists("$dir/hidden")) is .Ok(yes) && yes)')
r('NativeWindow.open() != 0','!((try std.sys.Fs.exists("$dir/gone")) is .Ok(yes) && yes)')
r('NativeWindow.full() != 0','((try std.sys.Fs.exists("$dir/full")) is .Ok(yes) && yes)')
# Pages are written to app.log, never opened.
r('(try ui.desktop.open_url(a.browse)).is_err()','{ std.sys.Stdio.eprintln("browse ${a.browse}"); false }')
# The clipboard is a file, so the user's own stays as it is.
r('let _ = sh.clipboard_write(a.copy)','let _ = try std.sys.Fs.write("$dir/clipboard", std.bytes.of_str(a.copy))')
r('sh.clipboard_read() ?? ""','read_file("$dir/clipboard")')
# `set light` acts as if the Mac was set to light.
p2='client/theme.blood'; t=open(p2).read(); assert 'NativeLook.dark() != 0' in t
open(p2,'w').write(t.replace('a.mac_dark = NativeLook.dark() != 0\n',''))
r('        if a.restyle(mut sh)','        a.mac_dark = !((try std.sys.Fs.exists("$dir/light")) is .Ok(yes) && yes)\n        if a.restyle(mut sh)')
# The user's clipboard is theirs, and a file dialog would open a window.
r('if a.fetch_plugin(sh) { changed = true }','if a.paste_plugin || a.pick_plugin { a.paste_plugin = false; a.pick_plugin = false; a.add_plugin((try std.sys.Fs.read_text("$dir/plugin")).ok() ?? ""); changed = true }')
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
            "quit" => return "quit"
            "click" | "shiftclick" | "rightclick" => {
                a.trying = ui.Mods { shift: p[0] == "shiftclick", ctrl: p[0] == "rightclick" }
                let x = std.num.parse_u64(p[1]) ?? 0
                let y = std.num.parse_u64(p[2]) ?? 0
                w.input_with(mut a, .Move { x: x.to_f32(), y: y.to_f32() }, draw, on)
                w.input_with(mut a, .Down { x: x.to_f32(), y: y.to_f32() }, draw, on)
                w.input_with(mut a, .Up { x: x.to_f32(), y: y.to_f32() }, draw, on)
                a.trying = ui.Mods {}
            }
            "shiftenter" => w.input_with(mut a, .Key { key: .Enter, mods: ui.Mods { shift: true } }, draw, on)
            "arrowleft" => w.input_with(mut a, .Key { key: .Left }, draw, on)
            "arrowright" => w.input_with(mut a, .Key { key: .Right }, draw, on)
            "move" => w.input_with(mut a, .Move { x: (std.num.parse_u64(p[1]) ?? 0).to_f32(), y: (std.num.parse_u64(p[2]) ?? 0).to_f32() }, draw, on)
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
            "alert" => a.alerts.push(Alert { channel: (std.num.parse_u64(p[1]) ?? 0).to_i64(), seq: 1000000 + a.alerts.len().to_i64(), title: "someone", text: rest })
            "set" => { let _ = try std.sys.Fs.write("$dir/${p[1]}", std.bytes.of_str("")) }
            "unset" => { let _ = try std.sys.Fs.remove("$dir/${p[1]}") }
            "blur" => {}
            _ => std.sys.Stdio.eprintln("? $line")
        }
    }
    ""
}

pub fn main()''')
open(p,'w').write(s)
