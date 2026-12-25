# What the stores ask for

Nothing here has been sent to a store yet. `tools/release/extension.sh DIR` makes the zip to upload.

## Texts

**Name:** Coven

**Summary** (up to 132 characters): Tells the Coven app on this computer which Twitch, Kick or YouTube channel is in front, so it can show that chat.

**Description:**

> Coven is a chat app for Twitch, Kick and YouTube. With this extension, its split Watching shows the chat of the channel you have open in your browser, and changes along when you go to another one.
>
> You need the Coven app, from coven.im. In its settings, under Browser, press Connect beside your browser.
>
> The extension looks only at twitch.tv, kick.com and youtube.com. It tells the app on your computer the name of the channel, or on YouTube the live video, and nothing else. It sends nothing over the network itself and keeps nothing.

**Category:** Social Networking (Chrome). **Language:** English. **Homepage:** https://coven.im. **Support:** https://github.com/datagutt/coven/issues

## Its one purpose

To tell the Coven app on the same computer which Twitch, Kick or YouTube channel the user has in front.

## Why each permission

| Permission | Why |
|---|---|
| `nativeMessaging` | To tell the Coven app on the same computer. It is the only place anything goes to |
| `https://www.twitch.tv/*`, `https://kick.com/*` | To read the address of the tab in front, which names the channel |
| `https://www.youtube.com/*` | The same, and to read on a video's page whether it is live, since only live videos have a chat |

It uses no remote code.

## Data

- What it handles: the name of the channel or the id of the live video in front. Chrome calls this *Web history*, and Firefox *Browsing activity* (`browsingActivity` in the manifest, which Firefox shows when it is added).
- Where it goes: to the Coven app on the same computer. The app asks the user's own Coven server for that chat, which may be another computer. Nobody sells or uses it for anything else.
- The stores want a page with a privacy policy. The README's part *What you watch in the browser* says the same and can be the start of one.

## Pictures

| For | Size in pixels |
|---|---|
| Icon, Chrome | 128x128, in the zip already. The drawing should be about 96x96 with the rest see-through |
| Screenshots, Chrome | 1 to 5, 1280x800 or 640x400 |
| Small promotional tile, Chrome | 440x280, required |
| Marquee, Chrome | 1400x560, only to be featured |
| Screenshots, Firefox | Any, 1280x800 is what they suggest |

A good screenshot has a stream in the browser and the split *Watching* beside it.

## The id

Chrome's store gives a new extension an id and a key of its own unless it takes ours, which has to be seen at the first upload. If it does give another: copy the public key from the dashboard (*Package*, *View public key*) to `key` in `manifest.json`, and the new id to `EXTENSION` in `client/browsers.blood`. Whoever connected a browser before then presses *Connect* once more. Upload without publishing first, so that this can be done in time.

Edge, Brave, Vivaldi and Opera can add it from Chrome's store. An upload to Edge's or Opera's own would get other ids, which Coven doesn't let in.

Firefox needs no change: the id is in the manifest. Its store signs the extension, and then Firefox keeps it when it closes. Mozilla also signs one that isn't listed in the store.
