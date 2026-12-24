// Notifications. The UI library has some, but always with a sound, never while the app is in front,
// not grouped, and without a word when one is clicked.
#import <Cocoa/Cocoa.h>
#import <UserNotifications/UserNotifications.h>
#include <stdatomic.h>
#include "coven_mac.h"

enum { NO_BUNDLE = 0, FINE = 1, REFUSED = 2 };
static atomic_uint state = NO_BUNDLE;
static atomic_llong clicked = 0;
static UNUserNotificationCenter *center = nil;
// Main thread: macOS is asking the user whether we may show any.
static bool asking = false;

static NSString *group(int64_t channel) { return [NSString stringWithFormat:@"channel-%lld", channel]; }

static void learn(void) {
    [center getNotificationSettingsWithCompletionHandler:^(UNNotificationSettings *s) {
        atomic_store(&state, s.authorizationStatus == UNAuthorizationStatusDenied ? REFUSED : FINE);
        coven_wake();
    }];
}

@interface CovenAlerts : NSObject <UNUserNotificationCenterDelegate>
@end
@implementation CovenAlerts
// Only asked while the app is in front. The user is then in another channel, or we wouldn't have sent it.
- (void)userNotificationCenter:(UNUserNotificationCenter *)c willPresentNotification:(UNNotification *)n
         withCompletionHandler:(void (^)(UNNotificationPresentationOptions))done {
    (void)c; (void)n;
    done(UNNotificationPresentationOptionBanner | UNNotificationPresentationOptionList | UNNotificationPresentationOptionSound);
}
- (void)userNotificationCenter:(UNUserNotificationCenter *)c didReceiveNotificationResponse:(UNNotificationResponse *)r
         withCompletionHandler:(void (^)(void))done {
    (void)c;
    if ([r.actionIdentifier isEqualToString:UNNotificationDefaultActionIdentifier]) {
        atomic_store(&clicked, [r.notification.request.content.userInfo[@"channel"] longLongValue]);
        dispatch_async(dispatch_get_main_queue(), ^{ coven_window_forward(); });
        coven_wake();
    }
    done();
}
@end
static CovenAlerts *delegate = nil;

// Call on the main thread before the app has a window: a click may be what started the app, and
// macOS reports it while starting. Outside an app bundle macOS would end the process, so nothing
// is started and nothing is ever shown.
void coven_alerts_start(void) {
    @autoreleasepool {
        NSBundle *b = NSBundle.mainBundle;
        if (center != nil || b.bundleIdentifier.length == 0 || ![b.bundleURL.pathExtension isEqualToString:@"app"]) return;
        center = UNUserNotificationCenter.currentNotificationCenter;
        delegate = [CovenAlerts new];
        center.delegate = delegate;
        atomic_store(&state, FINE);
        learn();
        // The user may have been to System Settings.
        [NSNotificationCenter.defaultCenter addObserverForName:NSApplicationDidBecomeActiveNotification object:nil queue:nil
                                                    usingBlock:^(NSNotification *n) { (void)n; learn(); }];
    }
}

uint32_t coven_alerts_state(void) { return atomic_load(&state); }

// The channel of the notification clicked last, once; otherwise 0.
int64_t coven_alerts_clicked(void) { return atomic_exchange(&clicked, 0); }

static NSString *words(const uint8_t *p, size_t n) {
    NSString *s = [[NSString alloc] initWithBytes:p length:n encoding:NSUTF8StringEncoding];
    return s != nil ? s : @"";
}

// Main thread. The first one makes macOS ask the user; until they answer, others are dropped, or
// they would all come at once.
void coven_alerts_show(int64_t channel, int64_t seq, const uint8_t *title, size_t title_len, const uint8_t *more, size_t more_len,
                       const uint8_t *text, size_t text_len, uint32_t sound) {
    if (center == nil || asking) return;
    @autoreleasepool {
        UNMutableNotificationContent *c = [UNMutableNotificationContent new];
        c.title = words(title, title_len);
        c.subtitle = words(more, more_len);
        c.body = words(text, text_len);
        c.threadIdentifier = group(channel);
        c.userInfo = @{ @"channel": @(channel) };
        if (sound != 0) c.sound = UNNotificationSound.defaultSound;
        UNNotificationRequest *r = [UNNotificationRequest requestWithIdentifier:[NSString stringWithFormat:@"%@-%lld", group(channel), seq] content:c trigger:nil];
        asking = true;
        // Without the badge macOS wouldn't show our number on the Dock either.
        [center requestAuthorizationWithOptions:UNAuthorizationOptionAlert | UNAuthorizationOptionSound | UNAuthorizationOptionBadge
                              completionHandler:^(BOOL granted, NSError *e) {
            (void)e;
            dispatch_async(dispatch_get_main_queue(), ^{
                asking = false;
                atomic_store(&state, granted ? FINE : REFUSED);
                if (granted) [center addNotificationRequest:r withCompletionHandler:nil];
                coven_wake();
            });
        }];
    }
}

// Main thread. Plays a file, or without a path the sound the user chose for alerts; 0 when it can't. A new one
// ends the one before.
uint32_t coven_alerts_play(const uint8_t *path, size_t len) {
    static NSSound *playing = nil;
    if (len == 0) { NSBeep(); return 1; }
    @autoreleasepool {
        NSSound *next = [[NSSound alloc] initWithContentsOfFile:words(path, len) byReference:YES];
        if (next == nil) return 0;
        [playing stop];
        playing = next;
        return [playing play];
    }
}

// Takes a channel's notifications off the screen and out of Notification Center.
void coven_alerts_drop(int64_t channel) {
    if (center == nil) return;
    [center getDeliveredNotificationsWithCompletionHandler:^(NSArray<UNNotification *> *all) {
        NSMutableArray<NSString *> *ids = [NSMutableArray array];
        for (UNNotification *n in all) if ([n.request.content.threadIdentifier isEqualToString:group(channel)]) [ids addObject:n.request.identifier];
        if (ids.count > 0) [center removeDeliveredNotificationsWithIdentifiers:ids];
    }];
}
