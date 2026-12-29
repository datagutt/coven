## Opening Coven on a Mac

Coven isn't signed with a paid Apple account, so macOS can't check who made it and stops it the first time. To allow it:

1. Drag Coven to Applications and open it. macOS says it can't verify it: press *Done*, not *Move to Bin*.
2. Open System Settings, Privacy & Security, and scroll down to where it names Coven. Press *Open Anyway*.
3. Open Coven again and confirm.

macOS may ask again after an update.

## Opening Coven on Windows

Coven isn't signed, so Windows warns about it when you open the file you downloaded. Press *More info*, and then *Run anyway*.

## Installing Coven on Android

The app is new and does less than the one for computers. It needs a Coven server that the phone can reach: it can't read chats by itself.

1. Open the `.apk` file on the phone. Android asks whether your browser may install apps: allow it, and go back.
2. Open Coven, type your server's address and log in with the Twitch or Kick account you use there. Or press *Add a device* under Settings, *Devices*, in Coven on your computer, scan the code with the phone's camera and press *Open in Coven*.

## Checking a file

To know that a file is the one GitHub built from this code, run `gh attestation verify FILE --repo datagutt/coven`.
