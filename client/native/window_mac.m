// What the UI library doesn't tell us about the windows, and where they are: whether any of one can be seen, whether it is
// open at all, and whether it fills the screen.
#import <Cocoa/Cocoa.h>
#include <stdatomic.h>
#include "coven_mac.h"

// The UI library's window for its number, or NULL when it has none on screen.
extern void *blood_mac_nswindow(uint64_t host);

// The app has a main window, number 0, and those that tabs have for themselves.
enum { WINDOWS = 16 };
static NSWindow *windows[WINDOWS];
static NSArray *watched[WINDOWS];
static atomic_bool visible[WINDOWS], open_now[WINDOWS], full[WINDOWS];
// The last press of the mouse button in each, which macOS wants to see to move it.
static NSEvent *last_down[WINDOWS];
// The one the app asks about.
static int64_t at = 0;

// An event that means nothing ends the wait for the next one, so the loop looks around.
void coven_wake(void) {
    dispatch_async(dispatch_get_main_queue(), ^{
        NSEvent *e = [NSEvent otherEventWithType:NSEventTypeApplicationDefined location:NSZeroPoint modifierFlags:0
                                       timestamp:0 windowNumber:0 context:nil subtype:0 data1:0 data2:0];
        if (e != nil) [NSApp postEvent:e atStart:NO];
    });
}

static void look(int64_t n) {
    NSWindow *w = windows[n];
    if (w == nil) return;
    atomic_store(&visible[n], (w.occlusionState & NSWindowOcclusionStateVisible) != 0);
    atomic_store(&open_now[n], w.isVisible && !w.miniaturized);
    coven_wake();
}

void coven_window_stop(int64_t n) {
    if (n < 0 || n >= WINDOWS) return;
    for (id token in watched[n]) [NSNotificationCenter.defaultCenter removeObserver:token];
    watched[n] = nil;
    windows[n] = nil;
    last_down[n] = nil;
}

void coven_window_follow(int64_t n, NSWindow *w) {
    coven_window_stop(n);
    windows[n] = w;
    atomic_store(&full[n], false);
    // Else macOS moves the window when a tab or the title of a split at its top is dragged. Where nothing
    // is, the app calls coven_window_act.
    w.movable = NO;
    static id presses = nil;
    if (presses == nil) {
        presses = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskLeftMouseDown handler:^NSEvent *(NSEvent *e) {
            for (int64_t i = 0; i < WINDOWS; i++) if (windows[i] != nil && e.window == windows[i]) last_down[i] = e;
            return e;
        }];
    }
    NSNotificationCenter *center = NSNotificationCenter.defaultCenter;
    watched[n] = @[
        [center addObserverForName:NSWindowDidChangeOcclusionStateNotification object:w queue:nil usingBlock:^(NSNotification *note) { (void)note; look(n); }],
        // The window's buttons go once it fills the screen, and are back as soon as it starts to leave.
        [center addObserverForName:NSWindowDidEnterFullScreenNotification object:w queue:nil usingBlock:^(NSNotification *note) { (void)note; atomic_store(&full[n], true); coven_wake(); }],
        [center addObserverForName:NSWindowWillExitFullScreenNotification object:w queue:nil usingBlock:^(NSNotification *note) { (void)note; atomic_store(&full[n], false); coven_wake(); }],
    ];
    look(n);
}

void coven_window_at(int64_t n) { at = n >= 0 && n < WINDOWS ? n : 0; }

// Call on the main thread, once the window is open.
void coven_window_start(int64_t n, uint64_t handle) {
    @autoreleasepool {
        coven_window_at(n);
        NSWindow *w = (__bridge NSWindow *)blood_mac_nswindow(handle);
        if (w != nil) coven_window_follow(at, w);
    }
}

// Without a window everything counts as seen.
uint32_t coven_window_visible(void) { return windows[at] == nil || atomic_load(&visible[at]); }
uint32_t coven_window_open(void) { return windows[at] == nil || atomic_load(&open_now[at]); }
uint32_t coven_window_full(void) { return windows[at] != nil && atomic_load(&full[at]); }

// Every window's events end the wait of any.
int32_t coven_window_fd(void) { return -1; }

// What a title bar does, for the numbers of `FrameAct` in linux.blood.
void coven_window_act(uint32_t what) {
    enum { MOVE, MINIMISE, RESIZE };
    NSWindow *w = windows[at];
    if (w == nil) return;
    @autoreleasepool {
        if (what == MOVE) {
            NSEvent *down = last_down[at];
            last_down[at] = nil;
            if (down == nil || (NSEvent.pressedMouseButtons & 1) == 0) return;
            w.movable = YES;
            [w performWindowDragWithEvent:down];
            w.movable = NO;
        } else if (what == MINIMISE) {
            [w miniaturize:nil];
        } else if (what == RESIZE) {
            // What the user chose for a double click in the system's settings.
            NSString *chosen = [NSUserDefaults.standardUserDefaults stringForKey:@"AppleActionOnDoubleClick"];
            if ([chosen isEqualToString:@"Minimize"]) [w miniaturize:nil];
            else if (![chosen isEqualToString:@"None"]) [w zoom:nil];
        }
    }
}

static void raise_it(NSWindow *w) {
    if (w == nil) return;
    if (w.miniaturized) [w deminiaturize:nil];
    [w makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}

void coven_window_raise(void) { raise_it(windows[at]); }
void coven_window_forward(void) { raise_it(windows[0]); }

// ---- Where the windows are: the lower left corner, from that of the first screen

uint32_t coven_window_place(int32_t *out, uint64_t len) {
    NSWindow *w = windows[at];
    if (w == nil || len < 2) return 0;
    out[0] = (int32_t)lround(w.frame.origin.x);
    out[1] = (int32_t)lround(w.frame.origin.y);
    return 1;
}

// The screens may be others than when the window was there.
uint32_t coven_window_put(int64_t x, int64_t y) {
    NSWindow *w = windows[at];
    if (w == nil) return 0;
    NSRect bar = NSMakeRect((CGFloat)x, (CGFloat)y + w.frame.size.height - 28, w.frame.size.width, 28);
    for (NSScreen *s in NSScreen.screens) {
        NSRect part = NSIntersectionRect(bar, s.visibleFrame);
        if (part.size.width >= 60 && part.size.height >= 10) { [w setFrameOrigin:NSMakePoint((CGFloat)x, (CGFloat)y)]; return 1; }
    }
    return 0;
}

void coven_window_to_pointer(void) {
    NSWindow *w = windows[at];
    NSPoint p = NSEvent.mouseLocation;
    if (w != nil) [w setFrameTopLeftPoint:NSMakePoint(p.x - fmin(120, w.frame.size.width / 2), p.y + 14)];
}

int64_t coven_window_under(int32_t *out, uint64_t len) {
    @autoreleasepool {
        NSPoint p = NSEvent.mouseLocation;
        NSInteger number = [NSWindow windowNumberAtPoint:p belowWindowWithWindowNumber:0];
        for (int64_t n = 0; n < WINDOWS; n++) {
            NSWindow *w = windows[n];
            if (w == nil || w.windowNumber != number || len < 2) continue;
            NSRect r = [w convertRectToScreen:w.contentView.frame];
            if (r.size.width < 1 || r.size.height < 1) return -1;
            out[0] = (int32_t)((p.x - r.origin.x) / r.size.width * 10000);
            out[1] = (int32_t)((r.origin.y + r.size.height - p.y) / r.size.height * 10000);
            return n;
        }
        return -1;
    }
}
