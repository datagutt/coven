// The installed fonts, and emoji as pictures: the UI library draws letters in one colour only.
#define _GNU_SOURCE
#include "coven_linux.h"
#include <fontconfig/fontconfig.h>
#include <ft2build.h>
#include FT_FREETYPE_H
#include <hb-ft.h>
#include <pthread.h>
#include <stdlib.h>
#include <string.h>

static int by_name(const void *a, const void *b) { return FcStrCmpIgnoreCase(*(FcChar8 *const *)a, *(FcChar8 *const *)b); }

uint64_t coven_look_fonts(uint8_t *out, size_t cap) {
    size_t used = 0;
    FcPattern *any = FcPatternCreate();
    FcObjectSet *what = FcObjectSetBuild(FC_FAMILY, (char *)NULL);
    // What can't be drawn in other sizes or in one colour is no use for text.
    if (any != NULL) { FcPatternAddBool(any, FC_SCALABLE, FcTrue); FcPatternAddBool(any, FC_COLOR, FcFalse); }
    FcFontSet *all = any != NULL && what != NULL ? FcFontList(NULL, any, what) : NULL;
    FcChar8 **names = all != NULL ? calloc((size_t)all->nfont + 1, sizeof *names) : NULL;
    size_t n = 0;
    for (int i = 0; names != NULL && i < all->nfont; i++) {
        FcChar8 *name = NULL;
        if (FcPatternGetString(all->fonts[i], FC_FAMILY, 0, &name) == FcResultMatch && name[0] != '.') names[n++] = name;
    }
    if (n > 1) qsort(names, n, sizeof *names, by_name);
    for (size_t i = 0; i < n; i++) {
        if (i > 0 && by_name(&names[i], &names[i - 1]) == 0) continue;
        size_t len = strlen((const char *)names[i]);
        if (used + len + 1 > cap) break;
        memcpy(out + used, names[i], len);
        out[used + len] = '\n';
        used += len + 1;
    }
    free(names);
    if (all != NULL) FcFontSetDestroy(all);
    if (what != NULL) FcObjectSetDestroy(what);
    if (any != NULL) FcPatternDestroy(any);
    return used;
}

// ---- Emoji

// letters_linux.c has its own of these for the window's thread. Emoji are drawn on others.
REAL(FT_Load_Glyph)
REAL(hb_shape)

static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
static FT_Face face = NULL;
static hb_font_t *shaper = NULL;

// The font with coloured emoji, in its largest size.
static void open_emoji(void) {
    static bool tried = false;
    static FT_Library lib = NULL;
    if (tried) return;
    tried = true;
    FcPattern *want = FcPatternCreate();
    if (want == NULL || FT_Init_FreeType(&lib) != 0) return;
    FcPatternAddString(want, FC_FAMILY, (const FcChar8 *)"emoji");
    FcPatternAddBool(want, FC_COLOR, FcTrue);
    FcConfigSubstitute(NULL, want, FcMatchPattern);
    FcDefaultSubstitute(want);
    FcResult r = FcResultNoMatch;
    FcPattern *got = FcFontMatch(NULL, want, &r);
    FcChar8 *file = NULL;
    int index = 0;
    if (got != NULL && FcPatternGetString(got, FC_FILE, 0, &file) == FcResultMatch) {
        (void)FcPatternGetInteger(got, FC_INDEX, 0, &index);
        if (FT_New_Face(lib, (const char *)file, index, &face) != 0) face = NULL;
    }
    // Only fonts made of pictures. FreeType can't draw those made of coloured shapes by itself.
    if (face != NULL && face->num_fixed_sizes > 0 && FT_HAS_COLOR(face)) {
        int best = 0;
        for (int i = 1; i < face->num_fixed_sizes; i++) if (face->available_sizes[i].y_ppem > face->available_sizes[best].y_ppem) best = i;
        if (FT_Select_Size(face, best) == 0) shaper = hb_ft_font_create_referenced(face);
    }
    if (got != NULL) FcPatternDestroy(got);
    FcPatternDestroy(want);
}

// Shrinks `b` into the middle of `side` by `side` points of colour with an alpha of their own.
static void shrink(const FT_Bitmap *b, uint8_t *out, unsigned side) {
    unsigned most = b->width > b->rows ? b->width : b->rows;
    unsigned left = (most - b->width) / 2, top = (most - b->rows) / 2;
    for (unsigned y = 0; y < side; y++) for (unsigned x = 0; x < side; x++) {
        unsigned x0 = x * most / side, x1 = (x + 1) * most / side, y0 = y * most / side, y1 = (y + 1) * most / side;
        unsigned sum[4] = { 0 }, n = 0;
        if (x1 == x0) x1++;
        if (y1 == y0) y1++;
        for (unsigned i = y0; i < y1; i++) for (unsigned j = x0; j < x1; j++, n++) {
            if (i < top || j < left || i - top >= b->rows || j - left >= b->width) continue;
            const uint8_t *p = b->buffer + (ptrdiff_t)(i - top) * b->pitch + (j - left) * 4;
            for (int c = 0; c < 4; c++) sum[c] += p[c];
        }
        // FreeType's are blue, green, red and alpha, with the alpha multiplied in.
        uint8_t *q = out + (y * side + x) * 4;
        for (int c = 0; c < 3; c++) q[c] = sum[3] == 0 ? 0 : (uint8_t)(sum[2 - c] * 255 / sum[3]);
        q[3] = (uint8_t)(sum[3] / n);
    }
}

// Draws the emoji `text` as `side` by `side` points; 0 when there is no picture of it. Any thread.
uint32_t coven_look_emoji(const uint8_t *text, size_t len, uint32_t side, uint8_t *out, size_t cap) {
    if (side == 0 || side > 256 || cap < (size_t)side * side * 4 || len > 256) return 0;
    uint32_t done = 0;
    pthread_mutex_lock(&lock);
    open_emoji();
    hb_buffer_t *b = shaper != NULL ? hb_buffer_create() : NULL;
    if (b != NULL) {
        hb_buffer_add_utf8(b, (const char *)text, (int)len, 0, (int)len);
        hb_buffer_guess_segment_properties(b);
        real_hb_shape(shaper, b, NULL, 0);
        unsigned n = 0;
        const hb_glyph_info_t *all = hb_buffer_get_glyph_infos(b, &n);
        const FT_Bitmap *drawn = &face->glyph->bitmap;
        if (n > 0 && all[0].codepoint != 0 && real_FT_Load_Glyph(face, all[0].codepoint, FT_LOAD_COLOR) == 0
            && drawn->pixel_mode == FT_PIXEL_MODE_BGRA && drawn->buffer != NULL && drawn->pitch > 0 && drawn->width > 0 && drawn->rows > 0) {
            shrink(drawn, out, side);
            done = 1;
        }
        hb_buffer_destroy(b);
    }
    pthread_mutex_unlock(&lock);
    return done;
}
