// Stand-ins for what the files for macOS do, for Linux and Windows: no notifications, no translation,
// and a window that always counts as seen.
#include <stddef.h>
#include <stdint.h>

void coven_alerts_start(void) {}
uint32_t coven_alerts_state(void) { return 0; }
void coven_alerts_show(int64_t channel, int64_t seq, const uint8_t *title, size_t title_len, const uint8_t *more, size_t more_len, const uint8_t *text, size_t text_len, uint32_t sound) {
    (void)channel; (void)seq; (void)title; (void)title_len; (void)more; (void)more_len; (void)text; (void)text_len; (void)sound;
}
void coven_alerts_drop(int64_t channel) { (void)channel; }
int64_t coven_alerts_clicked(void) { return 0; }

void coven_right_clicks(void) {}

void coven_spell_ask(int64_t id, const uint8_t *text, size_t len) { (void)id; (void)text; (void)len; }
uint64_t coven_spell_answer(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }

void coven_translate_start(void) {}
uint64_t coven_translate_languages(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }
void coven_translate_ask(int64_t id, const uint8_t *clue, size_t clue_len, const uint8_t *text, size_t text_len, const uint8_t *to, size_t to_len, uint32_t asked) {
    (void)id; (void)clue; (void)clue_len; (void)text; (void)text_len; (void)to; (void)to_len; (void)asked;
}
uint64_t coven_translate_answer(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }
void coven_translate_settings(void) {}

void coven_window_start(void) {}
uint32_t coven_window_visible(void) { return 1; }
uint32_t coven_window_open(void) { return 1; }
uint32_t coven_window_full(void) { return 0; }

uint32_t coven_look_dark(void) { return 1; }
uint32_t coven_look_solid(void) { return 0; }
uint64_t coven_look_fonts(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }
