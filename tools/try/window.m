// Stands in for client/native/window_mac.m in the test build: what the system would say about the windows
// comes from files in $COVEN_HOME. Those about another window than the main one end in its number.
#import <Cocoa/Cocoa.h>
#include "coven_mac.h"

static int64_t at = 0;

static NSString *file(NSString *name) { return [NSString stringWithFormat:@"%s/%@", getenv("COVEN_HOME") ?: ".", name]; }
static NSString *own(NSString *name) { return file(at == 0 ? name : [NSString stringWithFormat:@"%@%lld", name, at]); }
static bool is_set(NSString *path) { return access(path.fileSystemRepresentation, F_OK) == 0; }
static void put(NSString *path, NSString *text) { [text writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:nil]; }
static NSArray<NSString *> *words(NSString *path) {
    return [([NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:nil] ?: @"") componentsSeparatedByString:@" "];
}

void coven_wake(void) {}
void coven_window_follow(int64_t n, NSWindow *w) { (void)n; (void)w; }
void coven_window_at(int64_t n) { at = n; }
void coven_window_stop(int64_t n) { @autoreleasepool { if (words(file(@"front"))[0].longLongValue == n) put(file(@"front"), @"0"); } }
void coven_window_raise(void) { @autoreleasepool { put(file(@"front"), [NSString stringWithFormat:@"%lld", at]); } }
void coven_window_forward(void) { @autoreleasepool { put(file(@"front"), @"0"); } }
void coven_window_start(int64_t n, uint64_t handle) { (void)handle; at = n; coven_window_raise(); }
uint32_t coven_window_visible(void) { @autoreleasepool { return !is_set(own(@"hidden")); } }
uint32_t coven_window_open(void) { @autoreleasepool { return !is_set(own(@"gone")); } }
uint32_t coven_window_full(void) { @autoreleasepool { return is_set(own(@"full")); } }
int32_t coven_window_fd(void) { return -1; }
void coven_window_act(uint32_t what) { fprintf(stderr, "window %lld does %u\n", at, what); }

uint32_t coven_window_place(int32_t *out, uint64_t len) {
    @autoreleasepool {
        NSArray<NSString *> *p = words(own(@"place"));
        if (p.count < 2 || len < 2) return 0;
        out[0] = p[0].intValue; out[1] = p[1].intValue;
        return 1;
    }
}
// `set noscreen` acts as if the screen the windows were on is gone.
uint32_t coven_window_put(int64_t x, int64_t y) {
    @autoreleasepool {
        if (is_set(file(@"noscreen"))) return 0;
        put(own(@"place"), [NSString stringWithFormat:@"%lld %lld", x, y]);
        return 1;
    }
}
void coven_window_to_pointer(void) { @autoreleasepool { put(own(@"place"), @"700 700"); } }
int64_t coven_window_under(int32_t *out, uint64_t len) {
    @autoreleasepool {
        NSArray<NSString *> *p = words(file(@"under"));
        if (p.count < 3 || len < 2) return -1;
        out[0] = p[1].intValue; out[1] = p[2].intValue;
        return p[0].intValue;
    }
}
