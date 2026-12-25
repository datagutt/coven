# Coven for Android

The prototype became a part of Coven on 25 December 2026, when the owner had used it with their own server and chats. [phone/README.md](../phone/README.md) says how it is built, and [tests.md](tests.md) what was tried.

## Next, in this order

1. **An app of its own.** `im.coven.android`, called Coven, signed with a key that stays the same, built by GitHub with every release. A build for testing is still "Coven dev" beside it. Built, but not in a release yet: GitHub doesn't have the key.
2. **Notifications.** While the app isn't on screen the phone keeps one connection to the user's own server, and the server sends only what may be worth a notification: mentions, highlights, whispers and the like. The app judges them by the same rules as on a computer. No message goes by way of Google or anybody else. Android asks for a small lasting notification while an app does this, so it is off until the user turns it on.
3. **Signing in without typing.** *Add a device* shows a code to scan. The page it leads to opens the app.
4. **What is missing for a day away from the computer:** adding and removing channels, mentions, the emote picker, the size of text.
5. **[A weak signal](weak-signal.md)**, whose first step has the same wish as notifications: that a phone gets only what it shows.

## Not decided

- Whether it goes to the Play Store. That needs an account for 25 dollars, once, and Google's review.
- Whether the maker registers with Google. During 2027 phones with Google's apps, everywhere, start to ask that of apps from outside the Play Store too. The account for the Play Store covers it, and one for only this also costs 25 dollars. Without it each person has to go through a few steps in Android's settings once, with a day's wait in between ([Google's page](https://developer.android.com/developer-verification)).
