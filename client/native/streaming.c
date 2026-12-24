// Whether a program for streaming runs: one of those Chatterino looks for too, by the names of the processes.
#include <stdint.h>
#include <string.h>

#if defined(_WIN32)
#include <windows.h>
#include <tlhelp32.h>

uint32_t coven_programs_streaming(void) {
    static const wchar_t *const names[] = {L"obs.exe", L"obs32.exe", L"obs64.exe", L"PRISMLiveStudio.exe", L"Streamlabs Desktop.exe", L"Streamlabs OBS.exe", L"XSplit.Core.exe", L"TwitchStudio.exe", L"vMix.exe", L"vMix64.exe"};
    HANDLE all = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
    if (all == INVALID_HANDLE_VALUE) return 0;
    PROCESSENTRY32W p;
    memset(&p, 0, sizeof p);
    p.dwSize = sizeof p;
    uint32_t found = 0;
    for (BOOL more = Process32FirstW(all, &p); more && !found; more = Process32NextW(all, &p)) {
        for (size_t i = 0; i < sizeof names / sizeof *names; i++) if (_wcsicmp(p.szExeFile, names[i]) == 0) found = 1;
    }
    CloseHandle(all);
    return found;
}
#else
#include <ctype.h>
#include <stdlib.h>
#include <strings.h>

#if defined(__APPLE__)
#include <libproc.h>
#else
#include <dirent.h>
#include <stdio.h>
#endif

static int streams(const char *name) {
    // Linux cuts a name after 15 characters.
    static const char *const names[] = {"obs", "obs-studio", "Twitch Studio", "Streamlabs Desktop", "streamlabs-desk", "Streamlabs Desk", "Streamlabs OBS", "PRISMLiveStudio", "prism-live-stud"};
    for (size_t i = 0; i < sizeof names / sizeof *names; i++) if (strcasecmp(name, names[i]) == 0) return 1;
    return 0;
}

uint32_t coven_programs_streaming(void) {
    uint32_t found = 0;
#if defined(__APPLE__)
    int room = proc_listallpids(NULL, 0);
    if (room <= 0) return 0;
    // Some may start meanwhile.
    room += 64;
    pid_t *all = calloc((size_t)room, sizeof *all);
    if (all == NULL) return 0;
    int many = proc_listallpids(all, room * (int)sizeof *all);
    for (int i = 0; i < many && !found; i++) {
        char name[2 * MAXCOMLEN + 1] = "";
        if (proc_name(all[i], name, sizeof name) > 0) found = (uint32_t)streams(name);
    }
    free(all);
#else
    DIR *all = opendir("/proc");
    if (all == NULL) return 0;
    for (struct dirent *d = readdir(all); d != NULL && !found; d = readdir(all)) {
        if (!isdigit((unsigned char)d->d_name[0])) continue;
        char path[300], name[32] = "";
        snprintf(path, sizeof path, "/proc/%s/comm", d->d_name);
        FILE *f = fopen(path, "re");
        if (f == NULL) continue;
        if (fgets(name, sizeof name, f) != NULL) { name[strcspn(name, "\n")] = 0; found = (uint32_t)streams(name); }
        fclose(f);
    }
    closedir(all);
#endif
    return found;
}
#endif
