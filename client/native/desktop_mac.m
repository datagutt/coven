// Opening a page, choosing a file, the number in the Dock, and the words in the menu bar. Main thread only.
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#include "coven_mac.h"

static NSString *picked = nil;
// How our words and those of the menu bar are said, by their English.
static NSMutableDictionary<NSString *, NSString *> *said = nil;

static NSString *word(NSString *english) { return said[english] ?: english; }

// The library makes the menu bar in English. An item keeps its English beside what it was given here, and has new
// English when the library named it anew.
static void translate_menu(NSMenu *menu) {
    for (NSMenuItem *item in menu.itemArray) {
        NSArray *had = [item.representedObject isKindOfClass:NSArray.class] ? item.representedObject : nil;
        NSString *title = item.submenu != nil ? item.submenu.title : item.title;
        NSString *english = [had.lastObject isEqual:title] ? had.firstObject : title;
        NSString *now = word(english);
        if (said[english] != nil) item.representedObject = @[english, now];
        if (![now isEqualToString:title]) { if (item.submenu != nil) item.submenu.title = now; else item.title = now; }
        if (item.submenu != nil) translate_menu(item.submenu);
    }
}

// Says how a word here or in the menu bar is said from now on.
void coven_desktop_word(const uint8_t *english, size_t n, const uint8_t *to, size_t m) {
    @autoreleasepool {
        NSString *from = [[NSString alloc] initWithBytes:english length:n encoding:NSUTF8StringEncoding];
        NSString *is = [[NSString alloc] initWithBytes:to length:m encoding:NSUTF8StringEncoding];
        if (from == nil || is == nil) return;
        if (said == nil) {
            said = [NSMutableDictionary new];
            // The library names "Close" by which window is in front.
            [NSNotificationCenter.defaultCenter addObserverForName:NSMenuDidBeginTrackingNotification object:nil queue:nil
                                                        usingBlock:^(NSNotification *what) { if (what.object == NSApp.mainMenu) translate_menu(NSApp.mainMenu); }];
        }
        said[from] = is;
        translate_menu(NSApp.mainMenu);
    }
}

// `may_open` or `may_follow` has passed the address. This only makes sure that it goes to a browser.
uint32_t coven_desktop_open(const uint8_t *url, size_t len) {
    @autoreleasepool {
        NSString *text = [[NSString alloc] initWithBytes:url length:len encoding:NSUTF8StringEncoding];
        NSURL *page = text != nil ? [NSURL URLWithString:text] : nil;
        NSString *scheme = page.scheme.lowercaseString;
        if (![scheme isEqualToString:@"https"] && ![scheme isEqualToString:@"http"]) return 0;
        return [NSWorkspace.sharedWorkspace openURL:page];
    }
}

void coven_desktop_badge(uint64_t number) {
    @autoreleasepool {
        NSApp.dockTile.badgeLabel = number == 0 ? nil : number > 99 ? @"99+" : [NSString stringWithFormat:@"%llu", number];
    }
}

// Returns once the user has chosen, or closed the dialog.
void coven_file_pick(uint32_t what) {
    @autoreleasepool {
        NSOpenPanel *panel = [NSOpenPanel openPanel];
        UTType *type = what == 2 ? UTTypeAudio : [UTType typeWithFilenameExtension:what == 1 ? @"json" : @"js"];
        panel.prompt = word(what == 0 ? @"Add" : @"Choose");
        if (type != nil) panel.allowedContentTypes = @[type];
        picked = [panel runModal] == NSModalResponseOK ? panel.URL.path : nil;
    }
}

uint64_t coven_file_picked(uint8_t *out, size_t cap) {
    @autoreleasepool {
        const char *path = picked.UTF8String;
        size_t n = path != NULL ? strlen(path) : 0;
        if (n > cap) n = 0;
        if (n > 0) memcpy(out, path, n);
        picked = nil;
        return n;
    }
}
