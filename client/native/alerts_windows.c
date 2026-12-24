// Notifications. Windows shows them for programs that have an icon beside the clock, so there is one
// for as long as a notification waits to be read. Only the last one can be clicked. Everything here
// runs on the window's thread.
#include "coven_windows.h"
#include <shellapi.h>
#include <mmsystem.h>
#include <wchar.h>

static BOOL shown = FALSE;
static int64_t about = 0;
static int64_t clicked = 0;

void coven_alerts_start(void) {}
// Windows doesn't say when the user has turned them off.
uint32_t coven_alerts_state(void) { return 1; }

int64_t coven_alerts_clicked(void) {
    int64_t c = clicked;
    clicked = 0;
    return c;
}

static NOTIFYICONDATAW icon(void) {
    NOTIFYICONDATAW n = { .cbSize = sizeof n, .hWnd = coven_window(), .uID = 1 };
    return n;
}

// Puts as much of `text` into `out` as fits after the first `at`, and returns where it ends.
static size_t put(wchar_t *out, size_t cap, size_t at, const uint8_t *text, size_t len) {
    wchar_t wide[1024];
    // UTF-16 never takes more units than UTF-8 takes bytes.
    int n = len == 0 ? 0 : MultiByteToWideChar(CP_UTF8, 0, (const char *)text, (int)(len < 1024 ? len : 1024), wide, 1024);
    size_t fits = cap - 1 - at, take = (size_t)n < fits ? (size_t)n : fits;
    if (take > 0 && IS_HIGH_SURROGATE(wide[take - 1])) take--;
    memcpy(out + at, wide, take * sizeof *wide);
    out[at + take] = 0;
    return at + take;
}

void coven_alerts_show(int64_t channel, int64_t seq, const uint8_t *title, size_t title_len, const uint8_t *more, size_t more_len, const uint8_t *text, size_t text_len, uint32_t sound) {
    (void)seq;
    if (coven_window() == NULL) return;
    NOTIFYICONDATAW n = icon();
    n.uFlags = NIF_MESSAGE | NIF_ICON | NIF_TIP | NIF_INFO;
    n.uCallbackMessage = WM_COVEN_ALERT;
    n.hIcon = LoadIconW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1));
    if (n.hIcon == NULL) n.hIcon = LoadIconW(NULL, MAKEINTRESOURCEW(32512));
    (void)lstrcpynW(n.szTip, L"Coven", ARRAYSIZE(n.szTip));
    (void)put(n.szInfoTitle, ARRAYSIZE(n.szInfoTitle), 0, title, title_len);
    size_t at = 0;
    if (more_len > 0) {
        at = put(n.szInfo, ARRAYSIZE(n.szInfo), at, more, more_len);
        at = put(n.szInfo, ARRAYSIZE(n.szInfo), at, (const uint8_t *)"\n", 1);
    }
    (void)put(n.szInfo, ARRAYSIZE(n.szInfo), at, text, text_len);
    // Without a text Windows takes the last one away.
    if (n.szInfo[0] == 0) (void)lstrcpynW(n.szInfo, L" ", ARRAYSIZE(n.szInfo));
    n.dwInfoFlags = NIIF_RESPECT_QUIET_TIME | (sound != 0 ? 0 : NIIF_NOSOUND);
    // The icon is lost when Explorer starts again.
    if (!shown || !Shell_NotifyIconW(NIM_MODIFY, &n)) shown = Shell_NotifyIconW(NIM_ADD, &n);
    about = channel;
}

// Plays a file, or without a path Windows' own sound for messages; 0 when it can't. A new one ends the one before.
uint32_t coven_alerts_play(const uint8_t *path, size_t len) {
    wchar_t file[1024], open[1100];
    if (len == 0) return PlaySoundW(L"Notification.IM", NULL, SND_ALIAS | SND_ASYNC) != 0;
    int n = len < 1024 ? MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)path, (int)len, file, 1023) : 0;
    if (n <= 0) return 0;
    file[n] = 0;
    // It goes into a command between quotes, which no file has in its name.
    if (wcschr(file, L'"') != NULL) return 0;
    (void)mciSendStringW(L"close coven", NULL, 0, NULL);
    (void)swprintf(open, ARRAYSIZE(open), L"open \"%ls\" alias coven", file);
    return mciSendStringW(open, NULL, 0, NULL) == 0 && mciSendStringW(L"play coven", NULL, 0, NULL) == 0;
}

void coven_alerts_end(void) {
    NOTIFYICONDATAW n = icon();
    if (shown) (void)Shell_NotifyIconW(NIM_DELETE, &n);
    shown = FALSE;
}

void coven_alerts_drop(int64_t channel) { if (channel == about) coven_alerts_end(); }

void coven_alerts_heard(LPARAM what) {
    if (what != NIN_BALLOONUSERCLICK && what != WM_LBUTTONUP) return;
    clicked = about;
    coven_window_forward();
    coven_alerts_end();
}
