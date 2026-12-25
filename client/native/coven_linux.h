// Shared by our native files for Linux.
//
// The UI library passes on less than Linux tells it. Its packages are checked against a hash, so we
// don't change it. Instead we have functions of our own by the names of some it calls in other
// libraries, which the linker then takes for them. They are hidden, so those libraries still call
// their own.
#pragma once
#include <dlfcn.h>
#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

// Put before `R our_NAME(...)`, that function stands in for NAME.
#define INSTEAD_OF(name) __asm__(#name) __attribute__((visibility("hidden")))
// Makes `real_NAME`, the one that isn't ours. Needs _GNU_SOURCE.
#define REAL(name) \
    static __typeof__(&name) real_##name = NULL; \
    __attribute__((constructor)) static void find_##name(void) { real_##name = (__typeof__(&name))dlsym(RTLD_NEXT, #name); }

// Writes one of our words in the user's language.
const char *coven_said(const char *english, char out[128]);
// Any thread: ends the window's wait for the next event.
void coven_wake(void);
// The window's thread: brings the window to the front. `token` is what a clicked notification gives
// for that under Wayland, or "".
void coven_window_forward(const char *token);
