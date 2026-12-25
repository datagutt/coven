// Finds out what language a text is in and has macOS translate it (translate_mac.swift), all on this
// Mac and away from the main thread. Needs macOS 26 and Apple Silicon; elsewhere nothing is offered.
#import <Cocoa/Cocoa.h>
#import <NaturalLanguage/NaturalLanguage.h>
#include "coven_mac.h"

enum { DONE = 1, MISSING = 2, NEVER = 3, FAILED = 4, SAME = 5, UNSURE = 6 };

#ifdef __arm64__
void coven_swift_languages(void (*tell)(const char *all));
void coven_swift_translate(int64_t id, const char *text, const char *from, const char *to, void (*answer)(int64_t id, int32_t what, const char *text));

static dispatch_queue_t queue = nil;
// Guarded by themselves being locked: what macOS can translate, and answers as `id, what, language, text`.
static NSMutableArray<NSString *> *known = nil;
static bool told = false;
static NSMutableArray<NSString *> *answers = nil;
// The language each unanswered text is in, by id. Locked with `answers`.
static NSMutableDictionary<NSNumber *, NSString *> *sources = nil;
// When macOS last lacked a language. Asking it again costs 10 ms of the main thread, so not for every
// message. Locked with `answers`.
static NSMutableDictionary<NSString *, NSDate *> *lacked = nil;

static NSString *words(const uint8_t *p, size_t n) {
    NSString *s = [[NSString alloc] initWithBytes:p length:n encoding:NSUTF8StringEncoding];
    return s != nil ? s : @"";
}

// A language's name in English, as the rest of the app.
static NSString *name_of(NSString *id) {
    NSString *s = [[NSLocale localeWithLocaleIdentifier:@"en"] localizedStringForLocaleIdentifier:id];
    return s != nil ? s : id;
}

static NSString *base(NSString *id) { return [id componentsSeparatedByString:@"-"].firstObject; }

static void put(int64_t id, int what, NSString *language, NSString *text) {
    @synchronized (answers) {
        [answers addObject:[NSString stringWithFormat:@"%lld\t%d\t%@\t%@", id, what, language.length > 0 ? name_of(language) : @"", text]];
    }
    coven_wake();
}

static void answered(int64_t id, int32_t what, const char *text) {
    @autoreleasepool {
        NSString *from;
        @synchronized (answers) {
            from = sources[@(id)]; [sources removeObjectForKey:@(id)];
            if (from != nil) lacked[from] = what == MISSING ? [NSDate date] : nil;
        }
        put(id, what, from, @(text) ?: @"");
    }
}

static void learned(const char *all) {
    @autoreleasepool {
        NSArray<NSString *> *ids = [@(all) ?: @"" componentsSeparatedByString:@"\n"];
        // English for Ireland and the like only make the list long; these two are written differently.
        NSPredicate *own = [NSPredicate predicateWithBlock:^BOOL(NSString *id, NSDictionary *d) {
            (void)d;
            return id.length > 0 && (![ids containsObject:base(id)] || [id isEqualToString:base(id)] || [@[@"zh", @"pt"] containsObject:base(id)]);
        }];
        NSArray<NSString *> *kept = [[ids filteredArrayUsingPredicate:own] sortedArrayUsingComparator:^(NSString *a, NSString *b) { return [name_of(a) compare:name_of(b)]; }];
        @synchronized (known) { [known setArray:kept]; told = true; }
        coven_wake();
    }
}

// Call once.
void coven_translate_start(void) {
    if (@available(macOS 26.0, *)) {
        known = [NSMutableArray array]; answers = [NSMutableArray array]; sources = [NSMutableDictionary dictionary]; lacked = [NSMutableDictionary dictionary];
        queue = dispatch_queue_create("im.coven.translate", dispatch_queue_attr_make_with_qos_class(DISPATCH_QUEUE_SERIAL, QOS_CLASS_UTILITY, 0));
        coven_swift_languages(learned);
    }
}

static size_t give(NSString *s, uint8_t *out, size_t room) {
    NSUInteger used = 0;
    [s getBytes:out maxLength:room usedLength:&used encoding:NSUTF8StringEncoding options:0 range:NSMakeRange(0, s.length) remainingRange:NULL];
    return used;
}

// Whether macOS translates here, even if it hasn't told yet into what.
uint32_t coven_translate_able(void) {
    if (known == nil) return 0;
    @synchronized (known) { return !told || known.count > 0; }
}

// The languages macOS can translate as `id, name` lines, first the one this Mac's user reads. Nothing
// until macOS has told, and nothing ever when it can't translate.
size_t coven_translate_languages(uint8_t *out, size_t room) {
    if (known == nil) return 0;
    @autoreleasepool { @synchronized (known) {
        if (known.count == 0) return 0;
        NSString *own = [NSBundle preferredLocalizationsFromArray:known forPreferences:NSLocale.preferredLanguages].firstObject;
        NSMutableArray<NSString *> *lines = [NSMutableArray array];
        if (own != nil) [lines addObject:[NSString stringWithFormat:@"%@\t%@", own, name_of(own)]];
        for (NSString *id in known) if (![id isEqualToString:own]) [lines addObject:[NSString stringWithFormat:@"%@\t%@", id, name_of(id)]];
        return give([lines componentsJoinedByString:@"\n"], out, room);
    } }
}

// The language `clue` is in, or nil. Asked for by the user it is the likeliest one that macOS can
// translate. Otherwise it has to be clear, and unlikely to be the user's own: close ones are easily
// mixed up, such as Danish and Norwegian. In 1,600 messages from English chats 0.9 was wrong about 5.
static NSString *language_of(NSString *clue, NSString *to, bool asked) {
    NLLanguageRecognizer *r = [NLLanguageRecognizer new];
    if (asked) {
        NSMutableSet<NSString *> *all = [NSMutableSet setWithObjects:NLLanguageSimplifiedChinese, NLLanguageTraditionalChinese, nil];
        @synchronized (known) { for (NSString *id in known) if (![base(id) isEqualToString:@"zh"]) [all addObject:base(id)]; }
        r.languageConstraints = all.allObjects;
    }
    [r processString:clue];
    NSString *best = r.dominantLanguage;
    if (best == nil || asked) return best;
    NSDictionary<NLLanguage, NSNumber *> *odds = [r languageHypothesesWithMaximum:5];
    for (NSString *id in odds) if ([base(id) isEqualToString:base(to)] && odds[id].doubleValue > 0.05) return id;
    return odds[best].doubleValue >= 0.9 ? best : nil;
}

// Finds the language of `clue`, and translates `text` into `to`. `coven_translate_answer` has the answer later.
void coven_translate_ask(int64_t id, const uint8_t *clue, size_t clue_len, const uint8_t *text, size_t text_len, const uint8_t *to, size_t to_len, uint32_t asked) {
    if (queue == nil) return;
    @autoreleasepool {
        NSString *hint = words(clue, clue_len), *all = words(text, text_len), *into = words(to, to_len);
        dispatch_async(queue, ^{ @autoreleasepool {
            NSString *from = language_of(hint, into, asked != 0);
            if (from == nil) { put(id, UNSURE, @"", @""); return; }
            if ([base(from) isEqualToString:base(into)]) { put(id, SAME, from, @""); return; }
            NSUInteger at;
            @synchronized (known) { at = [known indexOfObjectPassingTest:^BOOL(NSString *k, NSUInteger i, BOOL *stop) { (void)i; (void)stop; return [base(k) isEqualToString:base(from)]; }]; }
            if (at == NSNotFound) { put(id, NEVER, from, @""); return; }
            bool absent;
            @synchronized (answers) {
                absent = asked == 0 && lacked[from] != nil && lacked[from].timeIntervalSinceNow > -30;
                if (!absent) sources[@(id)] = from;
            }
            if (absent) { put(id, MISSING, from, @""); return; }
            coven_swift_translate(id, all.UTF8String, from.UTF8String, into.UTF8String, answered);
        } });
    }
}

// The next answer as `id, what, language, text`, once; or nothing.
size_t coven_translate_answer(uint8_t *out, size_t room) {
    if (answers == nil) return 0;
    @autoreleasepool { @synchronized (answers) {
        NSString *s = answers.firstObject;
        if (s == nil) return 0;
        [answers removeObjectAtIndex:0];
        return give(s, out, room);
    } }
}
#else
void coven_translate_start(void) {}
uint32_t coven_translate_able(void) { return 0; }
size_t coven_translate_languages(uint8_t *out, size_t room) { (void)out; (void)room; return 0; }
void coven_translate_ask(int64_t id, const uint8_t *clue, size_t clue_len, const uint8_t *text, size_t text_len, const uint8_t *to, size_t to_len, uint32_t asked) {
    (void)id; (void)clue; (void)clue_len; (void)text; (void)text_len; (void)to; (void)to_len; (void)asked;
}
size_t coven_translate_answer(uint8_t *out, size_t room) { (void)out; (void)room; return 0; }
#endif

// The language this Mac's user reads, such as "nb-NO", or nothing.
size_t coven_translate_own(uint8_t *out, size_t room) {
    @autoreleasepool {
        NSString *own = NSLocale.preferredLanguages.firstObject ?: @"";
        NSUInteger used = 0;
        [own getBytes:out maxLength:room usedLength:&used encoding:NSUTF8StringEncoding options:0 range:NSMakeRange(0, own.length) remainingRange:NULL];
        return used;
    }
}

// The language of macOS itself, which is the same here.
size_t coven_translate_speaks(uint8_t *out, size_t room) { return coven_translate_own(out, room); }

// Main thread. Only the user can download a language, under Translation Languages on this page.
void coven_translate_settings(void) {
    @autoreleasepool { [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"x-apple.systempreferences:com.apple.Localization-Settings.extension"]]; }
}
