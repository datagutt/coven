// Has macOS look for misspelled words, away from the main thread.
#import <Cocoa/Cocoa.h>
#include "coven_mac.h"

// The latest answer. Guarded by `lock`.
static NSString *found = nil;
static NSObject *lock = nil;

static NSUInteger bytes_to(NSString *s, NSUInteger at) { return [[s substringToIndex:at] lengthOfBytesUsingEncoding:NSUTF8StringEncoding]; }

// Main thread.
void coven_spell_ask(int64_t id, const uint8_t *text, size_t len) {
    @autoreleasepool {
        static dispatch_once_t once;
        dispatch_once(&once, ^{ lock = [NSObject new]; });
        NSString *s = [[NSString alloc] initWithBytes:text length:len encoding:NSUTF8StringEncoding];
        if (s == nil) return;
        [NSSpellChecker.sharedSpellChecker requestCheckingOfString:s range:NSMakeRange(0, s.length) types:NSTextCheckingTypeSpelling options:nil inSpellDocumentWithTag:0
                                                 completionHandler:^(NSInteger n, NSArray<NSTextCheckingResult *> *all, NSOrthography *o, NSInteger words) {
            (void)n; (void)o; (void)words;
            @autoreleasepool {
                NSMutableString *out = [NSMutableString stringWithFormat:@"%lld", id];
                for (NSTextCheckingResult *r in all) [out appendFormat:@" %lu %lu", bytes_to(s, r.range.location), bytes_to(s, NSMaxRange(r.range))];
                @synchronized (lock) { found = out; }
            }
            coven_wake();
        }];
    }
}

// The id, then where each word starts and ends in bytes, with spaces between; 0 when there is no news.
uint64_t coven_spell_answer(uint8_t *out, size_t cap) {
    @autoreleasepool {
        if (lock == nil) return 0;
        @synchronized (lock) {
            NSData *d = [found dataUsingEncoding:NSUTF8StringEncoding];
            found = nil;
            if (d == nil || d.length > cap) return 0;
            memcpy(out, d.bytes, d.length);
            return d.length;
        }
    }
}
