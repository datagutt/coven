// Shared by our native files for macOS.
#import <Cocoa/Cocoa.h>
#include <stdint.h>

// Any thread: ends the main loop's wait.
void coven_wake(void);
// Main thread: brings the main window to the front, from the Dock or a hidden app too.
void coven_window_forward(void);
// Main thread: starts watching `w`, which is window `n`.
void coven_window_follow(int64_t n, NSWindow *w);
