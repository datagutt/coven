// Where Windows has browsers look for programs that extensions may talk to: a key of the user's own for
// each browser, whose value is the path of the file that describes the program.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <stddef.h>
#include <stdint.h>
#include <wchar.h>

static BOOL wide(const uint8_t *text, size_t len, wchar_t *out, int room) {
    if (len == 0 || len >= (size_t)room) return FALSE;
    int n = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)text, (int)len, out, room - 1);
    if (n <= 0) return FALSE;
    out[n] = 0;
    return TRUE;
}

static BOOL key_of(const uint8_t *browser, size_t len, wchar_t *out) {
    wchar_t name[100];
    return wide(browser, len, name, 100) && swprintf(out, 200, L"%ls\\NativeMessagingHosts\\im.coven.browser", name) > 0;
}

uint32_t coven_browser_points(const uint8_t *browser, size_t browser_len, const uint8_t *path, size_t path_len) {
    wchar_t key[200], ours[1024], there[1024];
    DWORD size = sizeof there;
    if (!key_of(browser, browser_len, key) || !wide(path, path_len, ours, 1024)) return 0;
    return RegGetValueW(HKEY_CURRENT_USER, key, NULL, RRF_RT_REG_SZ, NULL, there, &size) == ERROR_SUCCESS && lstrcmpiW(there, ours) == 0;
}

uint32_t coven_browser_point(const uint8_t *browser, size_t browser_len, const uint8_t *path, size_t path_len) {
    wchar_t key[200], ours[1024];
    if (!key_of(browser, browser_len, key)) return 0;
    if (path_len == 0) {
        LSTATUS gone = RegDeleteKeyW(HKEY_CURRENT_USER, key);
        return gone == ERROR_SUCCESS || gone == ERROR_FILE_NOT_FOUND;
    }
    if (!wide(path, path_len, ours, 1024)) return 0;
    return RegSetKeyValueW(HKEY_CURRENT_USER, key, NULL, REG_SZ, ours, (DWORD)((wcslen(ours) + 1) * sizeof *ours)) == ERROR_SUCCESS;
}
