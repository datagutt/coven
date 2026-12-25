// Stand-ins for translation and spelling, which only macOS has.
#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#ifdef _WIN32
#include <windows.h>
#endif

void coven_spell_ask(int64_t id, const uint8_t *text, size_t len) { (void)id; (void)text; (void)len; }
uint64_t coven_spell_answer(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }

void coven_translate_start(void) {}
uint32_t coven_translate_able(void) { return 0; }

// The language of the user's computer, such as "nb-NO" or "nb_NO.UTF-8", or nothing: that of its own
// words, or the one its dates and numbers are written in. Only Windows tells these apart here.
static uint64_t language(uint8_t *out, size_t cap, int words) {
    char name[64] = "";
#ifdef _WIN32
    wchar_t wide[LOCALE_NAME_MAX_LENGTH];
    int got = words ? LCIDToLocaleName(MAKELCID(GetUserDefaultUILanguage(), SORT_DEFAULT), wide, LOCALE_NAME_MAX_LENGTH, 0)
                    : GetUserDefaultLocaleName(wide, LOCALE_NAME_MAX_LENGTH);
    if (got == 0) return 0;
    if (WideCharToMultiByte(CP_UTF8, 0, wide, -1, name, sizeof name, NULL, NULL) == 0) return 0;
#else
    (void)words;
    const char *from[] = {"LC_ALL", "LC_MESSAGES", "LANG"};
    for (size_t i = 0; i < 3 && name[0] == 0; i++) {
        const char *set = getenv(from[i]);
        if (set != NULL && strlen(set) < sizeof name) strcpy(name, set);
    }
#endif
    size_t n = strlen(name);
    if (n > cap) return 0;
    memcpy(out, name, n);
    return n;
}

uint64_t coven_translate_own(uint8_t *out, size_t cap) { return language(out, cap, 0); }
uint64_t coven_translate_speaks(uint8_t *out, size_t cap) { return language(out, cap, 1); }
uint64_t coven_translate_languages(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }
void coven_translate_ask(int64_t id, const uint8_t *clue, size_t clue_len, const uint8_t *text, size_t text_len, const uint8_t *to, size_t to_len, uint32_t asked) {
    (void)id; (void)clue; (void)clue_len; (void)text; (void)text_len; (void)to; (void)to_len; (void)asked;
}
uint64_t coven_translate_answer(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }
void coven_translate_settings(void) {}
