// Has Windows start Coven when its user logs in to the computer.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stddef.h>
#include <stdint.h>

static const wchar_t RUN[] = L"Software\\Microsoft\\Windows\\CurrentVersion\\Run";
// Where Task Manager and Settings note what the user turned on and off there.
static const wchar_t SWITCHES[] = L"Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\StartupApproved\\Run";
static const wchar_t NAME[] = L"Coven";

static BOOL is_off(void) {
    BYTE mark[32] = { 0 };
    DWORD size = sizeof mark;
    return RegGetValueW(HKEY_CURRENT_USER, SWITCHES, NAME, RRF_RT_REG_BINARY, NULL, mark, &size) == ERROR_SUCCESS && (mark[0] & 1) != 0;
}

// Has Windows run `command` at login, or not, and returns whether it will. Another command there is
// another Coven's, and is only replaced, never taken away.
uint32_t coven_at_login(uint32_t wanted, const uint8_t *command, size_t len) {
    wchar_t ours[1024], there[1024];
    if (len == 0 || len >= 1024) return 0;
    int n = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)command, (int)len, ours, 1023);
    if (n <= 0) return 0;
    ours[n] = 0;
    DWORD size = sizeof there;
    BOOL same = RegGetValueW(HKEY_CURRENT_USER, RUN, NAME, RRF_RT_REG_SZ, NULL, there, &size) == ERROR_SUCCESS && lstrcmpiW(there, ours) == 0;
    if (wanted == 0) {
        if (same) (void)RegDeleteKeyValueW(HKEY_CURRENT_USER, RUN, NAME);
        return 0;
    }
    if (!same && RegSetKeyValueW(HKEY_CURRENT_USER, RUN, NAME, REG_SZ, ours, (DWORD)((size_t)(n + 1) * sizeof *ours)) != ERROR_SUCCESS) return 0;
    return is_off() ? 0 : 1;
}
