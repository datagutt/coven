// What the UI library doesn't tell us about the window: whether any of it can be seen, whether it is
// open at all, and whether it fills the screen.
#import <Cocoa/Cocoa.h>
#include <stdatomic.h>
#include "coven_mac.h"

static NSWindow *window = nil;
static id drag_watcher = nil;
static NSEvent *last_down = nil;
static atomic_bool visible = true;
static atomic_bool open_now = true;
static atomic_bool full = false;

// An event that means nothing ends the wait for the next one, so the loop looks around.
void coven_wake(void) {
    dispatch_async(dispatch_get_main_queue(), ^{
        NSEvent *e = [NSEvent otherEventWithType:NSEventTypeApplicationDefined location:NSZeroPoint modifierFlags:0
                                       timestamp:0 windowNumber:0 context:nil subtype:0 data1:0 data2:0];
        if (e != nil) [NSApp postEvent:e atStart:NO];
    });
}

static void look(void) {
    atomic_store(&visible, (window.occlusionState & NSWindowOcclusionStateVisible) != 0);
    atomic_store(&open_now, window.isVisible && !window.miniaturized);
    coven_wake();
}

void coven_window_follow(NSWindow *w) {
    window = w;
    // Keep AppKit from hijacking drags over tabs and top split titles; empty chrome calls coven_window_act.
    w.movable = NO;
    if (drag_watcher == nil) {
        drag_watcher = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskLeftMouseDown
                                                             handler:^NSEvent *(NSEvent *e) {
            if (window != nil && e.window == window) last_down = e;
            return e;
        }];
    }
    NSNotificationCenter *center = NSNotificationCenter.defaultCenter;
    [center addObserverForName:NSWindowDidChangeOcclusionStateNotification object:w queue:nil usingBlock:^(NSNotification *n) { (void)n; look(); }];
    // The window's buttons go once it fills the screen, and are back as soon as it starts to leave.
    [center addObserverForName:NSWindowDidEnterFullScreenNotification object:w queue:nil usingBlock:^(NSNotification *n) { (void)n; atomic_store(&full, true); coven_wake(); }];
    [center addObserverForName:NSWindowWillExitFullScreenNotification object:w queue:nil usingBlock:^(NSNotification *n) { (void)n; atomic_store(&full, false); coven_wake(); }];
    look();
}

// Call on the main thread, once the app has its window. Without a window everything counts as seen.
void coven_window_start(void) {
    @autoreleasepool {
        if (window != nil) return;
        for (NSWindow *w in NSApp.windows) if ((w.styleMask & NSWindowStyleMaskTitled) != 0) { coven_window_follow(w); return; }
    }
}

uint32_t coven_window_visible(void) { return atomic_load(&visible); }
uint32_t coven_window_open(void) { return atomic_load(&open_now); }
uint32_t coven_window_full(void) { return atomic_load(&full); }

void coven_window_act(uint32_t what) {
    enum { MOVE, MINIMISE, RESIZE };
    if (window == nil) return;
    @autoreleasepool {
        if (what == MOVE) {
            if (last_down == nil || ([NSEvent pressedMouseButtons] & 1) == 0) return;
            NSEvent *down = last_down;
            last_down = nil;
            window.movable = YES;
            [window performWindowDragWithEvent:down];
            window.movable = NO;
        } else if (what == MINIMISE) {
            [window miniaturize:nil];
        } else if (what == RESIZE) {
            NSString *action = [NSUserDefaults.standardUserDefaults stringForKey:@"AppleActionOnDoubleClick"];
            if ([action isEqualToString:@"Minimize"]) {
                [window miniaturize:nil];
            } else if (![action isEqualToString:@"None"]) {
                [window zoom:nil];
            }
        }
    }
}

void coven_window_forward(void) {
    if (window == nil) return;
    if (window.miniaturized) [window deminiaturize:nil];
    [window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}
