# Coven for Android

It is new, and does less than the app for computers. [docs/android.md](../docs/android.md) says what comes next, and [docs/tests.md](../docs/tests.md) what was tried. It needs a phone with Android 9 or later, a 64-bit ARM processor and Vulkan 1.1, and a Coven server that the phone can reach.

It signs in with a link, lists the channels, and shows one live chat at a time that you can write in. Swipe sideways or use the list to change channel. Press a message for a while to answer it, copy it, or, for moderators, delete it or time out and ban who wrote it; the last two ask for a second press. Tap a name for the user card, and a link to open it. *Notifications*, in the list of channels, has a switch for telling of mentions and the like while the app isn't on screen; [docs/android.md](../docs/android.md#how-notifications-work) says how that works. Nothing else is there.

## Build

    blood toolchain install 0.0.22
    JAVA_HOME=/path/to/jdk tools/phone/build.sh ~/coven-phone

This makes `~/coven-phone/coven.apk`. It needs JDK 17 or newer, and an Android SDK with build-tools, a platform and an NDK. The script says what is missing. It runs on a Mac and on Linux.

That is "Coven dev", for testing, which stays beside the real Coven on the same phone. Its signing key is made in that folder and is worth nothing. `RELEASE=1` makes the real one; [docs/releasing.md](../docs/releasing.md#the-android-app) says how that is signed.

## Measure

Install it, sign in, open a busy chat, then with the serial that `adb devices` shows:

    adb -s SERIAL install -r ~/coven-phone/coven.apk
    tools/phone/measure.sh SERIAL

It takes a little over a minute. An emulator draws with the computer's own graphics card, so only numbers from a phone say how fast it is on a phone.

## How it is put together

- `package.blood` isn't a member of the workspace, and `blood check` at the root doesn't look at it. The build copies the workspace to a folder of its own, puts these files beside those of `client/`, and builds them as one package. That way the phone uses the desktop app's code without any change there.
- `phone.blood` and `screens.blood` are the app, `android.blood` is what Android calls.
- `finger.blood` decides what a moving finger means and needs only `std`. Its tests aren't among the workspace's: `tools/phone/test.sh` runs them.
- A long press is passed on as the desktop's right-click, so `sheets.blood` shows the desktop's own menu, less what the phone can't do.
- `res/drawable/` has the icon, drawn after `client/icon.svg`. After a change there, change these by hand.
- `rest.blood` keeps the connection while the app isn't on screen. It is the only thread in a process of its own, which `java/…/Rest.java` runs as a service, with `native/rest.c` between the two. What it hears is judged in `client/resting.blood`, which has tests. `tidings.blood` is the page with the switch.
- The switch is a file, `rest`, in the app's folder, because both processes and Android's start of the phone need it.
- While the app is on screen it is bound to the service, and that is how the service knows. It then has no connection.
- `java/` is the Activity, and TLS with Android's own list of whom to trust. `native/wire_android.c` takes the place of the desktop's connection.
- The token is in the app's private folder and backups are off. A real app should encrypt it with a key from Android's Keystore.

## Try notifications

In Android's emulator Doze is off. This turns it on, and the phone must be unplugged and its screen off:

    adb -s SERIAL shell dumpsys deviceidle enable all
    adb -s SERIAL shell dumpsys battery unplug
    adb -s SERIAL shell input keyevent SLEEP
    adb -s SERIAL shell dumpsys deviceidle force-idle

`dumpsys deviceidle unforce` and `dumpsys battery reset` undo it. `adb logcat -s coven` shows why the service didn't start.

## Blood's files

The compiler is 0.0.22, the first whose `BloodView` has a real text field for the keyboard. `ui`, `ui.android`, `ui.tokens` and `image` are from Blood's own repository at `ee8ac868` (24 December 2026), which also blends colours as Android does and shows no grey tint. The build fetches them, with the C and Java of `ui.android`, from <https://github.com/anomalyco/blood>. They have the MIT licence, and none of them is kept here.
