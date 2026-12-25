// Tries client/native without showing anything: the window is never put on the screen, and the
// notification centre is a stand-in that only takes notes.
//
//   clang -fobjc-arc -Iclient/native -framework AppKit -framework UserNotifications tools/try/native.m -o /tmp/native && /tmp/native
#include "../../client/native/window_mac.m"
#include "../../client/native/alerts_mac.m"
#include <objc/runtime.h>

// The UI library is not in this program.
void *blood_mac_nswindow(uint64_t host) { (void)host; return NULL; }

static int failed = 0;
#define CHECK(x) do { bool ok = (x); printf("%s  %s\n", ok ? "ok    " : "FAILED", #x); failed += !ok; } while (0)

@interface Pane : NSWindow
@property NSWindowOcclusionState shown;
@property int fronted;
@end
@implementation Pane
- (NSWindowOcclusionState)occlusionState { return self.shown; }
- (void)makeKeyAndOrderFront:(id)sender { (void)sender; self.fronted++; }
@end

// What the app's loop does: waits for any event. Returns how long it took.
static double wait_event(double most) {
    NSDate *from = [NSDate date];
    [NSApp nextEventMatchingMask:NSEventMaskAny untilDate:[from dateByAddingTimeInterval:most] inMode:NSDefaultRunLoopMode dequeue:YES];
    return -from.timeIntervalSinceNow;
}
static void settle(void) { while (wait_event(0.1) < 0.09) {} }

// A notification, or the answer to one.
@interface Note : NSObject
@property UNNotificationRequest *request;
@property Note *notification;
@property NSString *actionIdentifier;
@end
@implementation Note
@end

@interface Centre : NSObject
@property NSMutableArray<UNNotificationRequest *> *added;
@property NSMutableArray<NSString *> *removed;
@property int asked;
@property (copy) void (^answer)(BOOL, NSError *);
@end
@implementation Centre
- (void)requestAuthorizationWithOptions:(UNAuthorizationOptions)o completionHandler:(void (^)(BOOL, NSError *))done { (void)o; self.asked++; self.answer = done; }
- (void)addNotificationRequest:(UNNotificationRequest *)r withCompletionHandler:(void (^)(NSError *))done { (void)done; [self.added addObject:r]; }
- (void)removeDeliveredNotificationsWithIdentifiers:(NSArray<NSString *> *)ids { [self.removed addObjectsFromArray:ids]; }
- (void)getDeliveredNotificationsWithCompletionHandler:(void (^)(NSArray *))done {
    NSMutableArray *notes = [NSMutableArray array];
    for (UNNotificationRequest *r in self.added) { Note *n = [Note new]; n.request = r; [notes addObject:n]; }
    done(notes);
}
@end
// In place of coming to the front, which would take the keyboard from whoever is at this Mac.
static int activated = 0;
static void activate(id app, SEL s, BOOL b) { (void)app; (void)s; (void)b; activated++; }

static void show(int64_t channel, int64_t seq, const char *title, const char *more, const char *text, bool sound) {
    coven_alerts_show(channel, seq, (const uint8_t *)title, strlen(title), (const uint8_t *)more, strlen(more), (const uint8_t *)text, strlen(text), sound);
}

int main(void) { @autoreleasepool {
    // Outside an app bundle nothing may start, or macOS ends the process.
    coven_alerts_start();
    CHECK(center == nil && coven_alerts_state() == NO_BUNDLE);
    show(1, 1, "a", "", "b", true); coven_alerts_drop(1);
    CHECK(coven_alerts_clicked() == 0);

    [NSApplication sharedApplication];
    class_replaceMethod(NSApplication.class, @selector(activateIgnoringOtherApps:), (IMP)activate, "v@:c");
    [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
    coven_window_start(0, 0);
    CHECK(coven_window_visible() == 1);  // Nothing to look at counts as seen.
    NSWindowStyleMask style = NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable;
    NSWindow *plain = [[NSWindow alloc] initWithContentRect:NSMakeRect(-9000, -9000, 100, 100) styleMask:style backing:NSBackingStoreBuffered defer:YES];
    CHECK((plain.occlusionState & NSWindowOcclusionStateVisible) == 0);  // macOS's own answer for one not on screen.

    Pane *w = [[Pane alloc] initWithContentRect:NSMakeRect(-9000, -9000, 100, 100) styleMask:style backing:NSBackingStoreBuffered defer:YES];
    w.shown = NSWindowOcclusionStateVisible;
    coven_window_follow(0, w);
    settle();
    CHECK(!w.movable);
    CHECK(coven_window_visible() == 1 && coven_window_full() == 0);
    NSNotificationCenter *posts = NSNotificationCenter.defaultCenter;
    w.shown = 0; [posts postNotificationName:NSWindowDidChangeOcclusionStateNotification object:w];
    CHECK(coven_window_visible() == 0 && wait_event(2) < 0.5);
    settle();
    CHECK(wait_event(0.3) > 0.25);  // It wakes the loop once, not for ever.
    w.shown = NSWindowOcclusionStateVisible; [posts postNotificationName:NSWindowDidChangeOcclusionStateNotification object:w];
    CHECK(coven_window_visible() == 1 && wait_event(2) < 0.5);
    [posts postNotificationName:NSWindowDidEnterFullScreenNotification object:w];
    CHECK(coven_window_full() == 1);
    [posts postNotificationName:NSWindowWillExitFullScreenNotification object:w];
    CHECK(coven_window_full() == 0);
    settle();

    // A second window has everything for itself. Neither is ever on the screen.
    Pane *two = [[Pane alloc] initWithContentRect:NSMakeRect(-9000, -9000, 300, 200) styleMask:style backing:NSBackingStoreBuffered defer:YES];
    two.shown = NSWindowOcclusionStateVisible;
    coven_window_follow(1, two); coven_window_at(1);
    CHECK(!two.movable);
    coven_window_act(0);  // Nobody holds the mouse button, so it stays.
    CHECK(!two.movable);
    two.shown = 0; [posts postNotificationName:NSWindowDidChangeOcclusionStateNotification object:two];
    [posts postNotificationName:NSWindowDidEnterFullScreenNotification object:two];
    CHECK(coven_window_visible() == 0 && coven_window_full() == 1);
    coven_window_at(0);
    CHECK(coven_window_visible() == 1 && coven_window_full() == 0);
    coven_window_at(1);
    int32_t place[2] = { 0, 0 };
    NSRect screen = NSScreen.mainScreen.visibleFrame;
    int64_t x = (int64_t)screen.origin.x + 40, y = (int64_t)screen.origin.y + 50;
    CHECK(coven_window_put(x, y) == 1 && coven_window_place(place, 2) == 1 && place[0] == x && place[1] == y);
    CHECK(coven_window_put(90000, 90000) == 0 && coven_window_place(place, 2) == 1 && place[0] == x);  // That screen is gone.
    coven_window_to_pointer();
    CHECK(NSPointInRect(NSEvent.mouseLocation, two.frame) && !two.isVisible);
    CHECK(coven_window_under(place, 2) == -1);  // What isn't on the screen isn't under the pointer.
    coven_window_raise();
    CHECK(two.fronted == 1 && w.fronted == 0 && activated == 1);
    activated = 0;
    coven_window_stop(1);
    CHECK(coven_window_visible() == 1 && coven_window_place(place, 2) == 0);
    coven_window_at(0);
    settle();

    Centre *c = [Centre new]; c.added = [NSMutableArray array]; c.removed = [NSMutableArray array];
    center = (UNUserNotificationCenter *)c; delegate = [CovenAlerts new];
    show(7, 1, "Ada in one", "", "hé 👋", true);
    show(7, 2, "x", "", "dropped while macOS asks", true);
    CHECK(c.asked == 1 && c.added.count == 0);
    c.answer(YES, nil); settle();
    CHECK(c.added.count == 1 && [c.added[0].content.body isEqualToString:@"hé 👋"] && c.added[0].content.sound != nil);
    show(7, 3, "Ada in one", "and 2 more before it", "again", false); c.answer(YES, nil); settle();
    show(8, 4, "Bo in two", "", "hi", false); c.answer(YES, nil); settle();
    CHECK(c.added.count == 3 && c.added[1].content.sound == nil && [c.added[1].content.subtitle hasPrefix:@"and 2"]);
    CHECK([c.added[0].content.threadIdentifier isEqualToString:c.added[1].content.threadIdentifier]);
    CHECK(![c.added[0].identifier isEqualToString:c.added[1].identifier] && ![c.added[1].content.threadIdentifier isEqualToString:c.added[2].content.threadIdentifier]);
    coven_alerts_drop(7);
    CHECK(c.removed.count == 2 && ![c.removed containsObject:c.added[2].identifier]);
    show(8, 5, "x", "", "refused", true); c.answer(NO, nil); settle();
    CHECK(c.added.count == 3 && coven_alerts_state() == REFUSED);

    Note *n = [Note new]; n.request = c.added[2];
    Note *r = [Note new]; r.notification = n; r.actionIdentifier = UNNotificationDefaultActionIdentifier;
    __block bool done = false;
    [delegate userNotificationCenter:center didReceiveNotificationResponse:(UNNotificationResponse *)r withCompletionHandler:^{ done = true; }];
    CHECK(done && wait_event(2) < 0.5);
    settle();
    CHECK(coven_alerts_clicked() == 8 && coven_alerts_clicked() == 0 && w.fronted == 1 && activated == 1);
    r.actionIdentifier = UNNotificationDismissActionIdentifier;
    [delegate userNotificationCenter:center didReceiveNotificationResponse:(UNNotificationResponse *)r withCompletionHandler:^{}];
    CHECK(coven_alerts_clicked() == 0);
    printf(failed ? "%d failed\n" : "all passed\n", failed);
    return failed != 0;
} }
