# Coven

A self-hosted, always-on chat server for Twitch, Kick, YouTube and TikTok, with native clients.
Written in [Blood](https://github.com/anomalyco/blood) 0.0.21. So far the Mac app can read Twitch chat through the server, with history, tabs, splits, emotes and badges, and once you log in to Twitch, send, reply and moderate.

## Try it on one Mac

```sh
blood build coven_server.main --release -o coven-server
blood build coven.main --release -o coven
COVEN_URL=http://localhost:8080 ./coven-server   # prints an invite link
./coven                                          # paste the link, pick a name
```

The server keeps everything in `coven.db` in the folder you start it from, and up to 1 GB of emotes and badges in `pictures` beside it. The app keeps its sign-in in `~/Library/Application Support/Coven`, or in `$COVEN_HOME` if you set it.

| Keys in the app | |
|---|---|
| ⌘T, ⌘D, ⇧⌘D | Add a channel in a new tab, beside or below |
| ⌘W, ⇧⌘W | Close the split, or the window |
| ⌘1 to ⌘9, ⌃Tab | Go to a tab |
| ⌘B | Show or hide the channel list |
| ⌘+, ⌘−, ⌘0 | Text size |
| Enter, Esc | Send; stop answering, close the user card or the mod tools, or go to the newest message |

## Sending and moderating

Reading needs no Twitch account. To let people log in, the host registers an app with Twitch once:

1. Open [Twitch's developer console](https://dev.twitch.tv/console/apps/create). The account needs two-factor authentication.
2. Pick any name, `http://localhost` as the OAuth redirect URL (Coven doesn't use it), the category *Chat Bot* and the client type *Confidential*.
3. Make a client secret, then start the server with the client ID and the secret in `COVEN_TWITCH_ID` and `COVEN_TWITCH_SECRET`. With Docker, put both in a file called `.env` beside `compose.yaml`.

Then each person logs in under Settings in the app. The server keeps the login. The app never sees it.

Point at a message for its buttons, right-click it for a menu, or click a name for the user card. The message box also takes `/me`, `/timeout NAME [10m] [REASON]`, `/ban NAME [REASON]`, `/unban NAME` and `/untimeout NAME`. Any other command is refused, never said in chat.

Moderators have a **Mod** button at the top of a chat for chat modes, Shield Mode, announcements, shoutouts, clearing the chat, unban requests and blocked terms. In your own channel it also has polls, predictions, raids, ad breaks, moderators and VIPs. Twitch's commands for these work too, such as `/slow 30`, `/followers 10m`, `/shield`, `/announce TEXT`, `/warn NAME REASON` and `/raid NAME`. Polls and predictions are written `/poll 2m | Question | yes | no`. Someone who logged in before Coven had these tools has to log in again in Settings.

## Hosting

To host it for other devices, use `compose.yaml`, which puts Caddy in front for HTTPS.

Run the tests with `blood test`. `tools/try/try.sh` runs the server and the app against a pretend Twitch, without a window, and takes pictures of it.

## Read more

- [What we're building](docs/spec.md)
- [Words we use](docs/glossary.md)
- [Decisions, and why](docs/decisions.md)
- [What the first tests showed](docs/tests.md)
