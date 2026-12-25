// What the UI library doesn't do with the windows: right-clicks, whether it is minimised, light and
// dark, the colour of its title bar, and waking up when the connection has news. Everything here
// runs on the window's thread.
// Microsoft would rather have events than the messages of `WSAAsyncSelect`, but a window waits for messages.
#define _WINSOCK_DEPRECATED_NO_WARNINGS
#include "coven_windows.h"
#include <dwmapi.h>
#include <math.h>

// The app has a main window, number 0, and those that tabs have for themselves.
enum { WINDOWS = 16 };
static HWND windows[WINDOWS];
// The one the app asks about.
static int64_t at = 0;
// They are all of one class.
static WNDPROC theirs = NULL;
static BOOL dark = TRUE;

HWND coven_window(void) { return windows[0]; }

static void learn(void) {
    DWORD light = 1, size = sizeof light;
    (void)RegGetValueW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize", L"AppsUseLightTheme", RRF_RT_REG_DWORD, NULL, &light, &size);
    dark = light == 0;
}

// The UI library drops right-clicks but passes on clicks with the Windows key held, as `mods.ctrl`.
// So it gets each right-click as one of those: the key is down for as long as it looks.
static LRESULT stand_in(HWND w, UINT msg, WPARAM wp, LPARAM lp) {
    BYTE keys[256];
    if (!GetKeyboardState(keys)) return 0;
    BYTE was = keys[VK_LWIN];
    keys[VK_LWIN] |= 0x80;
    (void)SetKeyboardState(keys);
    LRESULT r = CallWindowProcW(theirs, w, msg, wp, lp);
    keys[VK_LWIN] = was;
    (void)SetKeyboardState(keys);
    return r;
}

static LRESULT CALLBACK ours(HWND w, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
        case WM_RBUTTONDOWN: return stand_in(w, WM_LBUTTONDOWN, wp, lp);
        case WM_RBUTTONUP: return stand_in(w, WM_LBUTTONUP, wp, lp);
        // It was only sent to end the wait for the next message.
        case WM_COVEN_NEWS: return 0;
        case WM_COVEN_ALERT: coven_alerts_heard(lp); return 0;
        case WM_SETTINGCHANGE: learn(); break;
        // The installer closes the app this way too. By itself the library would only do so on WM_CLOSE.
        // The others would give their tabs back when they close, and are to be there next time.
        case WM_ENDSESSION: if (wp && w == windows[0]) (void)PostMessageW(w, WM_CLOSE, 0, 0); break;
        case WM_DESTROY: if (w == windows[0]) coven_alerts_end(); break;
        default: break;
    }
    return CallWindowProcW(theirs, w, msg, wp, lp);
}

// Finds a window of the library's that isn't among ours yet.
static BOOL CALLBACK is_new(HWND w, LPARAM found) {
    wchar_t name[32] = L"";
    (void)GetClassNameW(w, name, 32);
    if (wcscmp(name, L"BloodUiWindowClass") != 0) return TRUE;
    for (int i = 0; i < WINDOWS; i++) if (windows[i] == w) return TRUE;
    *(HWND *)found = w;
    return FALSE;
}

void coven_window_at(int64_t n) { at = n >= 0 && n < WINDOWS ? n : 0; }
void coven_window_stop(int64_t n) { if (n >= 0 && n < WINDOWS) windows[n] = NULL; }

// Call as soon as the window is open.
void coven_window_start(int64_t n, uint64_t handle) {
    (void)handle;
    learn();
    coven_window_at(n);
    HWND w = NULL;
    EnumThreadWindows(GetCurrentThreadId(), is_new, (LPARAM)&w);
    windows[at] = w;
    if (w == NULL) return;
    theirs = (WNDPROC)SetWindowLongPtrW(w, GWLP_WNDPROC, (LONG_PTR)ours);
    // The library's window has Windows' own icon. A program that isn't packed has no other.
    HICON icon = LoadIconW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1));
    if (icon != NULL) { (void)SendMessageW(w, WM_SETICON, ICON_BIG, (LPARAM)icon); (void)SendMessageW(w, WM_SETICON, ICON_SMALL, (LPARAM)icon); }
}

// Done by `ours`.
void coven_right_clicks(void) {}

// Whatever arrives on this socket wakes the main window, and so the app. Windows makes it non-blocking.
void coven_desktop_wake_by(int32_t socket) {
    if (windows[0] != NULL) (void)WSAAsyncSelect((SOCKET)socket, windows[0], WM_COVEN_NEWS, FD_READ);
}

// Windows doesn't say whether other windows cover this one.
uint32_t coven_window_visible(void) { return 1; }
uint32_t coven_window_open(void) { return windows[at] == NULL || !IsIconic(windows[at]); }
// Only macOS puts its window buttons away.
uint32_t coven_window_full(void) { return 0; }

// Messages for one window end the wait of any.
int32_t coven_window_fd(void) { return -1; }

static void raise_it(HWND w) {
    if (w == NULL) return;
    if (IsIconic(w)) (void)ShowWindow(w, SW_RESTORE);
    (void)SetForegroundWindow(w);
}

void coven_window_raise(void) { raise_it(windows[at]); }
void coven_window_forward(void) { raise_it(windows[0]); }

// Where the window is: its upper left corner among all screens, in pixels.
uint32_t coven_window_place(int32_t *out, uint64_t len) {
    RECT r;
    if (windows[at] == NULL || len < 2) return 0;
    if (IsIconic(windows[at]) || IsZoomed(windows[at]) || !GetWindowRect(windows[at], &r)) return 2;
    out[0] = r.left;
    out[1] = r.top;
    return 1;
}

// The screens may be others than when the window was there.
uint32_t coven_window_put(int64_t x, int64_t y) {
    RECT r;
    if (windows[at] == NULL || !GetWindowRect(windows[at], &r)) return 0;
    RECT bar = { (LONG)x + 30, (LONG)y + 10, (LONG)x + (r.right - r.left) - 30, (LONG)y + 24 };
    if (MonitorFromRect(&bar, MONITOR_DEFAULTTONULL) == NULL) return 0;
    return SetWindowPos(windows[at], NULL, (int)x, (int)y, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE) != 0;
}

void coven_window_to_pointer(void) {
    POINT p;
    RECT r;
    if (windows[at] == NULL || !GetCursorPos(&p) || !GetWindowRect(windows[at], &r)) return;
    LONG in = (r.right - r.left) / 2 < 120 ? (r.right - r.left) / 2 : 120;
    (void)SetWindowPos(windows[at], NULL, p.x - in, p.y - 14, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE);
}

int64_t coven_window_under(int32_t *out, uint64_t len) {
    POINT p;
    if (len < 2 || !GetCursorPos(&p)) return -1;
    HWND w = GetAncestor(WindowFromPoint(p), GA_ROOT);
    for (int64_t n = 0; w != NULL && n < WINDOWS; n++) {
        RECT r;
        if (windows[n] != w || !GetClientRect(w, &r) || !ScreenToClient(w, &p) || r.right < 1 || r.bottom < 1) continue;
        out[0] = (int32_t)((int64_t)p.x * 10000 / r.right);
        out[1] = (int32_t)((int64_t)p.y * 10000 / r.bottom);
        return n;
    }
    return -1;
}

uint32_t coven_look_dark(void) { return dark ? 1 : 0; }
uint32_t coven_look_solid(void) { return 0; }

static COLORREF code(const float c[3]) {
    BYTE b[3];
    for (int i = 0; i < 3; i++) {
        float x = c[i] <= 0.0031308f ? c[i] * 12.92f : 1.055f * powf(c[i], 1.0f / 2.4f) - 0.055f;
        b[i] = (BYTE)(x <= 0.0f ? 0.0f : x >= 1.0f ? 255.0f : x * 255.0f + 0.5f);
    }
    return RGB(b[0], b[1], b[2]);
}

// Gives the title bar these colours. Windows 10 can't, and has a light or a dark one, which the UI library chooses.
void coven_window_tint(float r, float g, float b, float text_r, float text_g, float text_b) {
    HWND window = windows[at];
    if (window == NULL) return;
    COLORREF bar = code((float[]){ r, g, b }), text = code((float[]){ text_r, text_g, text_b });
    // DWMWA_CAPTION_COLOR and DWMWA_TEXT_COLOR, which older headers don't have.
    (void)DwmSetWindowAttribute(window, 35, &bar, sizeof bar);
    (void)DwmSetWindowAttribute(window, 36, &text, sizeof text);
}
