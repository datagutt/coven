# Coven

Coven is a chat server that runs in Docker, for its host and the people they let in. It stays connected to the chat platforms, keeps history and owns everyone's logins and settings. Clients connect to it from any device.

## Version 1

Twitch and Kick, in a native macOS app:

- tabs and splits, including merged channels
- 7TV, BTTV and FFZ emotes, and badges
- sending and replying, with several accounts per platform
- user cards, ban, timeout, delete and AutoMod
- highlights, mentions, filters and search
- history that catches up after a reconnect
- desktop notifications while the app is open

Users can theme the app extensively: colours, fonts, spacing, message layout and the look of single channels, in themes that can be shared. Chat comes first, in the dense style of Chatterino, because streamers may keep it on a side monitor. Every sidebar can be turned on and off.

## Build order

Each step ends in something usable.

1. Read Twitch chat in the Mac app through the server: history, reconnect, invites, device codes.
2. Tabs, splits, emotes and badges.
3. Twitch login, sending, replies, user cards and mod actions. Needs a registered Twitch app.
4. Highlights, mentions, filters, search and notifications.
5. Kick and merged channels. Needs a registered Kick app. Version 1 is done.
6. YouTube, then mod tools on private APIs (unban requests, polls, predictions, raids), then paints, themes, translation and plugins. Read-only TikTok waits: a plain client is [refused](tests.md#tiktok-live-chat-reading-not-possible-for-a-plain-client-so-not-built).

Linux, Windows and web clients follow the Mac app. The app speaks Norwegian too, and what the server writes follows, as planned in [languages.md](languages.md). The Android app has [a plan of its own](android.md). An IRC gateway may come later. `/selfbot`, which posts from your account by itself, will not be built.

## Undecided

- The details of the look. The mockups have a side monitor page in the chosen direction.

## Rules

- Platform tokens never leave the server.
- Public chat is shared between the server's users. Whispers, mod-only events, settings, highlights and logins are private to each user.
- Messages are kept for 90 days by default. The host can choose another number, or to keep everything. A moderator's delete marks a message and doesn't erase it.
- A client that loses the server keeps recent chat readable and can't send. Sends are never queued. What is planned for a weak signal is in [weak-signal.md](weak-signal.md).
- Every device shows the same tabs unless it is given its own layout. Read position always syncs.
- Emote and badge images go through the server, which caches them.
- Mod actions are tested only on a channel we own, against a second account. Automated tests replay recorded chat.
