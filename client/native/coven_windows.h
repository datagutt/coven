// Shared by our native files for Windows.
#pragma once
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <winsock2.h>
#include <windows.h>
#include <stddef.h>
#include <stdint.h>

// What our window is sent besides Windows' own messages. The UI library uses WM_APP + 1.
enum { WM_COVEN_NEWS = WM_APP + 71, WM_COVEN_ALERT };

// The app's main window, or NULL before `coven_window_start`.
HWND coven_window(void);
void coven_window_forward(void);
// The window's thread: what Windows says about our notification.
void coven_alerts_heard(LPARAM what);
// Writes one of our words in the user's language, as UTF-8.
const char *coven_said(const char *english, char out[128]);
// Takes our notification and its icon away.
void coven_alerts_end(void);
