// Opening a page and choosing a file. Everything here runs on the window's thread.
#define COBJMACROS
#include "coven_windows.h"
#include <objbase.h>
#include <shellapi.h>
#include <shobjidl.h>
#include <string.h>
#include <wchar.h>

static char picked[4096];
static int length = 0;

// Opens a page in the browser; 0 when that failed. `may_open` or `may_follow` has passed the address. Windows would
// also run a program by its path, so this makes sure that it is a page.
uint32_t coven_desktop_open(const uint8_t *url, size_t len) {
    wchar_t wide[4096];
    if (len == 0 || len >= 4096) return 0;
    int n = MultiByteToWideChar(CP_UTF8, MB_ERR_INVALID_CHARS, (const char *)url, (int)len, wide, 4095);
    if (n <= 0) return 0;
    wide[n] = 0;
    if (wcslen(wide) != (size_t)n || (_wcsnicmp(wide, L"https://", 8) != 0 && _wcsnicmp(wide, L"http://", 7) != 0)) return 0;
    return (INT_PTR)ShellExecuteW(coven_window(), L"open", wide, NULL, NULL, SW_SHOWNORMAL) > 32;
}

static void take(IFileOpenDialog *d) {
    IShellItem *item = NULL;
    wchar_t *path = NULL;
    if (FAILED(IFileOpenDialog_GetResult(d, &item))) return;
    if (SUCCEEDED(IShellItem_GetDisplayName(item, SIGDN_FILESYSPATH, &path))) {
        int n = WideCharToMultiByte(CP_UTF8, WC_ERR_INVALID_CHARS, path, -1, picked, sizeof picked, NULL, NULL);
        length = n > 0 ? n - 1 : 0;
        CoTaskMemFree(path);
    }
    IShellItem_Release(item);
}

static const wchar_t *said(const char *english, wchar_t out[128]) {
    char is[128];
    if (MultiByteToWideChar(CP_UTF8, 0, coven_said(english, is), -1, out, 128) == 0) out[0] = 0;
    return out;
}

// Returns once the user has chosen, or closed the dialog.
void coven_file_pick(uint32_t what) {
    wchar_t sounds[128], does[128];
    const COMDLG_FILTERSPEC kinds[] = { { L"JavaScript", L"*.js" }, { L"JSON", L"*.json" }, { said("Sounds", sounds), L"*.wav;*.mp3;*.wma;*.m4a;*.flac" } };
    HRESULT ready = CoInitializeEx(NULL, COINIT_APARTMENTTHREADED | COINIT_DISABLE_OLE1DDE);
    IFileOpenDialog *d = NULL;
    if (SUCCEEDED(CoCreateInstance(&CLSID_FileOpenDialog, NULL, CLSCTX_INPROC_SERVER, &IID_IFileOpenDialog, (void **)&d))) {
        FILEOPENDIALOGOPTIONS how = 0;
        (void)IFileOpenDialog_GetOptions(d, &how);
        (void)IFileOpenDialog_SetOptions(d, how | FOS_FORCEFILESYSTEM | FOS_NOCHANGEDIR | FOS_FILEMUSTEXIST);
        (void)IFileOpenDialog_SetFileTypes(d, 1, &kinds[what < 3 ? what : 0]);
        (void)IFileOpenDialog_SetOkButtonLabel(d, said(what == 0 ? "Add" : "Choose", does));
        if (SUCCEEDED(IFileOpenDialog_Show(d, coven_window()))) take(d);
        IFileOpenDialog_Release(d);
    }
    if (SUCCEEDED(ready)) CoUninitialize();
}

uint64_t coven_file_picked(uint8_t *out, size_t cap) {
    size_t n = (size_t)length <= cap ? (size_t)length : 0;
    if (n > 0) memcpy(out, picked, n);
    length = 0;
    return n;
}
