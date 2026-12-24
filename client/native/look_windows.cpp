// The installed fonts, and emoji as pictures: the UI library draws letters in one colour only.
// In C++ because Microsoft's headers for this have nothing for C.
#include "coven_windows.h"
#include <d2d1.h>
#include <dwrite.h>
#include <string.h>

// ---- Fonts

static IDWriteFactory *writer(void) {
    IDWriteFactory *f = NULL;
    return SUCCEEDED(DWriteCreateFactory(DWRITE_FACTORY_TYPE_SHARED, __uuidof(IDWriteFactory), reinterpret_cast<IUnknown **>(&f))) ? f : NULL;
}

static bool for_symbols(IDWriteFontFamily *family) {
    IDWriteFont *font = NULL;
    if (FAILED(family->GetFont(0, &font))) return true;
    bool yes = font->IsSymbolFont();
    font->Release();
    return yes;
}

// The name in English, which every family has, or its first one.
static bool name_of(IDWriteFontFamily *family, wchar_t *out, UINT32 cap) {
    IDWriteLocalizedStrings *names = NULL;
    if (FAILED(family->GetFamilyNames(&names))) return false;
    UINT32 at = 0;
    BOOL there = FALSE;
    if (FAILED(names->FindLocaleName(L"en-us", &at, &there)) || !there) at = 0;
    bool fine = SUCCEEDED(names->GetString(at, out, cap)) && out[0] != 0;
    names->Release();
    return fine;
}

static int by_name(const void *a, const void *b) { return lstrcmpiW(*static_cast<wchar_t *const *>(a), *static_cast<wchar_t *const *>(b)); }

extern "C" uint64_t coven_look_fonts(uint8_t *out, size_t cap) {
    enum { LONGEST = 128 };
    IDWriteFactory *f = writer();
    IDWriteFontCollection *all = NULL;
    if (f != NULL) (void)f->GetSystemFontCollection(&all, FALSE);
    UINT32 count = all != NULL ? all->GetFontFamilyCount() : 0, n = 0;
    wchar_t *room = static_cast<wchar_t *>(calloc(count + 1, LONGEST * sizeof(wchar_t)));
    wchar_t **names = static_cast<wchar_t **>(calloc(count + 1, sizeof(wchar_t *)));
    for (UINT32 i = 0; room != NULL && names != NULL && i < count; i++) {
        IDWriteFontFamily *family = NULL;
        if (FAILED(all->GetFontFamily(i, &family))) continue;
        names[n] = room + i * LONGEST;
        if (!for_symbols(family) && name_of(family, names[n], LONGEST)) n++;
        family->Release();
    }
    if (n > 1) qsort(names, n, sizeof *names, by_name);
    size_t used = 0;
    for (UINT32 i = 0; i < n; i++) {
        int len = used + 1 < cap ? WideCharToMultiByte(CP_UTF8, 0, names[i], lstrlenW(names[i]), reinterpret_cast<char *>(out) + used, static_cast<int>(cap - used - 1), NULL, NULL) : 0;
        if (len <= 0) break;
        used += static_cast<size_t>(len);
        out[used++] = '\n';
    }
    free(names);
    free(room);
    if (all != NULL) all->Release();
    if (f != NULL) f->Release();
    return used;
}

// ---- Emoji

static SRWLOCK lock = SRWLOCK_INIT;
static const wchar_t FONT[] = L"Segoe UI Emoji";
static IDWriteFactory *words = NULL;
static IDWriteFont *font = NULL;
static ID2D1DCRenderTarget *target = NULL;

static void open_emoji(void) {
    static bool tried = false;
    if (tried) return;
    tried = true;
    IDWriteFontCollection *all = NULL;
    IDWriteFontFamily *family = NULL;
    UINT32 at = 0;
    BOOL there = FALSE;
    words = writer();
    if (words != NULL && SUCCEEDED(words->GetSystemFontCollection(&all, FALSE)) && SUCCEEDED(all->FindFamilyName(FONT, &at, &there)) && there && SUCCEEDED(all->GetFontFamily(at, &family)))
        (void)family->GetFirstMatchingFont(DWRITE_FONT_WEIGHT_NORMAL, DWRITE_FONT_STRETCH_NORMAL, DWRITE_FONT_STYLE_NORMAL, &font);
    if (family != NULL) family->Release();
    if (all != NULL) all->Release();
    ID2D1Factory *paper = NULL;
    D2D1_RENDER_TARGET_PROPERTIES how = {};
    // Drawn without the graphics card: they are small, and the window has the card.
    how.type = D2D1_RENDER_TARGET_TYPE_SOFTWARE;
    how.pixelFormat = { DXGI_FORMAT_B8G8R8A8_UNORM, D2D1_ALPHA_MODE_PREMULTIPLIED };
    how.dpiX = how.dpiY = 96.0f;
    if (font == NULL || FAILED(D2D1CreateFactory(D2D1_FACTORY_TYPE_SINGLE_THREADED, __uuidof(ID2D1Factory), NULL, reinterpret_cast<void **>(&paper)))) return;
    if (FAILED(paper->CreateDCRenderTarget(&how, &target))) target = NULL;
    paper->Release();
}

// The font has a picture of the first letter. Flags have none on Windows, which shows letters for them.
static bool has(const wchar_t *text, int len) {
    UINT32 c = IS_HIGH_SURROGATE(text[0]) && len > 1 ? 0x10000u + ((text[0] - 0xD800u) << 10) + (text[1] - 0xDC00u) : text[0];
    BOOL yes = FALSE;
    return (c < 0x1F1E6 || c > 0x1F1FF) && SUCCEEDED(font->HasCharacter(c, &yes)) && yes;
}

// Draws `text` in the middle of `dc`, which is `side` by `side`.
static bool draw(HDC dc, const wchar_t *text, int len, uint32_t side) {
    float room = static_cast<float>(side);
    RECT whole = { 0, 0, static_cast<LONG>(side), static_cast<LONG>(side) };
    IDWriteTextFormat *format = NULL;
    IDWriteTextLayout *layout = NULL;
    ID2D1SolidColorBrush *ink = NULL;
    D2D1_COLOR_F clear = { 0, 0, 0, 0 }, black = { 0, 0, 0, 1 };
    bool done = false;
    // Its emoji are about 1.33 times as high as the font's size.
    if (SUCCEEDED(words->CreateTextFormat(FONT, NULL, DWRITE_FONT_WEIGHT_NORMAL, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL, room * 0.72f, L"en-us", &format))
        && SUCCEEDED(words->CreateTextLayout(text, static_cast<UINT32>(len), format, room, room, &layout)) && SUCCEEDED(target->BindDC(dc, &whole))) {
        (void)layout->SetWordWrapping(DWRITE_WORD_WRAPPING_NO_WRAP);
        (void)layout->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_CENTER);
        (void)layout->SetParagraphAlignment(DWRITE_PARAGRAPH_ALIGNMENT_CENTER);
        target->BeginDraw();
        target->Clear(&clear);
        if (SUCCEEDED(target->CreateSolidColorBrush(&black, NULL, &ink))) {
            // ClearType would need to know what is behind.
            target->SetTextAntialiasMode(D2D1_TEXT_ANTIALIAS_MODE_GRAYSCALE);
            // D2D1_DRAW_TEXT_OPTIONS_ENABLE_COLOR_FONT, which older headers don't have.
            target->DrawTextLayout({ 0, 0 }, layout, ink, static_cast<D2D1_DRAW_TEXT_OPTIONS>(4));
            ink->Release();
            done = true;
        }
        done = SUCCEEDED(target->EndDraw()) && done;
    }
    if (layout != NULL) layout->Release();
    if (format != NULL) format->Release();
    return done;
}

// Draws the emoji `text` as `side` by `side` points; 0 when there is no picture of it. Any thread.
extern "C" uint32_t coven_look_emoji(const uint8_t *text, size_t len, uint32_t side, uint8_t *out, size_t cap) {
    if (side == 0 || side > 256 || cap < static_cast<size_t>(side) * side * 4 || len == 0 || len > 256) return 0;
    wchar_t wide[256];
    int n = MultiByteToWideChar(CP_UTF8, 0, reinterpret_cast<const char *>(text), static_cast<int>(len), wide, 256);
    BITMAPINFO how = {};
    how.bmiHeader.biSize = sizeof how.bmiHeader;
    how.bmiHeader.biWidth = static_cast<LONG>(side);
    // Counted from the top.
    how.bmiHeader.biHeight = -static_cast<LONG>(side);
    how.bmiHeader.biPlanes = 1;
    how.bmiHeader.biBitCount = 32;
    void *points = NULL;
    bool done = false;
    AcquireSRWLockExclusive(&lock);
    open_emoji();
    HDC dc = target != NULL && n > 0 && has(wide, n) ? CreateCompatibleDC(NULL) : NULL;
    HBITMAP map = dc != NULL ? CreateDIBSection(dc, &how, DIB_RGB_COLORS, &points, NULL, 0) : NULL;
    if (map != NULL) {
        HGDIOBJ was = SelectObject(dc, map);
        done = draw(dc, wide, n, side);
        (void)GdiFlush();
        // Blue, green, red and alpha, with the alpha multiplied in.
        const uint8_t *p = static_cast<const uint8_t *>(points);
        for (size_t i = 0; done && i < static_cast<size_t>(side) * side; i++, p += 4, out += 4) {
            for (int c = 0; c < 3; c++) out[c] = p[3] == 0 ? 0 : static_cast<uint8_t>(p[2 - c] >= p[3] ? 255 : p[2 - c] * 255 / p[3]);
            out[3] = p[3];
        }
        (void)SelectObject(dc, was);
        (void)DeleteObject(map);
    }
    if (dc != NULL) (void)DeleteDC(dc);
    ReleaseSRWLockExclusive(&lock);
    return done ? 1 : 0;
}
