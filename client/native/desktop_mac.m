// Opening a page, choosing a file, and the number in the Dock. Main thread only.
#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
#include "coven_mac.h"

static NSString *picked = nil;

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
        panel.prompt = what == 0 ? @"Add" : @"Choose";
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
