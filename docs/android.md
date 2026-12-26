# Coven for Android

The prototype became a part of Coven on 25 December 2026, when the owner had used it with their own server and chats. [phone/README.md](../phone/README.md) says how it is built, and [tests.md](tests.md) what was tried.

## Next, in this order

1. **An app of its own.** `im.coven.android`, called Coven, signed with a key that stays the same, built by GitHub with every release. A build for testing is still "Coven dev" beside it. Built, and in every release from 0.5.0.
2. **Notifications.** Built, and [tried on an emulator](tests.md#notifications-on-android-work-on-an-emulator). How they work is below. They need some days on a real phone.
3. **Signing in without typing.** *Add a device* shows a code to scan. The page it leads to opens the app.
4. **What is missing for a day away from the computer:** adding and removing channels, mentions, the emote picker, the size of text.
5. **[A weak signal](weak-signal.md)**, whose first step has the same wish as notifications: that a phone gets only what it shows.

## How notifications work

While the app isn't on screen the phone keeps one connection to the user's own server, and nothing goes by way of Google or anybody else. The user turns it on with a switch, which is off at first. Android wants a lasting notification from an app that does this.

- **The server sends little.** The connection says with `Hello` that it rests. The server then sends only messages that may be worth a notification, and what the phone needs to judge them. It finds them with the same code as the list of mentions, and rather sends one too many than one too few. The app judges them by the same rules, filters, ignores and nicknames as on a computer.
- **The phone sleeps.** What arrives wakes it. The server never asks whether the phone is still there. The phone asks the server every 15 minutes, with Android's alarm. Android may ring it up to 11 minutes late, so that several apps wake the phone at once. An exact alarm would take another permission. When the question gets no answer, the network had forgotten the connection, and from then on it asks twice as often, down to every 3 minutes and 45 seconds. Another network starts at 15 minutes again. Until a question goes unanswered the phone can't know, so a message may be that late.
- **Reading elsewhere takes a notification away.** The server tells the phone what was read only while it may still show something for that channel. When another device is on, the server waits 5 seconds for the user to read the message there.
- **What was missed comes later.** The phone says how long it heard nothing, and the server looks through that time: at most 12 hours and 100,000 messages back.
- **A process of its own.** It has no window and fetches no pictures. It lives on when the app is swiped away, and Android starts it again if it ends it, after an update, and after the phone restarts.

What Android says about this, read in December 2026:

- A service of the type [`remoteMessaging`](https://developer.android.com/develop/background-work/services/fgs/service-types) needs only its permission in the manifest and has no [time limit](https://developer.android.com/develop/background-work/services/fgs/timeout).
- Such a service [may start with the phone](https://developer.android.com/about/versions/15/behavior-changes-15) on Android 15 and 16. Several other types may not.
- Android's page on Doze says that apps lose their network then, and nothing about services like this one. On the emulator it kept its network.
- *Stop* in Android's list of running apps ends all of Coven, without telling it. Notifications come back when the app is opened, or when the phone restarts.

What it doesn't do:

- After the server was away for more than a minute the phone may take 5 minutes to notice that it is back, and 15 after a longer time. Each try wakes the phone.
- A message that a moderator deletes keeps its notification.
- A rule's own sound is Android's one sound or none.
- Nobody can turn on streamer mode by starting OBS on a phone, so there it follows only the setting.
- A whisper's notification opens the app, and not the whisper.
- An answer that is refused more than 30 seconds later, or while the app is on screen, isn't told of.

Several makers of phones stop apps in the background more than Android does. For those the user may have to allow Coven in the phone's settings for the battery.

## Not decided

- Whether it goes to the Play Store. That needs an account for 25 dollars, once, and Google's review.
- Whether the maker registers with Google. During 2027 phones with Google's apps, everywhere, start to ask that of apps from outside the Play Store too. The account for the Play Store covers it, and one for only this also costs 25 dollars. Without it each person has to go through a few steps in Android's settings once, with a day's wait in between ([Google's page](https://developer.android.com/developer-verification)).
