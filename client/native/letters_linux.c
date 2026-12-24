// Letters that the chosen font lacks, such as Japanese or Arabic ones. The UI library looks in one
// more font only, DejaVu Sans, one letter at a time, and shows boxes for the rest. Here such letters
// are shaped with any installed font that has them, before the library sees that they were missing.
//
// The library knows a shape by a number below 2^24, and a font has at most 2^16. So a shape from
// another font gets the number ELSEWHERE + font * 2^16 + its own, which the library hands back when
// it wants it drawn. Only the window's thread does all this.
#define _GNU_SOURCE
#include "coven_linux.h"
#include <fontconfig/fontconfig.h>
#include <ft2build.h>
#include FT_FREETYPE_H
#include <hb-ft.h>
#include <stdlib.h>
#include <string.h>

enum { ELSEWHERE = 0x800000, MOST = 100, NONE = -1 };

static struct { FT_Face face; hb_font_t *shaper; } others[MOST];
static int known = 0;
// Letters no font has, one bit each, so that fontconfig is asked once.
static uint8_t nowhere[0x110000 / 8];
// A font lent its shape to `borrower`, whose own is `own`.
static FT_Face borrower = NULL;
static FT_GlyphSlot own = NULL;

REAL(FT_Load_Glyph)
REAL(FT_Done_Face)
REAL(hb_shape)
FT_Error our_FT_Load_Glyph(FT_Face f, FT_UInt g, FT_Int32 flags) INSTEAD_OF(FT_Load_Glyph);
FT_Error our_FT_Done_Face(FT_Face f) INSTEAD_OF(FT_Done_Face);
void our_hb_shape(hb_font_t *font, hb_buffer_t *b, const hb_feature_t *all, unsigned n) INSTEAD_OF(hb_shape);

static bool open_font_with(FT_Library lib, FT_ULong c) {
    FcPattern *want = FcPatternCreate();
    FcCharSet *set = FcCharSetCreate();
    bool ok = false;
    if (want != NULL && set != NULL && FcCharSetAddChar(set, (FcChar32)c)) {
        FcPatternAddString(want, FC_FAMILY, (const FcChar8 *)"sans-serif");
        FcPatternAddCharSet(want, FC_CHARSET, set);
        // The library draws in one colour.
        FcPatternAddBool(want, FC_COLOR, FcFalse);
        FcConfigSubstitute(NULL, want, FcMatchPattern);
        FcDefaultSubstitute(want);
        FcResult r = FcResultNoMatch;
        FcPattern *got = FcFontMatch(NULL, want, &r);
        FcChar8 *file = NULL;
        int index = 0;
        FcCharSet *has = NULL;
        if (got != NULL && FcPatternGetCharSet(got, FC_CHARSET, 0, &has) == FcResultMatch && FcCharSetHasChar(has, (FcChar32)c)
            && FcPatternGetString(got, FC_FILE, 0, &file) == FcResultMatch) {
            (void)FcPatternGetInteger(got, FC_INDEX, 0, &index);
            FT_Face f = NULL;
            if (FT_New_Face(lib, (const char *)file, index, &f) == 0) {
                hb_font_t *s = NULL;
                if (FT_IS_SCALABLE(f) && !FT_HAS_COLOR(f) && f->num_glyphs <= 0x10000 && FT_Get_Char_Index(f, c) != 0) s = hb_ft_font_create_referenced(f);
                if (s != NULL) {
                    hb_ft_font_set_load_flags(s, FT_LOAD_DEFAULT | FT_LOAD_TARGET_LIGHT);
                    others[known].face = f;
                    others[known++].shaper = s;
                    ok = true;
                } else (void)real_FT_Done_Face(f);
            }
        }
        if (got != NULL) FcPatternDestroy(got);
    }
    if (set != NULL) FcCharSetDestroy(set);
    if (want != NULL) FcPatternDestroy(want);
    return ok;
}

// The font to show `c` with, which is `last` when that will do: letters of a word belong together,
// and so do signs that only change the one before.
static int font_for(FT_Library lib, FT_ULong c, int last) {
    if (last != NONE && (c == ' ' || FT_Get_Char_Index(others[last].face, c) != 0)) return last;
    if (c < 0xa0 || c >= 0x110000 || (c >= 0x200b && c <= 0x200f) || (c >= 0xfe00 && c <= 0xfe0f)) return last;
    if (nowhere[c / 8] >> (c % 8) & 1) return NONE;
    for (int n = 0; n < known; n++) if (FT_Get_Char_Index(others[n].face, c) != 0) return n;
    if (known < MOST && open_font_with(lib, c)) return known - 1;
    nowhere[c / 8] |= (uint8_t)(1u << (c % 8));
    return NONE;
}

struct shape { hb_codepoint_t id; uint32_t cluster; hb_glyph_position_t at; };
struct shapes { struct shape *all; size_t n, room; };

static bool add_shapes(struct shapes *s, hb_buffer_t *b, hb_codepoint_t mark) {
    unsigned n = 0;
    const hb_glyph_info_t *info = hb_buffer_get_glyph_infos(b, &n);
    const hb_glyph_position_t *at = hb_buffer_get_glyph_positions(b, &n);
    if (s->n + n > s->room) {
        size_t room = (s->n + n) * 2;
        struct shape *more = realloc(s->all, room * sizeof *more);
        if (more == NULL) return false;
        s->all = more;
        s->room = room;
    }
    for (unsigned i = 0; i < n; i++) s->all[s->n++] = (struct shape){ info[i].codepoint == 0 ? 0 : info[i].codepoint | mark, info[i].cluster, at[i] };
    return true;
}

// Shapes `n` letters that font `f` lacks, font by font. The first letters come last when `back`.
static bool shape_elsewhere(FT_Library lib, hb_font_t *like, const hb_glyph_info_t *letters, unsigned n, bool back, struct shapes *s) {
    int fonts[256];
    if (n > 256) return false;
    for (unsigned i = 0; i < n; i++) fonts[i] = font_for(lib, letters[i].codepoint, i > 0 ? fonts[i - 1] : NONE);
    int size = 0, wide = 0;
    hb_font_get_scale(like, &wide, &size);
    hb_buffer_t *b = hb_buffer_create();
    bool ok = hb_buffer_allocation_successful(b);
    for (unsigned done = 0; ok && done < n;) {
        unsigned from = back ? n - done - 1 : done, to = from + 1;
        if (back) while (from > 0 && fonts[from - 1] == fonts[from]) from--; else while (to < n && fonts[to] == fonts[from]) to++;
        done += to - from;
        int font = fonts[from];
        hb_buffer_clear_contents(b);
        for (unsigned i = from; i < to; i++) hb_buffer_add(b, letters[i].codepoint, letters[i].cluster);
        hb_buffer_set_content_type(b, HB_BUFFER_CONTENT_TYPE_UNICODE);
        hb_buffer_guess_segment_properties(b);
        if (font != NONE) {
            (void)FT_Set_Char_Size(others[font].face, 0, size, 72, 72);
            hb_ft_font_changed(others[font].shaper);
        }
        // What no font has stays missing.
        real_hb_shape(font == NONE ? like : others[font].shaper, b, NULL, 0);
        ok = add_shapes(s, b, font == NONE ? 0 : ELSEWHERE | (hb_codepoint_t)font << 16);
    }
    hb_buffer_destroy(b);
    return ok;
}

static void give_back(void) {
    if (borrower != NULL) borrower->glyph = own;
    borrower = NULL;
}

// Where the shapes end that belong to the same letters as number `i`, and whether one is missing.
static unsigned together(const hb_glyph_info_t *info, unsigned n, unsigned i, bool *gone) {
    uint32_t cluster = info[i].cluster;
    for (*gone = false; i < n && info[i].cluster == cluster; i++) if (info[i].codepoint == 0) *gone = true;
    return i;
}

void our_hb_shape(hb_font_t *font, hb_buffer_t *b, const hb_feature_t *all, unsigned features) {
    // HarfBuzz loads shapes by itself, into what is there.
    give_back();
    FT_Face f = hb_ft_font_get_face(font);
    unsigned len = 0, n = 0;
    const hb_glyph_info_t *info = hb_buffer_get_glyph_infos(b, &len);
    hb_glyph_info_t *letters = f != NULL && len > 0 ? malloc(len * sizeof *letters) : NULL;
    if (letters != NULL) memcpy(letters, info, len * sizeof *letters);
    real_hb_shape(font, b, all, features);
    info = hb_buffer_get_glyph_infos(b, &n);
    unsigned missing = 0;
    while (missing < n && info[missing].codepoint != 0) missing++;
    struct shapes s = { 0 };
    bool back = HB_DIRECTION_IS_BACKWARD(hb_buffer_get_direction(b)), ok = letters != NULL && missing < n;
    for (unsigned i = 0; ok && i < n;) {
        bool gone = false, next = false;
        unsigned end = together(info, n, i, &gone);
        for (unsigned e; end < n && (e = together(info, n, end, &next), next == gone);) end = e;
        if (!gone) {
            hb_buffer_t *part = hb_buffer_create();
            ok = hb_buffer_allocation_successful(part);
            hb_buffer_append(part, b, i, end);
            ok = ok && add_shapes(&s, part, 0);
            hb_buffer_destroy(part);
        } else {
            // A cluster is where in the text a letter starts, and goes down from left to right when `back`.
            uint32_t low = info[back ? end - 1 : i].cluster, high = back ? (i > 0 ? info[i - 1].cluster : UINT32_MAX) : (end < n ? info[end].cluster : UINT32_MAX);
            unsigned first = 0, last = 0;
            while (first < len && letters[first].cluster < low) first++;
            for (last = first; last < len && letters[last].cluster < high;) last++;
            ok = shape_elsewhere(f->glyph->library, font, letters + first, last - first, back, &s);
        }
        i = end;
    }
    if (ok) {
        hb_buffer_clear_contents(b);
        for (size_t i = 0; i < s.n; i++) hb_buffer_add(b, s.all[i].id, s.all[i].cluster);
        hb_buffer_set_content_type(b, HB_BUFFER_CONTENT_TYPE_GLYPHS);
        hb_glyph_position_t *put = hb_buffer_get_glyph_positions(b, &n);
        for (unsigned i = 0; put != NULL && i < n; i++) put[i] = s.all[i].at;
    }
    free(s.all);
    free(letters);
}

// The library reads a shape from `f->glyph`, so that points to the other font's until the next one.
FT_Error our_FT_Load_Glyph(FT_Face f, FT_UInt g, FT_Int32 flags) {
    give_back();
    int n = (int)((g & ~(FT_UInt)ELSEWHERE) >> 16);
    if ((g & ELSEWHERE) == 0 || n >= known) return real_FT_Load_Glyph(f, g, flags);
    FT_Face o = others[n].face;
    FT_F26Dot6 size = FT_MulFix(f->units_per_EM, f->size->metrics.y_scale);
    FT_Matrix turn;
    FT_Vector shift;
    FT_Get_Transform(f, &turn, &shift);
    FT_Set_Transform(o, &turn, &shift);
    FT_Error e = FT_Set_Char_Size(o, 0, size, 72, 72);
    if (e == 0) e = real_FT_Load_Glyph(o, g & 0xffff, flags);
    FT_Set_Transform(o, NULL, NULL);
    if (e == 0) { borrower = f; own = f->glyph; f->glyph = o->glyph; }
    return e;
}

FT_Error our_FT_Done_Face(FT_Face f) {
    if (f == borrower) give_back();
    return real_FT_Done_Face(f);
}
