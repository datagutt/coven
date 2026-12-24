// stamp EXE RES [window]: puts the icon and the names from a .res file into a finished program. With
// `window` it also marks it as one that has windows, so that Windows opens no console for it.
//
// Blood can link a .res by itself, but then leaves out its own, which has Windows use UTF-8, long
// paths and sharp text for the program.
#include <windows.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static int stop(const char *what) {
    fprintf(stderr, "stamp: %s (%lu)\n", what, GetLastError());
    return 1;
}

static BYTE *load(const wchar_t *path, DWORD *size) {
    HANDLE f = CreateFileW(path, GENERIC_READ, FILE_SHARE_READ, NULL, OPEN_EXISTING, 0, NULL);
    if (f == INVALID_HANDLE_VALUE) return NULL;
    *size = GetFileSize(f, NULL);
    BYTE *all = malloc(*size);
    if (all != NULL && !ReadFile(f, all, *size, size, NULL)) { free(all); all = NULL; }
    CloseHandle(f);
    return all;
}

// A type or a name: 0xFFFF and a number, or letters up to a zero.
static LPCWSTR name(const BYTE **p) {
    const WCHAR *w = (const WCHAR *)*p;
    if (w[0] == 0xFFFF) { *p += 4; return MAKEINTRESOURCEW(w[1]); }
    *p += (wcslen(w) + 1) * sizeof *w;
    return w;
}

// Sets the subsystem in the header, which is 3 for programs with a console and 2 for the others.
static BOOL without_console(const wchar_t *path) {
    HANDLE f = CreateFileW(path, GENERIC_READ | GENERIC_WRITE, 0, NULL, OPEN_EXISTING, 0, NULL);
    if (f == INVALID_HANDLE_VALUE) return FALSE;
    IMAGE_DOS_HEADER dos;
    WORD two = IMAGE_SUBSYSTEM_WINDOWS_GUI;
    DWORD n = 0;
    BOOL done = ReadFile(f, &dos, sizeof dos, &n, NULL) && n == sizeof dos && dos.e_magic == IMAGE_DOS_SIGNATURE
        && SetFilePointer(f, dos.e_lfanew + (LONG)offsetof(IMAGE_NT_HEADERS64, OptionalHeader.Subsystem), NULL, FILE_BEGIN) != INVALID_SET_FILE_POINTER
        && WriteFile(f, &two, sizeof two, &n, NULL);
    CloseHandle(f);
    return done;
}

int wmain(int argc, wchar_t **argv) {
    if (argc < 3) { fprintf(stderr, "usage: stamp EXE RES [window]\n"); return 2; }
    DWORD size = 0;
    BYTE *all = load(argv[2], &size);
    if (all == NULL) return stop("can't read the .res file");
    HANDLE into = BeginUpdateResourceW(argv[1], FALSE);
    if (into == NULL) return stop("can't change the program");
    int added = 0;
    // Each starts at a multiple of four: how long its data and its header are, then the header.
    for (DWORD at = 0; at + 32 <= size;) {
        DWORD data = *(DWORD *)(all + at), head = *(DWORD *)(all + at + 4);
        if (head < 32 || head > size - at || data > size - at - head) return stop("the .res file is broken");
        const BYTE *p = all + at + 8;
        LPCWSTR type = name(&p), id = name(&p);
        // The first one is empty and only says what kind of file this is.
        if (data > 0) {
            p = all + at + (((DWORD)(p - (all + at)) + 3) & ~3u);
            WORD language = *(const WORD *)(p + 6);
            if (!UpdateResourceW(into, type, id, language, all + at + head, data)) return stop("can't add a part");
            added++;
        }
        at += (head + data + 3) & ~3u;
    }
    if (!EndUpdateResourceW(into, FALSE)) return stop("can't write the program");
    if (argc > 3 && !without_console(argv[1])) return stop("can't mark the program");
    printf("%d parts\n", added);
    return 0;
}
