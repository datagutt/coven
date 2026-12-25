"""Changes the test build once more, after ../app.py, so that film.mjs can film it frame by frame:
the window's clock stands still until told otherwise, and pictures come from this Mac. What the app
does and shows stays as it is. The argument is the port that film.mjs serves pictures on."""
import sys
art=sys.argv[1]
def change(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        assert a in s,(p,a); s=s.replace(a,b)
    open(p,'w').write(s)
change('client/main.blood',[
    ('const WIDTH: f32 = 1000.0','const WIDTH: f32 = 1440.0'),('const HEIGHT: f32 = 720.0','const HEIGHT: f32 = 810.0'),
    ('yes { 1000 } else { 50 })','yes { 1000 } else { 1 })'),
    ('while news.try_recv() is .Ok(n) { if','while news.try_recv() is .Ok(n) { if n is .Heard { event } && event is .Messages { messages, .. } { told += messages.len() }; if'),
    ('    let quiet = std.bytes.Bytes.new()\n    loop {','    let quiet = std.bytes.Bytes.new()\n    let told: u64 = 0\n    loop {'),
    ('obey(dir, mut a, mut w)','obey(dir, mut a, mut w, told)'),('fn obey(dir: str, mut a: App, mut w: ui.Scene<Msg>)','fn obey(dir: str, mut a: App, mut w: ui.Scene<Msg>, told: u64 = 0)'),
    ('    let lines = all ?? return ""\n','''    let lines = all ?? return ""
    // `await N`: the rest waits until the app has heard so many messages. Time stands still meanwhile.
    if lines.starts_with("await ") {
        let first = std.text.split(lines, "\\n")[0]
        if told < (std.num.parse_u64(first[6..first.len()]) ?? 0) { return "" }
    }
'''),
    ('            "quit" => return "quit"','            "await" => {}\n            "quit" => return "quit"'),
    ('let _ = sh.screenshot(shot);','let _ = sh.screenshot(shot); let _ = try std.sys.Fs.write("$dir/ack", std.bytes.of_str("$told"));'),
])
# The clock of the window's thread is what film.mjs writes in $COVEN_HOME/clock, in nanoseconds since
# that was first more than 0. Other threads keep the real one: they only wait for the network.
with open('client/native/window_mac.m','a') as f: f.write('''
#include <dlfcn.h>
#include <fcntl.h>
#include <pthread.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>
static bool film_now(uint64_t real, uint64_t *ns) {
    static const volatile uint64_t *clock = NULL;
    static bool tried = false;
    static uint64_t from = 0;
    if (!pthread_main_np()) return false;
    if (!tried) {
        tried = true;
        const char *home = getenv("COVEN_HOME");
        int fd = open([NSString stringWithFormat:@"%s/clock", home ? home : "."].fileSystemRepresentation, O_RDONLY);
        if (fd >= 0) { void *at = mmap(NULL, 8, PROT_READ, MAP_SHARED, fd, 0); if (at != MAP_FAILED) clock = at; close(fd); }
    }
    if (clock == NULL || *clock == 0) return false;
    if (from == 0) from = real;
    *ns = from + *clock;
    return true;
}
static bool ticks(clockid_t id) { return id != CLOCK_REALTIME && id != CLOCK_PROCESS_CPUTIME_ID && id != CLOCK_THREAD_CPUTIME_ID; }
uint64_t clock_gettime_nsec_np(clockid_t id) {
    static uint64_t (*real)(clockid_t) = NULL;
    if (real == NULL) real = (uint64_t (*)(clockid_t))dlsym(RTLD_NEXT, "clock_gettime_nsec_np");
    uint64_t ns = real(id), film;
    return ticks(id) && film_now(ns, &film) ? film : ns;
}
int clock_gettime(clockid_t id, struct timespec *t) {
    static int (*real)(clockid_t, struct timespec *) = NULL;
    if (real == NULL) real = (int (*)(clockid_t, struct timespec *))dlsym(RTLD_NEXT, "clock_gettime");
    int bad = real(id, t);
    uint64_t film;
    if (bad == 0 && ticks(id) && film_now((uint64_t)t->tv_sec * 1000000000 + (uint64_t)t->tv_nsec, &film)) { t->tv_sec = (time_t)(film / 1000000000); t->tv_nsec = (long)(film % 1000000000); }
    return bad;
}
''')
local='fetch.Site.new("localhost", %s, false)'%art
change('server/pictures.blood',[('fetch.Site.new(host, 443, true)',local),('site.ask(path,','site.ask("/$host$path",')])
change('server/lists.blood',[('fetch.Site.new(q.host, 443, true)',local),('site.ask(q.path,','site.ask("/${q.host}${q.path}",')])
