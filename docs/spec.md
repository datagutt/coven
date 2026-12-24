# Coven

Coven is a private, invite-only chat server that runs in Docker. It stays connected to the chat platforms, keeps history and owns everyone's logins and settings. Clients connect to it from any device.

## Version 1

Twitch and Kick, in a native macOS app:

- tabs and splits, including merged channels
- 7TV, BTTV and FFZ emotes, and badges
- sending and replying, with several accounts per platform
- user cards, ban, timeout, delete and AutoMod
- highlights, mentions, filters and search
- history that catches up after a reconnect
- desktop notifications while the app is open

Users can theme the app extensively. Chat comes first, in the dense style of Chatterino, because streamers may keep it on a side monitor. Every sidebar can be turned on and off.

## Build order

Each step ends in something usable.

1. Read Twitch chat in the Mac app through the server: history, reconnect, invites, device codes.
2. Tabs, splits, emotes and badges.
3. Twitch login, sending, replies, user cards and mod actions. Needs a registered Twitch app.
4. Highlights, mentions, filters, search and notifications.
5. Kick and merged channels. Needs a registered Kick app. Version 1 is done.
6. YouTube, then mod tools on private APIs (unban requests, polls, predictions, raids), then paints, themes, translation, read-only TikTok and plugins.

Linux, Windows and web clients follow the Mac app. An IRC gateway may come later. `/selfbot`, which posts from your account by itself, will not be built.

## Undecided

- What users can theme, and when it is built. Proposed: colours, fonts, spacing, message layout and per-channel looks, with themes that can be shared. The build order still has it in step 6, but colours should be read from a theme from step 2 on.
- The details of the look. The [mockups](https://claude.ai/artifact/Rj33CVWyEukPDQU756CuD5) (private) have a side monitor page in the chosen direction.
- `/spam` and `/pyramid`. Emote spam is normal in many Twitch chats and some allow small pyramids, so each chat's mods and the user decide what is acceptable, not Coven. Still open: whether to build them and with what limits.
- What plugins are. The owner likes the idea of plugins that run on the server, work on every device and get only the rights they are given, but hasn't settled it. Proposed: JavaScript files in a sandbox inside the server, with [PsychoScript](https://github.com/anomalyco/psychoscript), which has a version in Blood under the MIT licence.

## Rules

- Platform tokens never leave the server.
- Public chat is shared between the server's users. Whispers, mod-only events, settings, highlights and logins are private to each user.
- Messages are kept for 90 days by default, set per channel. A moderator's delete marks a message and doesn't erase it.
- A client that loses the server keeps recent chat readable and can't send. Sends are never queued.
- Every device shows the same tabs unless it is given its own layout. Read position always syncs.
- Emote and badge images go through the server, which caches them.
- Mod actions are tested only on a channel we own, against a second account. Automated tests replay recorded chat.
