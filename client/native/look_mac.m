// How the Mac is set to look, whether it wants solid windows, and which fonts it has.
#import <Cocoa/Cocoa.h>
#include <stdatomic.h>
#include "coven_mac.h"

static atomic_bool dark = true;

static void read_dark(void) {
    NSString *style = [NSUserDefaults.standardUserDefaults stringForKey:@"AppleInterfaceStyle"];
    atomic_store(&dark, style != nil && [style isEqualToString:@"Dark"]);
}

// Our own window's appearance is the theme's, so it can't tell.
uint32_t coven_look_dark(void) {
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        @autoreleasepool {
            read_dark();
            [NSDistributedNotificationCenter.defaultCenter addObserverForName:@"AppleInterfaceThemeChangedNotification" object:nil queue:NSOperationQueue.mainQueue
                                                                   usingBlock:^(NSNotification *n) { (void)n; read_dark(); coven_wake(); }];
        }
    });
    return atomic_load(&dark);
}

static atomic_bool solid = false;

static void read_solid(void) { atomic_store(&solid, NSWorkspace.sharedWorkspace.accessibilityDisplayShouldReduceTransparency); }

uint32_t coven_look_solid(void) {
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        @autoreleasepool {
            read_solid();
            [NSWorkspace.sharedWorkspace.notificationCenter addObserverForName:NSWorkspaceAccessibilityDisplayOptionsDidChangeNotification object:nil queue:NSOperationQueue.mainQueue
                                                                    usingBlock:^(NSNotification *n) { (void)n; read_solid(); coven_wake(); }];
        }
    });
    return atomic_load(&solid);
}

uint64_t coven_look_fonts(uint8_t *out, size_t cap) {
    @autoreleasepool {
        size_t used = 0;
        for (NSString *family in NSFontManager.sharedFontManager.availableFontFamilies) {
            if ([family hasPrefix:@"."]) continue;
            NSData *name = [[family stringByAppendingString:@"\n"] dataUsingEncoding:NSUTF8StringEncoding];
            if (used + name.length > cap) break;
            memcpy(out + used, name.bytes, name.length);
            used += name.length;
        }
        return used;
    }
}
