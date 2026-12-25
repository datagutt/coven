// The desktop, over D-Bus: notifications, whether it is set to dark, and its dialog for choosing a
// file. A thread of its own does all of it, so a service that doesn't answer never holds up the
// window. The window's thread leaves it jobs and looks at what came of them.
#define _GNU_SOURCE
#include "coven_linux.h"
#include <dbus/dbus.h>
#include <errno.h>
#include <fcntl.h>
#include <poll.h>
#include <pthread.h>
#include <signal.h>
#include <spawn.h>
#include <stdatomic.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/eventfd.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>

#define NOTES "org.freedesktop.Notifications"
#define NOTES_AT "/org/freedesktop/Notifications"
#define PORTAL "org.freedesktop.portal.Desktop"
#define PORTAL_AT "/org/freedesktop/portal/desktop"
#define SETTINGS "org.freedesktop.portal.Settings"
#define APPEARANCE "org.freedesktop.appearance"

enum { NO_SERVICE = 0, FINE = 1 };
static atomic_uint state = NO_SERVICE;
static atomic_llong clicked = 0;
// There is no bus, or no longer.
static atomic_bool over = false;
// 1 dark, 0 light, and 2 when the desktop doesn't say.
static atomic_uint dark = 2;

// Guarded by `lock`.
static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
struct job { struct job *next; enum { SHOW, DROP, PICK } what; int64_t channel; dbus_bool_t quiet; char *title, *text; };
static struct job *jobs = NULL;
static char token[256];
static char picked[4096];
// The jobs' thread waits for this; -1 when there is none.
static int bell = -1;

// ---- The thread's own

static DBusConnection *bus = NULL;
static bool markup = false;
// What was asked and not answered yet.
enum asked { CAPABILITIES, SCHEME, NOTE, DIALOG };
static struct { uint32_t serial; enum asked what; int64_t channel; } waiting[32];
static unsigned waits = 0;
// The notification of each channel, which the next one replaces.
static struct { int64_t channel; uint32_t id; } notes[64];
static unsigned next_note = 0;
// The open dialog's object, or "".
static char dialog[256];

static void ask(DBusMessage *m, enum asked what, int64_t channel) {
    dbus_uint32_t serial = 0;
    if (dbus_connection_send(bus, m, &serial)) {
        // An answer that never came makes room for a new one.
        unsigned n = waits++ % 32;
        waiting[n].serial = serial; waiting[n].what = what; waiting[n].channel = channel;
    }
    dbus_message_unref(m);
}

static uint32_t *note_of(int64_t channel) {
    for (unsigned i = 0; i < 64; i++) if (notes[i].id != 0 && notes[i].channel == channel) return &notes[i].id;
    return NULL;
}

static void add_pair(DBusMessageIter *dict, const char *key, int type, const char *sign, const void *value) {
    DBusMessageIter e, v;
    dbus_message_iter_open_container(dict, DBUS_TYPE_DICT_ENTRY, NULL, &e);
    dbus_message_iter_append_basic(&e, DBUS_TYPE_STRING, &key);
    dbus_message_iter_open_container(&e, DBUS_TYPE_VARIANT, sign, &v);
    dbus_message_iter_append_basic(&v, type, value);
    dbus_message_iter_close_container(&e, &v);
    dbus_message_iter_close_container(dict, &e);
}

// Chat may hold what looks like markup.
static char *escaped(const char *s) {
    char *out = malloc(strlen(s) * 5 + 1), *o = out;
    if (out == NULL) return NULL;
    for (; *s != 0; s++) {
        const char *as = *s == '&' ? "&amp;" : *s == '<' ? "&lt;" : *s == '>' ? "&gt;" : NULL;
        if (as != NULL) o = stpcpy(o, as); else *o++ = *s;
    }
    *o = 0;
    return out;
}

static void show(const struct job *j) {
    DBusMessage *m = dbus_message_new_method_call(NOTES, NOTES_AT, NOTES, "Notify");
    char *safe = markup ? escaped(j->text) : NULL;
    if (m != NULL && (!markup || safe != NULL)) {
        char open[128];
        const char *app = "Coven", *icon = "coven", *text = markup ? safe : j->text, *key = "default", *label = coven_said("Open", open), *sound = "message-new-instant", *kind = "im.received";
        dbus_uint32_t old = note_of(j->channel) != NULL ? *note_of(j->channel) : 0;
        dbus_int32_t stay = -1;
        DBusMessageIter i, a;
        dbus_message_iter_init_append(m, &i);
        dbus_message_iter_append_basic(&i, DBUS_TYPE_STRING, &app);
        dbus_message_iter_append_basic(&i, DBUS_TYPE_UINT32, &old);
        dbus_message_iter_append_basic(&i, DBUS_TYPE_STRING, &icon);
        dbus_message_iter_append_basic(&i, DBUS_TYPE_STRING, &j->title);
        dbus_message_iter_append_basic(&i, DBUS_TYPE_STRING, &text);
        dbus_message_iter_open_container(&i, DBUS_TYPE_ARRAY, "s", &a);
        dbus_message_iter_append_basic(&a, DBUS_TYPE_STRING, &key);
        dbus_message_iter_append_basic(&a, DBUS_TYPE_STRING, &label);
        dbus_message_iter_close_container(&i, &a);
        dbus_message_iter_open_container(&i, DBUS_TYPE_ARRAY, "{sv}", &a);
        add_pair(&a, "desktop-entry", DBUS_TYPE_STRING, "s", &icon);
        add_pair(&a, "category", DBUS_TYPE_STRING, "s", &kind);
        if (j->quiet) add_pair(&a, "suppress-sound", DBUS_TYPE_BOOLEAN, "b", &j->quiet);
        else add_pair(&a, "sound-name", DBUS_TYPE_STRING, "s", &sound);
        dbus_message_iter_close_container(&i, &a);
        dbus_message_iter_append_basic(&i, DBUS_TYPE_INT32, &stay);
        ask(m, NOTE, j->channel);
    } else if (m != NULL) dbus_message_unref(m);
    free(safe);
}

static void drop(int64_t channel) {
    uint32_t *id = note_of(channel);
    DBusMessage *m = id != NULL ? dbus_message_new_method_call(NOTES, NOTES_AT, NOTES, "CloseNotification") : NULL;
    if (m == NULL) return;
    dbus_message_append_args(m, DBUS_TYPE_UINT32, id, DBUS_TYPE_INVALID);
    dbus_message_set_no_reply(m, TRUE);
    dbus_connection_send(bus, m, NULL);
    dbus_message_unref(m);
    *id = 0;
}

static void pick(int64_t what) {
    if (dialog[0] != 0) return;
    DBusMessage *m = dbus_message_new_method_call(PORTAL, PORTAL_AT, "org.freedesktop.portal.FileChooser", "OpenFile");
    if (m == NULL) return;
    char head[128], sounds[128];
    const char *parent = "", *title = coven_said(what == 1 ? "Choose a file from Chatterino" : what == 2 ? "Choose a sound" : "Add a plugin", head);
    const char *name = what == 1 ? "JSON" : what == 2 ? coven_said("Sounds", sounds) : "JavaScript", *files = what == 1 ? "*.json" : what == 2 ? "audio/*" : "*.js", *key = "filters";
    // 0 says that `files` is a pattern for names, 1 that it is a kind of file.
    dbus_uint32_t kind = what == 2;
    DBusMessageIter i, a, e, v, list, filter, all, one;
    dbus_message_iter_init_append(m, &i);
    dbus_message_iter_append_basic(&i, DBUS_TYPE_STRING, &parent);
    dbus_message_iter_append_basic(&i, DBUS_TYPE_STRING, &title);
    dbus_message_iter_open_container(&i, DBUS_TYPE_ARRAY, "{sv}", &a);
    dbus_message_iter_open_container(&a, DBUS_TYPE_DICT_ENTRY, NULL, &e);
    dbus_message_iter_append_basic(&e, DBUS_TYPE_STRING, &key);
    dbus_message_iter_open_container(&e, DBUS_TYPE_VARIANT, "a(sa(us))", &v);
    dbus_message_iter_open_container(&v, DBUS_TYPE_ARRAY, "(sa(us))", &list);
    dbus_message_iter_open_container(&list, DBUS_TYPE_STRUCT, NULL, &filter);
    dbus_message_iter_append_basic(&filter, DBUS_TYPE_STRING, &name);
    dbus_message_iter_open_container(&filter, DBUS_TYPE_ARRAY, "(us)", &all);
    dbus_message_iter_open_container(&all, DBUS_TYPE_STRUCT, NULL, &one);
    dbus_message_iter_append_basic(&one, DBUS_TYPE_UINT32, &kind);
    dbus_message_iter_append_basic(&one, DBUS_TYPE_STRING, &files);
    dbus_message_iter_close_container(&all, &one);
    dbus_message_iter_close_container(&filter, &all);
    dbus_message_iter_close_container(&list, &filter);
    dbus_message_iter_close_container(&v, &list);
    dbus_message_iter_close_container(&e, &v);
    dbus_message_iter_close_container(&a, &e);
    dbus_message_iter_close_container(&i, &a);
    ask(m, DIALOG, 0);
}

// Notes the path in a file:// address, or that there is none, as "?".
static void take_file(const char *uri) {
    char path[sizeof picked];
    size_t n = 0;
    const char *s = uri != NULL && strncmp(uri, "file:///", 8) == 0 ? uri + 7 : "?";
    while (*s != 0 && n + 1 < sizeof path) {
        unsigned c = 0;
        int used = 0;
        if (*s == '%' && sscanf(s + 1, "%2x%n", &c, &used) == 1 && used == 2 && c != 0) { path[n++] = (char)c; s += 3; } else path[n++] = *s++;
    }
    path[n] = 0;
    pthread_mutex_lock(&lock);
    memcpy(picked, *s == 0 ? path : "?", *s == 0 ? n + 1 : 2);
    pthread_mutex_unlock(&lock);
}

// Follows variants inside each other to what they hold.
static int inside(DBusMessageIter *i) {
    while (dbus_message_iter_get_arg_type(i) == DBUS_TYPE_VARIANT) { DBusMessageIter in; dbus_message_iter_recurse(i, &in); *i = in; }
    return dbus_message_iter_get_arg_type(i);
}

static void take_scheme(DBusMessageIter *i) {
    if (inside(i) != DBUS_TYPE_UINT32) return;
    dbus_uint32_t scheme = 0;
    dbus_message_iter_get_basic(i, &scheme);
    // 0 is no preference, which is what GNOME's light setting says.
    atomic_store(&dark, scheme == 1);
}

static void answered(DBusMessage *m, bool error) {
    dbus_uint32_t serial = dbus_message_get_reply_serial(m);
    unsigned n = 0;
    while (n < 32 && (waiting[n].serial != serial || serial == 0)) n++;
    if (n == 32) return;
    waiting[n].serial = 0;
    DBusMessageIter i, a;
    bool some = dbus_message_iter_init(m, &i);
    switch (waiting[n].what) {
    case CAPABILITIES:
        atomic_store(&state, error ? NO_SERVICE : FINE);
        if (error || !some || dbus_message_iter_get_arg_type(&i) != DBUS_TYPE_ARRAY) break;
        for (dbus_message_iter_recurse(&i, &a); dbus_message_iter_get_arg_type(&a) == DBUS_TYPE_STRING; dbus_message_iter_next(&a)) {
            const char *s = NULL;
            dbus_message_iter_get_basic(&a, &s);
            if (strcmp(s, "body-markup") == 0) markup = true;
        }
        break;
    case SCHEME:
        if (!error && some) take_scheme(&i);
        break;
    case NOTE:
        atomic_store(&state, error ? NO_SERVICE : FINE);
        if (!error && some && dbus_message_iter_get_arg_type(&i) == DBUS_TYPE_UINT32) {
            uint32_t *old = note_of(waiting[n].channel);
            if (old == NULL) { unsigned at = next_note++ % 64; notes[at].channel = waiting[n].channel; old = &notes[at].id; }
            dbus_message_iter_get_basic(&i, old);
        }
        break;
    case DIALOG: {
        const char *path = NULL;
        if (!error && some && dbus_message_iter_get_arg_type(&i) == DBUS_TYPE_OBJECT_PATH) dbus_message_iter_get_basic(&i, &path);
        if (path != NULL && strlen(path) < sizeof dialog) strcpy(dialog, path); else take_file(NULL);
    }
    }
}

static void told(DBusMessage *m) {
    DBusMessageIter i;
    if (!dbus_message_iter_init(m, &i)) return;
    dbus_uint32_t id = 0;
    const char *s = NULL;
    if (dbus_message_is_signal(m, SETTINGS, "SettingChanged")) {
        const char *key = NULL;
        if (dbus_message_iter_get_arg_type(&i) != DBUS_TYPE_STRING) return;
        dbus_message_iter_get_basic(&i, &s);
        if (!dbus_message_iter_next(&i) || dbus_message_iter_get_arg_type(&i) != DBUS_TYPE_STRING) return;
        dbus_message_iter_get_basic(&i, &key);
        if (strcmp(s, APPEARANCE) == 0 && strcmp(key, "color-scheme") == 0 && dbus_message_iter_next(&i)) take_scheme(&i);
        return;
    }
    if (dbus_message_iter_get_arg_type(&i) != DBUS_TYPE_UINT32) return;
    dbus_message_iter_get_basic(&i, &id);
    if (dbus_message_is_signal(m, "org.freedesktop.portal.Request", "Response")) {
        if (dialog[0] == 0 || !dbus_message_has_path(m, dialog)) return;
        dialog[0] = 0;
        // Anything but 0 means it was closed without a choice.
        DBusMessageIter a, e;
        if (id != 0 || !dbus_message_iter_next(&i) || dbus_message_iter_get_arg_type(&i) != DBUS_TYPE_ARRAY) return;
        for (dbus_message_iter_recurse(&i, &a); dbus_message_iter_get_arg_type(&a) == DBUS_TYPE_DICT_ENTRY; dbus_message_iter_next(&a)) {
            dbus_message_iter_recurse(&a, &e);
            dbus_message_iter_get_basic(&e, &s);
            if (strcmp(s, "uris") != 0 || !dbus_message_iter_next(&e) || inside(&e) != DBUS_TYPE_ARRAY) continue;
            DBusMessageIter all;
            dbus_message_iter_recurse(&e, &all);
            if (dbus_message_iter_get_arg_type(&all) != DBUS_TYPE_STRING) continue;
            dbus_message_iter_get_basic(&all, &s);
            take_file(s);
        }
        return;
    }
    // About a notification, which may be another program's.
    unsigned n = 0;
    while (n < 64 && (notes[n].id != id || id == 0)) n++;
    if (n == 64) return;
    if (dbus_message_is_signal(m, NOTES, "NotificationClosed")) notes[n].id = 0;
    if (!dbus_message_iter_next(&i) || dbus_message_iter_get_arg_type(&i) != DBUS_TYPE_STRING) return;
    dbus_message_iter_get_basic(&i, &s);
    // It comes just before the click, from desktops with Wayland.
    if (dbus_message_is_signal(m, NOTES, "ActivationToken")) { pthread_mutex_lock(&lock); snprintf(token, sizeof token, "%s", s); pthread_mutex_unlock(&lock); }
    if (dbus_message_is_signal(m, NOTES, "ActionInvoked")) atomic_store(&clicked, notes[n].channel);
}

static bool begin(void) {
    // Not libdbus's own, which could end the whole program or be shared with others in it.
    bus = dbus_bus_get_private(DBUS_BUS_SESSION, NULL);
    if (bus == NULL) return false;
    dbus_connection_set_exit_on_disconnect(bus, FALSE);
    dbus_bus_add_match(bus, "type='signal',interface='" NOTES "'", NULL);
    dbus_bus_add_match(bus, "type='signal',interface='" SETTINGS "',member='SettingChanged',arg0='" APPEARANCE "'", NULL);
    dbus_bus_add_match(bus, "type='signal',interface='org.freedesktop.portal.Request',member='Response'", NULL);
    DBusMessage *m = dbus_message_new_method_call(NOTES, NOTES_AT, NOTES, "GetCapabilities");
    if (m != NULL) ask(m, CAPABILITIES, 0);
    m = dbus_message_new_method_call(PORTAL, PORTAL_AT, SETTINGS, "Read");
    const char *space = APPEARANCE, *key = "color-scheme";
    if (m != NULL) {
        dbus_message_append_args(m, DBUS_TYPE_STRING, &space, DBUS_TYPE_STRING, &key, DBUS_TYPE_INVALID);
        ask(m, SCHEME, 0);
    }
    return true;
}

static void serve(void) {
    if (!begin()) return;
    struct pollfd fds[2] = { { .fd = bell, .events = POLLIN }, { .fd = -1, .events = POLLIN } };
    if (!dbus_connection_get_unix_fd(bus, &fds[1].fd)) return;
    while (dbus_connection_get_is_connected(bus)) {
        fds[1].events = (short)(POLLIN | (dbus_connection_has_messages_to_send(bus) ? POLLOUT : 0));
        if (poll(fds, 2, -1) < 0 && errno != EINTR) break;
        uint64_t rings = 0;
        if (fds[0].revents != 0 && read(bell, &rings, sizeof rings) < 0 && errno != EAGAIN) break;
        pthread_mutex_lock(&lock);
        struct job *j = jobs;
        jobs = NULL;
        pthread_mutex_unlock(&lock);
        while (j != NULL) {
            struct job *next = j->next;
            if (j->what == SHOW) show(j); else if (j->what == DROP) drop(j->channel); else pick(j->channel);
            free(j->title); free(j->text); free(j);
            j = next;
        }
        if (!dbus_connection_read_write(bus, 0)) break;
        bool news = false;
        for (DBusMessage *m; (m = dbus_connection_pop_message(bus)) != NULL; dbus_message_unref(m)) {
            int type = dbus_message_get_type(m);
            news = true;
            if (type == DBUS_MESSAGE_TYPE_SIGNAL) told(m);
            else if (type == DBUS_MESSAGE_TYPE_METHOD_RETURN || type == DBUS_MESSAGE_TYPE_ERROR) answered(m, type == DBUS_MESSAGE_TYPE_ERROR);
        }
        if (news) coven_wake();
    }
}

static void *work(void *nothing) {
    serve();
    // Logging out ends the bus too.
    atomic_store(&state, NO_SERVICE);
    atomic_store(&over, true);
    coven_wake();
    return nothing;
}

// ---- The window's side

static int waker = -1;

// `fd` is the end of a socket pair whose other end the window waits for.
void coven_desktop_wake_by(int32_t fd) { waker = fcntl(fd, F_DUPFD_CLOEXEC, 3); }

// A full pair already holds a wake.
void coven_wake(void) { if (waker >= 0) (void)!send(waker, "", 1, MSG_DONTWAIT | MSG_NOSIGNAL); }

// Call before the window opens. Without D-Bus nothing is shown and the desktop's setting isn't known.
void coven_alerts_start(void) {
    pthread_t t;
    if (bell >= 0) return;
    bell = eventfd(0, EFD_CLOEXEC | EFD_NONBLOCK);
    if (bell >= 0 && pthread_create(&t, NULL, work, NULL) == 0) pthread_detach(t);
}

static void leave(struct job job) {
    struct job *j = malloc(sizeof *j);
    if (j == NULL || bell < 0 || atomic_load(&over)) { free(j); free(job.title); free(job.text); return; }
    *j = job;
    pthread_mutex_lock(&lock);
    struct job **end = &jobs;
    while (*end != NULL) end = &(*end)->next;
    *end = j;
    pthread_mutex_unlock(&lock);
    uint64_t one = 1;
    if (write(bell, &one, sizeof one) < 0) return;  // It is full, so it rings already.
}

uint32_t coven_alerts_state(void) { return atomic_load(&state); }

void coven_alerts_show(int64_t channel, int64_t seq, const uint8_t *title, size_t title_len, const uint8_t *more, size_t more_len,
                       const uint8_t *text, size_t text_len, uint32_t sound) {
    (void)seq;
    char *name = strndup((const char *)title, title_len), *body = malloc(more_len + text_len + 2);
    if (name == NULL || body == NULL) { free(name); free(body); return; }
    size_t n = 0;
    if (more_len > 0) { memcpy(body, more, more_len); body[more_len] = '\n'; n = more_len + 1; }
    memcpy(body + n, text, text_len);
    body[n + text_len] = 0;
    // libdbus ends the program over text that isn't right.
    if (!dbus_validate_utf8(name, NULL) || !dbus_validate_utf8(body, NULL)) { free(name); free(body); return; }
    leave((struct job){ .what = SHOW, .channel = channel, .quiet = sound == 0, .title = name, .text = body });
}

void coven_alerts_drop(int64_t channel) { leave((struct job){ .what = DROP, .channel = channel }); }

int64_t coven_alerts_clicked(void) {
    int64_t channel = atomic_exchange(&clicked, 0);
    if (channel == 0) return 0;
    char with[sizeof token];
    pthread_mutex_lock(&lock);
    memcpy(with, token, sizeof token);
    token[0] = 0;
    pthread_mutex_unlock(&lock);
    coven_window_forward(with);
    return channel;
}

uint32_t coven_look_dark(void) { return atomic_load(&dark) != 0; }
// The library has no glass here, so the window is solid anyway.
uint32_t coven_look_solid(void) { return 0; }
// 0 when the desktop doesn't say how it is set to look.
uint32_t coven_look_tells(void) { return atomic_load(&dark) != 2; }

// Opens the desktop's dialog for choosing a file: with 0 a plugin's, with 1 one of Chatterino's, with 2 a sound.
void coven_file_pick(uint32_t what) {
    if (atomic_load(&over)) { take_file(NULL); coven_wake(); } else leave((struct job){ .what = PICK, .channel = what });
}

// Writes the path of the file chosen since the last call and returns its length, or 0. The path is
// "?" when the desktop has no such dialog, or the file is somewhere we can't read it.
uint64_t coven_file_picked(uint8_t *out, size_t cap) {
    pthread_mutex_lock(&lock);
    size_t n = strlen(picked);
    if (n > cap) n = 0;
    memcpy(out, picked, n);
    picked[0] = 0;
    pthread_mutex_unlock(&lock);
    return n;
}

// ---- Other programs

static void *reap(void *child) {
    pid_t pid = (pid_t)(intptr_t)child;
    while (waitpid(pid, NULL, 0) < 0 && errno == EINTR) {}
    return NULL;
}

// Starts a program and doesn't wait for it; false when there is no such program.
static bool start(char *program, char *arg) {
    extern char **environ;
    char *args[] = { program, arg, NULL };
    posix_spawn_file_actions_t files;
    posix_spawnattr_t how;
    pid_t pid = 0;
    pthread_t t;
    sigset_t none, usual;
    // A browser it may start outlives us, and gets nothing of ours.
    posix_spawn_file_actions_init(&files);
    posix_spawn_file_actions_addopen(&files, 0, "/dev/null", 0, 0);
    posix_spawn_file_actions_addclosefrom_np(&files, 3);
    posix_spawnattr_init(&how);
    sigemptyset(&none);
    sigemptyset(&usual);
    sigaddset(&usual, SIGPIPE);
    posix_spawnattr_setsigmask(&how, &none);
    posix_spawnattr_setsigdefault(&how, &usual);
    posix_spawnattr_setflags(&how, POSIX_SPAWN_SETSID | POSIX_SPAWN_SETSIGMASK | POSIX_SPAWN_SETSIGDEF);
    int failed = posix_spawnp(&pid, program, &files, &how, args, environ);
    posix_spawnattr_destroy(&how);
    posix_spawn_file_actions_destroy(&files);
    if (failed != 0) return false;
    // It may run for as long as the browser does.
    if (pthread_create(&t, NULL, reap, (void *)(intptr_t)pid) == 0) pthread_detach(t);
    return true;
}

// Opens a page in the browser; 0 when that failed. No shell sees the address, and it can't be taken
// for an option either: `may_open` or `may_follow` has passed it, so it starts with http.
uint32_t coven_desktop_open(const uint8_t *url, size_t len) {
    if (len < 4 || memcmp(url, "http", 4) != 0) return 0;
    char *address = strndup((const char *)url, len), program[] = "xdg-open";
    bool done = address != NULL && start(program, address);
    free(address);
    return done;
}

// Plays a file with whichever program for that there is, or without a path the desktop's sound for messages; 0 when it can't.
uint32_t coven_alerts_play(const uint8_t *path, size_t len) {
    char pipewire[] = "pw-play", pulse[] = "paplay", alsa[] = "aplay", themed[] = "canberra-gtk-play", id[] = "--id=message-new-instant";
    char usual[] = "/usr/share/sounds/freedesktop/stereo/message-new-instant.oga";
    if (len == 0 && start(themed, id)) return 1;
    char *file = len == 0 ? strdup(usual) : strndup((const char *)path, len);
    // A whole path can't be taken for an option.
    bool done = file != NULL && file[0] == '/' && access(file, R_OK) == 0 && (start(pipewire, file) || start(pulse, file) || start(alsa, file));
    free(file);
    return done;
}
