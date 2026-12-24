// Blood's UI library drops right-clicks (blood#168) but passes on Control-clicks, which mean the
// same on a Mac. So each right-click is replaced by a Control-click at the same place.
#import <Cocoa/Cocoa.h>

static id watcher = nil;

static NSEvent *stand_in(NSEvent *e) {
    bool down = e.type == NSEventTypeRightMouseDown;
    return [NSEvent mouseEventWithType:down ? NSEventTypeLeftMouseDown : NSEventTypeLeftMouseUp
                              location:e.locationInWindow
                         modifierFlags:e.modifierFlags | NSEventModifierFlagControl
                             timestamp:e.timestamp
                          windowNumber:e.windowNumber
                               context:nil
                           eventNumber:e.eventNumber
                            clickCount:e.clickCount
                              pressure:down ? 1.0f : 0.0f];
}

// Call on the main thread, once the app has a window. More calls do nothing.
void coven_right_clicks(void) {
    @autoreleasepool {
        if (watcher != nil) return;
        watcher = [NSEvent addLocalMonitorForEventsMatchingMask:NSEventMaskRightMouseDown | NSEventMaskRightMouseUp
                                                        handler:^NSEvent *(NSEvent *e) {
            // Posted rather than returned, so that it takes the way every other click takes.
            NSEvent *other = stand_in(e);
            if (other == nil) return e;
            [NSApp postEvent:other atStart:NO];
            return nil;
        }];
    }
}
