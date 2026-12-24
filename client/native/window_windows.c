// What the UI library doesn't do with the window: right-clicks, whether it is minimised, light and
// dark, the colour of its title bar, and waking up when the connection has news. Everything here
// runs on the window's thread.
// Microsoft would rather have events than the messages of `WSAAsyncSelect`, but a window waits for messages.
#define _WINSOCK_DEPRECATED_NO_WARNINGS
#include "coven_windows.h"
#include <dwmapi.h>
#include <math.h>

static HWND window = NULL;
static WNDPROC theirs = NULL;
static BOOL dark = TRUE;

HWND coven_window(void) { return window; }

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
        case WM_ENDSESSION: if (wp) (void)PostMessageW(w, WM_CLOSE, 0, 0); break;
        case WM_DESTROY: coven_alerts_end(); break;
        default: break;
    }
    return CallWindowProcW(theirs, w, msg, wp, lp);
}

static BOOL CALLBACK is_it(HWND w, LPARAM found) {
    wchar_t name[32] = L"";
    (void)GetClassNameW(w, name, 32);
    if (wcscmp(name, L"BloodUiWindowClass") != 0) return TRUE;
    *(HWND *)found = w;
    return FALSE;
}

// Call once the app has its window.
void coven_window_start(void) {
    learn();
    if (window != NULL) return;
    EnumThreadWindows(GetCurrentThreadId(), is_it, (LPARAM)&window);
    if (window == NULL) return;
    theirs = (WNDPROC)SetWindowLongPtrW(window, GWLP_WNDPROC, (LONG_PTR)ours);
    // The library's window has Windows' own icon. A program that isn't packed has no other.
    HICON icon = LoadIconW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1));
    if (icon != NULL) { (void)SendMessageW(window, WM_SETICON, ICON_BIG, (LPARAM)icon); (void)SendMessageW(window, WM_SETICON, ICON_SMALL, (LPARAM)icon); }
}

// Done by `ours`.
void coven_right_clicks(void) {}

// Whatever arrives on this socket wakes the window. Windows makes it non-blocking.
void coven_desktop_wake_by(int32_t socket) {
    if (window != NULL) (void)WSAAsyncSelect((SOCKET)socket, window, WM_COVEN_NEWS, FD_READ);
}

// Windows doesn't say whether other windows cover this one.
uint32_t coven_window_visible(void) { return 1; }
uint32_t coven_window_open(void) { return window == NULL || !IsIconic(window); }
// Only macOS puts its window buttons away.
uint32_t coven_window_full(void) { return 0; }

void coven_window_forward(void) {
    if (window == NULL) return;
    if (IsIconic(window)) (void)ShowWindow(window, SW_RESTORE);
    (void)SetForegroundWindow(window);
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
    if (window == NULL) return;
    COLORREF bar = code((float[]){ r, g, b }), text = code((float[]){ text_r, text_g, text_b });
    // DWMWA_CAPTION_COLOR and DWMWA_TEXT_COLOR, which older headers don't have.
    (void)DwmSetWindowAttribute(window, 35, &bar, sizeof bar);
    (void)DwmSetWindowAttribute(window, 36, &text, sizeof text);
}
