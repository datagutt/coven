// Stand-ins for translation and spelling, which only macOS has.
#include <stddef.h>
#include <stdint.h>

void coven_spell_ask(int64_t id, const uint8_t *text, size_t len) { (void)id; (void)text; (void)len; }
uint64_t coven_spell_answer(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }

void coven_translate_start(void) {}
uint64_t coven_translate_languages(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }
void coven_translate_ask(int64_t id, const uint8_t *clue, size_t clue_len, const uint8_t *text, size_t text_len, const uint8_t *to, size_t to_len, uint32_t asked) {
    (void)id; (void)clue; (void)clue_len; (void)text; (void)text_len; (void)to; (void)to_len; (void)asked;
}
uint64_t coven_translate_answer(uint8_t *out, size_t cap) { (void)out; (void)cap; return 0; }
void coven_translate_settings(void) {}
