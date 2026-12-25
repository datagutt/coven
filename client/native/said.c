// Coven's own words in the user's language, for what Linux and Windows show from C.
#include <stddef.h>
#include <stdint.h>
#include <string.h>

enum { WORDS = 16, LONGEST = 128 };
static struct { char english[LONGEST], said[LONGEST]; } words[WORDS];
// On Linux another thread asks.
static char busy;

static void hold(void) { while (__atomic_test_and_set(&busy, __ATOMIC_ACQUIRE)) {} }
static void let(void) { __atomic_clear(&busy, __ATOMIC_RELEASE); }

// Says how a word in our C is said from now on.
void coven_desktop_word(const uint8_t *english, size_t n, const uint8_t *said, size_t m) {
    if (n == 0 || n >= LONGEST || m >= LONGEST) return;
    hold();
    for (int i = 0; i < WORDS; i++) {
        if (words[i].english[0] != 0 && (strlen(words[i].english) != n || memcmp(words[i].english, english, n) != 0)) continue;
        memcpy(words[i].english, english, n);
        words[i].english[n] = 0;
        memcpy(words[i].said, said, m);
        words[i].said[m] = 0;
        break;
    }
    let();
}

// Writes a word as it is said, which takes up to 128 bytes. One that nobody translated stays English.
const char *coven_said(const char *english, char out[128]) {
    const char *is = english;
    hold();
    for (int i = 0; i < WORDS; i++) if (strcmp(words[i].english, english) == 0) is = words[i].said;
    // Windows' headers call `strncpy` outdated, which stops the build.
    size_t n = strlen(is);
    if (n >= LONGEST) n = LONGEST - 1;
    memcpy(out, is, n);
    out[n] = 0;
    let();
    return out;
}
